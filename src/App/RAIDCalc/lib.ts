// RAID 容量计算 纯逻辑层
//
// 输入: RAID 级别 + 磁盘数量 + 单盘容量 (+ 热备盘数 / RAID50-60 每组盘数)
// 输出: 可用容量、裸容量、冗余开销、校验盘数、数据盘数、容量利用率、容错能力
//
// 容量统一按「厂商标称的十进制 GB」内部计算 (1 TB = 1000 GB);
// 需要展示系统内容量时再折算成 TiB (1 TiB = 1024 GiB, 1 GB ≈ 0.000909 TiB)。

export type RaidLevel = 'RAID0' | 'RAID1' | 'RAID5' | 'RAID6' | 'RAID10' | 'RAID50' | 'RAID60' | 'JBOD';

export const RAID_LEVELS: Array<RaidLevel> = [ 'RAID0', 'RAID1', 'RAID5', 'RAID6', 'RAID10', 'RAID50', 'RAID60', 'JBOD' ];

/** 级别元信息 (formula / scenario 为简中原样 key, 渲染时经 u() 翻译) */
export interface RaidLevelInfo {
  level: RaidLevel;
  /** 最少磁盘数 (参与阵列的磁盘, 不含热备) */
  minDisks: number;
  /** 是否要求偶数盘 (RAID10) */
  evenOnly?: boolean;
  /** RAID50/60 每组最少盘数 */
  groupMin?: number;
  formula: string;
  tolerance: string;
  scenario: string;
}

export const RAID_LEVEL_INFO: Record<RaidLevel, RaidLevelInfo> = {
  RAID0: {
    level: 'RAID0',
    minDisks: 2,
    formula: 'n × 单盘容量',
    tolerance: '无冗余, 任意一块盘故障即全部数据丢失',
    scenario: '临时数据、缓存、可重建的中间结果',
  },
  RAID1: {
    level: 'RAID1',
    minDisks: 2,
    formula: '⌊n ÷ 2⌋ × 单盘容量',
    tolerance: '每个镜像组可坏 1 块',
    scenario: '系统盘、小容量高可靠场景',
  },
  RAID5: {
    level: 'RAID5',
    minDisks: 3,
    formula: '(n − 1) × 单盘容量',
    tolerance: '可坏 1 块',
    scenario: '读多写少的文件服务、备份存储',
  },
  RAID6: {
    level: 'RAID6',
    minDisks: 4,
    formula: '(n − 2) × 单盘容量',
    tolerance: '可坏 2 块',
    scenario: '大容量盘、重建窗口长的归档存储',
  },
  RAID10: {
    level: 'RAID10',
    minDisks: 4,
    evenOnly: true,
    formula: '(n ÷ 2) × 单盘容量',
    tolerance: '每个镜像组可坏 1 块',
    scenario: '数据库、虚拟化等对 IO 与可靠性要求高的场景',
  },
  RAID50: {
    level: 'RAID50',
    minDisks: 6,
    groupMin: 3,
    formula: '组数 × (每组盘数 − 1) × 单盘容量',
    tolerance: '每组可坏 1 块',
    scenario: '容量与性能兼顾的中大型阵列',
  },
  RAID60: {
    level: 'RAID60',
    minDisks: 8,
    groupMin: 4,
    formula: '组数 × (每组盘数 − 2) × 单盘容量',
    tolerance: '每组可坏 2 块',
    scenario: '大容量、高可靠要求的分层存储',
  },
  JBOD: {
    level: 'JBOD',
    minDisks: 1,
    formula: 'n × 单盘容量',
    tolerance: '无冗余, 单盘故障仅影响该盘数据',
    scenario: '单盘直通或简单容量叠加, 无冗余',
  },
};

/** 单盘容量单位 */
export type CapUnit = 'TB' | 'GB';

export const CAP_UNITS: Array<CapUnit> = [ 'TB', 'GB' ];

/** 1 TB (十进制) = 1000 GB */
export const GB_PER_TB = 1000;
/** GB (10^9 字节) 折算成 TiB (2^40 字节) 的系数 */
export const GB_TO_TIB = 1e9 / Math.pow(1024, 4);

