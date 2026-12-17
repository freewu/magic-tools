// MAC 地址处理: 批量转换四种写法, 校验并识别组播/本地管理位
export interface MacRow {
  input: string;
  valid: boolean;
  colon: string;
  hyphen: string;
  cisco: string;
  plain: string;
  isMulticast: boolean;
  isLocal: boolean;
  isBroadcast: boolean;
  isZero: boolean;
  oui: string;
}

/** 解析 MAC 为 12 位小写十六进制; 支持 : - . 空格分隔或纯十六进制 */
export function normalizeMac(input: string): string | null {
  const s = input.trim();
  if (!s) return null;
  if (!/^[0-9a-fA-F:.\-\s]+$/.test(s)) return null;
  const hex = s.replace(/[:.\-\s]/g, '').toLowerCase();
  if (hex.length !== 12 || !/^[0-9a-f]{12}$/.test(hex)) return null;
  return hex;
}

export function analyzeMac(input: string): MacRow {
  const hex = normalizeMac(input);
  if (!hex) {
    return {
      input,
      valid: false,
      colon: '',
      hyphen: '',
      cisco: '',
      plain: '',
      isMulticast: false,
      isLocal: false,
      isBroadcast: false,
      isZero: false,
      oui: '',
    };
  }
  const bytes = hex.match(/.{2}/g) as string[];
  const first = parseInt(bytes[0], 16);
  const isBroadcast = hex === 'ffffffffffff';
  const isZero = hex === '000000000000';
  return {
    input,
    valid: true,
    colon: bytes.join(':'),
    hyphen: bytes.join('-'),
    cisco: `${bytes.slice(0, 2).join('')}.${bytes.slice(2, 4).join('')}.${bytes.slice(4, 6).join('')}`,
    plain: hex,
    isMulticast: (first & 1) === 1,
    isLocal: (first & 2) === 2,
    isBroadcast,
    isZero,
    oui: bytes.slice(0, 3).join('').toUpperCase(),
  };
}

/** 批量解析: 按行/逗号切分 */
export function analyzeMacBatch(text: string): MacRow[] {
  const tokens = text.split(/[\n,;]+/).map((s) => s.trim()).filter(Boolean);
  return tokens.map(analyzeMac);
}

export const MAC_SAMPLE = [
  '00:1A:2B:3C:4D:5E',
  'aabb.ccdd.eeff',
  '01-00-5E-00-00-01',
  'FF:FF:FF:FF:FF:FF',
  '00-00-00-00-00-00',
  'zz:11:22:33:44:55',
].join('\n');
