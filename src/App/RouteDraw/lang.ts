import { createLangPack } from '../../lib/ui-lang';

const { pack, u, uT } = createLangPack('路由路徑繪圖器', 'Route Path Drawer', {
  '路由路径绘图器': ['路由路徑繪圖器', 'Route Path Drawer'],
  '按路由表画出转发路径，演示最长前缀匹配。': ['依路由表畫出轉送路徑，展示最長前綴匹配。', 'Draw the forwarding path from a routing table and demonstrate longest-prefix match.'],
  '目的地址': ['目的位址', 'Destination address'],
  '路由表（每行: CIDR 下一跳 [度量值] [接口]）': ['路由表（每行: CIDR 下一跳 [度量值] [介面]）', 'Routing table (per line: CIDR next-hop [metric] [iface])'],
  '目的地址非法，请输入合法 IPv4 地址': ['目的位址非法，請輸入合法 IPv4 位址', 'Invalid destination. Enter a valid IPv4 address.'],
  '无效行': ['無效行', 'Invalid lines'],
  '重复网段': ['重複網段', 'Duplicate networks'],
  '转发路径': ['轉送路徑', 'Forwarding path'],
  '最佳匹配': ['最佳匹配', 'Best match'],
  '无匹配路由 (丢包)': ['無匹配路由 (丟包)', 'No matching route (dropped)'],
  '路由表候选': ['路由表候選', 'Route candidates'],
  '网段': ['網段', 'Network'],
  '下一跳': ['下一跳', 'Next hop'],
  '度量值': ['度量值', 'Metric'],
  '接口': ['介面', 'Interface'],
  '匹配': ['匹配', 'Match'],
  '结果': ['結果', 'Result'],
  '命中': ['命中', 'Hit'],
  '最长前缀': ['最長前綴', 'Longest prefix'],
  '未命中': ['未命中', 'Miss'],
  '目标': ['目標', 'Target'],
  '出接口': ['出介面', 'Egress interface'],
  '直连投递': ['直連投遞', 'Direct delivery'],
});
export default pack;
export { u, uT };
