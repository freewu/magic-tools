import { createLangPack } from '../../lib/ui-lang';

const { pack, u, uT } = createLangPack('IP 子網路計算器', 'IP Subnet Calculator', {
  'IP 子网计算器': ['IP 子網路計算器', 'IP Subnet Calculator'],
  '输入 IP 与掩码（或 CIDR），即时计算网络地址、广播地址、子网掩码、通配符掩码与可用主机范围。': ['輸入 IP 與遮罩（或 CIDR），即時計算網路位址、廣播位址、子網路遮罩、萬用字元遮罩與可用主機範圍。', 'Enter an IP and mask (or CIDR) to instantly compute the network, broadcast, mask, wildcard mask and usable host range.'],
  'IP 地址 / CIDR': ['IP 位址 / CIDR', 'IP address / CIDR'],
  '子网掩码 / 前缀': ['子網路遮罩 / 前綴', 'Subnet mask / prefix'],
  '例如 192.168.1.10 或 192.168.1.10/24': ['例如 192.168.1.10 或 192.168.1.10/24', 'e.g. 192.168.1.10 or 192.168.1.10/24'],
  '例如 24 或 255.255.255.0': ['例如 24 或 255.255.255.0', 'e.g. 24 or 255.255.255.0'],
  '快速示例:': ['快速範例:', 'Quick examples:'],
  '无法解析该 IP / 掩码，请输入合法 IPv4 地址与前缀 (0-32) 或点分掩码': ['無法解析該 IP / 遮罩，請輸入合法 IPv4 位址與前綴 (0-32) 或點分遮罩', 'Cannot parse that IP / mask. Enter a valid IPv4 address and prefix (0–32) or dotted mask.'],
  '计算结果': ['計算結果', 'Result'],
  '网络地址': ['網路位址', 'Network address'],
  '广播地址': ['廣播位址', 'Broadcast address'],
  '子网掩码': ['子網路遮罩', 'Subnet mask'],
  '通配符掩码': ['萬用字元遮罩', 'Wildcard mask'],
  '前缀长度': ['前綴長度', 'Prefix length'],
  '可用主机范围': ['可用主機範圍', 'Usable host range'],
  '地址总数': ['位址總數', 'Total addresses'],
  '可用主机数': ['可用主機數', 'Usable hosts'],
  '地址类别': ['位址類別', 'Address class'],
  '个': ['個', ''],
  '二进制': ['二進位', 'Binary'],
  '掩码位': ['遮罩位', 'Mask bits'],
  'IP': ['IP', 'IP'],
  '网络': ['網路', 'Network'],
  '广播': ['廣播', 'Broadcast'],
});

export default pack;
export { u, uT };
