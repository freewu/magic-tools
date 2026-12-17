import { createLangPack } from '../../lib/ui-lang';

const { pack, u, uT } = createLangPack('VLAN 規劃工具', 'VLAN Planner', {
  'VLAN 规划工具': ['VLAN 規劃工具', 'VLAN Planner'],
  '按基础网段批量切分 VLAN 网段，生成规划表与设备配置骨架。': ['依基礎網段批次切分 VLAN 網段，產生規劃表與裝置設定骨架。', 'Split a base network into VLAN subnets in batch and generate a plan table plus device config skeleton.'],
  '基础网段 (CIDR)': ['基礎網段 (CIDR)', 'Base network (CIDR)'],
  '起始 VLAN ID': ['起始 VLAN ID', 'Start VLAN ID'],
  '数量': ['數量', 'Count'],
  '目标前缀 (留空自动)': ['目標前綴 (留空自動)', 'Target prefix (auto if empty)'],
  '无法解析基础网段': ['無法解析基礎網段', 'Cannot parse base network'],
  'VLAN 数量需为 1-256': ['VLAN 數量需為 1-256', 'VLAN count must be 1–256'],
  '起始 VLAN ID 需为 1-4094': ['起始 VLAN ID 需為 1-4094', 'Start VLAN ID must be 1–4094'],
  'VLAN ID 超出 4094 上限': ['VLAN ID 超出 4094 上限', 'VLAN IDs exceed 4094'],
  '目标前缀不能小于基础前缀或超出 32': ['目標前綴不能小於基礎前綴或超出 32', 'Target prefix must be within base prefix–32'],
  '目标前缀不足以容纳指定数量': ['目標前綴不足以容納指定數量', 'Target prefix cannot accommodate the requested count'],
  '规划结果': ['規劃結果', 'Plan'],
  'VLAN ID': ['VLAN ID', 'VLAN ID'],
  '名称': ['名稱', 'Name'],
  '网段': ['網段', 'Network'],
  '掩码': ['遮罩', 'Mask'],
  '网关': ['閘道', 'Gateway'],
  '可用范围': ['可用範圍', 'Usable range'],
  '设备配置骨架': ['裝置設定骨架', 'Device config skeleton'],
  'Cisco': ['Cisco', 'Cisco'],
  '华为': ['華為', 'Huawei'],
  '复制配置': ['複製設定', 'Copy config'],
  '已复制配置': ['已複製設定', 'Config copied'],
  '导出 CSV': ['匯出 CSV', 'Export CSV'],
  '自动前缀 /{p}': ['自動前綴 /{p}', 'Auto prefix /{p}'],
});
export default pack;
export { u, uT };
