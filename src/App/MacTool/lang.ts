import { createLangPack } from '../../lib/ui-lang';

const { pack, u, uT } = createLangPack('MAC 位址處理', 'MAC Address Tools', {
  'MAC 地址处理': ['MAC 位址處理', 'MAC Address Tools'],
  '批量转换 MAC 四种写法，校验并识别组播、本地管理位。': ['批次轉換 MAC 四種寫法，校驗並識別群播、本地位元。', 'Batch-convert MAC addresses into four formats, validate them and detect multicast / locally administered bits.'],
  '输入 MAC 地址（每行一个，支持 :、-、. 与无分隔写法）': ['輸入 MAC 位址（每行一個，支援 :、-、. 與無分隔寫法）', 'Enter MAC addresses (one per line; supports :, -, . and plain hex)'],
  '冒号格式': ['冒號格式', 'Colon'],
  '连字符格式': ['連字號格式', 'Hyphen'],
  'Cisco 点分': ['Cisco 點分', 'Cisco'],
  '无分隔': ['無分隔', 'Plain'],
  '标记': ['標記', 'Flags'],
  '状态': ['狀態', 'Status'],
  '有效': ['有效', 'Valid'],
  '无效': ['無效', 'Invalid'],
  '组播': ['群播', 'Multicast'],
  '本地管理': ['本地管理', 'Local'],
  '广播': ['廣播', 'Broadcast'],
  '全零': ['全零', 'Zero'],
  '厂商 OUI': ['廠商 OUI', 'OUI'],
  '共 {total} 条，有效 {valid} 条，无效 {invalid} 条': ['共 {total} 條，有效 {valid} 條，無效 {invalid} 條', '{total} entries: {valid} valid, {invalid} invalid'],
  '原始输入': ['原始輸入', 'Input'],
});
export default pack;
export { u, uT };
