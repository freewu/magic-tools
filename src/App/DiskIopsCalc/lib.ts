// 磁盘 IOPS / RAID 性能估算: 按磁盘类型、RAID 级别与读写比例估算随机 IOPS、顺序带宽、写惩罚与重建时间
export type RaidLevel = 'RAID0' | 'RAID1' | 'RAID5' | 'RAID6' | 'RAID10' | 'RAID50' | 'RAID60';

export interface DiskType {
  key: string;
  label: string;
  randomIops: number;
  seqMbps: number;
  latencyMs: number;
  scene: string;
}

export interface RaidMeta {
  writePenalty: number;
  minDisks: number;
  groupMin?: number;       // RAID50/60 每组最少磁盘数
  parityPerGroup: number;
  scene: string;
}

export interface IopsInput {
  level: RaidLevel;
  disks: number;
  capGb: number;            // 单盘容量 (GB, 十进制)
  diskIops: number;         // 单盘随机 IOPS (4K)
  diskSeqMbps: number;      // 单盘顺序带宽 (MB/s)
  diskLatencyMs: number;    // 单盘平均延迟 (ms)
  rebuildMbps: number;      // 重建速度 (MB/s)
  readPct: number;          // 读比例 (0-100)
  groupSize: number;        // RAID50/60 每组磁盘数
}

export interface ArrayLayout {
  groups: number;
  dataDisks: number;
  parityDisks: number;
  spareDisks: number;
  readParallel: number;
  writeParallel: number;
  writePenalty: number;
  usableGb: number;
}

export interface IopsResult {
  layout: ArrayLayout;
  maxReadIops: number;
  maxWriteIops: number;
  seqReadMbps: number;
  seqWriteMbps: number;
  mixedSeqMbps: number;
  mixedIops: number;
  random4kMbps: number;
  readLatencyMs: number;
  writeLatencyMs: number;
  rebuildHours: number;
  writePct: number;
}

export const DISK_TYPES: DiskType[] = [
  { key: 'hdd7200', label: '7200 RPM HDD', randomIops: 90, seqMbps: 180, latencyMs: 8.3, scene: '大容量冷数据、备份归档、日志留存' },
  { key: 'sas10k', label: '10K SAS HDD', randomIops: 140, seqMbps: 220, latencyMs: 5.5, scene: '传统数据库、轻量虚拟化' },
  { key: 'sas15k', label: '15K SAS HDD', randomIops: 190, seqMbps: 250, latencyMs: 3.8, scene: '对延迟敏感的存量业务' },
  { key: 'sataSsd', label: 'SATA SSD', randomIops: 20000, seqMbps: 550, latencyMs: 0.25, scene: '通用服务器系统盘、中小型数据库' },
  { key: 'sasSsd', label: 'SAS SSD', randomIops: 60000, seqMbps: 1200, latencyMs: 0.15, scene: '企业级数据库、高频交易、虚拟化' },
  { key: 'nvme', label: 'NVMe SSD (Gen4)', randomIops: 200000, seqMbps: 6500, latencyMs: 0.08, scene: '高性能数据库、缓存层、AI 训练' },
];

export const RAID_LEVELS: RaidLevel[] = [ 'RAID0', 'RAID1', 'RAID5', 'RAID6', 'RAID10', 'RAID50', 'RAID60' ];

export const RAID_META: Record<RaidLevel, RaidMeta> = {
  RAID0: { writePenalty: 1, minDisks: 2, parityPerGroup: 0, scene: '读多写少的文件服务、备份存储' },
  RAID1: { writePenalty: 2, minDisks: 2, parityPerGroup: 1, scene: '系统盘、小容量高可靠场景' },
  RAID5: { writePenalty: 4, minDisks: 3, parityPerGroup: 1, scene: '读多写少的文件服务、备份存储' },
  RAID6: { writePenalty: 6, minDisks: 4, parityPerGroup: 2, scene: '大容量归档、对可靠性要求高的存储' },
  RAID10: { writePenalty: 2, minDisks: 4, parityPerGroup: 1, scene: '数据库、虚拟化等读写均衡场景' },
  RAID50: { writePenalty: 4, minDisks: 6, groupMin: 3, parityPerGroup: 1, scene: '大容量且要求较高随机性能的场景' },
  RAID60: { writePenalty: 6, minDisks: 8, groupMin: 4, parityPerGroup: 2, scene: '超大容量、高可靠与较好性能兼顾' },
};

