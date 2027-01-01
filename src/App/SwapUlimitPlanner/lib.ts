// Swap 与 ulimit 规划: 按内存/场景估算 Swap 与 swappiness, 按并发连接推算 nofile/nproc 并生成配置
export type SwapScenario = 'general' | 'database' | 'redis' | 'k8s' | 'desktop';
export type SwapKind = 'swapfile' | 'partition' | 'lvm';
export type RiskLevel = 'high' | 'medium' | 'low';

export interface SwapUlimitInput {
  ramGb: number;
  scenario: SwapScenario;
  swappiness: number;
  customSwapGb: number;
  currentSwapGb: number;
  swapKind: SwapKind;
  swapPath: string;
  enableSwap: boolean;
  hibernate: boolean;
  concurrency: number;
  fdPerConn: number;
  fdRedundancy: number;
  nprocTarget: number;
  limitsTarget: string;
  memlockUnlimited: boolean;
}

export interface SwapRisk {
  level: RiskLevel;
  text: string;
  vars?: Record<string, string | number>;
}

export interface SwapPlan {
  recommendedSwapGb: number;
  plannedSwapGb: number;
  swapMb: number;
  hibernateNeedGb: number;
  fdRaw: number;
  fdWithRedundancy: number;
  fdTotal: number;
  nofileSoft: number;
  nofileHard: number;
  nprocSoft: number;
  nprocHard: number;
  fsNrOpen: number;
  fsFileMax: number;
  currentSwapConfigured: boolean;
}

export const DEFAULT_SWAP_INPUT: SwapUlimitInput = {
  ramGb: 16,
  scenario: 'general',
  swappiness: 10,
  customSwapGb: 0,
  currentSwapGb: 0,
  swapKind: 'swapfile',
  swapPath: '/swapfile',
  enableSwap: true,
  hibernate: false,
  concurrency: 10000,
  fdPerConn: 2,
  fdRedundancy: 20,
  nprocTarget: 4096,
  limitsTarget: '*',
  memlockUnlimited: false,
};

export interface SwapPreset {
  key: string;
  label: string;
  desc: string;
  patch: Partial<SwapUlimitInput>;
}

export const SWAP_PRESETS: SwapPreset[] = [
  {
    key: 'general',
    label: '通用应用服务器',
    desc: '16GB 内存 · 自动 Swap · 1 万并发连接',
    patch: {
      ramGb: 16, scenario: 'general', swappiness: 10, customSwapGb: 0, currentSwapGb: 0,
      swapKind: 'swapfile', swapPath: '/swapfile', enableSwap: true, hibernate: false,
      concurrency: 10000, fdPerConn: 2, fdRedundancy: 20, nprocTarget: 4096,
      limitsTarget: '*', memlockUnlimited: false,
    },
  },
  {
    key: 'database',
    label: '数据库服务器',
    desc: '64GB 内存 · 小 Swap + swappiness 1 · LVM 逻辑卷',
    patch: {
      ramGb: 64, scenario: 'database', swappiness: 1, customSwapGb: 0, currentSwapGb: 0,
      swapKind: 'lvm', swapPath: '/dev/vg0/swap_lv', enableSwap: true, hibernate: false,
      concurrency: 5000, fdPerConn: 1, fdRedundancy: 25, nprocTarget: 8192,
      limitsTarget: '*', memlockUnlimited: false,
    },
  },
  {
    key: 'redis',
    label: 'Redis / 缓存服务器',
    desc: '32GB 内存 · 小 Swap 兜底 · swappiness 1',
    patch: {
      ramGb: 32, scenario: 'redis', swappiness: 1, customSwapGb: 0, currentSwapGb: 0,
      swapKind: 'swapfile', swapPath: '/swapfile', enableSwap: true, hibernate: false,
      concurrency: 20000, fdPerConn: 1, fdRedundancy: 20, nprocTarget: 4096,
      limitsTarget: '*', memlockUnlimited: false,
    },
  },
  {
    key: 'k8s',
    label: 'Kubernetes 节点',
    desc: '64GB 内存 · 禁用 Swap · 高 fd 上限',
    patch: {
      ramGb: 64, scenario: 'k8s', swappiness: 0, customSwapGb: 0, currentSwapGb: 0,
      swapKind: 'swapfile', swapPath: '/swapfile', enableSwap: false, hibernate: false,
      concurrency: 50000, fdPerConn: 1, fdRedundancy: 20, nprocTarget: 8192,
      limitsTarget: '*', memlockUnlimited: false,
    },
  },
  {
    key: 'gateway',
    label: '高并发网关 / Nginx',
    desc: '32GB 内存 · 10 万并发连接 · nofile 自动选档',
    patch: {
      ramGb: 32, scenario: 'general', swappiness: 10, customSwapGb: 0, currentSwapGb: 0,
      swapKind: 'swapfile', swapPath: '/swapfile', enableSwap: true, hibernate: false,
      concurrency: 100000, fdPerConn: 2, fdRedundancy: 20, nprocTarget: 16384,
      limitsTarget: '*', memlockUnlimited: false,
    },
  },
  {
    key: 'desktop',
    label: '桌面 / 休眠开发机',
    desc: '32GB 内存 · 支持休眠 · 桌面 swappiness',
    patch: {
      ramGb: 32, scenario: 'desktop', swappiness: 60, customSwapGb: 0, currentSwapGb: 0,
      swapKind: 'swapfile', swapPath: '/swapfile', enableSwap: true, hibernate: true,
      concurrency: 2000, fdPerConn: 2, fdRedundancy: 20, nprocTarget: 4096,
      limitsTarget: '*', memlockUnlimited: false,
    },
  },
];

