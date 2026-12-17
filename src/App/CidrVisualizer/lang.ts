import { createLangPack } from '../../lib/ui-lang';

const { pack, u, uT } = createLangPack('CIDR 位址空間視覺化', 'CIDR Address Space Visualizer', {
  'CIDR 地址空间可视化': ['CIDR 位址空間視覺化', 'CIDR Address Space Visualizer'],
  '把网段画成地址空间色块，看出重叠与浪费。': ['把網段畫成位址空間色塊，看出重疊與浪費。', 'Draw networks as address-space blocks to reveal overlaps and waste.'],
  '输入网段（每行一个 CIDR）': ['輸入網段（每行一個 CIDR）', 'Enter networks (one CIDR per line)'],
  '地址空间': ['位址空間', 'Address space'],
  '范围': ['範圍', 'Range'],
  '地址数': ['位址數', 'Addresses'],
  '重叠对象': ['重疊對象', 'Overlaps with'],
  '无重叠': ['無重疊', 'No overlap'],
  '分配总数': ['分配總數', 'Assigned'],
  '去重覆盖': ['去重覆蓋', 'Union'],
  '重叠地址': ['重疊位址', 'Overlap'],
  '空间利用率': ['空間利用率', 'Utilization'],
  '无效输入': ['無效輸入', 'Invalid input'],
  '重叠明细': ['重疊明細', 'Overlap details'],
  '网段 A': ['網段 A', 'Network A'],
  '网段 B': ['網段 B', 'Network B'],
  '重叠范围': ['重疊範圍', 'Overlap range'],
  '重叠地址数': ['重疊位址數', 'Overlap size'],
  '共 {n} 个网段，跨度 {span} 个地址': ['共 {n} 個網段，跨度 {span} 個位址', '{n} networks spanning {span} addresses'],
  '未发现重叠': ['未發現重疊', 'No overlaps found'],
  '地址空间占比 {p}%': ['位址空間佔比 {p}%', '{p}% of address space'],
});
export default pack;
export { u, uT };