export const IOPS_PRESETS: Array<{ key: string; label: string; patch: Partial<IopsInput> }> = [
  {
    key: 'hdd4-r5',
    label: '4 盘 4TB HDD RAID5',
    patch: { level: 'RAID5', disks: 4, capGb: 4000, diskIops: 90, diskSeqMbps: 180, diskLatencyMs: 8.3, rebuildMbps: 80, readPct: 70, groupSize: 4 },
  },
  {
    key: 'hdd8-r6',
    label: '8 盘 8TB HDD RAID6',
    patch: { level: 'RAID6', disks: 8, capGb: 8000, diskIops: 90, diskSeqMbps: 180, diskLatencyMs: 8.3, rebuildMbps: 80, readPct: 70, groupSize: 4 },
  },
  {
    key: 'hdd10-r50',
    label: '10 盘 4TB HDD RAID50',
    patch: { level: 'RAID50', disks: 10, capGb: 4000, diskIops: 90, diskSeqMbps: 180, diskLatencyMs: 8.3, rebuildMbps: 80, readPct: 70, groupSize: 5 },
  },
  {
    key: 'sas12-r10',
    label: '12 盘 1.2TB SAS RAID10',
    patch: { level: 'RAID10', disks: 12, capGb: 1200, diskIops: 140, diskSeqMbps: 220, diskLatencyMs: 5.5, rebuildMbps: 150, readPct: 70, groupSize: 4 },
  },
  {
    key: 'ssd6-r5',
    label: '6 盘 1.92TB SATA SSD RAID5',
    patch: { level: 'RAID5', disks: 6, capGb: 1920, diskIops: 20000, diskSeqMbps: 550, diskLatencyMs: 0.25, rebuildMbps: 500, readPct: 70, groupSize: 4 },
  },
  {
    key: 'nvme8-r10',
    label: '8 盘 3.84TB NVMe RAID10',
    patch: { level: 'RAID10', disks: 8, capGb: 3840, diskIops: 200000, diskSeqMbps: 6500, diskLatencyMs: 0.08, rebuildMbps: 2000, readPct: 70, groupSize: 4 },
  },
];

export const DEFAULT_IOPS_INPUT: IopsInput = {
  level: 'RAID5',
  disks: 4,
  capGb: 4000,
  diskIops: 90,
  diskSeqMbps: 180,
  diskLatencyMs: 8.3,
  rebuildMbps: 80,
  readPct: 70,
  groupSize: 4,
};

/** 校验输入, 返回错误文案列表 */
export function validateIops(inp: IopsInput): string[] {
  const errors: string[] = [];
  if (!RAID_META[inp.level]) errors.push('RAID 级别不正确');
  const meta = RAID_META[inp.level];
  if (!(inp.disks > 0)) errors.push('阵列磁盘数必须大于 0');
  else {
    if (meta && inp.disks < meta.minDisks) errors.push(`${inp.level} 至少需要 ${meta.minDisks} 块磁盘`);
    if (inp.level === 'RAID10' && inp.disks % 2 !== 0) errors.push('RAID10 要求偶数块磁盘');
    if (meta?.groupMin) {
      if (inp.groupSize < meta.groupMin) errors.push(`${inp.level} 每组至少需要 ${meta.groupMin} 块磁盘`);
      if (inp.groupSize > inp.disks) errors.push('每组磁盘数不能大于阵列磁盘数');
    }
  }
  if (!(inp.capGb > 0)) errors.push('单盘容量必须大于 0');
  if (!(inp.diskIops > 0)) errors.push('单盘随机 IOPS 必须大于 0');
  if (!(inp.diskSeqMbps > 0)) errors.push('单盘顺序带宽必须大于 0');
  if (!(inp.diskLatencyMs > 0)) errors.push('单盘平均延迟必须大于 0');
  if (!(inp.rebuildMbps > 0)) errors.push('重建速度必须大于 0');
  if (inp.readPct < 0 || inp.readPct > 100) errors.push('读写比例需在 0-100% 之间');
  if (inp.readPct > 100) errors.push('读比例不能大于 100%');
  return errors;
}

