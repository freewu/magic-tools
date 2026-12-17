import { createLangPack } from '../../lib/ui-lang';

const { pack, u, uT } = createLangPack('子網路速查表', 'Subnet Cheat Sheet', {
  '子网速查表': ['子網路速查表', 'Subnet Cheat Sheet'],
  '按前缀速查掩码、通配符与地址数，可导出 CSV。': ['依前綴速查遮罩、萬用字元與位址數，可匯出 CSV。', 'Look up mask, wildcard and address counts by prefix; export to CSV.'],
  '前缀': ['前綴', 'Prefix'],
  '子网掩码': ['子網路遮罩', 'Subnet mask'],
  '通配符掩码': ['萬用字元遮罩', 'Wildcard mask'],
  '地址总数': ['位址總數', 'Total addresses'],
  '可用主机数': ['可用主機數', 'Usable hosts'],
  '二进制掩码': ['二進位遮罩', 'Binary mask'],
  '导出 CSV': ['匯出 CSV', 'Export CSV'],
  '筛选前缀 (如 24)': ['篩選前綴 (如 24)', 'Filter prefix (e.g. 24)'],
  '全部': ['全部', 'All'],
});
export default pack;
export { u, uT };
