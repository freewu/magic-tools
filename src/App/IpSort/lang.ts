import { createLangPack } from '../../lib/ui-lang';

const { pack, u, uT } = createLangPack('IP 位址排序', 'IP Address Sorter', {
  'IP 地址排序': ['IP 位址排序', 'IP Address Sorter'],
  '批量按 IPv4 数值顺序排序，方便整理地址清单。': ['批次依 IPv4 數值順序排序，方便整理位址清單。', 'Sort IPv4 addresses numerically in batch to tidy address lists.'],
  '输入 IP 地址（每行一个，或空格/逗号分隔）': ['輸入 IP 位址（每行一個，或空格/逗號分隔）', 'Enter IP addresses (one per line, or space/comma separated)'],
  '去重': ['去重', 'Deduplicate'],
  '降序': ['降序', 'Descending'],
  '保留前缀': ['保留前綴', 'Keep prefix'],
  '复制结果': ['複製結果', 'Copy result'],
  '已复制结果': ['已複製結果', 'Result copied'],
  '共 {total} 条：有效 {valid}，无效 {invalid}，重复 {dup}': ['共 {total} 條：有效 {valid}，無效 {invalid}，重複 {dup}', '{total} entries: {valid} valid, {invalid} invalid, {dup} duplicate(s)'],
  '序号': ['序號', '#'],
  'IP 地址': ['IP 位址', 'IP address'],
  '数值': ['數值', 'Integer'],
  '二进制': ['二進位', 'Binary'],
  '无效输入': ['無效輸入', 'Invalid input'],
  '无有效 IP': ['無有效 IP', 'No valid IPs'],
  '排序结果': ['排序結果', 'Sorted result'],
});
export default pack;
export { u, uT };
