// IPv6 子网计算器: 输入 IPv6 前缀, 算子网并做压缩/展开
import {
  parseIpv6Cidr, ipv6Mask, formatIpv6Compressed, formatIpv6Full,
} from '../../lib/netaddr';

export interface Ipv6SubnetRow {
  index: number;
  compressed: string;
  full: string;
  cidr: string;
}

export interface Ipv6SubnetResult {
  inputValue: string;
  compressed: string;
  full: string;
  networkCompressed: string;
  networkFull: string;
  networkCidr: string;
  prefix: number;
  targetPrefix: number;
  subnetCount: string;
  rangeStart: string;
  rangeEnd: string;
  totalAddresses: string;
  subnets: Ipv6SubnetRow[];
  truncated: boolean;
}

export const IPV6_SUBNET_LIMIT = 8;

/** 计算 IPv6 子网信息与首批子网列表 */
export function calcIpv6Subnet(
  input: string,
  targetPrefix?: number | null,
  limit = IPV6_SUBNET_LIMIT,
): Ipv6SubnetResult | { error: string } {
  const parsed = parseIpv6Cidr(input);
  if (!parsed) return { error: 'invalidInput' };
  const { value, prefix } = parsed;
  const target = targetPrefix === undefined || targetPrefix === null ? prefix : targetPrefix;
  if (!Number.isInteger(target) || target < 0 || target > 128) return { error: 'invalidTarget' };
  if (target < prefix) return { error: 'targetTooSmall' };
  const mask = ipv6Mask(prefix);
  const network = value & mask;
  const all = (1n << 128n) - 1n;
  const rangeEnd = network | (all ^ mask);
  const diff = target - prefix;
  const subnetCount = 1n << BigInt(diff);
  const subnetSize = 1n << BigInt(128 - target);
  const showCount = Number(subnetCount < BigInt(limit) ? subnetCount : BigInt(limit));
  const subnets: Ipv6SubnetRow[] = [];
  for (let i = 0; i < showCount; i += 1) {
    const net = network + BigInt(i) * subnetSize;
    const compressed = formatIpv6Compressed(net);
    subnets.push({
      index: i + 1,
      compressed,
      full: formatIpv6Full(net),
      cidr: `${compressed}/${target}`,
    });
  }
  return {
    inputValue: formatIpv6Compressed(value),
    compressed: formatIpv6Compressed(value),
    full: formatIpv6Full(value),
    networkCompressed: formatIpv6Compressed(network),
    networkFull: formatIpv6Full(network),
    networkCidr: `${formatIpv6Compressed(network)}/${prefix}`,
    prefix,
    targetPrefix: target,
    subnetCount: subnetCount.toString(),
    rangeStart: formatIpv6Compressed(network),
    rangeEnd: formatIpv6Compressed(rangeEnd),
    totalAddresses: (1n << BigInt(128 - prefix)).toString(),
    subnets,
    truncated: subnetCount > BigInt(limit),
  };
}

export const IPV6_SAMPLE = [
  '2001:db8::/32',
  '2001:db8:abcd::/48',
  'fd00:1234::/64',
  '::/64',
];
