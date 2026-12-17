// 子网速查表: 前缀 0-32 -> 掩码 / 通配符 / 地址数
import { prefixToMaskInt, prefixToWildcardInt, intToIpv4, intToBinary32 } from '../../lib/netaddr';

export interface CheatRow {
  prefix: number;
  mask: string;
  wildcard: string;
  total: number;
  usable: number;
  binary: string;
}

export function buildCheatSheet(): CheatRow[] {
  const rows: CheatRow[] = [];
  for (let p = 0; p <= 32; p += 1) {
    const total = 2 ** (32 - p);
    const usable = p === 32 ? 1 : p === 31 ? 2 : Math.max(0, total - 2);
    rows.push({
      prefix: p,
      mask: intToIpv4(prefixToMaskInt(p)),
      wildcard: intToIpv4(prefixToWildcardInt(p)),
      total,
      usable,
      binary: intToBinary32(prefixToMaskInt(p)),
    });
  }
  return rows;
}

export function cheatToCsv(rows: CheatRow[]): string {
  const head = 'Prefix,Mask,Wildcard,Total Addresses,Usable Hosts,Binary Mask';
  return [ head, ...rows.map((r) => [ `/${r.prefix}`, r.mask, r.wildcard, r.total, r.usable, r.binary ].join(',')) ].join('\n');
}
