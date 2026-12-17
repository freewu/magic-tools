import { createLangPack } from '../../lib/ui-lang';

const { pack, u, uT } = createLangPack('萬用字元遮罩計算器', 'Wildcard Mask Calculator', {
  '通配符掩码计算器': ['萬用字元遮罩計算器', 'Wildcard Mask Calculator'],
  '掩码、通配符、CIDR 三种写法互转并校验连续性。': ['遮罩、萬用字元、CIDR 三種寫法互轉並校驗連續性。', 'Convert between subnet mask, wildcard mask and CIDR, and verify contiguity.'],
  '输入掩码 / 通配符 / 前缀': ['輸入遮罩 / 萬用字元 / 前綴', 'Enter mask / wildcard / prefix'],
  '例如 24、255.255.255.0 或 0.0.0.255': ['例如 24、255.255.255.0 或 0.0.0.255', 'e.g. 24, 255.255.255.0 or 0.0.0.255'],
  '无法识别该掩码（非连续 1/0），请输入合法的 CIDR 前缀或点分掩码': ['無法識別該遮罩（非連續 1/0），請輸入合法的 CIDR 前綴或點分遮罩', 'Unrecognized mask (not contiguous 1/0). Enter a valid CIDR prefix or dotted mask.'],
  '识别类型': ['識別類型', 'Detected type'],
  '前缀长度': ['前綴長度', 'Prefix length'],
  '子网掩码': ['子網路遮罩', 'Subnet mask'],
  '通配符掩码': ['萬用字元遮罩', 'Wildcard mask'],
  '掩码二进制': ['遮罩二進位', 'Mask binary'],
  '通配符二进制': ['萬用字元二進位', 'Wildcard binary'],
  '前缀 (CIDR)': ['前綴 (CIDR)', 'Prefix (CIDR)'],
  '子网掩码 (mask)': ['子網路遮罩 (mask)', 'Subnet mask'],
  '通配符 (wildcard)': ['萬用字元 (wildcard)', 'Wildcard'],
  '快速示例:': ['快速範例:', 'Quick examples:'],
});
export default pack;
export { u, uT };
