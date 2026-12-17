import { createLangPack } from '../../lib/ui-lang';

const { pack, u, uT } = createLangPack('VLAN 隔離視覺化', 'VLAN Isolation Visualizer', {
  'VLAN 隔离可视化': ['VLAN 隔離視覺化', 'VLAN Isolation Visualizer'],
  '编排端口 VLAN 与 Trunk，画出广播域隔离。': ['編排連接埠 VLAN 與 Trunk，畫出廣播域隔離。', 'Configure port VLANs and trunks to visualize broadcast-domain isolation.'],
  '端口编排（每行: 端口 access/trunk VLAN）': ['連接埠編排（每行: 連接埠 access/trunk VLAN）', 'Port config (per line: port access/trunk VLAN)'],
  '格式示例: Gi0/1 access 10 / Gi0/24 trunk 10,20,30': ['格式範例: Gi0/1 access 10 / Gi0/24 trunk 10,20,30', 'Format: Gi0/1 access 10 / Gi0/24 trunk 10,20,30'],
  '广播域数量': ['廣播域數量', 'Broadcast domains'],
  'Trunk 端口': ['Trunk 連接埠', 'Trunk ports'],
  'Trunk 承载 VLAN': ['Trunk 承載 VLAN', 'Trunk VLANs'],
  '端口总数': ['連接埠總數', 'Total ports'],
  '广播域隔离视图': ['廣播域隔離視圖', 'Broadcast domain view'],
  '广播域 {v}': ['廣播域 {v}', 'Broadcast domain {v}'],
  'Access 端口': ['Access 連接埠', 'Access ports'],
  '不同 VLAN 的 Access 端口互相隔离，Trunk 端口同时承载多个 VLAN。': ['不同 VLAN 的 Access 連接埠互相隔離，Trunk 連接埠同時承載多個 VLAN。', 'Access ports in different VLANs are isolated; trunk ports carry multiple VLANs.'],
  '无效行': ['無效行', 'Invalid lines'],
  '重复端口已忽略': ['重複連接埠已忽略', 'Duplicate ports ignored'],
  '端口': ['連接埠', 'Port'],
  '模式': ['模式', 'Mode'],
  'VLAN': ['VLAN', 'VLAN'],
  '允许 VLAN': ['允許 VLAN', 'Allowed VLANs'],
  '端口清单': ['連接埠清單', 'Port list'],
  '无 Access 端口的 VLAN 不计入广播域数量': ['無 Access 連接埠的 VLAN 不計入廣播域數量', 'VLANs without access ports are not counted as broadcast domains'],
});
export default pack;
export { u, uT };
