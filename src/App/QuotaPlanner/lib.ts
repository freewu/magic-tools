// 文件系统配额估算: 按用户数、单用户容量/文件数配额与平均文件大小估算容量与 inode 缺口并生成配额命令
export type QuotaFs = 'ext4' | 'xfs';
export type InodeMode = 'auto' | 'manual';
export type QuotaVerdict = 'ok' | 'capacity' | 'inode' | 'both';

export interface QuotaInput {
  fs: QuotaFs;
  users: number;
  quotaPerUserGB: number;
  reservePct: number;
  filesPerUser: number;
  avgFileSizeKB: number;
  inodeMode: InodeMode;
  inodeLimit: number;
  mountPoint: string;
  device: string;
}

export interface QuotaPlan {
  quotaTotalGB: number;
  neededPhysicalGB: number;
  requiredFiles: number;
  avgUsageGB: number;
  inodeAvailable: number;
  inodeMargin: number;
  capacityFiles: number;
  capacityEnough: boolean;
  inodeEnough: boolean;
  verdict: QuotaVerdict;
}

export const DEFAULT_QUOTA_INPUT: QuotaInput = {
  fs: 'ext4',
  users: 50,
  quotaPerUserGB: 20,
  reservePct: 10,
  filesPerUser: 20000,
  avgFileSizeKB: 512,
  inodeMode: 'auto',
  inodeLimit: 1000000,
  mountPoint: '/data',
  device: '/dev/sdb1',
};

/** ext4 默认每 16KB 数据 1 个 inode */
export const EXT4_BYTES_PER_INODE = 16384;
const KB = 1024;
const MB = 1024 * 1024;

/** 自动估算 inode 数：按所需物理容量 / 16KB（每 GB 约 65536 个 inode） */
export function estimateInodes(physicalGB: number): number {
  return Math.floor((physicalGB * 1024 * 1024 * 1024) / EXT4_BYTES_PER_INODE);
}

export function computeQuotaPlan(input: QuotaInput): QuotaPlan {
  const quotaTotalGB = input.users * input.quotaPerUserGB;
  const neededPhysicalGB = quotaTotalGB * (1 + input.reservePct / 100);
  const requiredFiles = input.users * input.filesPerUser;
  const avgUsageGB = (requiredFiles * input.avgFileSizeKB) / MB;
  const inodeAvailable = input.inodeMode === 'auto' ? estimateInodes(neededPhysicalGB) : input.inodeLimit;
  const inodeMargin = inodeAvailable - requiredFiles;
  const capacityFiles = input.avgFileSizeKB > 0
    ? Math.floor((quotaTotalGB * MB) / input.avgFileSizeKB)
    : 0;
  const capacityEnough = avgUsageGB <= quotaTotalGB;
  const inodeEnough = requiredFiles <= inodeAvailable;
  let verdict: QuotaVerdict = 'ok';
  if (!capacityEnough && !inodeEnough) verdict = 'both';
  else if (!capacityEnough) verdict = 'capacity';
  else if (!inodeEnough) verdict = 'inode';
  return {
    quotaTotalGB, neededPhysicalGB, requiredFiles, avgUsageGB,
    inodeAvailable, inodeMargin, capacityFiles, capacityEnough, inodeEnough, verdict,
  };
}

export function validateQuotaInput(input: QuotaInput): string[] {
  const errors: string[] = [];
  if (!Number.isInteger(input.users) || input.users <= 0) errors.push('用户数必须是大于 0 的整数');
  if (!Number.isFinite(input.quotaPerUserGB) || input.quotaPerUserGB <= 0) errors.push('单用户容量配额必须大于 0');
  if (!Number.isFinite(input.reservePct) || input.reservePct < 0 || input.reservePct > 90) errors.push('容量预留比例应在 0-90 之间');
  if (!Number.isInteger(input.filesPerUser) || input.filesPerUser <= 0) errors.push('单用户文件数必须是大于 0 的整数');
  if (!Number.isFinite(input.avgFileSizeKB) || input.avgFileSizeKB <= 0) errors.push('平均文件大小必须大于 0');
  if (input.inodeMode === 'manual' && (!Number.isInteger(input.inodeLimit) || input.inodeLimit <= 0)) {
    errors.push('手动 inode 上限必须是大于 0 的整数');
  }
  if (!input.mountPoint.trim().startsWith('/') || /\s/.test(input.mountPoint.trim())) {
    errors.push('挂载点必须以 / 开头');
  }
  if (!input.device.trim().startsWith('/')) errors.push('设备路径必须以 / 开头');
  return errors;
}

