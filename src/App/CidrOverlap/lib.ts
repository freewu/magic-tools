// 网段重叠批量检测器: 批量检测多个网段之间的重叠并给出重叠范围, 可导出报告
import { parseCidr, cidrRange, intToIpv4, prefixToMaskInt } from '../../lib/netaddr';

export interface CidrInputRow {
  input: string;
  cidr: string;
  prefix: number;
  start: number;
  end: number;
  size: number;
  valid: boolean;
}

export interface OverlapPair {
  a: string;
  b: string;
  overlapStart: string;
  overlapEnd: string;
  overlapSize: number;
}

export interface OverlapGroup {
  cidrs: string[];
  rangeStart: string;
  rangeEnd: string;
  members: number;
}

export interface CidrOverlapResult {
  rows: CidrInputRow[];
  invalid: string[];
  pairs: OverlapPair[];
  groups: OverlapGroup[];
  hasOverlap: boolean;
  totalValid: number;
}

/** 批量检测网段重叠, 并给出连通冲突组 */
export function detectCidrOverlaps(text: string): CidrOverlapResult {
  const tokens = text.split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean);
  const invalid: string[] = [];
  const validRows: Array<CidrInputRow & { idx: number }> = [];
  const rows: CidrInputRow[] = [];
  tokens.forEach((tok) => {
    const p = parseCidr(tok);
    if (!p) {
      invalid.push(tok);
      rows.push({ input: tok, cidr: '', prefix: 0, start: 0, end: 0, size: 0, valid: false });
      return;
    }
    const mask = prefixToMaskInt(p.prefix);
    const network = (p.ip & mask) >>> 0;
    const { start, end } = cidrRange(network, p.prefix);
    const row: CidrInputRow = {
      input: tok,
      cidr: `${intToIpv4(network)}/${p.prefix}`,
      prefix: p.prefix,
      start,
      end,
      size: end - start + 1,
      valid: true,
    };
    rows.push(row);
    validRows.push({ ...row, idx: validRows.length });
  });

  const pairs: OverlapPair[] = [];
  const parent = validRows.map((_, i) => i);
  const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  const union = (a: number, b: number) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[rb] = ra;
  };
  for (let i = 0; i < validRows.length; i += 1) {
    for (let j = i + 1; j < validRows.length; j += 1) {
      const a = validRows[i];
      const b = validRows[j];
      const s = Math.max(a.start, b.start);
      const e = Math.min(a.end, b.end);
      if (s <= e) {
        pairs.push({
          a: a.cidr,
          b: b.cidr,
          overlapStart: intToIpv4(s),
          overlapEnd: intToIpv4(e),
          overlapSize: e - s + 1,
        });
        union(i, j);
      }
    }
  }
  const groupMap = new Map<number, typeof validRows>();
  validRows.forEach((row, i) => {
    const root = find(i);
    const arr = groupMap.get(root) ?? [];
    arr.push(row);
    groupMap.set(root, arr);
  });
  const groups: OverlapGroup[] = [];
  groupMap.forEach((members) => {
    if (members.length < 2) return;
    const start = Math.min(...members.map((m) => m.start));
    const end = Math.max(...members.map((m) => m.end));
    groups.push({
      cidrs: members.map((m) => m.cidr),
      rangeStart: intToIpv4(start),
      rangeEnd: intToIpv4(end),
      members: members.length,
    });
  });
  groups.sort((a, b) => b.members - a.members);
  return {
    rows,
    invalid,
    pairs,
    groups,
    hasOverlap: pairs.length > 0,
    totalValid: validRows.length,
  };
}

/** 导出重叠检测报告 (CSV 文本) */
export function overlapReportCsv(r: CidrOverlapResult): string {
  const lines = [ 'Type,Network A,Network B,Range Start,Range End,Addresses' ];
  for (const p of r.pairs) {
    lines.push([ 'overlap', p.a, p.b, p.overlapStart, p.overlapEnd, p.overlapSize ].join(','));
  }
  for (const g of r.groups) {
    lines.push([ 'group', g.cidrs.join(' | '), '', g.rangeStart, g.rangeEnd, g.members ].join(','));
  }
  if (r.invalid.length) {
    lines.push([ 'invalid', r.invalid.join(' | '), '', '', '', '' ].join(','));
  }
  return lines.join('\n');
}

export const CIDR_OVERLAP_SAMPLE = [
  '192.168.0.0/24',
  '192.168.0.0/25',
  '192.168.0.192/26',
  '10.0.0.0/8',
  '10.1.0.0/16',
  '172.16.0.0/16',
  'bad-cidr',
].join('\n');
