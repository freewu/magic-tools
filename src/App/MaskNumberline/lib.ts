// 掩码数轴可视化: 数轴上演示掩码连续 1 位如何切分子网
import { parseIpv4Int, prefixToMaskInt, intToIpv4, subnetInfo } from '../../lib/netaddr';

export interface NumberlineSegment {
  index: number;
  start: string;
  end: string;
  startInt: number;
  endInt: number;
  leftPercent: number;
  widthPercent: number;
  isCurrent: boolean;
}

export interface MaskNumberlineResult {
  ip: string;
  prefix: number;
  mask: string;
  blockSize: number;
  network: string;
  broadcast: string;
  parentPrefix: number;
  parentStart: string;
  parentEnd: string;
  parentSize: number;
  segments: NumberlineSegment[];
  ipPositionPercent: number;
  cutBitPosition: number | null;
}

/** 计算数轴信息: 父网段 (/prefix-1) 被当前掩码切成 2 个子网 */
export function calcNumberline(ipText: string, prefix: number): MaskNumberlineResult | null {
  const ip = parseIpv4Int(ipText.trim());
  if (ip === null) return null;
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > 32) return null;
  const info = subnetInfo(ip, prefix);
  const parentPrefix = prefix === 0 ? 0 : prefix - 1;
  const parentMask = prefixToMaskInt(parentPrefix);
  const parentStart = (ip & parentMask) >>> 0;
  const parentSize = 2 ** (32 - parentPrefix);
  const parentEnd = parentStart + parentSize - 1;
  const segments: NumberlineSegment[] = [];
  if (prefix === 0) {
    segments.push({
      index: 0,
      start: intToIpv4(parentStart),
      end: intToIpv4(parentEnd),
      startInt: parentStart,
      endInt: parentEnd,
      leftPercent: 0,
      widthPercent: 100,
      isCurrent: true,
    });
  } else {
    const half = parentSize / 2;
    for (let i = 0; i < 2; i += 1) {
      const s = parentStart + i * half;
      const e = s + half - 1;
      segments.push({
        index: i,
        start: intToIpv4(s),
        end: intToIpv4(e),
        startInt: s,
        endInt: e,
        leftPercent: i * 50,
        widthPercent: 50,
        isCurrent: s === info.networkInt,
      });
    }
  }
  const ipPositionPercent = ((ip - parentStart) / parentSize) * 100;
  return {
    ip: intToIpv4(ip),
    prefix,
    mask: info.mask,
    blockSize: 2 ** (32 - prefix),
    network: info.network,
    broadcast: info.broadcast,
    parentPrefix,
    parentStart: intToIpv4(parentStart),
    parentEnd: intToIpv4(parentEnd),
    parentSize,
    segments,
    ipPositionPercent,
    cutBitPosition: prefix === 0 ? null : 32 - prefix + 1,
  };
}

/** 前缀下每一位的掩码示意 (1=网络位, 0=主机位) */
export function maskBitStrip(prefix: number): string {
  return '1'.repeat(prefix) + '0'.repeat(32 - prefix);
}

export const NUMBERLINE_PREFIXES = [ 8, 16, 24, 26, 30 ];
