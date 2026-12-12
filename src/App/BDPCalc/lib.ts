// 带宽时延积 (BDP) 计算 纯逻辑层
//
// BDP (Bandwidth-Delay Product) = 带宽 × 往返时延 (RTT), 即链路上
// 「已经发出、但确认还没回来」的数据量 (字节)。它是 TCP 窗口调优的核心指标:
// 接收窗口小于 BDP 时, 单连接吞吐会被限制在 窗口 / RTT, 与链路带宽无关。

/** 带宽单位 (SI 十进制: 1 Kbit/s = 1000 bit/s, 与运营商口径一致) */
export type BandwidthUnit = 'bit/s' | 'Kbit/s' | 'Mbit/s' | 'Gbit/s';

export const BANDWIDTH_UNITS: Array<BandwidthUnit> = ['bit/s', 'Kbit/s', 'Mbit/s', 'Gbit/s'];

/** 各单位换算到 bit/s 的倍数 */
export const UNIT_FACTOR: Record<BandwidthUnit, number> = {
  'bit/s': 1,
  'Kbit/s': 1e3,
  'Mbit/s': 1e6,
  'Gbit/s': 1e9,
};

/** TCP 窗口字段上限 (16 位, 未启用窗口缩放时) */
export const TCP_WINDOW_MAX = 65535;
/** 窗口缩放系数上限 (RFC 7323, 2^14) */
export const WINDOW_SCALE_MAX = 14;
/** 常用 MSS (MTU 1500 - IP 头 20 - TCP 头 20) */
export const MSS_BYTES = 1460;

export interface BdpResult {
  /** 带宽 (bit/s) */
  bandwidthBps: number;
  /** 往返时延 (ms) */
  rttMs: number;
  /** BDP (bit) */
  bdpBits: number;
  /** BDP (byte, 可能带小数) */
  bdpBytes: number;
  /** 按 MSS 折算的在途数据包数 (向上取整) */
  inFlightPackets: number;
  /** 建议 TCP 窗口 (2 × BDP, 字节, 四舍五入) */
  recommendWindowBytes: number;
  /** 是否需要窗口缩放 (BDP 超过 16 位窗口上限) */
  needWindowScale: boolean;
  /** 建议窗口缩放系数 (0~14; 无需缩放为 0) */
  windowScale: number;
}

/**
 * 计算 BDP
 * @param bandwidth 带宽数值 (> 0)
 * @param unit      带宽单位
 * @param rttMs     往返时延 (ms, > 0)
 * @returns 结果; 参数非法返回 null
 */
