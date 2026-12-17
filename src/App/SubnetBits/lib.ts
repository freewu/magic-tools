// 子网比特可视化: 逐比特展示 IPv4/IPv6 地址, 网络位分色
import {
  parseCidr, parseIpv6Cidr, parseIpv6, ipv6Mask, formatIpv6Compressed, formatIpv6Full,
  ipv4ToInt, intToBinary32, intToIpv4, prefixToMaskInt, subnetInfo,
} from '../../lib/netaddr';

export interface BitCell {
  index: number;
  position: number;
  bit: string;
  isNetwork: boolean;
  group: number;
}

export interface SubnetBitsResult {
  family: 'IPv4' | 'IPv6';
  inputCidr: string;
  address: string;
  prefix: number;
  totalBits: number;
  networkCidr: string;
  networkBinary: string;
  addressBinary: string;
  bits: BitCell[];
  groups: number;
  groupSize: number;
}

function parseV4(input: string): SubnetBitsResult | null {
  const p = parseCidr(input);
  if (!p) return null;
  const info = subnetInfo(p.ip, p.prefix);
  const ipBin = intToBinary32(p.ip);
  const netBin = intToBinary32(info.networkInt);
  const bits: BitCell[] = Array.from({ length: 32 }, (_, i) => ({
    index: i,
    position: 32 - i,
    bit: ipBin[i],
    isNetwork: i < p.prefix,
    group: Math.floor(i / 8),
  }));
  return {
    family: 'IPv4',
    inputCidr: `${intToIpv4(p.ip)}/${p.prefix}`,
    address: intToIpv4(p.ip),
    prefix: p.prefix,
    totalBits: 32,
    networkCidr: `${info.network}/${p.prefix}`,
    networkBinary: netBin,
    addressBinary: ipBin,
    bits,
    groups: 4,
    groupSize: 8,
  };
}

function parseV6(input: string): SubnetBitsResult | null {
  const p = parseIpv6Cidr(input);
  if (!p) return null;
  const mask = ipv6Mask(p.prefix);
  const net = p.value & mask;
  const addrFull = formatIpv6Full(p.value).replace(/:/g, '');
  const netFull = formatIpv6Full(net).replace(/:/g, '');
  const bits: BitCell[] = [];
  for (let i = 0; i < 128; i += 1) {
    const shift = BigInt(127 - i);
    const bit = ((p.value >> shift) & 1n).toString();
    bits.push({
      index: i,
      position: 128 - i,
      bit,
      isNetwork: i < p.prefix,
      group: Math.floor(i / 16),
    });
  }
  return {
    family: 'IPv6',
    inputCidr: `${formatIpv6Compressed(p.value)}/${p.prefix}`,
    address: formatIpv6Compressed(p.value),
    prefix: p.prefix,
    totalBits: 128,
    networkCidr: `${formatIpv6Compressed(net)}/${p.prefix}`,
    networkBinary: netFull,
    addressBinary: addrFull,
    bits,
    groups: 8,
    groupSize: 16,
  };
}

/** 自动识别 IPv4/IPv6 并生成逐位信息 */
export function buildSubnetBits(input: string): SubnetBitsResult | null {
  const s = input.trim();
  if (!s) return null;
  if (s.includes(':')) return parseV6(s);
  return parseV4(s);
}

export const BITS_SAMPLES = [
  '192.168.1.10/24',
  '10.0.0.1/8',
  '2001:db8::1/64',
  '2001:db8:abcd:12::/48',
];
