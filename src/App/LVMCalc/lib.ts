// LVM 规划计算器: 按磁盘数量/容量/PE 大小计算 VG 可用容量, 规划 LV 并生成创建命令
export type DiskUnit = 'GB' | 'TB';
export type LvFs = 'xfs' | 'ext4' | 'swap';

export interface LvSpec {
  name: string;
  sizeGB: number;
  fs: LvFs;
}

export interface LvmInput {
  diskCount: number;
  diskSize: number;
  diskUnit: DiskUnit;
  peSizeMB: number;
  vgReservePercent: number;
  vgName: string;
  fsOverheadPercent: number;
  lvs: LvSpec[];
}

export interface LvmResult {
  rawGB: number;
  vgTotalGB: number;
  peCount: number;
  peAlignedGB: number;
  metadataGB: number;
  vgReserveGB: number;
  allocatedGB: number;
  remainingGB: number;
  fsOverheadGB: number;
  writableGB: number;
  usagePercent: number;
  error: string | null;
}

export const PE_OPTIONS = [ 1, 2, 4, 8, 16, 32, 64 ];

export const DEFAULT_LVM_INPUT: LvmInput = {
  diskCount: 4,
  diskSize: 2,
  diskUnit: 'TB',
  peSizeMB: 4,
  vgReservePercent: 10,
  vgName: 'vg_data',
  fsOverheadPercent: 2,
  lvs: [
    { name: 'lv_root', sizeGB: 50, fs: 'xfs' },
    { name: 'lv_var', sizeGB: 100, fs: 'xfs' },
    { name: 'lv_home', sizeGB: 200, fs: 'xfs' },
    { name: 'lv_swap', sizeGB: 16, fs: 'swap' },
  ],
};

export const LVM_PRESETS: Array<{ key: string; label: string; patch: Partial<LvmInput> }> = [
  {
    key: 'general',
    label: '通用服务器',
    patch: {
      lvs: [
        { name: 'lv_root', sizeGB: 50, fs: 'xfs' },
        { name: 'lv_var', sizeGB: 100, fs: 'xfs' },
        { name: 'lv_home', sizeGB: 200, fs: 'xfs' },
        { name: 'lv_swap', sizeGB: 16, fs: 'swap' },
      ],
    },
  },
  {
    key: 'database',
    label: '数据库服务器',
    patch: {
      vgReservePercent: 20,
      lvs: [
        { name: 'lv_root', sizeGB: 50, fs: 'xfs' },
        { name: 'lv_data', sizeGB: 500, fs: 'xfs' },
        { name: 'lv_log', sizeGB: 100, fs: 'xfs' },
        { name: 'lv_swap', sizeGB: 32, fs: 'swap' },
      ],
    },
  },
  {
    key: 'single-root',
    label: '只分一个根分区',
    patch: { vgReservePercent: 10, lvs: [ { name: 'lv_root', sizeGB: 0, fs: 'xfs' } ] },
  },
];

export const diskUnitToGB = (size: number, unit: DiskUnit): number =>
  unit === 'TB' ? size * 1024 : size;

export function deviceNames(count: number): string[] {
  return Array.from({ length: count }, (_, i) => `/dev/sd${String.fromCharCode(98 + i)}`);
}

