import { createLangPack } from '../../lib/ui-lang';

const { pack, u, uT } = createLangPack('網段重疊批次檢測器', 'CIDR Overlap Detector', {
  '网段重叠批量检测器': ['網段重疊批次檢測器', 'CIDR Overlap Detector'],
  '批量检测多个网段之间的重叠并给出重叠范围，可导出报告。': ['批次檢測多個網段之間的重疊並給出重疊範圍，可匯出報告。', 'Batch-detect overlaps among networks with overlap ranges and export a report.'],
  '输入网段（每行一个 CIDR）': ['輸入網段（每行一個 CIDR）', 'Enter networks (one CIDR per line)'],
  '导出报告 CSV': ['匯出報告 CSV', 'Export report CSV'],
  '共 {n} 个有效网段，发现 {pairs} 处重叠，{groups} 个冲突组': ['共 {n} 個有效網段，發現 {pairs} 處重疊，{groups} 個衝突組', '{n} valid networks, {pairs} overlaps, {groups} conflict groups'],
  '未发现网段重叠': ['未發現網段重疊', 'No network overlaps found'],
  '有效网段': ['有效網段', 'Valid networks'],
  '无效输入': ['無效輸入', 'Invalid input'],
  '状态': ['狀態', 'Status'],
  '网段': ['網段', 'Network'],
  '范围': ['範圍', 'Range'],
  '地址数': ['位址數', 'Addresses'],
  '有效': ['有效', 'Valid'],
  '无效': ['無效', 'Invalid'],
  '重叠明细': ['重疊明細', 'Overlap details'],
  '网段 A': ['網段 A', 'Network A'],
  '网段 B': ['網段 B', 'Network B'],
  '重叠范围': ['重疊範圍', 'Overlap range'],
  '重叠地址数': ['重疊位址數', 'Overlap size'],
  '冲突组': ['衝突組', 'Conflict groups'],
  '成员': ['成員', 'Members'],
  '冲突组范围': ['衝突組範圍', 'Group range'],
});
export default pack;
export { u, uT };
