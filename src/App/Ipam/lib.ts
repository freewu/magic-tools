// IPAM 地址规划器: 管理基础网段内的子网分配, 检测重叠并寻找下一个可用子网
import { parseCidr, parseIpv4Int, intToIpv4, prefixToMaskInt, cidrRange } from '../../lib/netaddr';

export interface IpamAllocationRow {
  name: string;
  input: string;
  cidr: string;
  prefix: number;
  start: number;
  end: number;
  size: number;
  valid: boolean;
  insideBase: boolean;
  overlap: boolean;
  note: string;
}

export interface IpamFreeRange {
  start: string;
  end: string;
  size: number;
}

export interface IpamBaseInfo {
  cidr: string;
  prefix: number;
  start: number;
  end: number;
  size: number;
}

export interface IpamPlanResult {
  base: IpamBaseInfo | null;
  allocations: IpamAllocationRow[];
  freeRanges: IpamFreeRange[];
  allocatedSize: number;
  freeSize: number;
  utilizationPercent: number;
  overlaps: Array<{ a: string; b: string }>;
  nextFree: string | null;
  nextPrefix: number;
  error?: 'invalidBase';
  invalidLines: string[];
}

export const IPAM_SAMPLE = {
  base: '10.0.0.0/16',
  allocations: [
    'web 10.0.0.0/24',
    'web-dr 10.0.0.128/25',
    'db 10.0.1.0/24',
    'office 10.0.2.0/25',
    'outside 192.168.1.0/24',
  ].join('\n'),
  nextPrefix: 24,
};

/** 解析单行 "名称 CIDR" 或 "CIDR" */
export function parseAllocationLine(line: string): { name: string; cidr: string } | null {
  const parts = line.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return null;
  if (parts.length === 1) {
    return { name: parts[0], cidr: parts[0] };
  }
  return { name: parts[0], cidr: parts.slice(1).join(' ') };
}

/** 计算 IPAM 分配情况、空闲范围与下一个可用子网 */
export function planIpam(baseCidr: string, allocText: string, nextPrefix: number): IpamPlanResult {
  const nextPrefixSafe = Number.isInteger(nextPrefix) ? Math.min(32, Math.max(0, nextPrefix)) : 24;
  const bp = parseCidr(baseCidr.trim());
  const empty: IpamPlanResult = {
    base: null,
    allocations: [],
    freeRanges: [],
    allocatedSize: 0,
    freeSize: 0,
    utilizationPercent: 0,
    overlaps: [],
    nextFree: null,
    nextPrefix: nextPrefixSafe,
    invalidLines: [],
    error: 'invalidBase',
  };
  if (!bp) return empty;
  const baseMask = prefixToMaskInt(bp.prefix);
  const baseStart = (bp.ip & baseMask) >>> 0;
  const { end: baseEnd } = cidrRange(baseStart, bp.prefix);
  const baseSize = 2 ** (32 - bp.prefix);
  const base: IpamBaseInfo = {
    cidr: `${intToIpv4(baseStart)}/${bp.prefix}`,
    prefix: bp.prefix,
    start: baseStart,
    end: baseEnd,
    size: baseSize,
  };
  const allocations: IpamAllocationRow[] = [];
  const invalidLines: string[] = [];
  const overlaps: Array<{ a: string; b: string }> = [];
  const validRanges: IpamAllocationRow[] = [];
  for (const raw of allocText.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const parsed = parseAllocationLine(line);
    if (!parsed) {
      invalidLines.push(line);
      continue;
    }
    const p = parseCidr(parsed.cidr);
    if (!p) {
      invalidLines.push(line);
      allocations.push({
        name: parsed.name, input: line, cidr: '', prefix: 0, start: 0, end: 0, size: 0,
        valid: false, insideBase: false, overlap: false, note: 'invalid',
      });
      continue;
    }
    const mask = prefixToMaskInt(p.prefix);
    const net = (p.ip & mask) >>> 0;
    const { start, end } = cidrRange(net, p.prefix);
    const cidr = `${intToIpv4(net)}/${p.prefix}`;
    const insideBase = start >= baseStart && end <= baseEnd;
    const row: IpamAllocationRow = {
      name: parsed.name,
      input: line,
      cidr,
      prefix: p.prefix,
      start,
      end,
      size: end - start + 1,
      valid: true,
      insideBase,
      overlap: false,
      note: insideBase ? 'ok' : 'outside',
    };
    if (insideBase) {
      for (const other of validRanges) {
        if (start <= other.end && other.start <= end) {
          row.overlap = true;
          overlaps.push({ a: other.cidr, b: cidr });
        }
      }
      validRanges.push(row);
    }
    allocations.push(row);
  }
  // 合并已分配范围以计算空闲区间
  const sorted = [ ...validRanges ].sort((a, b) => a.start - b.start);
  const merged: Array<{ start: number; end: number }> = [];
  for (const r of sorted) {
    const last = merged[merged.length - 1];
    if (last && r.start <= last.end + 1) last.end = Math.max(last.end, r.end);
    else merged.push({ start: r.start, end: r.end });
  }
  const allocatedSize = merged.reduce((sum, r) => sum + (r.end - r.start + 1), 0);
  const freeRanges: IpamFreeRange[] = [];
  let cursor = baseStart;
  for (const r of merged) {
    if (r.start > cursor) {
      const end = r.start - 1;
      freeRanges.push({ start: intToIpv4(cursor), end: intToIpv4(end), size: end - cursor + 1 });
    }
    cursor = Math.max(cursor, r.end + 1);
  }
  if (cursor <= baseEnd) {
    freeRanges.push({ start: intToIpv4(cursor), end: intToIpv4(baseEnd), size: baseEnd - cursor + 1 });
  }
  const freeSize = baseSize - allocatedSize;
  let nextFree: string | null = null;
  if (nextPrefixSafe >= bp.prefix) {
    const blockSize = 2 ** (32 - nextPrefixSafe);
    for (const range of freeRanges) {
      const rs = parseIpv4Int(range.start);
      const re = parseIpv4Int(range.end);
      if (rs === null || re === null) continue;
      const aligned = Math.ceil(rs / blockSize) * blockSize;
      if (aligned + blockSize - 1 <= re) {
        nextFree = `${intToIpv4(aligned)}/${nextPrefixSafe}`;
        break;
      }
    }
  }
  return {
    base,
    allocations,
    freeRanges,
    allocatedSize,
    freeSize,
    utilizationPercent: baseSize ? (allocatedSize / baseSize) * 100 : 0,
    overlaps,
    nextFree,
    nextPrefix: nextPrefixSafe,
    invalidLines,
  };
}

export const IPAM_PREFIXES = [ 16, 20, 22, 24, 25, 26, 28 ];
