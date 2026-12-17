// 公网/私网 IP 判断: 判断 IPv4 是公网、私网还是 CGNAT 等特殊段
import { parseIpv4Int, intToIpv4 } from '../../lib/netaddr';

export type IpCategory =
  | 'public' | 'private' | 'cgnat' | 'loopback' | 'link-local'
  | 'multicast' | 'broadcast' | 'documentation' | 'benchmark' | 'reserved' | 'invalid';

export interface IpClassification {
  input: string;
  ip: string;
  category: IpCategory;
  range: string;
  rfc: string;
}

interface SpecialRange {
  cidr: string;
  start: number;
  end: number;
  category: IpCategory;
  rfc: string;
}

function ipToInt(ip: string): number {
  const parts = ip.split('.').map(Number);
  return (((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0);
}

const SPECIAL_RANGES: SpecialRange[] = [
  { cidr: '0.0.0.0/8', start: ipToInt('0.0.0.0'), end: ipToInt('0.255.255.255'), category: 'reserved', rfc: 'RFC 1122' },
  { cidr: '10.0.0.0/8', start: ipToInt('10.0.0.0'), end: ipToInt('10.255.255.255'), category: 'private', rfc: 'RFC 1918' },
  { cidr: '100.64.0.0/10', start: ipToInt('100.64.0.0'), end: ipToInt('100.127.255.255'), category: 'cgnat', rfc: 'RFC 6598' },
  { cidr: '127.0.0.0/8', start: ipToInt('127.0.0.0'), end: ipToInt('127.255.255.255'), category: 'loopback', rfc: 'RFC 1122' },
  { cidr: '169.254.0.0/16', start: ipToInt('169.254.0.0'), end: ipToInt('169.254.255.255'), category: 'link-local', rfc: 'RFC 3927' },
  { cidr: '172.16.0.0/12', start: ipToInt('172.16.0.0'), end: ipToInt('172.31.255.255'), category: 'private', rfc: 'RFC 1918' },
  { cidr: '192.0.0.0/24', start: ipToInt('192.0.0.0'), end: ipToInt('192.0.0.255'), category: 'reserved', rfc: 'RFC 6890' },
  { cidr: '192.0.2.0/24', start: ipToInt('192.0.2.0'), end: ipToInt('192.0.2.255'), category: 'documentation', rfc: 'RFC 5737' },
  { cidr: '192.168.0.0/16', start: ipToInt('192.168.0.0'), end: ipToInt('192.168.255.255'), category: 'private', rfc: 'RFC 1918' },
  { cidr: '198.18.0.0/15', start: ipToInt('198.18.0.0'), end: ipToInt('198.19.255.255'), category: 'benchmark', rfc: 'RFC 2544' },
  { cidr: '198.51.100.0/24', start: ipToInt('198.51.100.0'), end: ipToInt('198.51.100.255'), category: 'documentation', rfc: 'RFC 5737' },
  { cidr: '203.0.113.0/24', start: ipToInt('203.0.113.0'), end: ipToInt('203.0.113.255'), category: 'documentation', rfc: 'RFC 5737' },
  { cidr: '224.0.0.0/4', start: ipToInt('224.0.0.0'), end: ipToInt('239.255.255.255'), category: 'multicast', rfc: 'RFC 5771' },
  { cidr: '240.0.0.0/4', start: ipToInt('240.0.0.0'), end: ipToInt('255.255.255.254'), category: 'reserved', rfc: 'RFC 1112' },
  { cidr: '255.255.255.255/32', start: ipToInt('255.255.255.255'), end: ipToInt('255.255.255.255'), category: 'broadcast', rfc: 'RFC 919' },
];

/** 判断单个 IPv4 地址类别 */
export function classifyIpv4(input: string): IpClassification {
  const trimmed = input.trim();
  const value = parseIpv4Int(trimmed);
  if (value === null) {
    return { input: trimmed, ip: trimmed, category: 'invalid', range: '', rfc: '' };
  }
  const hit = SPECIAL_RANGES.find((r) => value >= r.start && value <= r.end);
  if (hit) {
    return { input: trimmed, ip: intToIpv4(value), category: hit.category, range: hit.cidr, rfc: hit.rfc };
  }
  return { input: trimmed, ip: intToIpv4(value), category: 'public', range: '其余地址空间', rfc: 'IANA' };
}

export interface IpCheckBatchResult {
  rows: IpClassification[];
  summary: Partial<Record<IpCategory, number>>;
  invalid: string[];
}

/** 批量判断 IPv4 类别 */
export function classifyIpv4Batch(text: string): IpCheckBatchResult {
  const tokens = text.split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean);
  const rows = tokens.map(classifyIpv4);
  const summary: Partial<Record<IpCategory, number>> = {};
  for (const r of rows) summary[r.category] = (summary[r.category] ?? 0) + 1;
  const invalid = rows.filter((r) => r.category === 'invalid').map((r) => r.input);
  return { rows, summary, invalid };
}

export const IP_CHECK_SAMPLE = [
  '8.8.8.8',
  '192.168.1.1',
  '10.0.0.1',
  '172.16.0.1',
  '100.64.0.1',
  '127.0.0.1',
  '169.254.1.1',
  '224.0.0.1',
  '192.0.2.1',
  '198.18.0.1',
  '255.255.255.255',
  '999.1.1.1',
].join('\n');
