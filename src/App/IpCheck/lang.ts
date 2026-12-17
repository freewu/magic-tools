import { createLangPack } from '../../lib/ui-lang';

const { pack, u, uT } = createLangPack('公網/私網 IP 判斷', 'Public / Private IP Checker', {
  '公网/私网 IP 判断': ['公網/私網 IP 判斷', 'Public / Private IP Checker'],
  '判断 IPv4 是公网、私网还是 CGNAT 等特殊段。': ['判斷 IPv4 是公網、私網還是 CGNAT 等特殊網段。', 'Classify IPv4 addresses as public, private, CGNAT, or other special ranges.'],
  'IP 列表（每行一个，支持批量）': ['IP 清單（每行一個，支援批次）', 'IP list (one per line, batch supported)'],
  '公网': ['公網', 'Public'],
  '私网 (RFC 1918)': ['私網 (RFC 1918)', 'Private (RFC 1918)'],
  'CGNAT (运营商级 NAT)': ['CGNAT (電信商級 NAT)', 'CGNAT'],
  '环回地址': ['迴環位址', 'Loopback'],
  '链路本地': ['鏈路本地', 'Link-local'],
  '组播地址': ['群播位址', 'Multicast'],
  '受限广播': ['受限廣播', 'Limited broadcast'],
  '文档示例段': ['文件範例段', 'Documentation'],
  '基准测试段': ['基準測試段', 'Benchmark'],
  '保留地址': ['保留位址', 'Reserved'],
  '非法地址': ['非法位址', 'Invalid'],
  'IP 地址': ['IP 位址', 'IP address'],
  '类别': ['類別', 'Category'],
  '所属网段': ['所屬網段', 'Range'],
  '说明': ['說明', 'Note'],
  'RFC': ['RFC', 'RFC'],
  '其余地址空间': ['其餘位址空間', 'Rest of IPv4 space'],
  'PASS': ['PASS', 'PASS'],
  '汇总': ['彙總', 'Summary'],
  '非法输入': ['非法輸入', 'Invalid input'],
  '共 {n} 个地址': ['共 {n} 個位址', '{n} addresses'],
});
export default pack;
export { u, uT };