export function calcBdp(bandwidth: number, unit: BandwidthUnit, rttMs: number): BdpResult | null {
  const factor = UNIT_FACTOR[unit];
  if (!factor) return null;
  if (!Number.isFinite(bandwidth) || bandwidth <= 0) return null;
  if (!Number.isFinite(rttMs) || rttMs <= 0) return null;

  const bandwidthBps = bandwidth * factor;
  if (!Number.isFinite(bandwidthBps) || bandwidthBps <= 0) return null;

  // BDP (byte) = 带宽 (bit/s) × RTT (ms) ÷ 1000 ÷ 8
  const bdpBits = bandwidthBps * rttMs / 1000;
  const bdpBytes = bdpBits / 8;
  if (!Number.isFinite(bdpBits) || !Number.isFinite(bdpBytes)) return null;

  const needWindowScale = bdpBytes > TCP_WINDOW_MAX;
  const windowScale = needWindowScale
    ? Math.min(WINDOW_SCALE_MAX, Math.ceil(Math.log2(bdpBytes / TCP_WINDOW_MAX)))
    : 0;

  return {
    bandwidthBps,
    rttMs,
    bdpBits,
    bdpBytes,
    inFlightPackets: Math.max(1, Math.ceil(bdpBytes / MSS_BYTES)),
    recommendWindowBytes: Math.round(bdpBytes * 2),
    needWindowScale,
    windowScale,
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

/** 主数值显示: 整数走千分位, 小于 10 的非整数保留两位小数 (避免极小值被四舍五入成 0) */
export const formatValue = (n: number): string => {
  if (!Number.isFinite(n)) return '0';
  if (Math.abs(n) < 10 && !Number.isInteger(n)) return n.toFixed(2);
  return formatInt(n);
};

const BIT_UNITS = ['bit', 'Kbit', 'Mbit', 'Gbit', 'Tbit'];
const BYTE_UNITS = ['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB'];

/** 比特数格式化 (SI 十进制: 1000 进制) */
export const formatBits = (n: number): string => {
  if (!Number.isFinite(n) || n <= 0) return '0 bit';
  let v = n;
  let i = 0;
  while (v >= 1000 && i < BIT_UNITS.length - 1) {
    v /= 1000;
    i += 1;
  }
  return i === 0 ? `${formatValue(v)} ${BIT_UNITS[i]}` : `${v.toFixed(2)} ${BIT_UNITS[i]}`;
};

/** 字节数格式化 (IEC 二进制: 1024 进制) */
export const formatBytesIec = (n: number): string => {
  if (!Number.isFinite(n) || n <= 0) return '0 B';
  let v = n;
  let i = 0;
  while (v >= 1024 && i < BYTE_UNITS.length - 1) {
    v /= 1024;
    i += 1;
  }
  return i === 0 ? `${formatValue(v)} ${BYTE_UNITS[i]}` : `${v.toFixed(2)} ${BYTE_UNITS[i]}`;
};

/** 带宽 (bit/s) 显示: 自动选单位 */
export const formatBandwidth = (bps: number): string => `${formatBits(bps)}/s`;

/** 快速示例 (label 为简中原样 key, 渲染时经 u() 翻译) */
export interface BdpPreset {
  label: string;
  bandwidth: number;
  unit: BandwidthUnit;
  rttMs: number;
}

export const BDP_PRESETS: Array<BdpPreset> = [
  { label: '100M 宽带 / 40ms', bandwidth: 100, unit: 'Mbit/s', rttMs: 40 },
  { label: '千兆局域网 / 1ms', bandwidth: 1, unit: 'Gbit/s', rttMs: 1 },
  { label: '跨洋链路 / 150ms', bandwidth: 1, unit: 'Gbit/s', rttMs: 150 },
  { label: '卫星链路 / 500ms', bandwidth: 20, unit: 'Mbit/s', rttMs: 500 },
];

export interface BdpReferenceRow {
  /** 链路/场景 (简中原样 key) */
  scene: string;
  /** 说明 (简中原样 key) */
  desc: string;
  /** 参考值 (纯数字/区间, 无需翻译) */
  value: string;
}

/** 典型 RTT 参考值 */
export const RTT_REFERENCE: Array<BdpReferenceRow> = [
  { scene: '局域网 / 数据中心', desc: '交换以太网, 本地子网', value: '< 1 ms' },
  { scene: '城域 / ISP', desc: '本地对等互联, 地区服务器', value: '1–10 ms' },
  { scene: '同国家跨地区', desc: '跨地区陆地光纤', value: '10–40 ms' },
  { scene: '跨大陆 / 洲际', desc: '例如美国–欧洲、美国–亚洲', value: '80–150 ms' },
  { scene: '地球同步卫星', desc: '约 36,000 公里单跳往返', value: '500–700 ms' },
];

/** 典型带宽参考值 */
export const BANDWIDTH_REFERENCE: Array<BdpReferenceRow> = [
  { scene: 'ADSL', desc: 'xDSL 铜线接入', value: '5–24 Mbit/s' },
  { scene: 'VDSL / 固定无线', desc: '短距铜线 / 无线接入', value: '25–100 Mbit/s' },
  { scene: '有线电视 (DOCSIS)', desc: 'HFC 同轴接入', value: '100–1000 Mbit/s' },
  { scene: '光纤到户 (FTTH)', desc: 'GPON / XGS-PON', value: '100 Mbit/s – 10 Gbit/s' },
  { scene: '4G LTE', desc: '移动蜂窝', value: '10–100 Mbit/s' },
  { scene: '5G', desc: '移动蜂窝', value: '100 Mbit/s – 1 Gbit/s+' },
  { scene: '千兆以太网', desc: '数据中心 / 园区网', value: '1 Gbit/s' },
  { scene: '10 千兆以太网', desc: '数据中心骨干', value: '10 Gbit/s' },
];
