import { createLangPack } from '../../lib/ui-lang';

const { pack, u, uT } = createLangPack('IP 協定號查詢', 'IP Protocol Lookup', {
  'IP 协议号查询': ['IP 協定號查詢', 'IP Protocol Lookup'],
  '按协议号或名称双向查 IANA 协议表与 RFC。': ['依協定號或名稱雙向查 IANA 協定表與 RFC。', 'Search the IANA protocol table and RFCs by protocol number or name.'],
  '搜索协议号或名称（如 6、TCP、icmp）': ['搜尋協定號或名稱（如 6、TCP、icmp）', 'Search protocol number or name (e.g. 6, TCP, icmp)'],
  '协议号': ['協定號', 'Number'],
  '关键字': ['關鍵字', 'Keyword'],
  '名称': ['名稱', 'Name'],
  'RFC': ['RFC', 'RFC'],
  '匹配 {n} 条': ['符合 {n} 筆', '{n} matches'],
  '未找到匹配的协议': ['找不到符合的協定', 'No matching protocol found'],
  '快速查询:': ['快速查詢:', 'Quick search:'],
});
export default pack;
export { u, uT };
