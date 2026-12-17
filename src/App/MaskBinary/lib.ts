// 掩码二进制可视化: 把 CIDR 展开成 32 位色块, 支持点任意位改前缀
import { parseCidr, intToBinary32, prefixToMaskInt, subnetInfo, intToIpv4 } from '../../lib/netaddr';

export interface BinaryBit {
  index: number;
  position: number;
  maskBit: string;
  ipBit: string;
  netBit: string;
  isNetwork: boolean;
}

export interface MaskBinaryResult {
  ip: string;
  prefix: number;
  network: string;
  broadcast: string;
  mask: string;
  wildcard: string;
  ipBinary: string;
  maskBinary: string;
  networkBinary: string;
  bits: BinaryBit[];
}

/** 生成 32 位逐位信息 */
export function buildMaskBinary(cidr: string): MaskBinaryResult | null {
  const parsed = parseCidr(cidr);
  if (!parsed) return null;
  const info = subnetInfo(parsed.ip, parsed.prefix);
  const ipBin = intToBinary32(parsed.ip);
  const maskBin = intToBinary32(prefixToMaskInt(parsed.prefix));
  const netBin = intToBinary32(info.networkInt);
  const bits: BinaryBit[] = [];
  for (let i = 0; i < 32; i += 1) {
    bits.push({
      index: i,
      position: 32 - i,
      maskBit: maskBin[i],
      ipBit: ipBin[i],
      netBit: netBin[i],
      isNetwork: i < parsed.prefix,
    });
  }
  return {
    ip: intToIpv4(parsed.ip),
    prefix: parsed.prefix,
    network: info.network,
    broadcast: info.broadcast,
    mask: info.mask,
    wildcard: info.wildcard,
    ipBinary: ipBin,
    maskBinary: maskBin,
    networkBinary: netBin,
    bits,
  };
}

/** 点击第 index 位 (0 起, 从左到右) 对应的新前缀 */
export function prefixForBit(index: number): number {
  return Math.min(32, Math.max(0, index + 1));
}
