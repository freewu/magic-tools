import { createLangPack } from '../../lib/ui-lang';

const { pack, u, uT } = createLangPack('AS 號校驗', 'AS Number Checker', {
  'AS 号校验': ['AS 號校驗', 'AS Number Checker'],
  '校验 AS 号范围，区分公有/私有，附 BGP 配置。': ['校驗 AS 號範圍，區分公有/私有，附 BGP 設定。', 'Validate AS numbers, classify public/private, and include BGP config.'],
  '输入 AS 号（每行一个，支持 65001 / AS65001 / 1.10）': ['輸入 AS 號（每行一個，支援 65001 / AS65001 / 1.10）', 'Enter AS numbers (one per line: 65001, AS65001 or 1.10)'],
  '原始输入': ['原始輸入', 'Input'],
  '状态': ['狀態', 'Status'],
  '类型': ['類型', 'Type'],
  'ASN': ['ASN', 'ASN'],
  'ASDOT': ['ASDOT', 'ASDOT'],
  '说明': ['說明', 'Note'],
  '有效': ['有效', 'Valid'],
  '无效': ['無效', 'Invalid'],
  '公有': ['公有', 'Public'],
  '私有': ['私有', 'Private'],
  '保留': ['保留', 'Reserved'],
  '文档': ['文件', 'Documentation'],
  '共 {total} 个：有效 {valid}，无效/保留 {invalid}，私有 {priv}': ['共 {total} 個：有效 {valid}，無效/保留 {invalid}，私有 {priv}', '{total} entries: {valid} valid, {invalid} invalid/reserved, {priv} private'],
  'BGP 配置参考（作用于首个有效 AS）': ['BGP 設定參考（作用於首個有效 AS）', 'BGP config reference (using first valid AS)'],
  '对端 IP': ['對端 IP', 'Peer IP'],
  'Cisco': ['Cisco', 'Cisco'],
  '华为': ['華為', 'Huawei'],
  '复制配置': ['複製設定', 'Copy config'],
  '已复制配置': ['已複製設定', 'Config copied'],
});
export default pack;
export { u, uT };