export interface RaidInput {
  level: RaidLevel;
  /** 磁盘总数 (含热备) */
  disks: number;
  /** 单盘容量 (GB) */
  capGb: number;
  /** 热备盘数 */
  spare: number;
  /** RAID50 / RAID60 每组盘数 (其他级别忽略) */
  groupSize: number;
}

export interface RaidResult {
  level: RaidLevel;
  /** 参与阵列的磁盘数 (已扣除热备) */
  arrayDisks: number;
  spare: number;
  /** RAID50/60 每组盘数 */
  groupSize: number;
  /** RAID50/60 完整分组数 */
  groups: number;
  /** 实际加入阵列的磁盘数 (RAID50/60 不足一组的不计入) */
  usedDisks: number;
  /** 未能加入阵列的磁盘数 (可作为热备) */
  leftoverDisks: number;
  /** 数据盘数 */
  dataDisks: number;
  /** 校验 / 镜像盘数 */
  parityDisks: number;
  /** 单盘容量 (GB) */
  capGb: number;
  /** 裸容量 (GB, 含热备) */
  rawGb: number;
  /** 可用容量 (GB) */
  usableGb: number;
  /** 冗余 + 热备占用 (GB) */
  overheadGb: number;
  /** 可用容量折算系统内显示 (TiB) */
  usableTiB: number;
  /** 容量利用率 (%) */
  utilizationPct: number;
  /** 容错: 可坏磁盘数 (最坏情况下仍可读) */
  tolerance: number;
}

export type RaidOutcome =
  | { ok: true; result: RaidResult }
  | { ok: false; error: string; vars?: Record<string, string | number> };

/** RAID50/60 的默认每组盘数 (取能组成 2 组且不小于组内最少盘数的最大值) */
export const autoGroupSize = (level: RaidLevel, disks: number): number => {
  const info = RAID_LEVEL_INFO[level];
  if (!info.groupMin) return 0;
  return Math.max(info.groupMin, Math.floor(disks / 2));
};

/**
 * 计算 RAID 容量
 * @returns 成功给出 result; 失败给出简中原样的 error (供 u() 翻译)
 */