export function computeLvm(input: LvmInput): LvmResult {
  const rawGB = Math.max(0, input.diskCount) * Math.max(0, diskUnitToGB(input.diskSize, input.diskUnit));
  const vgTotalGB = rawGB * (1 - clampPercent(input.vgReservePercent) / 100);
  const peGB = Math.max(1, input.peSizeMB) / 1024;
  const rawPes = vgTotalGB / peGB;
  // LVM 每个 PV 有 1 个 pe_start(1MB) 与元数据区, 粗略按每 PV 1MB 预留
  const metadataGB = Math.max(0, input.diskCount) * (1 / 1024);
  const usableForPes = Math.max(0, vgTotalGB - metadataGB);
  const peCount = Math.floor(usableForPes / peGB);
  const peAlignedGB = peCount * peGB;
  const vgReserveGB = rawGB - vgTotalGB;
  // 「只分一个根分区」时 LV 大小 0 代表占满整个 VG
  const lvs = input.lvs.map((lv) => (lv.sizeGB <= 0 ? { ...lv, sizeGB: peAlignedGB } : lv));
  const allocatedGB = lvs.reduce((s, lv) => s + Math.max(0, lv.sizeGB), 0);
  const remainingGB = peAlignedGB - allocatedGB;
  const fsOverheadGB = lvs
    .filter((lv) => lv.fs !== 'swap')
    .reduce((s, lv) => s + Math.max(0, lv.sizeGB) * clampPercent(input.fsOverheadPercent) / 100, 0);
  const writableGB = Math.max(0, allocatedGB - fsOverheadGB);
  const usagePercent = peAlignedGB > 0 ? (allocatedGB / peAlignedGB) * 100 : 0;

  let error: string | null = null;
  if (input.diskCount < 1) error = '磁盘数量至少为 1';
  else if (rawGB <= 0) error = '单盘容量必须大于 0';
  else if (input.lvs.length === 0) error = '至少需要规划一个逻辑卷';
  else if (remainingGB < 0) error = `逻辑卷总容量超出 VG 可用容量 ${formatGB(-remainingGB)}`;
  else if (rawPes < 1) error = '可用容量不足一个 PE';

  return {
    rawGB, vgTotalGB, peCount, peAlignedGB, metadataGB, vgReserveGB,
    allocatedGB, remainingGB: Math.max(0, remainingGB), fsOverheadGB, writableGB, usagePercent, error,
  };
}

function clampPercent(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.min(99, Math.max(0, v));
}

export function formatGB(gb: number): string {
  if (!Number.isFinite(gb)) return '-';
  if (Math.abs(gb) >= 1024) return `${stripZero((gb / 1024).toFixed(2))} TB`;
  return `${stripZero(gb.toFixed(2))} GB`;
}

function stripZero(s: string): string {
  return s.replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1');
}

/** 生成 pvcreate / vgcreate / lvcreate / 格式化挂载 命令 */
export function buildLvmCommands(input: LvmInput, result: LvmResult): string {
  const devs = deviceNames(Math.max(1, input.diskCount));
  const vg = input.vgName.trim() || 'vg_data';
  const lines: string[] = [];
  lines.push('# 1. 创建物理卷');
  lines.push(`pvcreate ${devs.join(' ')}`);
  lines.push('');
  lines.push(`# 2. 创建卷组（PE 大小 ${input.peSizeMB}MB）`);
  lines.push(`vgcreate -s ${input.peSizeMB}M ${vg} ${devs.join(' ')}`);
  lines.push('');
  lines.push('# 3. 创建逻辑卷');
  lines.push('# 执行前确认磁盘上没有需要保留的数据');
  const lvs = input.lvs.map((lv) => (lv.sizeGB <= 0 ? { ...lv, sizeGB: Math.floor(result.peAlignedGB) } : lv));
  for (const lv of lvs) {
    lines.push(`lvcreate -L ${formatGB(lv.sizeGB)} -n ${lv.name || 'lv'} ${vg}`);
  }
  lines.push('');
  lines.push('# 4. 格式化与挂载');
  for (const lv of lvs) {
    const path = `/dev/${vg}/${lv.name || 'lv'}`;
    const mp = `/mnt/${lv.name || 'lv'}`;
    if (lv.fs === 'swap') lines.push(`mkswap ${path} && swapon ${path}`);
    else lines.push(`mkfs.${lv.fs} ${path} && mount ${path} ${mp}`);
  }
  if (result.remainingGB > 0) {
    lines.push('');
    lines.push(`# 剩余 ${formatGB(result.remainingGB)} 预留在 VG 中，可随时扩容或做快照`);
  }
  return lines.join('\n');
}
