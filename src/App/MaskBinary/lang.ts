import { createLangPack } from '../../lib/ui-lang';

const { pack, u, uT } = createLangPack('遮罩二進位視覺化', 'Mask Binary Visualizer', {
  '掩码二进制可视化': ['遮罩二進位視覺化', 'Mask Binary Visualizer'],
  '把 CIDR 展开成 32 位色块，点任意位改前缀。': ['把 CIDR 展開成 32 位色塊，點任意位改前綴。', 'Expand a CIDR into 32 bit blocks; click any bit to change the prefix.'],
  '输入 CIDR': ['輸入 CIDR', 'Enter CIDR'],
  '无法解析 CIDR': ['無法解析 CIDR', 'Cannot parse CIDR'],
  '点击下方掩码位可切换前缀长度': ['點擊下方遮罩位可切換前綴長度', 'Click a mask bit below to change the prefix length'],
  '网络位': ['網路位', 'Network bits'],
  '主机位': ['主機位', 'Host bits'],
  '前缀': ['前綴', 'Prefix'],
  '网络地址': ['網路位址', 'Network'],
  '广播地址': ['廣播位址', 'Broadcast'],
  '子网掩码': ['子網路遮罩', 'Mask'],
  '通配符掩码': ['萬用字元遮罩', 'Wildcard'],
  '位': ['位', 'Bit'],
  'IP 二进制': ['IP 二進位', 'IP binary'],
  '点击位 {n} 设置为 /{p}': ['點擊位 {n} 設定為 /{p}', 'Click bit {n} to set /{p}'],
});
export default pack;
export { u, uT };
