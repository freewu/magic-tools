// 通配符掩码计算器: 掩码 / 反掩码 / CIDR 互转并校验连续性
import {
  parsePrefixToken, parseIpv4Int, ipv4ToInt, intToIpv4, prefixToMaskInt,
  prefixToWildcardInt, maskToPrefix, intToBinary32,
} from '../../lib/netaddr';

export type MaskInputKind = 'prefix' | 'mask' | 'wildcard';

export interface MaskConvertResult {
  kind: MaskInputKind;
  prefix: number;
  subnetMask: string;
  wildcard: string;
  binary: string;
  wildcardBinary: string;
  network: string;
}

/** 把输入解析为三种表示; 非法或非连续返回 null */
export function convertMaskInput(raw: string): MaskConvertResult | null {
  const s = raw.trim();
  if (!s) return null;
  const build = (kind: MaskInputKind, prefix: number): MaskConvertResult => {
    const maskInt = prefixToMaskInt(prefix);
    const wildInt = prefixToWildcardInt(prefix);
    return {
      kind,
      prefix,
      subnetMask: intToIpv4(maskInt),
      wildcard: intToIpv4(wildInt),
      binary: intToBinary32(maskInt),
      wildcardBinary: intToBinary32(wildInt),
      network: `/${prefix}`,
    };
  };
  if (/^\/?\d{1,2}$/.test(s)) {
    const p = parsePrefixToken(s);
    return p === null ? null : build('prefix', p);
  }
  const intVal = parseIpv4Int(s);
  if (intVal === null) return null;
  // 先按子网掩码解释 (连续 1)
  const pMask = maskToPrefix(intVal);
  if (pMask !== null) return build('mask', pMask);
  // 再按通配符解释 (补码为连续 1 掩码)
  const pWild = maskToPrefix((~intVal) >>> 0);
  if (pWild !== null) return build('wildcard', pWild);
  return null;
}

/** 校验点分十进制是否连续 (掩码或通配符) */
export function isContiguousMask(dotted: string): { valid: boolean; kind: MaskInputKind | null } {
  const v = parseIpv4Int(dotted);
  if (v === null) return { valid: false, kind: null };
  if (maskToPrefix(v) !== null) return { valid: true, kind: 'mask' };
  if (maskToPrefix((~v) >>> 0) !== null) return { valid: true, kind: 'wildcard' };
  return { valid: false, kind: null };
}

export const MASK_PRESETS = [
  { label: '/24', value: '/24' },
  { label: '255.255.255.0', value: '255.255.255.0' },
  { label: '0.0.0.255', value: '0.0.0.255' },
  { label: '/30', value: '/30' },
  { label: '0.0.0.15', value: '0.0.0.15' },
];

export { ipv4ToInt };
