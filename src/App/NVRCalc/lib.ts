// NVR 存储计算 纯逻辑层
//
// 监控录像容量估算 (码率口径, 与 NVR/DVR 厂商计算器一致):
//   每小时每路容量 (GB) = 码率 (Mbps) ÷ 8 × 3600 ÷ 1000
//   总容量 (GB)        = 每小时每路 × 每天小时数 × 保存天数 × 摄像头数量
// 单位采用硬盘厂商通用的十进制换算 (1 TB = 1000 GB), 与标称容量口径一致。

/** 一个计算任务的全部输入参数 */
export interface NvrInput {
  /** 摄像头数量 (路) */
  cameras: number;
  /** 每路码率 (Mbps) */
  bitrateMbps: number;
  /** 每天录像小时数 (0 < h ≤ 24) */
  hoursPerDay: number;
  /** 录像保存天数 */
  days: number;
  /** 冗余预留百分比 (文件系统 / 索引 / RAID 开销, 0~100) */
  overheadPct: number;
}

export interface NvrResult {
  /** 单路每小时容量 (GB) */
  gbPerCamPerHour: number;
  /** 单路每天容量 (GB) */
  gbPerCamPerDay: number;
  /** 全部摄像头每天容量 (GB) */
  gbPerDayTotal: number;
  /** 不含冗余的总容量 (GB) */
  gbRaw: number;
  /** 含冗余的总容量 (GB) */
  gbTotal: number;
  /** 含冗余的总容量 (TB, 十进制) */
  tbTotal: number;
}

/** 每秒秒数 */
export const SECONDS_PER_HOUR = 3600;
/** 十进制换算: 1 TB = 1000 GB (硬盘厂商口径) */
export const GB_PER_TB = 1000;

/**
 * 估算所需存储容量
 * @returns 结果; 参数非法返回 null
 */
export function calcNvr(input: NvrInput): NvrResult | null {
  const { cameras, bitrateMbps, hoursPerDay, days, overheadPct } = input;
  if (!Number.isFinite(cameras) || cameras <= 0) return null;
  if (!Number.isFinite(bitrateMbps) || bitrateMbps <= 0) return null;
  if (!Number.isFinite(hoursPerDay) || hoursPerDay <= 0 || hoursPerDay > 24) return null;
  if (!Number.isFinite(days) || days <= 0) return null;
  if (!Number.isFinite(overheadPct) || overheadPct < 0 || overheadPct > 100) return null;

  // 码率 (Mbps) ÷ 8 = MB/s; × 3600 = 每小时 MB; ÷ 1000 = 每小时 GB
  const gbPerCamPerHour = bitrateMbps / 8 * SECONDS_PER_HOUR / 1000;
  const gbPerCamPerDay = gbPerCamPerHour * hoursPerDay;
  const gbPerDayTotal = gbPerCamPerDay * cameras;
  const gbRaw = gbPerDayTotal * days;
  const gbTotal = gbRaw * (1 + overheadPct / 100);

  if (![ gbPerCamPerHour, gbRaw, gbTotal ].every((n) => Number.isFinite(n) && n > 0)) return null;

  return {
    gbPerCamPerHour,
    gbPerCamPerDay,
    gbPerDayTotal,
    gbRaw,
    gbTotal,
    tbTotal: gbTotal / GB_PER_TB,
  };
}

/** 可选硬盘容量 (TB, 十进制标称值) */
export const DISK_SIZES_TB: Array<number> = [1, 2, 3, 4, 6, 8, 10, 12, 14, 16, 18, 20];

/**
 * 需要的硬盘数量 (向上取整)
 * @param gbNeeded 需要的容量 (GB)
 * @param diskTb   单块硬盘标称容量 (TB)
 */
export const diskCount = (gbNeeded: number, diskTb: number): number => {
  if (!Number.isFinite(gbNeeded) || gbNeeded <= 0) return 0;
  const perDisk = diskTb * GB_PER_TB;
  if (!Number.isFinite(perDisk) || perDisk <= 0) return 0;
  return Math.ceil(gbNeeded / perDisk);
};

/** 千分位整数 (确定性实现, 不依赖运行时 locale) */
export const formatInt = (n: number): string => {
  if (!Number.isFinite(n)) return '0';
  const neg = n < 0;
  const s = Math.abs(Math.round(n)).toString();
  const grouped = s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return neg ? `-${grouped}` : grouped;
};

/** 去掉小数末尾多余的 0 (43.20 → 43.2, 24.00 → 24) */
const trimNum = (n: number, digits: number): string => String(Number(n.toFixed(digits)));

/** 容量显示: ≥ 1000 GB 时换算成 TB (十进制), 小数末尾不带多余 0 */
export const formatCapacity = (gb: number): string => {
  if (!Number.isFinite(gb) || gb <= 0) return '0 GB';
  if (gb >= GB_PER_TB) return `${trimNum(gb / GB_PER_TB, 2)} TB`;
  if (gb >= 100) return `${trimNum(gb, 1)} GB`;
  return `${trimNum(gb, 2)} GB`;
};

/** 码率参考表行: 分辨率 + 像素数 + H.264 / H.265 典型码率 (Mbps) */
export interface BitrateRow {
  /** 分辨率 (无需翻译) */
  name: string;
  /** 像素 (无需翻译) */
  pixels: string;
  /** H.264 典型码率 (Mbps) */
  h264: number;
  /** H.265 典型码率 (Mbps) */
  h265: number;
}

/** 常见分辨率的典型码率 (厂商/工程经验值, 实际以摄像机设置为准) */
export const BITRATE_REFERENCE: Array<BitrateRow> = [
  { name: '720P', pixels: '1 MP', h264: 2, h265: 1 },
  { name: '1080P', pixels: '2 MP', h264: 4, h265: 2 },
  { name: '3MP', pixels: '3 MP', h264: 6, h265: 3 },
  { name: '4MP', pixels: '4 MP', h264: 8, h265: 4 },
  { name: '5MP', pixels: '5 MP', h264: 10, h265: 5 },
  { name: '4K (8MP)', pixels: '8 MP', h264: 16, h265: 8 },
];

/** 一组快速示例参数 (label 为简中原样 key, 渲染时经 u() 翻译) */
export interface NvrPreset extends NvrInput {
  label: string;
}

export const NVR_PRESETS: Array<NvrPreset> = [
  { label: '4 路 1080P 全天录像', cameras: 4, bitrateMbps: 4, hoursPerDay: 24, days: 30, overheadPct: 10 },
  { label: '8 路 4MP 全天录像', cameras: 8, bitrateMbps: 6, hoursPerDay: 24, days: 30, overheadPct: 10 },
  { label: '16 路移动侦测', cameras: 16, bitrateMbps: 4, hoursPerDay: 6, days: 30, overheadPct: 10 },
  { label: '4 路 4K 一周存储', cameras: 4, bitrateMbps: 12, hoursPerDay: 24, days: 7, overheadPct: 10 },
];
