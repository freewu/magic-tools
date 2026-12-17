import { createLangPack } from '../../lib/ui-lang';

const { pack, u, uT } = createLangPack('VLSM 規劃計算器', 'VLSM Calculator', {
  'VLSM 规划计算器': ['VLSM 規劃計算器', 'VLSM Calculator'],
  '按各子网主机数自动 VLSM 切分并校验容量。': ['依各子網主機數自動 VLSM 切分並校驗容量。', 'Automatically allocate VLSM subnets by host counts and validate capacity.'],
  '基础网段 (CIDR)': ['基礎網段 (CIDR)', 'Base network (CIDR)'],
  '子网需求（每行：名称 主机数）': ['子網需求（每行：名稱 主機數）', 'Subnet requests (one per line: name hosts)'],
  '无法解析基础网段': ['無法解析基礎網段', 'Cannot parse base network'],
  '请输入至少一个子网需求': ['請輸入至少一個子網需求', 'Enter at least one subnet request'],
  '子网 {name} 所需容量超出基础网段': ['子網 {name} 所需容量超出基礎網段', 'Subnet {name} exceeds the base network capacity'],
  '基础网段剩余空间不足，无法分配子网 {name}': ['基礎網段剩餘空間不足，無法分配子網 {name}', 'Not enough space left in base network for subnet {name}'],
  '规划结果': ['規劃結果', 'Result'],
  '子网名称': ['子網名稱', 'Name'],
  '需求主机数': ['需求主機數', 'Requested'],
  '网段': ['網段', 'Network'],
  '掩码': ['遮罩', 'Mask'],
  '可用范围': ['可用範圍', 'Usable range'],
  '可用主机数': ['可用主機數', 'Usable hosts'],
  '剩余可用网段': ['剩餘可用網段', 'Free space'],
  '无剩余空间': ['無剩餘空間', 'No free space left'],
  '复制结果': ['複製結果', 'Copy result'],
  '已复制结果': ['已複製結果', 'Result copied'],
  '无效输入': ['無效輸入', 'Invalid input'],
});
export default pack;
export { u, uT };
