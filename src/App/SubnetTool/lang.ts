import { createLangPack } from '../../lib/ui-lang';

const { pack, u, uT } = createLangPack('子網路劃分工具', 'Subnet Splitter', {
  '子网划分工具': ['子網路劃分工具', 'Subnet Splitter'],
  '按子网位数等分网段，生成含可用范围的地址分配表。': ['依子網位數等分網段，產生含可用範圍的位址分配表。', 'Split a network into equal subnets by prefix length and generate an allocation table with usable ranges.'],
  '基础网段 (CIDR)': ['基礎網段 (CIDR)', 'Base network (CIDR)'],
  '目标前缀长度': ['目標前綴長度', 'Target prefix length'],
  '无法解析网段，请输入形如 192.168.1.0/24 的 CIDR': ['無法解析網段，請輸入形如 192.168.1.0/24 的 CIDR', 'Cannot parse the network. Enter a CIDR such as 192.168.1.0/24.'],
  '目标前缀不能小于基础前缀': ['目標前綴不能小於基礎前綴', 'Target prefix cannot be shorter than the base prefix'],
  '子网数量过多（上限 1024），请增大目标前缀': ['子網數量過多（上限 1024），請增大目標前綴', 'Too many subnets (limit 1024). Use a longer target prefix.'],
  '共 {n} 个子网': ['共 {n} 個子網', '{n} subnets'],
  '出口': ['匯出', 'Export'],
  '序号': ['序號', '#'],
  '网络地址': ['網路位址', 'Network'],
  '可用范围': ['可用範圍', 'Usable range'],
  '广播地址': ['廣播位址', 'Broadcast'],
  '子网掩码': ['子網路遮罩', 'Mask'],
  '可用主机数': ['可用主機數', 'Usable hosts'],
  '导出 CSV': ['匯出 CSV', 'Export CSV'],
});
export default pack;
export { u, uT };