const trimNum = (v: number, digits = 2): string => {
  const s = v.toFixed(digits);
  return s.replace(/\.?0+$/, '');
};

export function formatGB(gb: number): string {
  if (gb >= 1024) return `${trimNum(gb / 1024, 2)} TB`;
  return `${trimNum(gb, 1)} GB`;
}

export function formatFileCount(n: number): string {
  if (n >= 1e8) return `${trimNum(n / 1e8, 2)} 亿`;
  if (n >= 1e4) return `${trimNum(n / 1e4, 2)} 万`;
  return String(Math.round(n));
}

/** 建议的 ext4 -i 参数（每 inode 字节数），按平均文件大小的 1/8 估算并向下取 4KB 倍数 */
export function suggestedBytesPerInode(avgFileSizeKB: number): number {
  const raw = (avgFileSizeKB * 1024) / 8;
  const rounded = Math.floor(raw / 4096) * 4096;
  return Math.min(1048576, Math.max(16384, rounded));
}

export function buildQuotaCommands(input: QuotaInput, plan: QuotaPlan = computeQuotaPlan(input)): string {
  const mp = input.mountPoint.trim() || '/data';
  const dev = input.device.trim() || '/dev/sdb1';
  const softG = `${trimNum(input.quotaPerUserGB, 2)}G`;
  const hardG = `${trimNum(input.quotaPerUserGB * 1.1, 2)}G`;
  const softI = String(input.filesPerUser);
  const hardI = String(Math.round(input.filesPerUser * 1.1));

  if (input.fs === 'xfs') {
    return [
      '# 1. XFS 的 inode 动态分配，无需按 -i 预留',
      `mkfs.xfs -f ${dev}`,
      '# 2. 挂载时启用用户与组配额（也可写进 /etc/fstab）',
      `mount -o remount,usrquota,grpquota ${mp}`,
      '# 3. 首次启用需要初始化配额',
      `xfs_quota -x -c 'enable' ${mp}`,
      '# 4. 给单个用户设置配额：容量软/硬限 + inode 软/硬限',
      `xfs_quota -x -c 'limit -u bsoft=${softG} bhard=${hardG} isoft=${softI} ihard=${hardI} <用户>' ${mp}`,
      '# 5. 查看与核对',
      `xfs_quota -x -c 'report -uh' ${mp}`,
      `df -h ${mp} && df -i ${mp}`,
    ].join('\n');
  }

  const bytesPerInode = suggestedBytesPerInode(input.avgFileSizeKB);
  return [
    `# 1. 容量规划参考（inode 密度按平均 ${trimNum(input.avgFileSizeKB, 2)}KB 文件给建议值，预计需要 inode ${plan.inodeAvailable} 个）`,
    `mkfs.ext4 -i ${bytesPerInode} -I 256 ${dev}`,
    '# 2. 挂载时启用用户与组配额（也可写进 /etc/fstab）',
    `mount -o remount,usrquota,grpquota ${mp}`,
    `quotacheck -cum ${mp} && quotaon -vug ${mp}`,
    '# 3. 给单个用户设置配额：块软限/硬限 + inode 软限/硬限',
    `setquota -u <用户> ${softG} ${hardG} ${softI} ${hardI} ${mp}`,
    '# 4. 查看与核对',
    `repquota -a | grep ${mp}`,
    `df -h ${mp} && df -i ${mp}`,
  ].join('\n');
}
