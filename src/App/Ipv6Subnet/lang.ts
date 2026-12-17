import { createLangPack } from '../../lib/ui-lang';

const { pack, u, uT } = createLangPack('IPv6 子網路計算器', 'IPv6 Subnet Calculator', {
  'IPv6 子网计算器': ['IPv6 子網路計算器', 'IPv6 Subnet Calculator'],
  '输入 IPv6 前缀，算子网并做压缩、展开。': ['輸入 IPv6 前綴，算子網並做壓縮、展開。', 'Enter an IPv6 prefix to compute subnets with compressed and expanded forms.'],
  'IPv6 地址 / 前缀': ['IPv6 位址 / 前綴', 'IPv6 address / prefix'],
  '目标子网前缀': ['目標子網前綴', 'Target subnet prefix'],
  '无法解析 IPv6 前缀': ['無法解析 IPv6 前綴', 'Cannot parse IPv6 prefix'],
  '目标前缀必须在 0-128 之间': ['目標前綴必須在 0-128 之間', 'Target prefix must be between 0 and 128'],
  '目标前缀不能小于原前缀': ['目標前綴不能小於原前綴', 'Target prefix cannot be shorter than the original prefix'],
  '压缩形式': ['壓縮形式', 'Compressed'],
  '完整展开': ['完整展開', 'Expanded'],
  '网络地址': ['網路位址', 'Network address'],
  '前缀长度': ['前綴長度', 'Prefix length'],
  '子网数量': ['子網數量', 'Subnets'],
  '地址总数': ['位址總數', 'Total addresses'],
  '地址范围': ['位址範圍', 'Range'],
  '子网列表（前 {n} 个）': ['子網列表（前 {n} 個）', 'Subnets (first {n})'],
  '序号': ['序號', '#'],
  '网段 (CIDR)': ['網段 (CIDR)', 'Network (CIDR)'],
  '压缩': ['壓縮', 'Compressed'],
  '展开': ['展開', 'Expanded'],
  '快速示例:': ['快速範例:', 'Quick examples:'],
  '共 {n} 个，仅展示前 {shown} 个': ['共 {n} 個，僅展示前 {shown} 個', '{n} total, showing first {shown}'],
});
export default pack;
export { u, uT };