/** 计算阵列结构 (数据盘 / 校验盘 / 热备与并行度) */
export function calcLayout(level: RaidLevel, disks: number, capGb: number, groupSize: number): ArrayLayout {
  const n = Math.max(0, Math.floor(disks));
  const g = Math.max(1, Math.floor(groupSize));
  const meta = RAID_META[level];
  let groups = 1;
  let dataDisks = 0;
  let parityDisks = 0;
  let spareDisks = 0;
  let readParallel = 0;
  let writeParallel = 0;

  switch (level) {
    case 'RAID0':
      dataDisks = n; parityDisks = 0; readParallel = n; writeParallel = n;
      break;
    case 'RAID1':
      groups = Math.floor(n / 2);
      dataDisks = groups; parityDisks = groups; spareDisks = n - groups * 2;
      readParallel = n; writeParallel = groups;
      break;
    case 'RAID5':
      dataDisks = Math.max(0, n - 1); parityDisks = 1;
      readParallel = dataDisks; writeParallel = dataDisks;
      break;
    case 'RAID6':
      dataDisks = Math.max(0, n - 2); parityDisks = 2;
      readParallel = dataDisks; writeParallel = dataDisks;
      break;
    case 'RAID10':
      groups = Math.floor(n / 2);
      dataDisks = groups; parityDisks = groups; spareDisks = n - groups * 2;
      readParallel = n; writeParallel = groups;
      break;
    case 'RAID50':
      groups = Math.floor(n / g);
      dataDisks = groups * Math.max(0, g - 1);
      parityDisks = groups;
      spareDisks = n - groups * g;
      readParallel = dataDisks; writeParallel = dataDisks;
      break;
    case 'RAID60':
      groups = Math.floor(n / g);
      dataDisks = groups * Math.max(0, g - 2);
      parityDisks = groups * 2;
      spareDisks = n - groups * g;
      readParallel = dataDisks; writeParallel = dataDisks;
      break;
  }
  return {
    groups: level === 'RAID0' || level === 'RAID5' || level === 'RAID6' ? 1 : groups,
    dataDisks,
    parityDisks,
    spareDisks,
    readParallel,
    writeParallel,
    writePenalty: meta ? meta.writePenalty : 1,
    usableGb: dataDisks * Math.max(0, capGb),
  };
}

const harmonic = (pctA: number, a: number, pctB: number, b: number): number => {
  const wA = pctA / 100;
  const wB = pctB / 100;
  if (wA > 0 && a <= 0) return 0;
  if (wB > 0 && b <= 0) return 0;
  if (wA > 0 && wB <= 0) return a;
  if (wB > 0 && wA <= 0) return b;
  return 1 / (wA / a + wB / b);
};

/** 计算性能指标 */
export function calcIops(inp: IopsInput): IopsResult {
  const layout = calcLayout(inp.level, inp.disks, inp.capGb, inp.groupSize);
  const maxReadIops = inp.diskIops * layout.readParallel;
  const maxWriteIops = inp.diskIops * layout.writeParallel / layout.writePenalty;
  const seqReadMbps = inp.diskSeqMbps * layout.readParallel;
  const seqWriteMbps = inp.diskSeqMbps * layout.writeParallel;
  const readPct = Math.min(100, Math.max(0, inp.readPct));
  const writePct = 100 - readPct;
  const mixedIops = harmonic(readPct, maxReadIops, writePct, maxWriteIops);
  const mixedSeqMbps = harmonic(readPct, seqReadMbps, writePct, seqWriteMbps);
  const random4kMbps = mixedIops * 4 / 1024;

  const penalty = layout.writePenalty;
  const writeLatencyFactor = penalty === 1 ? 1 : Math.max(1, Math.log2(penalty));
  const writeLatencyMs = inp.diskLatencyMs * writeLatencyFactor;
  const effectiveRebuild = Math.min(inp.rebuildMbps, inp.diskSeqMbps);
  const rebuildHours = effectiveRebuild > 0
    ? (inp.capGb * 1000) / effectiveRebuild / 3600
    : 0;

  return {
    layout,
    maxReadIops,
    maxWriteIops,
    seqReadMbps,
    seqWriteMbps,
    mixedSeqMbps,
    mixedIops,
    random4kMbps,
    readLatencyMs: inp.diskLatencyMs,
    writeLatencyMs,
    rebuildHours,
    writePct,
  };
}

export function formatNumber(v: number, digits = 0): string {
  if (!Number.isFinite(v)) return '—';
  return v.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function formatIops(v: number): string {
  if (!Number.isFinite(v)) return '—';
  if (v >= 1000) return `${(v / 1000).toFixed(1)}K`;
  return v.toFixed(1).replace(/\.0$/, '');
}

export function formatLatency(ms: number): string {
  if (!Number.isFinite(ms)) return '—';
  if (ms < 1) return `${Math.round(ms * 1000)} μs`;
  return `${ms.toFixed(1)} ms`;
}

export function formatHours(h: number): string {
  if (!Number.isFinite(h)) return '—';
  if (h >= 1) return `${h.toFixed(1)} 小时`;
  return `${Math.round(h * 60)} 分钟`;
}

export function formatCapGb(gb: number): string {
  if (!Number.isFinite(gb)) return '—';
  return gb >= 1000 ? `${(gb / 1000).toFixed(2)} TB` : `${gb.toFixed(0)} GB`;
}
