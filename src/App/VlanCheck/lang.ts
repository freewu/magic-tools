import { createLangPack } from '../../lib/ui-lang';

const { pack, u, uT } = createLangPack('VLAN ID 校驗', 'VLAN ID Validator', {
  'VLAN ID 校验': ['VLAN ID 校驗', 'VLAN ID Validator'],
  '检查 VLAN ID 是否有效，并识别常见保留范围。': ['檢查 VLAN ID 是否有效，並識別常見保留範圍。', 'Check whether VLAN IDs are valid and identify common reserved ranges.'],
  '输入 VLAN ID（每行一个或逗号分隔）': ['輸入 VLAN ID（每行一個或逗號分隔）', 'Enter VLAN IDs (one per line or comma separated)'],
  'VLAN ID': ['VLAN ID', 'VLAN ID'],
  '状态': ['狀態', 'Status'],
  '类型': ['類型', 'Type'],
  '说明': ['說明', 'Note'],
  '有效': ['有效', 'Valid'],
  '无效': ['無效', 'Invalid'],
  '标准范围': ['標準範圍', 'Standard'],
  '保留范围': ['保留範圍', 'Reserved'],
  '扩展范围': ['擴展範圍', 'Extended'],
  '重复': ['重複', 'Duplicate'],
  '共 {total} 个：有效 {valid}，无效 {invalid}，保留/扩展 {reserved}，重复 {dups}': ['共 {total} 個：有效 {valid}，無效 {invalid}，保留/擴展 {reserved}，重複 {dups}', '{total} entries: {valid} valid, {invalid} invalid, {reserved} reserved/extended, {dups} duplicate(s)'],
});
export default pack;
export { u, uT };
