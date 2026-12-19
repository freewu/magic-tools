import { createLangPack } from '../../lib/ui-lang';

const { pack, u, uT } = createLangPack('設定產生器', 'Config Generator', {
  '配置生成器': ['設定產生器', 'Config generator'],
  '生成路由器/交换机配置模板': ['產生路由器／交換器設定範本', 'Generate router and switch configuration templates'],
  '支持华为（Huawei）、华三（H3C）、思科（Cisco）等主流厂商设备配置，包括接口配置、VLAN、路由、ACL、NAT 等。': ['支援華為（Huawei）、華三（H3C）、思科（Cisco）等主流廠商裝置設定，包含介面設定、VLAN、路由、ACL、NAT 等。', 'Supports mainstream vendors (Huawei, H3C, Cisco) covering interfaces, VLAN, routing, ACL and NAT.'],
  '设备类型': ['裝置類型', 'Device type'],
  '配置类型': ['設定類型', 'Config type'],
  '主机名': ['主機名稱', 'Hostname'],
  '生成的配置': ['產生的設定', 'Generated config'],
  '复制配置': ['複製設定', 'Copy config'],
  '已复制': ['已複製', 'Copied'],
  'Cisco 路由器': ['Cisco 路由器', 'Cisco router'],
  'Cisco 交换机': ['Cisco 交換器', 'Cisco switch'],
  '华为 路由器': ['華為 路由器', 'Huawei router'],
  '华为 交换机': ['華為 交換器', 'Huawei switch'],
  'H3C 交换机': ['H3C 交換器', 'H3C switch'],
  '基础配置': ['基礎設定', 'Basic config'],
  'VLAN 配置': ['VLAN 設定', 'VLAN config'],
  'OSPF 配置': ['OSPF 設定', 'OSPF config'],
  'BGP 配置': ['BGP 設定', 'BGP config'],
  'ACL 配置': ['ACL 設定', 'ACL config'],
  'NAT 配置': ['NAT 設定', 'NAT config'],
});
export default pack;
export { u, uT };
