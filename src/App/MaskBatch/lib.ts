// 掩码批量转换: 多行掩码批量互转子网掩码、反掩码与 CIDR
import {
  parseIpv4Int, intToIpv4, prefixToMaskInt, prefixToWildcardInt, maskToPrefix, intToBinary32,
} from '../../lib/netaddr';

export interface MaskBatchRow {
  input: string;
  valid: boolean;
  prefix: number | null;
  subnetMask: string;
  wildcard: string;
  binary: string;
}

/** 解析单行掩码 (前缀 / 点分掩码 / 通配符) */
export function convertMaskToken(raw: string): MaskBatchRow {
  const s = raw.trim();
  const empty: MaskBatchRow = { input: s, valid: false, prefix: null, subnetMask: '', wildcard: '', binary: '' };
  if (!s) return empty;
  const build = (prefix: number): MaskBatchRow => {
    const maskInt = prefixToMaskInt(prefix);
    return {
      input: s,
      valid: true,
      prefix,
      subnetMask: intToIpv4(maskInt),
      wildcard: intToIpv4(prefixToWildcardInt(prefix)),
      binary: intToBinary32(maskInt),
    };
  };
  if (/^\/?\d{1,2}$/.test(s)) {
    const p = Number(s.replace(/^\//, ''));
    if (p >= 0 && p <= 32) return build(p);
    return empty;
  }
  const v = parseIpv4Int(s);
  if (v === null) return empty;
  const pMask = maskToPrefix(v);
  if (pMask !== null) return build(pMask);
  const pWild = maskToPrefix((~v) >>> 0);
  if (pWild !== null) return build(pWild);
  return empty;
}

/** 批量解析: 支持换行 / 逗号 / 空格 */
export function convertMaskBatch(text: string): { rows: MaskBatchRow[]; valid: number; invalid: number } {
  const tokens = text.split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean);
  const rows = tokens.map(convertMaskToken);
  const valid = rows.filter((r) => r.valid).length;
  return { rows, valid, invalid: rows.length - valid };
}

export const MASK_BATCH_SAMPLE = [
  '/24',
  '255.255.255.192',
  '0.0.0.255',
  '/30',
  '0.0.255.255',
  '255.0.255.0',
].join('\n');
