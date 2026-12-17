import { createLangPack } from '../../lib/ui-lang';

const { pack, u, uT } = createLangPack('連接埠速率雙工看板', 'Port Speed & Duplex Board', {
  '端口速率双工看板': ['連接埠速率雙工看板', 'Port Speed & Duplex Board'],
  '录入端口速率与双工，标出半双工与速率不匹配。': ['錄入連接埠速率與雙工，標出半雙工與速率不匹配。', 'Enter port speed and duplex to highlight half-duplex and speed mismatches.'],
  '端口列表（每行: 端口 速率 双工）': ['連接埠列表（每行: 連接埠 速率 雙工）', 'Port list (per line: port speed duplex)'],
  '期望速率': ['期望速率', 'Expected speed'],
  '端口': ['連接埠', 'Port'],
  '速率': ['速率', 'Speed'],
  '双工': ['雙工', 'Duplex'],
  '全双工': ['全雙工', 'Full'],
  '半双工': ['半雙工', 'Half'],
  '状态': ['狀態', 'Status'],
  '正常': ['正常', 'OK'],
  '速率不匹配': ['速率不匹配', 'Speed mismatch'],
  '半双工告警': ['半雙工告警', 'Half-duplex warning'],
  '待检查': ['待檢查', 'Pending'],
  '共 {n} 个端口，正常 {ok}，半双工 {half}，速率不匹配 {mismatch}': ['共 {n} 個連接埠，正常 {ok}，半雙工 {half}，速率不匹配 {mismatch}', '{n} ports: {ok} OK, {half} half-duplex, {mismatch} speed mismatch'],
  '无效行': ['無效行', 'Invalid lines'],
  '示例: Gi0/1 1000 full': ['範例: Gi0/1 1000 full', 'Example: Gi0/1 1000 full'],
});
export default pack;
export { u, uT };
