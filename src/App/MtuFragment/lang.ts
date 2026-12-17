import { createLangPack } from '../../lib/ui-lang';

const { pack, u, uT } = createLangPack('MTU 分片視覺化', 'MTU Fragmentation Visualizer', {
  'MTU 分片可视化': ['MTU 分片視覺化', 'MTU Fragmentation Visualizer'],
  '设定 MTU 与报文大小，演示 IPv4 分片与 DF 置位。': ['設定 MTU 與封包大小，展示 IPv4 分片與 DF 置位。', 'Set MTU and packet size to visualize IPv4 fragmentation and the DF flag.'],
  '报文总长度 (字节)': ['封包總長度 (位元組)', 'Total packet size (bytes)'],
  'MTU (字节)': ['MTU (位元組)', 'MTU (bytes)'],
  '禁止分片 DF': ['禁止分片 DF', 'Don\'t Fragment (DF)'],
  '报文非法：长度需大于 20 且不超过 65535': ['封包非法：長度需大於 20 且不超過 65535', 'Invalid packet: length must be > 20 and <= 65535'],
  'MTU 非法：需大于 20 且不超过 65535': ['MTU 非法：需大於 20 且不超過 65535', 'Invalid MTU: must be > 20 and <= 65535'],
  '无需分片': ['無需分片', 'No fragmentation needed'],
  '需要分片': ['需要分片', 'Fragmentation required'],
  '已被丢弃': ['已被丟棄', 'Packet dropped'],
  '分片数': ['分片數', 'Fragments'],
  '净荷长度': ['淨荷長度', 'Payload length'],
  '每片最大净荷': ['每片最大淨荷', 'Max payload per fragment'],
  '片偏移': ['片偏移', 'Offset'],
  '分片': ['分片', 'Fragment'],
  '总长度': ['總長度', 'Total length'],
  '净荷 (字节)': ['淨荷 (位元組)', 'Payload (bytes)'],
  '偏移 (8字节为单位)': ['偏移 (8位元組為單位)', 'Offset (8-byte units)'],
  'MF': ['MF', 'MF'],
  'DF': ['DF', 'DF'],
  '是': ['是', 'Yes'],
  '否': ['否', 'No'],
  '净荷字节范围': ['淨荷位元組範圍', 'Payload byte range'],
  '快速 MTU:': ['快速 MTU:', 'Quick MTU:'],
  'ICMP 差错报文': ['ICMP 差錯封包', 'ICMP error message'],
  '报文头部': ['封包標頭', 'Packet header'],
});
export default pack;
export { u, uT };
