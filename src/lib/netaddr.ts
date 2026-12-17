// 网络工具公共逻辑: IPv4 / IPv6 / CIDR 解析与网段计算
// 供「网络工具」分类下各工具复用 (纯函数, 无副作用)

export type Ipv4Parts = [number, number, number, number];

/** 解析 IPv4 点分十进制; 非法返回 null (拒绝前导零 / 空段 / 越界) */
export function parseIpv4(s: string): Ipv4Parts | null {
  const text = s.trim();
  const parts = text.split('.');
  if (parts.length !== 4) return null;
  const out: number[] = [];
  for (const p of parts) {
    if (!/^\d{1,3}$/.test(p)) return null;
    if (p.length > 1 && p.startsWith('0')) return null;
    const n = Number(p);
    if (n < 0 || n > 255) return null;
    out.push(n);
  }
  return out as Ipv4Parts;
}

export const ipv4ToInt = (p: Ipv4Parts): number =>
  (((p[0] << 24) | (p[1] << 16) | (p[2] << 8) | p[3]) >>> 0);

export const intToIpv4 = (n: number): string => {
  const v = n >>> 0;
  return `${(v >>> 24) & 0xff}.${(v >>> 16) & 0xff}.${(v >>> 8) & 0xff}.${v & 0xff}`;
};

export const parseIpv4Int = (s: string): number | null => {
  const p = parseIpv4(s);
  return p ? ipv4ToInt(p) : null;
};

/** 前缀长度 -> 32 位子网掩码 (无符号整数) */
export const prefixToMaskInt = (prefix: number): number =>
  prefix <= 0 ? 0 : ((0xffffffff << (32 - prefix)) >>> 0);

/** 前缀长度 -> 通配符掩码 (无符号整数) */
export const prefixToWildcardInt = (prefix: number): number =>
  (~prefixToMaskInt(prefix)) >>> 0;

export const intToBinary32 = (n: number): string => (n >>> 0).toString(2).padStart(32, '0');