/** nofile 常见档位 */
export const NOFILE_TIERS = [ 1024, 2048, 4096, 8192, 16384, 32768, 65535, 131072, 262144, 524288, 1048576 ];
/** nproc 常见档位 */
export const NPROC_TIERS = [ 512, 1024, 2048, 4096, 8192, 16384, 32768, 65536, 131072, 262144 ];
/** 千分位格式化 (避免依赖运行环境 locale) */
export function fmtInt(n: number): string {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
/** 千分位格式化小数/整数 */
export function fmtNum(n: number): string {
  const fixed = Math.round(n * 100) / 100;
  const [ intPart, decPart ] = String(fixed).split('.');
  const head = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return decPart ? `${head}.${decPart}` : head;
}

function ceilTier(value: number, tiers: number[]): number {
  for (const t of tiers) if (value <= t) return t;
  return tiers[tiers.length - 1];
}

function tierAbove(value: number, tiers: number[]): number {
  for (const t of tiers) if (t > value) return t;
  return tiers[tiers.length - 1];
}

/** 按场景与内存估算推荐 Swap 大小 (GB) */
export function recommendSwapGb(ramGb: number, scenario: SwapScenario, hibernate: boolean): number {
  let base = 0;
  if (scenario === 'k8s') {
    base = 0;
  } else if (scenario === 'general') {
    if (ramGb <= 2) base = ramGb * 2;
    else if (ramGb <= 8) base = ramGb;
    else if (ramGb <= 64) base = ramGb * 0.5;
    else base = Math.min(ramGb * 0.25, 32);
  } else if (scenario === 'database') {
    base = Math.min(Math.max(ramGb * 0.25, 1), 8);
  } else if (scenario === 'redis') {
    base = Math.min(Math.max(ramGb * 0.125, 1), 4);
  } else {
    base = Math.min(Math.max(ramGb * 0.5, 2), 16);
  }
  if (hibernate && scenario !== 'k8s') {
    base = Math.max(base, ramGb * 1.1);
  }
  return Math.round(base * 10) / 10;
}

/** 推荐 vm.swappiness */
export function recommendSwappiness(scenario: SwapScenario): number {
  if (scenario === 'database' || scenario === 'redis') return 1;
  if (scenario === 'k8s') return 0;
  if (scenario === 'desktop') return 60;
  return 10;
}

/** 校验输入, 返回中文错误列表 (空数组表示通过) */
export function validateSwapInput(inp: SwapUlimitInput): string[] {
  const errors: string[] = [];
  if (!Number.isFinite(inp.ramGb) || inp.ramGb <= 0) errors.push('物理内存必须为大于 0 的数值');
  else if (inp.ramGb > 4096) errors.push('物理内存不应超过 4096 GB');
  if (!Number.isFinite(inp.swappiness) || inp.swappiness < 0 || inp.swappiness > 100 || !Number.isInteger(inp.swappiness)) {
    errors.push('swappiness 必须为 0–100 的整数');
  }
  if (!Number.isFinite(inp.customSwapGb) || inp.customSwapGb < 0) errors.push('自定义 Swap 大小不能为负数（0 表示按推荐）');
  if (!Number.isFinite(inp.currentSwapGb) || inp.currentSwapGb < 0) errors.push('当前已配置 Swap 不能为负数（0 表示未填写）');
  if (inp.enableSwap) {
    const path = inp.swapPath.trim();
    if (!path) {
      errors.push('Swap 路径或设备不能为空');
    } else if (inp.swapKind === 'swapfile') {
      if (!/^\/[A-Za-z0-9._/-]+$/.test(path) || path.endsWith('/')) {
        errors.push('swapfile 路径必须以 / 开头且为绝对路径（例如 /swapfile）');
      }
    } else if (inp.swapKind === 'partition') {
      if (!/^\/dev\/[A-Za-z0-9._/-]+$/.test(path)) errors.push('Swap 分区设备路径必须以 /dev/ 开头（例如 /dev/sdb1）');
    } else if (!/^\/dev\/[A-Za-z0-9._/-]+\/[A-Za-z0-9._-]+$/.test(path)) {
      errors.push('LVM 逻辑卷路径格式应为 /dev/<vg>/<lv> 或 /dev/mapper/<vg>-<lv>');
    }
  }
  if (inp.hibernate) {
    if (!inp.enableSwap) {
      errors.push('启用休眠时必须启用 Swap');
    } else {
      const planned = inp.customSwapGb > 0 ? inp.customSwapGb : recommendSwapGb(inp.ramGb, inp.scenario, inp.hibernate);
      if (Number.isFinite(inp.ramGb) && planned < inp.ramGb * 1.1) {
        errors.push('休眠要求 Swap 容量不小于 1.1× 物理内存');
      }
    }
  }
  if (!Number.isFinite(inp.concurrency) || inp.concurrency <= 0 || !Number.isInteger(inp.concurrency)) {
    errors.push('最大并发连接数必须为大于 0 的整数');
  }
  if (!Number.isFinite(inp.fdPerConn) || inp.fdPerConn <= 0) errors.push('每连接占用 FD 数必须大于 0');
  if (!Number.isFinite(inp.fdRedundancy) || inp.fdRedundancy < 0 || inp.fdRedundancy > 300) {
    errors.push('FD 预留冗余必须为 0–300 之间的数值');
  }
  if (!Number.isFinite(inp.nprocTarget) || inp.nprocTarget <= 0 || !Number.isInteger(inp.nprocTarget)) {
    errors.push('进程 / 线程数目标必须为大于 0 的整数');
  }
  const target = inp.limitsTarget.trim();
  if (!target) {
    errors.push('limits.conf 生效对象不能为空');
  } else if (target !== '*' && !/^@?[A-Za-z_][A-Za-z0-9_.-]*$/.test(target)) {
    errors.push('limits.conf 生效对象格式无效（仅支持 *、用户名或 @组名）');
  }
  return errors;
}

/** 计算 Swap / nofile / nproc 规划结果 */
export function calcPlan(inp: SwapUlimitInput): SwapPlan {
  const recommended = recommendSwapGb(inp.ramGb, inp.scenario, inp.hibernate);
  const planned = inp.enableSwap ? (inp.customSwapGb > 0 ? inp.customSwapGb : recommended) : 0;
  const fdRaw = inp.concurrency * inp.fdPerConn;
  const fdWithRedundancy = fdRaw * (1 + inp.fdRedundancy / 100);
  const fdTotal = fdWithRedundancy + 1024;
  const nofileSoft = ceilTier(fdTotal, NOFILE_TIERS);
  const nofileHard = tierAbove(nofileSoft, NOFILE_TIERS);
  const nprocSoft = ceilTier(inp.nprocTarget, NPROC_TIERS);
  const nprocHard = tierAbove(nprocSoft, NPROC_TIERS);
  const fsNrOpen = Math.max(1048576, ceilTier(nofileHard * 2, NOFILE_TIERS));
  const fsFileMax = Math.max(1048576, fsNrOpen);
  return {
    recommendedSwapGb: recommended,
    plannedSwapGb: planned,
    swapMb: Math.round(planned * 1024),
    hibernateNeedGb: Math.round(inp.ramGb * 1.1 * 10) / 10,
    fdRaw,
    fdWithRedundancy,
    fdTotal,
    nofileSoft,
    nofileHard,
    nprocSoft,
    nprocHard,
    fsNrOpen,
    fsFileMax,
    currentSwapConfigured: inp.currentSwapGb > 0,
  };
}

/** 展示用 Swap 大小文本 */
export function fmtGb(n: number): string {
  const r = Math.round(n * 100) / 100;
  return `${r} GB`;
}

const HEADER = '# 由 MagicTools 极客在线工具箱「Swap / ulimit 规划器」生成';

/** 注意事项与风险提示 */
export function checkSwapRisks(inp: SwapUlimitInput, plan: SwapPlan): SwapRisk[] {
  const risks: SwapRisk[] = [];
  if (inp.enableSwap && inp.swappiness === 0) {
    risks.push({ level: 'medium', text: 'vm.swappiness=0 并不禁用 Swap，只是尽量避免换出；关闭 Swap 需要 swapoff -a 并清理持久化配置' });
  }
  if ((inp.scenario === 'database' || inp.scenario === 'redis') && inp.swappiness > 10) {
    risks.push({ level: 'medium', text: '数据库/缓存场景 swappiness 当前为 {n}，建议降至 1 左右，避免热数据被换出导致延迟升高', vars: { n: inp.swappiness } });
  }
  if ((inp.scenario === 'database' || inp.scenario === 'redis') && inp.enableSwap && plan.plannedSwapGb > 8) {
    risks.push({ level: 'low', text: '数据库/缓存场景规划 Swap 为 {n} GB，偏大时需确认磁盘 IO 不会拖慢热数据访问', vars: { n: fmtGb(plan.plannedSwapGb) } });
  }
  if (inp.scenario === 'k8s' && inp.enableSwap) {
    risks.push({ level: 'high', text: 'Kubernetes 节点通常建议禁用 Swap，启用后可能影响 kubelet 调度与内存隔离' });
  }
  if (inp.enableSwap && inp.swapKind === 'swapfile') {
    risks.push({ level: 'medium', text: 'swapfile 与所在分区共享磁盘空间，请确认 {path} 所在分区剩余空间大于规划 Swap 大小并留有余量', vars: { path: inp.swapPath.trim() } });
  }
  if (inp.enableSwap && inp.swapKind === 'partition') {
    risks.push({ level: 'high', text: '独立分区执行 mkswap 会覆盖分区签名，请确认 {path} 路径无误并已备份数据', vars: { path: inp.swapPath.trim() } });
  }
  if (inp.hibernate) {
    risks.push({ level: 'medium', text: '启用休眠需配置 resume=UUID=... 或 resume_offset=... 内核参数并更新 initramfs，仅创建 Swap 不足以启用休眠' });
  }
  if (plan.nofileSoft > 262144) {
    risks.push({ level: 'medium', text: 'nofile soft 已达 {n}，过高上限会增加内核内存占用与滥用风险，请确认确有并发需求', vars: { n: fmtInt(plan.nofileSoft) } });
  }
  if (inp.nprocTarget > 65536) {
    risks.push({ level: 'medium', text: 'nproc 目标较高（{n}），请确认系统 pid_max 与内存可承载', vars: { n: fmtInt(inp.nprocTarget) } });
  }
  if (inp.memlockUnlimited) {
    risks.push({ level: 'medium', text: 'memlock unlimited 仅建议授权给 Elasticsearch / Vault 等确实需要 mlock 的服务，避免普通用户锁定大量内存' });
  }
  if (inp.customSwapGb > 0 && inp.enableSwap && inp.customSwapGb !== plan.recommendedSwapGb) {
    risks.push({ level: 'low', text: '当前使用自定义 Swap {custom} GB（场景推荐 {rec} GB），请确认与磁盘容量和业务峰值匹配', vars: { custom: fmtGb(inp.customSwapGb), rec: fmtGb(plan.recommendedSwapGb) } });
  }
  if (plan.currentSwapConfigured && plan.plannedSwapGb > 0 && inp.currentSwapGb !== plan.plannedSwapGb) {
    risks.push({ level: 'low', text: '当前已配置 Swap 为 {cur} GB，与规划值 {plan} GB 不一致，可按「Swap 操作」标签页调整', vars: { cur: fmtGb(inp.currentSwapGb), plan: fmtGb(plan.plannedSwapGb) } });
  }
  return risks;
}

export function overallSwapRisk(risks: SwapRisk[]): RiskLevel {
  if (risks.some((x) => x.level === 'high')) return 'high';
  if (risks.some((x) => x.level === 'medium')) return 'medium';
  return 'low';
}

export const SWAP_RISK_LABEL: Record<RiskLevel, string> = { high: '高', medium: '中', low: '低' };

/** 生成「Swap 操作」脚本 */
export function buildSwapScript(inp: SwapUlimitInput, plan: SwapPlan): string {
  const swappiness = inp.swappiness;
  const path = inp.swapPath.trim() || '/swapfile';
  if (!inp.enableSwap) {
    return [
      '#!/usr/bin/env bash',
      HEADER,
      '# 当前配置：禁用 Swap（Kubernetes 节点等场景建议禁用）',
      'set -euo pipefail',
      '# 1. 临时关闭全部 Swap',
      'sudo swapoff -a',
      '# 2. 注释 /etc/fstab 中的 Swap 持久化条目',
      'sudo cp -a /etc/fstab /root/fstab.bak.$(date +%F-%H%M)',
      "sudo sed -i.bak -E 's/^([^#].*[[:space:]]swap[[:space:]].*)$/# \\1/' /etc/fstab",
      '# 3. 如使用 swapfile，可按需删除（确认已不再使用）',
      `# sudo rm -f "${path}"`,
      '# 4. 验证',
      'swapon --show',
      'free -h',
      'grep -i swap /etc/fstab',
    ].join('\n');
  }
  const lines: string[] = [
    '#!/usr/bin/env bash',
    HEADER,
    `# 规划 Swap 大小：${fmtGb(plan.plannedSwapGb)}（${plan.swapMb} MB）`,
    'set -euo pipefail',
  ];
  if (inp.swapKind === 'swapfile') {
    lines.push(
      '# 0. 确认目标分区剩余空间足够（swapfile 与所在分区共享磁盘空间）',
      `df -h "$(dirname "${path}")"`,
      '# 1. 创建 swapfile（fallocate 失败时自动改用 dd）',
      `sudo fallocate -l ${plan.swapMb}M "${path}" || { sudo rm -f "${path}"; sudo dd if=/dev/zero of="${path}" bs=1M count=${plan.swapMb} status=progress; }`,
      `sudo chmod 600 "${path}"`,
      `sudo mkswap "${path}"`,
      `sudo swapon "${path}"`,
      '# 2. 写入 /etc/fstab（已存在则不重复添加）',
      'sudo cp -a /etc/fstab /root/fstab.bak.$(date +%F-%H%M)',
      `grep -qE "^${path}[[:space:]]" /etc/fstab || echo "${path} none swap sw 0 0" | sudo tee -a /etc/fstab`,
    );
  } else if (inp.swapKind === 'partition') {
    lines.push(
      '# 0. 确认设备路径无误（mkswap 会覆盖分区签名，请先备份数据）',
      `lsblk "${path}"`,
      '# 1. 将分区格式化为 Swap 并启用',
      `sudo mkswap "${path}"`,
      `sudo swapon "${path}"`,
      '# 2. 写入 /etc/fstab（使用 UUID 持久化）',
      'sudo cp -a /etc/fstab /root/fstab.bak.$(date +%F-%H%M)',
      `SWAP_UUID=$(sudo blkid -s UUID -o value "${path}")`,
      'grep -qE "^UUID=${SWAP_UUID}[[:space:]]" /etc/fstab || echo "UUID=${SWAP_UUID} none swap sw 0 0" | sudo tee -a /etc/fstab',
    );
  } else {
    const seg = path.split('/').filter(Boolean);
    const vg = seg.length >= 3 ? seg[1] : 'vg0';
    const lv = seg.length >= 3 ? seg[2] : 'swap_lv';
    lines.push(
      '# 0. 确认卷组剩余空间足够（swapfile 与所在分区共享磁盘空间同理，逻辑卷需留余量）',
      'sudo vgs',
      '# 1. 创建 Swap 逻辑卷（按需修改卷组与逻辑卷名称）',
      `sudo lvcreate -L ${plan.swapMb}M -n ${lv} ${vg}`,
      `sudo mkswap "${path}"`,
      `sudo swapon "${path}"`,
      '# 2. 写入 /etc/fstab（已存在则不重复添加）',
      'sudo cp -a /etc/fstab /root/fstab.bak.$(date +%F-%H%M)',
      `grep -qE "^${path}[[:space:]]" /etc/fstab || echo "${path} none swap sw 0 0" | sudo tee -a /etc/fstab`,
    );
  }
  lines.push(
    '# 3. 调整 swappiness（持久化配置见 sysctl 标签页）',
    `sudo sysctl -w vm.swappiness=${swappiness}`,
    '# 4. 验证',
    'swapon --show',
    'free -h',
    'cat /proc/swaps',
    'grep -i swap /etc/fstab',
  );
  return lines.join('\n');
}

/** 生成 /etc/sysctl.d/99-swap-ulimit.conf */
export function buildSysctlConfig(inp: SwapUlimitInput, plan: SwapPlan): string {
  return [
    HEADER,
    '# 保存为 /etc/sysctl.d/99-swap-ulimit.conf，执行 sudo sysctl --system 生效',
    `vm.swappiness = ${inp.swappiness}`,
    `fs.nr_open = ${plan.fsNrOpen}`,
    `fs.file-max = ${plan.fsFileMax}`,
  ].join('\n');
}

/** 生成 /etc/security/limits.d/99-limits.conf */
export function buildLimitsConfig(inp: SwapUlimitInput, plan: SwapPlan): string {
  const target = inp.limitsTarget.trim() || '*';
  const lines = [
    HEADER,
    '# 保存为 /etc/security/limits.d/99-limits.conf（仅影响 PAM 登录会话，systemd 服务需用 systemd 限制）',
    `${target} soft nofile ${plan.nofileSoft}`,
    `${target} hard nofile ${plan.nofileHard}`,
    `${target} soft nproc ${plan.nprocSoft}`,
    `${target} hard nproc ${plan.nprocHard}`,
  ];
  if (inp.memlockUnlimited) {
    lines.push(`${target} soft memlock unlimited`);
    lines.push(`${target} hard memlock unlimited`);
  }
  return lines.join('\n');
}

/** 生成 systemd 限制 (全局默认 + 服务 drop-in) */
export function buildSystemdConfig(inp: SwapUlimitInput, plan: SwapPlan): string {
  const target = inp.limitsTarget.trim() || '*';
  const lines = [
    HEADER,
    '# 1) 全局默认限制：保存为 /etc/systemd/system.conf.d/99-limits.conf',
    '[Manager]',
    `DefaultLimitNOFILE=${plan.nofileHard}`,
    `DefaultLimitNPROC=${plan.nprocHard}`,
  ];
  if (inp.memlockUnlimited) lines.push('DefaultLimitMEMLOCK=infinity');
  lines.push(
    '',
    '# 2) 服务级 drop-in：/etc/systemd/system/<unit>.service.d/limits.conf',
    '#    systemd 服务不受 limits.conf 约束，需通过 drop-in 或 DefaultLimit* 设置',
    '[Service]',
    `LimitNOFILE=${plan.nofileHard}`,
    `LimitNPROC=${plan.nprocHard}`,
    '# TasksMax 可按需调整（接近 nproc 目标）',
    `# TasksMax=${plan.nprocHard}`,
    `# 生效对象: ${target}（drop-in 对该服务生效，与 limits.conf 目标无关）`,
  );
  return lines.join('\n');
}

/** 生成部署与验证步骤 */
export function buildDeploySteps(inp: SwapUlimitInput, _plan: SwapPlan): string {
  const swappiness = inp.swappiness;
  return [
    '# 1. 备份现有配置（fstab / sysctl.d / limits.d / systemd）',
    'sudo cp -a /etc/fstab /root/fstab.bak.$(date +%F-%H%M)',
    'sudo tar czf /root/swap-ulimit-backup-$(date +%F-%H%M).tgz /etc/fstab /etc/sysctl.d /etc/security/limits.d /etc/systemd/system.conf.d 2>/dev/null || true',
    '# 2. 按各标签页内容写入对应文件后，先校验再应用',
    `#    /etc/sysctl.d/99-swap-ulimit.conf -> vm.swappiness=${swappiness} 等`,
    'sudo sysctl --system',
    '# 3. 使 systemd 全局配置生效，并重启相关服务',
    'sudo systemctl daemon-reexec',
    'sudo systemctl daemon-reload',
    'sudo systemctl restart <your-service>',
    '# 4. 验证',
    'sysctl vm.swappiness fs.file-max fs.nr_open',
    'ulimit -Sn; ulimit -Hn; ulimit -Su; ulimit -Hu',
    'swapon --show && free -h',
    '# 5. 回滚（将备份的时间戳替换为实际文件名）',
    '# sudo cp -a /root/fstab.bak.<时间戳> /etc/fstab && sudo sysctl --system && sudo systemctl daemon-reexec',
  ].join('\n');
}

/** 当前 Swap / 休眠 状态文本 (纯函数, 便于测试) */
export function currentSwapStatus(inp: SwapUlimitInput, plan: SwapPlan): string {
  const cur = plan.currentSwapConfigured ? fmtGb(inp.currentSwapGb) : '未填写';
  const hib = inp.hibernate ? `需要（≥${fmtGb(plan.hibernateNeedGb)}）` : '不需要';
  return `${cur} / ${hib}`;
}
