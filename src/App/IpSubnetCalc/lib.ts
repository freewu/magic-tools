// IP 子网计算器: 输入 IP 与掩码/前缀, 计算网络地址、广播地址与可用主机范围
import {
  parseIpv4Int, parsePrefixToken, subnetInfo, intToBinary32, intToIpv4, parseIpv4,
} from '../../lib/netaddr';
import type { SubnetInfo } from '../../lib/netaddr';

export interface SubnetCalcResult extends SubnetInfo {
  ipInt: number;
  prefixBits: string;
  networkBits: string;
  broadcastBits: string;
  networkClass: string;
}

/** 按首字节判断传统 A/B/C/D/E 类 */
export function ipClassOf(ipInt: number): string {
  const first = (ipInt >>> 24) & 0xff;
  if (first < 128) return 'A';
  if (first < 192) return 'B';
  if (first < 224) return 'C';
  if (first < 240) return 'D (组播)';
  return 'E (保留)';
}

/**
 * 计算子网信息:
 * - input 支持 "192.168.1.10/24" / "192.168.1.10" (纯 IP 时用 mask 参数)
 * - mask 支持 "24"、"/24"、"255.255.255.0"
 */
export function calcSubnet(input: string, mask = '24'): SubnetCalcResult | null {
  const s = input.trim();
  if (!s) return null;
  let ipText = s;
  let prefix: number | null = null;
  const slash = s.indexOf('/');
  if (slash >= 0) {
    ipText = s.slice(0, slash).trim();
    prefix = parsePrefixToken(s.slice(slash + 1));
    if (prefix === null) return null;
  } else if (mask.trim() !== '') {
    prefix = parsePrefixToken(mask);
    if (prefix === null) return null;
  } else {
    prefix = 32;
  }
  const ip = parseIpv4(ipText);
  if (!ip) return null;
  const ipInt = parseIpv4Int(ipText);
  if (ipInt === null) return null;
  const info = subnetInfo(ipInt, prefix);
  return {
    ...info,
    ipInt,
    prefixBits: '1'.repeat(prefix) + '0'.repeat(32 - prefix),
    networkBits: intToBinary32(info.networkInt),
    broadcastBits: intToBinary32(info.broadcastInt),
    networkClass: ipClassOf(ipInt),
  };
}

/** 结果格式化为纯文本 (复制用) */
export function formatSubnetText(r: SubnetCalcResult): string {
  return [
    `IP 地址: ${r.ip}`,
    `前缀长度: /${r.prefix}`,
    `子网掩码: ${r.mask}`,
    `通配符掩码: ${r.wildcard}`,
    `网络地址: ${r.network}`,
    `广播地址: ${r.broadcast}`,
    `可用主机范围: ${r.first ?? '—'} ~ ${r.last ?? '—'}`,
    `地址总数: ${r.total}`,
    `可用主机数: ${r.usable}`,
    `地址类别: ${r.networkClass}`,
  ].join('\n');
}

export const SUBNET_PRESETS = [
  { label: '192.168.1.10/24', input: '192.168.1.10/24', mask: '24' },
  { label: '10.0.0.1/8', input: '10.0.0.1/8', mask: '8' },
  { label: '172.16.5.1/16', input: '172.16.5.1/16', mask: '16' },
  { label: '203.0.113.7/30', input: '203.0.113.7/30', mask: '30' },
];

export { intToIpv4 };
