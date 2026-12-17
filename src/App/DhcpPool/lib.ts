// DHCP 地址池规划器: 校验地址池范围、网关与排除地址, 计算可用地址数
import { parseCidr, parseIpv4Int, intToIpv4, prefixToMaskInt, cidrRange, rangeToCidrs } from '../../lib/netaddr';

export interface DhcpReservedItem {
  label: string;
  start: number;
  end: number;
  count: number;
  inPool: boolean;
  valid: boolean;
}

export interface DhcpPoolResult {
  cidr: string;
  prefix: number;
  network: string;
  broadcast: string;
  subnetSize: number;
  gateway: string;
  gatewayValid: boolean;
  poolStart: string;
  poolEnd: string;
  poolSize: number;
  reservedInPool: number;
  usable: number;
  reserved: DhcpReservedItem[];
  errors: string[];
  warnings: string[];
  invalidExclusions: string[];
}

export const DHCP_SAMPLE = {
  cidr: '192.168.10.0/24',
  gateway: '192.168.10.1',
  start: '192.168.10.100',
  end: '192.168.10.200',
  excludedText: [
    '192.168.10.150',
    '192.168.10.151',
    '192.168.10.160/30',
  ].join('\n'),
};

/** 计算 DHCP 地址池可用容量与冲突 */
export function planDhcpPool(opts: {
  cidr: string;
  gateway: string;
  start: string;
  end: string;
  excludedText?: string;
}): DhcpPoolResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const invalidExclusions: string[] = [];
  const base = {
    cidr: '', prefix: 0, network: '', broadcast: '', subnetSize: 0,
    gateway: opts.gateway.trim(), gatewayValid: false,
    poolStart: opts.start.trim(), poolEnd: opts.end.trim(), poolSize: 0,
    reservedInPool: 0, usable: 0, reserved: [] as DhcpReservedItem[],
    errors, warnings, invalidExclusions,
  };
  const p = parseCidr(opts.cidr.trim());
  if (!p) {
    errors.push('invalidCidr');
    return base;
  }
  const mask = prefixToMaskInt(p.prefix);
  const netInt = (p.ip & mask) >>> 0;
  const { start: netStart, end: netEnd } = cidrRange(netInt, p.prefix);
  const cidr = `${intToIpv4(netInt)}/${p.prefix}`;
  const subnetSize = netEnd - netStart + 1;
  const network = intToIpv4(netStart);
  const broadcast = intToIpv4(netEnd);
  if (p.prefix >= 31) {
    warnings.push('smallSubnet');
  }
  const gw = parseIpv4Int(opts.gateway.trim());
  let gatewayValid = false;
  if (gw === null || gw < netStart || gw > netEnd) {
    errors.push('invalidGateway');
  } else if (gw === netStart || gw === netEnd) {
    errors.push('gatewayIsNetworkOrBroadcast');
  } else {
    gatewayValid = true;
  }
  const s = parseIpv4Int(opts.start.trim());
  const e = parseIpv4Int(opts.end.trim());
  let poolSize = 0;
  if (s === null || e === null) {
    errors.push('invalidRange');
  } else if (s > e) {
    errors.push('rangeReversed');
  } else if (s < netStart || e > netEnd) {
    errors.push('rangeOutsideSubnet');
  } else {
    poolSize = e - s + 1;
    if (s === netStart || e === netEnd) errors.push('poolIncludesNetworkOrBroadcast');
    if (s === e && s === netStart) errors.push('emptyPool');
  }
  const reserved: DhcpReservedItem[] = [];
  const reservedIntervals: Array<{ start: number; end: number }> = [];
  if (gatewayValid && gw !== null) {
    reserved.push({
      label: `gateway ${intToIpv4(gw)}`,
      start: gw,
      end: gw,
      count: 1,
      inPool: poolSize > 0 && s !== null && e !== null && gw >= s && gw <= e,
      valid: true,
    });
    if (poolSize > 0 && s !== null && e !== null && gw >= s && gw <= e) {
      reservedIntervals.push({ start: gw, end: gw });
    }
  }
  for (const raw of (opts.excludedText ?? '').split(/[\s,;]+/)) {
    const token = raw.trim();
    if (!token) continue;
    const cp = parseCidr(token);
    if (!cp) {
      invalidExclusions.push(token);
      continue;
    }
    const cm = prefixToMaskInt(cp.prefix);
    const cn = (cp.ip & cm) >>> 0;
    const { start: cs, end: ce } = cidrRange(cn, cp.prefix);
    const valid = cs >= netStart && ce <= netEnd;
    if (!valid) warnings.push(`exclusionOutsideSubnet:${token}`);
    const inPool = poolSize > 0 && s !== null && e !== null && cs <= e && ce >= s;
    if (!valid) {
      reserved.push({
        label: token, start: cs, end: ce, count: ce - cs + 1, inPool: false, valid: false,
      });
      continue;
    }
    const clippedStart = Math.max(cs, s ?? cs);
    const clippedEnd = Math.min(ce, e ?? ce);
    reserved.push({
      label: token,
      start: cs,
      end: ce,
      count: ce - cs + 1,
      inPool,
      valid: true,
    });
    if (inPool && clippedStart <= clippedEnd) reservedIntervals.push({ start: clippedStart, end: clippedEnd });
  }
  // 合并池内保留区间
  const clipped = reservedIntervals
    .map((r) => ({ start: Math.max(r.start, s ?? r.start), end: Math.min(r.end, e ?? r.end) }))
    .filter((r) => s !== null && e !== null && r.start <= r.end)
    .sort((a, b) => a.start - b.start);
  const merged: Array<{ start: number; end: number }> = [];
  for (const r of clipped) {
    const last = merged[merged.length - 1];
    if (last && r.start <= last.end + 1) last.end = Math.max(last.end, r.end);
    else merged.push({ ...r });
  }
  const reservedInPool = merged.reduce((sum, r) => sum + (r.end - r.start + 1), 0);
  const usable = Math.max(0, poolSize - reservedInPool);
  return {
    cidr,
    prefix: p.prefix,
    network,
    broadcast,
    subnetSize,
    gateway: opts.gateway.trim(),
    gatewayValid,
    poolStart: opts.start.trim(),
    poolEnd: opts.end.trim(),
    poolSize,
    reservedInPool,
    usable,
    reserved,
    errors,
    warnings,
    invalidExclusions,
  };
}

export const DHCP_ERROR_TEXT: Record<string, string> = {
  invalidCidr: '网段非法',
  invalidGateway: '网关不在网段内',
  gatewayIsNetworkOrBroadcast: '网关不能是网络地址或广播地址',
  invalidRange: '地址池起止地址非法',
  rangeReversed: '起始地址不能大于结束地址',
  rangeOutsideSubnet: '地址池范围超出子网',
  poolIncludesNetworkOrBroadcast: '地址池不应包含网络地址或广播地址',
  emptyPool: '地址池为空',
};

/** 生成地址池摘要文本 */
export function dhcpSummaryText(r: DhcpPoolResult): string {
  return `${r.cidr} · 池 ${r.poolStart}-${r.poolEnd} · 可用 ${r.usable}`;
}

/** 预留段转 CIDR 列表 (供展示) */
export function reservedToCidrs(r: DhcpPoolResult): string[] {
  const out: string[] = [];
  for (const item of r.reserved) {
    if (!item.inPool) continue;
    out.push(...rangeToCidrs(item.start, item.end).map((c) => `${intToIpv4(c.network)}/${c.prefix}`));
  }
  return out;
}