export function calcRaid(input: RaidInput): RaidOutcome {
  const { level, disks, capGb, spare, groupSize } = input;
  const info = RAID_LEVEL_INFO[level];
  if (!info) return { ok: false, error: '未知的 RAID 级别' };
  if (!Number.isFinite(disks) || disks <= 0) return { ok: false, error: '磁盘数量必须大于 0' };
  if (!Number.isFinite(capGb) || capGb <= 0) return { ok: false, error: '单盘容量必须大于 0' };
  if (!Number.isFinite(spare) || spare < 0) return { ok: false, error: '热备盘数量不能为负数' };
  if (spare >= disks) return { ok: false, error: '热备盘数量必须小于磁盘总数' };

  const arrayDisks = Math.floor(disks) - Math.floor(spare);
  if (arrayDisks < info.minDisks) {
    return { ok: false, error: '当前级别至少需要 {n} 块盘 (不含热备)', vars: { n: info.minDisks } };
  }
  if (info.evenOnly && arrayDisks % 2 !== 0) return { ok: false, error: 'RAID10 需要偶数块盘' };

  let usedDisks = arrayDisks;
  let groups = 0;
  let groupSizeUsed = 0;
  if (info.groupMin) {
    groupSizeUsed = Math.floor(groupSize);
    if (!Number.isFinite(groupSizeUsed) || groupSizeUsed < info.groupMin) {
      return { ok: false, error: '{level} 每组盘数至少为 {n}', vars: { level, n: info.groupMin } };
    }
    if (groupSizeUsed > arrayDisks) return { ok: false, error: '每组盘数不能大于阵列磁盘数' };
    groups = Math.floor(arrayDisks / groupSizeUsed);
    if (groups < 2) return { ok: false, error: '{level} 至少需要 2 个完整分组', vars: { level } };
    usedDisks = groups * groupSizeUsed;
  }
  const leftoverDisks = arrayDisks - usedDisks;

  let dataDisks = 0;
  let parityDisks = 0;
  switch (level) {
    case 'RAID0':
    case 'JBOD':
      dataDisks = usedDisks;
      break;
    case 'RAID1':
      dataDisks = Math.floor(usedDisks / 2);
      parityDisks = usedDisks - dataDisks;
      break;
    case 'RAID5':
      dataDisks = usedDisks - 1;
      parityDisks = 1;
      break;
    case 'RAID6':
      dataDisks = usedDisks - 2;
      parityDisks = 2;
      break;
    case 'RAID10':
      dataDisks = usedDisks / 2;
      parityDisks = usedDisks / 2;
      break;
    case 'RAID50':
      dataDisks = groups * (groupSizeUsed - 1);
      parityDisks = groups;
      break;
    case 'RAID60':
      dataDisks = groups * (groupSizeUsed - 2);
      parityDisks = groups * 2;
      break;
  }
  if (dataDisks <= 0) return { ok: false, error: '当前参数下没有可用数据盘' };

  const rawGb = Math.floor(disks) * capGb;
  const usableGb = dataDisks * capGb;
  const overheadGb = rawGb - usableGb;

  // 容错: 最坏情况下仍能保证整阵列可读的磁盘坏盘数
  let tolerance = 0;
  switch (level) {
    case 'RAID0':
    case 'JBOD':
      tolerance = 0;
      break;
    case 'RAID1':
    case 'RAID10':
      tolerance = dataDisks; // 每个镜像组各坏 1 块
      break;
    case 'RAID5':
      tolerance = 1;
      break;
    case 'RAID6':
      tolerance = 2;
      break;
    case 'RAID50':
      tolerance = groups;
      break;
    case 'RAID60':
      tolerance = groups * 2;
      break;
  }

  return {
    ok: true,
    result: {
      level,
      arrayDisks,
      spare: Math.floor(spare),
      groupSize: groupSizeUsed,
      groups,
      usedDisks,
      leftoverDisks,
      dataDisks,
      parityDisks,
      capGb,
      rawGb,
      usableGb,
      overheadGb,
      usableTiB: usableGb * GB_TO_TIB,
      utilizationPct: rawGb > 0 ? usableGb / rawGb * 100 : 0,
      tolerance,
    },
  };
}

/** 千分位整数 (确定性实现, 不依赖运行时 locale) */
export const formatInt = (n: number): string => {
  if (!Number.isFinite(n)) return '0';
  const neg = n < 0;
  const s = Math.abs(Math.round(n)).toString();
  const grouped = s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return neg ? `-${grouped}` : grouped;
};

/** 去掉小数末尾多余的 0 */
const trimNum = (n: number, digits: number): string => String(Number(n.toFixed(digits)));

/** 容量显示: ≥ 1000 GB 折算为 TB (十进制) */
export const formatCapacity = (gb: number): string => {
  if (!Number.isFinite(gb) || gb <= 0) return '0 GB';
  if (gb >= GB_PER_TB) return `${trimNum(gb / GB_PER_TB, 2)} TB`;
  if (gb >= 100) return `${trimNum(gb, 1)} GB`;
  return `${trimNum(gb, 2)} GB`;
};

/** 百分比显示 (最多一位小数) */
export const formatPercent = (pct: number): string => `${trimNum(pct, 1)}%`;

/** 一组快速示例参数 (label 为简中原样 key, 渲染时经 u() 翻译) */
export interface RaidPreset extends RaidInput {
  label: string;
}

export const RAID_PRESETS: Array<RaidPreset> = [
  { label: '4 盘 4TB RAID5', level: 'RAID5', disks: 4, capGb: 4000, spare: 0, groupSize: 4 },
  { label: '8 盘 8TB RAID6', level: 'RAID6', disks: 8, capGb: 8000, spare: 0, groupSize: 4 },
  { label: '12 盘 1.2TB RAID10', level: 'RAID10', disks: 12, capGb: 1200, spare: 0, groupSize: 4 },
  { label: '24 盘 16TB RAID60', level: 'RAID60', disks: 24, capGb: 16000, spare: 2, groupSize: 6 },
];
