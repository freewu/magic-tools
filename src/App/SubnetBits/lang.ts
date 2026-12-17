import { createLangPack } from '../../lib/ui-lang';

const { pack, u, uT } = createLangPack('子網位元視覺化', 'Subnet Bits Visualizer', {
  '子网比特可视化': ['子網位元視覺化', 'Subnet Bits Visualizer'],
  '逐比特展示 IPv4/IPv6 地址，网络位分色。': ['逐位元展示 IPv4/IPv6 位址，網路位分色。', 'Display every bit of an IPv4/IPv6 address with network bits highlighted.'],
  '输入 IPv4/IPv6 地址（可带前缀）': ['輸入 IPv4/IPv6 位址（可帶前綴）', 'Enter IPv4/IPv6 address (prefix optional)'],
  '无法解析该地址，请输入合法 IPv4 或 IPv6 地址': ['無法解析該位址，請輸入合法 IPv4 或 IPv6 位址', 'Cannot parse the address. Enter a valid IPv4 or IPv6 address.'],
  '地址': ['位址', 'Address'],
  '网络地址': ['網路位址', 'Network'],
  '前缀长度': ['前綴長度', 'Prefix'],
  '总位数': ['總位數', 'Total bits'],
  '网络位': ['網路位', 'Network bits'],
  '网络位高亮': ['網路位高亮', 'Network bits highlighted'],
  '主机位': ['主機位', 'Host bits'],
  '地址二进制': ['位址二進位', 'Address binary'],
  '网络二进制': ['網路二進位', 'Network binary'],
  '快速示例:': ['快速範例:', 'Quick examples:'],
  '位': ['位', 'bit'],
  '第 {p} 位': ['第 {p} 位', 'bit #{p}'],
});
export default pack;
export { u, uT };
