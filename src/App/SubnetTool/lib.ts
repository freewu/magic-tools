// 子网划分工具: 按目标前缀把网段等分为多个子网
import { parseCidr, prefixToMaskInt, intToIpv4, subnetInfo } from '../../lib/netaddr';

export interface SplitSubnetRow {
  index: number;
  network: string;
  broadcast: string;
  first: string;
  last: string;
  prefix: number;
  mask: string;
  usable: number;
}

export interface SplitResult {
  base: string;
  basePrefix: number;
  newPrefix: number;
  count: number;
  rows: SplitSubnetRow[];
}

export const MAX_SPLIT_SUBNETS = 1024;

/** 把 cidr 按 newPrefix 划分; 失败返回 { error } */
export function splitSubnet(cidr: string, newPrefix: number): SplitResult | { error: string } {
  const parsed = parseCidr(cidr);
  if (!parsed) return { error: 'invalidCidr' };
  if (!Number.isInteger(newPrefix) || newPrefix < 0 || newPrefix > 32) return { error: 'invalidPrefix' };
  if (newPrefix < parsed.prefix) return { error: 'prefixTooSmall' };
  const bits = newPrefix - parsed.prefix;
  const count = 2 ** bits;
  if (count > MAX_SPLIT_SUBNETS) return { error: 'tooMany' };
  const baseMask = prefixToMaskInt(parsed.prefix);
  const baseNet = (parsed.ip & baseMask) >>> 0;
  const step = 2 ** (32 - newPrefix);
  const rows: SplitSubnetRow[] = [];
  for (let i = 0; i < count; i += 1) {
    const netInt = (baseNet + i * step) >>> 0;
    const info = subnetInfo(netInt, newPrefix);
    rows.push({
      index: i + 1,
      network: info.network,
      broadcast: info.broadcast,
      first: info.first ?? info.network,
      last: info.last ?? info.broadcast,
      prefix: newPrefix,
      mask: info.mask,
      usable: info.usable,
    });
  }
  return {
    base: `${intToIpv4(baseNet)}/${parsed.prefix}`,
    basePrefix: parsed.prefix,
    newPrefix,
    count,
    rows,
  };
}

/** 划分为可读 CSV */
export function splitToCsv(r: SplitResult): string {
  const head = 'Index,Network,Prefix,Mask,Usable Range,Broadcast';
  const lines = r.rows.map((row) => [
    row.index,
    row.network,
    `/${row.prefix}`,
    row.mask,
    `${row.first} - ${row.last}`,
    row.broadcast,
  ].join(','));
  return [ head, ...lines ].join('\n');
}