/** 解析单个前缀/掩码 token (# 前缀数字 / 点分掩码); 非法返回 null */
export function parsePrefixToken(token: string): number | null {
  const t = token.trim().replace(/^\//, '');
  if (!t) return null;
  if (/^\d{1,2}$/.test(t)) {
    const p = Number(t);
    return p >= 0 && p <= 32 ? p : null;
  }
  const p = parseIpv4(t);
  if (!p) return null;
  return maskToPrefix(ipv4ToInt(p));
}

/** 掩码转前缀长度; 非连续 1 掩码返回 null */
export function maskToPrefix(mask: number): number | null {
  const inv = (~(mask >>> 0)) >>> 0;
  // 通配符 (尾部连续 1) 检查: inv 形如 2^k - 1 则连续
  if (((inv & ((inv + 1) >>> 0)) >>> 0) !== 0) return null;
  return Math.clz32(inv);
}

/** 解析 CIDR ("ip/prefix" 或 "ip/掩码" 或纯 IP 按 /32) */
export function parseCidr(input: string): { ip: number; prefix: number } | null {
  const s = input.trim();
  if (!s) return null;
  const slash = s.indexOf('/');
  if (slash >= 0) {
    const ipInt = parseIpv4Int(s.slice(0, slash));
    if (ipInt === null) return null;
    const prefix = parsePrefixToken(s.slice(slash + 1));
    if (prefix === null) return null;
    return { ip: ipInt, prefix };
  }
  const ipInt = parseIpv4Int(s);
  if (ipInt === null) return null;
  return { ip: ipInt, prefix: 32 };
}

export interface SubnetInfo {
  ip: string;
  prefix: number;
  mask: string;
  wildcard: string;
  networkInt: number;
  broadcastInt: number;
  network: string;
  broadcast: string;
  first: string | null;
  last: string | null;
  total: number;
  usable: number;
}

/** 由 IP (整数) 与前缀长度计算网段各项信息 */
export function subnetInfo(ipInt: number, prefix: number): SubnetInfo {
  const maskInt = prefixToMaskInt(prefix);
  const size = 2 ** (32 - prefix);
  const networkInt = (ipInt & maskInt) >>> 0;
  const broadcastInt = (networkInt + size - 1) % 2 ** 32;
  const total = size;
  let usable = size - 2;
  if (prefix === 32) usable = 1;
  else if (prefix === 31) usable = 2;
  usable = Math.max(0, usable);
  const firstInt = prefix === 32 || prefix === 31 ? networkInt : networkInt + 1;
  const lastInt = prefix === 32 || prefix === 31 ? broadcastInt : broadcastInt - 1;
  return {
    ip: intToIpv4(ipInt),
    prefix,
    mask: intToIpv4(maskInt),
    wildcard: intToIpv4(prefixToWildcardInt(prefix)),
    networkInt,
    broadcastInt,
    network: intToIpv4(networkInt),
    broadcast: intToIpv4(broadcastInt),
    first: prefix >= 31 ? intToIpv4(firstInt) : intToIpv4(networkInt + 1),
    last: prefix >= 31 ? intToIpv4(lastInt) : intToIpv4(broadcastInt - 1),
    total,
    usable,
  };
}

/** 判断 ip 是否落在 network/prefix 内 */
export const ipInCidr = (ipInt: number, networkInt: number, prefix: number): boolean =>
  ((ipInt & prefixToMaskInt(prefix)) >>> 0) === ((networkInt & prefixToMaskInt(prefix)) >>> 0);

/** 网段 -> 闭区间 [start, end] */
export function cidrRange(networkInt: number, prefix: number): { start: number; end: number } {
  const size = 2 ** (32 - prefix);
  const start = (networkInt & prefixToMaskInt(prefix)) >>> 0;
  return { start, end: start + size - 1 };
}

/** 闭区间 -> 最小 CIDR 列表 (二进制拆分) */
export function rangeToCidrs(start: number, end: number): Array<{ network: number; prefix: number }> {
  const out: Array<{ network: number; prefix: number }> = [];
  let cur = start >>> 0;
  const last = end >>> 0;
  if (cur > last) return out;
  while (cur <= last) {
    const rem = last - cur + 1;
    let maxSize = 2 ** Math.floor(Math.log2(rem));
    if (cur !== 0) {
      const lowbit = ((cur & (~cur + 1)) >>> 0);
      maxSize = Math.min(maxSize, lowbit);
    }
    while (maxSize > rem) maxSize /= 2;
    const prefix = 32 - Math.log2(maxSize);
    out.push({ network: cur >>> 0, prefix });
    cur += maxSize;
  }
  return out;
}

/** 合并/汇总多个 CIDR 为最小 CIDR 列表 */
export function summarizeCidrs(list: Array<{ network: number; prefix: number }>): Array<{ network: number; prefix: number }> {
  if (!list.length) return [];
  const ranges = list.map((c) => cidrRange(c.network, c.prefix)).sort((a, b) => a.start - b.start || a.end - b.end);
  const merged: Array<{ start: number; end: number }> = [];
  for (const r of ranges) {
    const last = merged[merged.length - 1];
    if (last && r.start <= last.end + 1) {
      if (r.end > last.end) last.end = r.end;
    } else {
      merged.push({ ...r });
    }
  }
  return merged.flatMap((r) => rangeToCidrs(r.start, r.end));
}

// ---------- IPv6 ----------

/** 解析 IPv6 为 128 位 BigInt; 非法返回 null (支持 :: 与内嵌 IPv4) */
export function parseIpv6(input: string): bigint | null {
  let s = input.trim().toLowerCase();
  if (!s) return null;
  if (s.startsWith('[') && s.endsWith(']')) s = s.slice(1, -1);
  // 内嵌 IPv4 写法 -> 拆成两组 16 位十六进制
  const v4Match = /^(.*:)(\d{1,3}(?:\.\d{1,3}){3})$/u.exec(s);
  if (v4Match) {
    const v4 = parseIpv4(v4Match[2]);
    if (!v4) return null;
    const hi = ((v4[0] << 8) | v4[1]).toString(16);
    const lo = ((v4[2] << 8) | v4[3]).toString(16);
    s = `${v4Match[1]}${hi}:${lo}`;
  }
  const halves = s.split('::');
  if (halves.length > 2) return null;
  const parseGroups = (part: string): string[] | null => {
    if (part === '') return [];
    const arr = part.split(':');
    for (const g of arr) {
      if (!/^[0-9a-f]{1,4}$/.test(g)) return null;
    }
    return arr;
  };
  let groups: string[];
  if (halves.length === 2) {
    const left = parseGroups(halves[0]);
    const right = parseGroups(halves[1]);
    if (!left || !right) return null;
    const fill = 8 - left.length - right.length;
    if (fill < 1) return null;
    groups = [ ...left, ...new Array<string>(fill).fill('0'), ...right ];
  } else {
    const all = parseGroups(s);
    if (!all || all.length !== 8) return null;
    groups = all;
  }
  if (groups.length !== 8) return null;
  let v = 0n;
  for (const g of groups) v = (v << 16n) | BigInt(parseInt(g, 16));
  return v;
}

/** BigInt -> IPv6 展开写法 (8 组 4 位) */
export function formatIpv6Full(v: bigint): string {
  const groups: string[] = [];
  for (let i = 7; i >= 0; i -= 1) {
    groups.push(((v >> BigInt(i * 16)) & 0xffffn).toString(16).padStart(4, '0'));
  }
  return groups.join(':');
}

/** BigInt -> IPv6 RFC 5952 压缩写法 */
export function formatIpv6Compressed(v: bigint): string {
  const groups: string[] = [];
  for (let i = 7; i >= 0; i -= 1) {
    groups.push(((v >> BigInt(i * 16)) & 0xffffn).toString(16));
  }
  // 找最长连续 0 段
  let bestStart = -1;
  let bestLen = 0;
  let i = 0;
  while (i < 8) {
    if (groups[i] !== '0') { i += 1; continue; }
    let j = i;
    while (j < 8 && groups[j] === '0') j += 1;
    if (j - i > bestLen) { bestLen = j - i; bestStart = i; }
    i = j;
  }
  if (bestLen < 2) return groups.join(':');
  const left = groups.slice(0, bestStart).join(':');
  const right = groups.slice(bestStart + bestLen).join(':');
  return `${left}::${right}`;
}

/** IPv6 前缀掩码 BigInt */
export function ipv6Mask(prefix: number): bigint {
  if (prefix <= 0) return 0n;
  const all = (1n << 128n) - 1n;
  return all ^ ((1n << BigInt(128 - prefix)) - 1n);
}

export function parseIpv6Cidr(input: string): { value: bigint; prefix: number } | null {
  const s = input.trim();
  const slash = s.lastIndexOf('/');
  if (slash < 0) {
    const v = parseIpv6(s);
    return v === null ? null : { value: v, prefix: 128 };
  }
  const v = parseIpv6(s.slice(0, slash));
  if (v === null) return null;
  const pStr = s.slice(slash + 1).trim();
  if (!/^\d{1,3}$/.test(pStr)) return null;
  const prefix = Number(pStr);
  if (prefix < 0 || prefix > 128) return null;
  return { value: v, prefix };
}
