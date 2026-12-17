// IP 地址排序: 批量按 IPv4 数值排序, 支持去重与升降序
import { parseIpv4, ipv4ToInt, intToIpv4, intToBinary32 } from '../../lib/netaddr';

export interface IpSortRow {
  rank: number;
  input: string;
  ip: string;
  value: number;
  binary: string;
}

export interface IpSortResult {
  rows: IpSortRow[];
  invalid: string[];
  duplicateCount: number;
  total: number;
}

export interface IpSortOptions {
  dedupe?: boolean;
  descending?: boolean;
  /** 也可对 IPv4/前缀 排序: 先按 IP 再按前缀 */
  keepPrefix?: boolean;
}

interface Parsed {
  input: string;
  ip: string;
  prefix: number | null;
  value: number;
}

function parseItem(token: string): Parsed | null {
  const s = token.trim();
  const slash = s.indexOf('/');
  const ipText = slash >= 0 ? s.slice(0, slash) : s;
  const parts = parseIpv4(ipText);
  if (!parts) return null;
  let prefix: number | null = null;
  if (slash >= 0) {
    const p = s.slice(slash + 1).trim();
    if (!/^\d{1,2}$/.test(p)) return null;
    prefix = Number(p);
    if (prefix < 0 || prefix > 32) return null;
  }
  return { input: s, ip: intToIpv4(ipv4ToInt(parts)), prefix, value: ipv4ToInt(parts) };
}

/** 对 IPv4 列表排序 (支持同一行多个 / 空格分隔) */
export function sortIpList(text: string, options: IpSortOptions = {}): IpSortResult {
  const { dedupe = true, descending = false, keepPrefix = false } = options;
  const tokens = text.split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean);
  const invalid: string[] = [];
  const parsed: Parsed[] = [];
  for (const tok of tokens) {
    const item = parseItem(tok);
    if (!item) {
      invalid.push(tok);
      continue;
    }
    parsed.push(item);
  }
  const seen = new Set<string>();
  let duplicateCount = 0;
  const unique: Parsed[] = [];
  for (const p of parsed) {
    const key = keepPrefix ? `${p.ip}/${p.prefix ?? 32}` : p.ip;
    if (dedupe && seen.has(key)) {
      duplicateCount += 1;
      continue;
    }
    seen.add(key);
    unique.push(p);
  }
  unique.sort((a, b) => {
    if (a.value !== b.value) return descending ? b.value - a.value : a.value - b.value;
    const pa = a.prefix ?? 32;
    const pb = b.prefix ?? 32;
    return descending ? pb - pa : pa - pb;
  });
  const rows: IpSortRow[] = unique.map((p, i) => ({
    rank: i + 1,
    input: p.input,
    ip: keepPrefix && p.prefix !== null ? `${p.ip}/${p.prefix}` : p.ip,
    value: p.value,
    binary: intToBinary32(p.value),
  }));
  return { rows, invalid, duplicateCount, total: tokens.length };
}

/** 排序结果转纯文本 */
export function sortedToText(rows: IpSortRow[]): string {
  return rows.map((r) => r.ip).join('\n');
}

export const IP_SORT_SAMPLE = [
  '192.168.1.100', '10.0.0.2', '192.168.1.2', '172.16.0.1',
  '192.168.1.2', 'bad-ip', '8.8.8.8', '10.0.0.10',
].join('\n');
