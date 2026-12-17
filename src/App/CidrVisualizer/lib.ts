// CIDR 地址空间可视化: 把网段画成地址空间色块, 看出重叠与浪费
import { parseCidr, cidrRange, intToIpv4, prefixToMaskInt } from '../../lib/netaddr';

export interface CidrBar {
  index: number;
  input: string;
  cidr: string;
  prefix: number;
  start: number;
  end: number;
  size: number;
  leftPercent: number;
  widthPercent: number;
  overlapWith: number[];
  color: string;
}

export interface OverlapPair {
  a: string;
  b: string;
  overlapStart: string;
  overlapEnd: string;
  overlapSize: number;
}

export interface CidrVisualizeResult {
  bars: CidrBar[];
  invalid: string[];
  spanStart: string;
  spanEnd: string;
  spanSize: number;
  totalAssigned: number;
  unionSize: number;
  overlapSize: number;
  overlapPairs: OverlapPair[];
  utilizationPercent: number;
  overlapPercent: number;
}

export const CIDR_COLORS = [
  '#1677ff', '#13c2c2', '#52c41a', '#faad14', '#eb2f96', '#722ed1', '#fa541c', '#2f54eb',
];

export const CIDR_VIS_SAMPLE = [
  '192.168.0.0/24',
  '192.168.0.128/25',
  '192.168.1.0/24',
  '192.168.1.128/25',
  '192.168.2.0/24',
].join('\n');

/** 计算各 CIDR 色块位置与重叠统计 */
export function visualizeCidrs(text: string): CidrVisualizeResult {
  const tokens = text.split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean);
  const invalid: string[] = [];
  const parsed: Array<{ input: string; cidr: string; prefix: number; start: number; end: number; size: number; network: number }> = [];
  for (const tok of tokens) {
    const p = parseCidr(tok);
    if (!p) {
      invalid.push(tok);
      continue;
    }
    const mask = prefixToMaskInt(p.prefix);
    const network = (p.ip & mask) >>> 0;
    const { start, end } = cidrRange(network, p.prefix);
    parsed.push({
      input: tok,
      cidr: `${intToIpv4(network)}/${p.prefix}`,
      prefix: p.prefix,
      start,
      end,
      size: end - start + 1,
      network,
    });
  }
  if (!parsed.length) {
    return {
      bars: [], invalid, spanStart: '', spanEnd: '', spanSize: 0,
      totalAssigned: 0, unionSize: 0, overlapSize: 0, overlapPairs: [], utilizationPercent: 0, overlapPercent: 0,
    };
  }
  const minStart = Math.min(...parsed.map((p) => p.start));
  const maxEnd = Math.max(...parsed.map((p) => p.end));
  const spanSize = maxEnd - minStart + 1;
  const sorted = [ ...parsed ].sort((a, b) => a.start - b.start || b.size - a.size);
  const bars: CidrBar[] = sorted.map((p, i) => {
    const overlapWith: number[] = [];
    sorted.forEach((q, j) => {
      if (i !== j && p.start <= q.end && q.start <= p.end) overlapWith.push(j);
    });
    return {
      index: i,
      input: p.input,
      cidr: p.cidr,
      prefix: p.prefix,
      start: p.start,
      end: p.end,
      size: p.size,
      leftPercent: ((p.start - minStart) / spanSize) * 100,
      widthPercent: (p.size / spanSize) * 100,
      overlapWith,
      color: CIDR_COLORS[i % CIDR_COLORS.length],
    };
  });
  const overlapPairs: OverlapPair[] = [];
  for (let i = 0; i < sorted.length; i += 1) {
    for (let j = i + 1; j < sorted.length; j += 1) {
      const a = sorted[i];
      const b = sorted[j];
      const s = Math.max(a.start, b.start);
      const e = Math.min(a.end, b.end);
      if (s <= e) {
        overlapPairs.push({
          a: a.cidr,
          b: b.cidr,
          overlapStart: intToIpv4(s),
          overlapEnd: intToIpv4(e),
          overlapSize: e - s + 1,
        });
      }
    }
  }
  // union size
  const ranges = [ ...parsed ].sort((a, b) => a.start - b.start);
  const merged: Array<{ start: number; end: number }> = [];
  for (const r of ranges) {
    const last = merged[merged.length - 1];
    if (last && r.start <= last.end + 1) last.end = Math.max(last.end, r.end);
    else merged.push({ start: r.start, end: r.end });
  }
  const unionSize = merged.reduce((acc, r) => acc + (r.end - r.start + 1), 0);
  const totalAssigned = ranges.reduce((acc, r) => acc + r.size, 0);
  const overlapSize = totalAssigned - unionSize;
  return {
    bars,
    invalid,
    spanStart: intToIpv4(minStart),
    spanEnd: intToIpv4(maxEnd),
    spanSize,
    totalAssigned,
    unionSize,
    overlapSize,
    overlapPairs,
    utilizationPercent: spanSize ? (unionSize / spanSize) * 100 : 0,
    overlapPercent: totalAssigned ? (overlapSize / totalAssigned) * 100 : 0,
  };
}
