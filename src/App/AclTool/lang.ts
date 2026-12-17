import { createLangPack } from '../../lib/ui-lang';

const { pack, u, uT } = createLangPack('ACL 規則助手', 'ACL Rule Helper', {
  'ACL 规则助手': ['ACL 規則助手', 'ACL Rule Helper'],
  '转换 ACL 规则、检查冲突，并生成设备配置参考。': ['轉換 ACL 規則、檢查衝突，並產生裝置設定參考。', 'Parse ACL rules, check conflicts, and generate device configuration references.'],
  'ACL 规则（每行一条，支持 permit/deny 协议 源 目的 [eq 端口]）': ['ACL 規則（每行一條，支援 permit/deny 協定 來源 目的 [eq 埠]）', 'ACL rules (one per line: permit|deny protocol source destination [eq port])'],
  '解析结果': ['解析結果', 'Parsed rules'],
  '规则数': ['規則數', 'Rules'],
  '错误数': ['錯誤數', 'Errors'],
  '冲突数': ['衝突數', 'Conflicts'],
  '动作': ['動作', 'Action'],
  '协议': ['協定', 'Protocol'],
  '源地址': ['來源位址', 'Source'],
  '目的地址': ['目的位址', 'Destination'],
  '端口': ['埠', 'Port'],
  '行号': ['行號', 'Line'],
  '未发现规则冲突': ['未發現規則衝突', 'No rule conflicts detected'],
  '发现 {n} 处潜在冲突': ['發現 {n} 處潛在衝突', '{n} potential conflicts detected'],
  '第 {a} 行与第 {b} 行: {reason}': ['第 {a} 行與第 {b} 行: {reason}', 'Line {a} and line {b}: {reason}'],
  '解析错误': ['解析錯誤', 'Parse errors'],
  '第 {line} 行: {message}': ['第 {line} 行: {message}', 'Line {line}: {message}'],
  '设备配置参考': ['裝置設定參考', 'Device configuration reference'],
  'Cisco': ['Cisco', 'Cisco'],
  '华为': ['華為', 'Huawei'],
  '复制配置': ['複製設定', 'Copy config'],
  '已复制配置': ['已複製設定', 'Config copied'],
  '规则中没有可用的地址或配置': ['規則中沒有可用的位址或設定', 'No usable rules to generate config'],
});
export default pack;
export { u, uT };
