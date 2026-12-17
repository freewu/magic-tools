import { createLangPack } from '../../lib/ui-lang';

const { pack, u, uT } = createLangPack('遮罩批次轉換', 'Batch Mask Converter', {
  '掩码批量转换': ['遮罩批次轉換', 'Batch Mask Converter'],
  '多行掩码批量互转子网掩码、反掩码与 CIDR。': ['多行遮罩批次互轉子網路遮罩、反遮罩與 CIDR。', 'Batch convert subnet masks, wildcard masks and CIDR prefixes line by line.'],
  '输入掩码（每行一个，可为前缀 / 点分掩码 / 通配符）': ['輸入遮罩（每行一個，可為前綴 / 點分遮罩 / 萬用字元）', 'Enter masks (one per line: prefix, dotted mask or wildcard)'],
  '原始输入': ['原始輸入', 'Input'],
  '状态': ['狀態', 'Status'],
  '前缀': ['前綴', 'Prefix'],
  '子网掩码': ['子網路遮罩', 'Subnet mask'],
  '反掩码': ['反遮罩', 'Wildcard'],
  '二进制': ['二進位', 'Binary'],
  '有效': ['有效', 'Valid'],
  '无效': ['無效', 'Invalid'],
  '共 {total} 行：有效 {valid}，无效 {invalid}': ['共 {total} 行：有效 {valid}，無效 {invalid}', '{total} lines: {valid} valid, {invalid} invalid'],
});
export default pack;
export { u, uT };
