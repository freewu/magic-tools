import { createLangPack } from '../../lib/ui-lang';

const { pack, u, uT } = createLangPack('路由彙總計算器', 'Route Summarizer', {
  '路由汇总计算器': ['路由彙總計算器', 'Route Summarizer'],
  '输入多个网段，计算可汇总的最小 CIDR 路由。': ['輸入多個網段，計算可彙總的最小 CIDR 路由。', 'Enter multiple networks to compute the smallest summarized CIDR routes.'],
  '输入网段（每行一个，或空格/逗号分隔）': ['輸入網段（每行一個，或空格/逗號分隔）', 'Enter networks (one per line, or space/comma separated)'],
  '原始网段': ['原始網段', 'Input networks'],
  '汇总路由': ['彙總路由', 'Summarized routes'],
  '汇总后 {n} 条路由，覆盖 {total} 个地址': ['彙總後 {n} 條路由，覆蓋 {total} 個位址', '{n} summarized routes covering {total} addresses'],
  '网段': ['網段', 'Network'],
  '起始地址': ['起始位址', 'Start'],
  '结束地址': ['結束位址', 'End'],
  '地址数': ['位址數', 'Addresses'],
  '合法网段': ['合法網段', 'Valid networks'],
  '无效输入': ['無效輸入', 'Invalid input'],
  '无有效网段': ['無有效網段', 'No valid networks'],
});
export default pack;
export { u, uT };
