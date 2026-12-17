// VLSM 规划计算器: 按各子网主机数自动 VLSM 切分并校验容量
import { parseCidr, prefixToMaskInt, subnetInfo, intToIpv4, rangeToCidrs } from '../../lib/netaddr';

export interface VlsmRequest {
  name: string;
  hosts: number;
}

export interface VlsmAllocation {
  name: string;
  requestedHosts: number;
  network: string;
  cidr: string;
  prefix: number;
  mask: string;
  first: string;
  last: string;
  broadcast: string;
  usable: number;
}

export interface VlsmResult {
  base: string;
  basePrefix: number;
  rows: VlsmAllocation[];
  freeCidrs: Array<{ cidr: string; total: number }>;
}

export type VlsmOutcome = VlsmResult | { error: string; detail?: string };

/** 解析 "名称 主机数" 行 (也支持逗号/冒号分隔或纯数字) */
export function parseVlsmLines(text: string): { requests: VlsmRequest[]; invalid: string[] } {
  const requests: VlsmRequest[] = [];
  const invalid: string[] = [];
  let autoIdx = 0;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const tokens = line.split(/[\s,，;]+/).filter(Boolean);
    if (!tokens.length) continue;
    const last = tokens[tokens.length - 1];
    if (!/^\d+$/.test(last)) {
      invalid.push(line);
      continue;
    }
    const hosts = Number(last);
    if (!Number.isSafeInteger(hosts) || hosts < 1 || hosts > 2 ** 32) {
      invalid.push(line);
      continue;
    }
    const isAuto = tokens.length === 1;
    let name: string;
    if (isAuto) {
      autoIdx += 1;
      name = `Subnet${autoIdx}`;
    } else {
      name = tokens.slice(0, -1).join(' ');
    }
    requests.push({ name, hosts });
  }
  return { requests, invalid };
}

/** 主机数所需的最长前缀 (最小可容纳子网), 不超过 minPrefix */
export function prefixForHosts(hosts: number, minPrefix: number): number | null {
  if (!Number.isInteger(hosts) || hosts < 1) return null;
  for (let p = 32; p >= minPrefix; p -= 1) {
    const usable = p === 32 ? 1 : p === 31 ? 2 : 2 ** (32 - p) - 2;
    if (usable >= hosts) return p;
  }
  return null;
}

/** 按主机数从大到小分配 VLSM 地址块 */
export function allocateVlsm(baseCidr: string, requests: VlsmRequest[]): VlsmOutcome {
  const parsed = parseCidr(baseCidr);
  if (!parsed) return { error: 'invalidCidr' };
  if (!requests.length) return { error: 'empty' };
  for (const req of requests) {
    if (!req.name.trim()) return { error: 'invalidRequest', detail: String(req.hosts) };
  }
  const baseMask = prefixToMaskInt(parsed.prefix);
  const baseStart = (parsed.ip & baseMask) >>> 0;
  const baseSize = 2 ** (32 - parsed.prefix);
  const baseEnd = baseStart + baseSize - 1;

  // 排序: 主机数大的先分配 (同大小保持原顺序)
  const sorted = requests.map((r, i) => ({ ...r, idx: i })).sort((a, b) => b.hosts - a.hosts || a.idx - b.idx);
  let cursor = baseStart;
  const rows: VlsmAllocation[] = [];
  for (const req of sorted) {
    const prefix = prefixForHosts(req.hosts, parsed.prefix);
    if (prefix === null) return { error: 'tooLarge', detail: req.name };
    if (prefix < parsed.prefix) return { error: 'tooLarge', detail: req.name };
    const size = 2 ** (32 - prefix);
    // 对齐到块大小
    cursor = Math.ceil(cursor / size) * size;
    if (cursor + size - 1 > baseEnd) return { error: 'noSpace', detail: req.name };
    const info = subnetInfo(cursor, prefix);
    rows.push({
      name: req.name,
      requestedHosts: req.hosts,
      network: info.network,
      cidr: `${info.network}/${prefix}`,
      prefix,
      mask: info.mask,
      first: info.first ?? info.network,
      last: info.last ?? info.broadcast,
      broadcast: info.broadcast,
      usable: info.usable,
    });
    cursor += size;
  }
  const freeCidrs: Array<{ cidr: string; total: number }> = [];
  if (cursor <= baseEnd) {
    const remaining = rangeToCidrs(cursor, baseEnd);
    for (const c of remaining) {
      freeCidrs.push({ cidr: `${intToIpv4(c.network)}/${c.prefix}`, total: 2 ** (32 - c.prefix) });
    }
  }
  return {
    base: `${intToIpv4(baseStart)}/${parsed.prefix}`,
    basePrefix: parsed.prefix,
    rows,
    freeCidrs,
  };
}

/** 规划结果转文本 */
export function vlsmToText(r: VlsmResult): string {
  return r.rows.map((x) => `${x.name}: ${x.cidr} (${x.first} ~ ${x.last}, ${x.requestedHosts} hosts)`).join('\n');
}

export const VLSM_SAMPLE = ['办公网 100', '服务器区 50', '会议室 20'].join('\n');
