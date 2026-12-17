import { createLangPack } from '../../lib/ui-lang';

const { pack, u, uT } = createLangPack('IPAM 位址規劃器', 'IPAM Address Planner', {
  'IPAM 地址规划器': ['IPAM 位址規劃器', 'IPAM Address Planner'],
  '管理基础网段内的子网分配，检测重叠并寻找下一个可用子网。': ['管理基礎網段內的子網分配，偵測重疊並尋找下一個可用子網。', 'Manage subnet allocations inside a base network, detect overlaps, and find the next free subnet.'],
  '基础网段 CIDR': ['基礎網段 CIDR', 'Base network CIDR'],
  '子网分配（每行: 名称 CIDR）': ['子網分配（每行: 名稱 CIDR）', 'Allocations (per line: name CIDR)'],
  '期望下一个子网前缀': ['期望下一個子網前綴', 'Next free subnet prefix'],
  '基础网段非法': ['基礎網段非法', 'Invalid base network'],
  '无效行': ['無效行', 'Invalid lines'],
  '重叠': ['重疊', 'Overlap'],
  '无重叠': ['無重疊', 'No overlap'],
  '超出基础网段': ['超出基礎網段', 'Outside base network'],
  '基础网段': ['基礎網段', 'Base network'],
  '地址总数': ['位址總數', 'Total addresses'],
  '已分配': ['已分配', 'Allocated'],
  '空闲': ['空閒', 'Free'],
  '利用率': ['利用率', 'Utilization'],
  '下一个可用子网': ['下一個可用子網', 'Next free subnet'],
  '无可用子网': ['無可用子網', 'No free subnet available'],
  '分配清单': ['分配清單', 'Allocations'],
  '空闲范围': ['空閒範圍', 'Free ranges'],
  '名称': ['名稱', 'Name'],
  '网段': ['網段', 'Network'],
  '地址数': ['位址數', 'Addresses'],
  '状态': ['狀態', 'Status'],
  '正常': ['正常', 'OK'],
  '范围': ['範圍', 'Range'],
  '大小': ['大小', 'Size'],
});
export default pack;
export { u, uT };
