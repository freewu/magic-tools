// 码率体积计算 纯逻辑层
//
// 正算 (按码率估体积):
//   体积 (GB) = (视频码率 Mbps + 音频码率 kbps ÷ 1000) ÷ 8 × 时长 (秒) × (1 + 封装开销%)
//   单位采用十进制口径 (1 GB = 10^9 字节), 与网盘 / 系统显示 (GiB) 的换算另给一份参考值。
// 反算 (按目标体积推码率):
//   总码率 (Mbps) = 目标体积 (GB) × 1000 ÷ 时长 (秒) × 8 ÷ (1 + 封装开销%)
//   可用视频码率  = 总码率 - 音频码率 (Mbps)

/** 每分钟秒数 */
export const SECONDS_PER_MINUTE = 60;
/** 十进制换算: 1 GB = 1000 MB */
export const MB_PER_GB = 1000;
/** 1 GB (10^9 字节) 折合 GiB (2^30 字节) */
export const GIB_PER_GB = 1e9 / 2 ** 30;

/** 正算输入参数 */
export interface SizeInput {
  /** 时长 (分钟, > 0) */
  minutes: number;
  /** 视频码率 (Mbps, ≥ 0) */
  videoMbps: number;
  /** 音频码率 (kbps, ≥ 0) */
  audioKbps: number;
  /** 封装开销百分比 (0~100) */
  overheadPct: number;
}

/** 正算结果 */
export interface SizeResult {
  /** 文件体积 (GB, 十进制) */
  gb: number;
  /** 折合 GiB (操作系统显示口径) */
  gib: number;
  /** 每小时体积 (GB) */
  gbPerHour: number;
  /** 每分钟体积 (GB) */
  gbPerMinute: number;
  /** 总码率 (Mbps, 视频 + 音频) */
  totalMbps: number;
}

/** 输入参数是否落在合法区间 */
const validParams = (minutes: number, videoMbps: number, audioKbps: number, overheadPct: number): boolean => {
  if (!Number.isFinite(minutes) || minutes <= 0) return false;
  if (!Number.isFinite(videoMbps) || videoMbps < 0) return false;
  if (!Number.isFinite(audioKbps) || audioKbps < 0) return false;
  if (!Number.isFinite(overheadPct) || overheadPct < 0 || overheadPct > 100) return false;
  return videoMbps + audioKbps > 0;
}

/**
 * 按码率估算文件体积
 * @returns 结果; 参数非法返回 null
 */
export function calcSize(input: SizeInput): SizeResult | null {
  const { minutes, videoMbps, audioKbps, overheadPct } = input;
  if (!validParams(minutes, videoMbps, audioKbps, overheadPct)) return null;

  const totalMbps = videoMbps + audioKbps / 1000;
  const seconds = minutes * SECONDS_PER_MINUTE;
  // Mbps ÷ 8 = MB/s; × 秒 = MB; ÷ 1000 = GB
  const gb = totalMbps / 8 * seconds * (1 + overheadPct / 100) / MB_PER_GB;
  const gbPerHour = totalMbps / 8 * 3600 * (1 + overheadPct / 100) / MB_PER_GB;
  const gbPerMinute = totalMbps / 8 * SECONDS_PER_MINUTE * (1 + overheadPct / 100) / MB_PER_GB;

  if (![ gb, gbPerHour, gbPerMinute ].every((n) => Number.isFinite(n) && n > 0)) return null;

  return {
    gb,
    gib: gb * GIB_PER_GB,
    gbPerHour,
    gbPerMinute,
    totalMbps,
  };
}

/** 反算输入参数 */
export interface TargetInput {
  /** 目标体积 (GB, 十进制) */
  targetGb: number;
  /** 时长 (分钟, > 0) */
  minutes: number;
  /** 音频码率 (kbps, ≥ 0) */
  audioKbps: number;
  /** 封装开销百分比 (0~100) */
  overheadPct: number;
}

/** 反算结果 */
export interface BitrateResult {
  /** 可用视频码率 (Mbps) */
  videoMbps: number;
  /** 总码率 (Mbps, 视频 + 音频) */
  totalMbps: number;
  /** 折算每小时体积 (GB) */
  gbPerHour: number;
}

/**
 * 按目标体积反推可用视频码率
 * @returns 结果; 参数非法或目标体积装不下音频与封装时返回 null
 */
export function calcBitrate(input: TargetInput): BitrateResult | null {
  const { targetGb, minutes, audioKbps, overheadPct } = input;
  if (!Number.isFinite(targetGb) || targetGb <= 0) return null;
  if (!Number.isFinite(minutes) || minutes <= 0) return null;
  if (!Number.isFinite(audioKbps) || audioKbps < 0) return null;
  if (!Number.isFinite(overheadPct) || overheadPct < 0 || overheadPct > 100) return null;

  const seconds = minutes * SECONDS_PER_MINUTE;
  // 目标体积 (GB) × 1000 = MB; ÷ 秒 = MB/s; × 8 = Mbps; ÷ (1 + 开销) = 总码率
  const totalMbps = targetGb * MB_PER_GB / seconds * 8 / (1 + overheadPct / 100);
  const videoMbps = totalMbps - audioKbps / 1000;
  if (!Number.isFinite(videoMbps) || videoMbps <= 0) return null;

  return {
    videoMbps,
    totalMbps,
    gbPerHour: totalMbps / 8 * 3600 / MB_PER_GB,
  };
}

/** 常用档位 (label 为简中原样 i18n key) */
export interface BitratePreset {
  /** 档位标识 */
  key: string;
  /** 档位名称 (简中, 渲染时经 bt() 翻译) */
  label: string;
  /** 视频码率 (Mbps) */
  videoMbps: number;
  /** 音频码率 (kbps) */
  audioKbps: number;
}

/** 常见片源档位近似值 (实际片源差别很大, 准确值看片源自带码率) */
export const BITRATE_PRESETS: Array<BitratePreset> = [
  { key: '1080p-h264', label: '1080p H.264', videoMbps: 8, audioKbps: 192 },
  { key: '1080p-h265', label: '1080p H.265', videoMbps: 4, audioKbps: 192 },
  { key: '4k-h265', label: '4K H.265', videoMbps: 15, audioKbps: 640 },
  { key: '4k-high', label: '4K 高码率', videoMbps: 50, audioKbps: 1500 },
  { key: 'uhd-bd', label: 'UHD 原盘', videoMbps: 80, audioKbps: 5000 },
];

/** 去掉小数末尾多余的 0 (43.20 → 43.2, 24.00 → 24) */
const trimNum = (n: number, digits: number): string => String(Number(n.toFixed(digits)));

/** 体积显示: ≥ 1000 GB 折算为 TB (十进制), 不足 1 GB 显示 MB */
export const formatCapacity = (gb: number): string => {
  if (!Number.isFinite(gb) || gb <= 0) return '0 GB';
  if (gb >= MB_PER_GB) return `${trimNum(gb / MB_PER_GB, 2)} TB`;
  if (gb >= 1) return `${trimNum(gb, 2)} GB`;
  return `${trimNum(gb * MB_PER_GB, 1)} MB`;
};

/** 码率显示: 去掉多余小数 (15.64 → 15.64, 8.192 → 8.192) */
export const formatMbps = (mbps: number): string => {
  if (!Number.isFinite(mbps) || mbps <= 0) return '0 Mbps';
  return `${trimNum(mbps, 3)} Mbps`;
};
