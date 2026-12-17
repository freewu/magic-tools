import { createLangPack } from '../../lib/ui-lang';

const { pack, u, uT } = createLangPack('遮罩數軸視覺化', 'Mask Number Line', {
  '掩码数轴可视化': ['遮罩數軸視覺化', 'Mask Number Line'],
  '数轴上演示掩码连续 1 位如何切分子网。': ['數軸上展示遮罩連續 1 位如何切分子網。', 'Show how consecutive mask bits split a network on a number line.'],
  'IP 地址': ['IP 位址', 'IP address'],
  '前缀长度': ['前綴長度', 'Prefix length'],
  '无法解析 IP 地址或前缀': ['無法解析 IP 位址或前綴', 'Cannot parse IP address or prefix'],
  '当前子网': ['目前子網', 'Current subnet'],
  '子网范围': ['子網範圍', 'Subnet range'],
  '掩码': ['遮罩', 'Mask'],
  '父网段': ['父網段', 'Parent network'],
  '子网大小': ['子網大小', 'Block size'],
  '新增切分位': ['新增切分位', 'New cut bit'],
  '连续 1 位数': ['連續 1 位數', 'Consecutive 1 bits'],
  '数轴': ['數軸', 'Number line'],
  '当前 IP 位置': ['目前 IP 位置', 'IP position'],
  '快速前缀:': ['快速前綴:', 'Quick prefixes:'],
  '每增加 1 位前缀，父网段被对半切分一次': ['每增加 1 位前綴，父網段被對半切分一次', 'Each extra prefix bit halves the parent network once'],
});
export default pack;
export { u, uT };
