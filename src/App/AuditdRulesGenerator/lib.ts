// auditd 审计规则生成: 可视化生成 Linux audit.rules, 覆盖全局控制、watch、系统调用与特权命令
export type AuditArch = 'x86_64' | 'x86_64-b64' | 'aarch64';
export type FailureMode = 0 | 1 | 2;
export type RiskLevel = 'high' | 'medium' | 'low';

export interface WatchPreset {
  id: string;
  path: string;
  name: string;
  desc: string;
  perm: string;
  key: string;
  group: string;
}

export interface SyscallGroup {
  id: string;
  label: string;
  desc: string;
  key: string;
}

export interface CustomWatch {
  path: string;
  perm: string;
  key: string;
}

export interface AuditInput {
  arch: AuditArch;
  backlog: number;
  failureMode: FailureMode;
  rateLimit: number;
  backlogWait: number;
  clearRules: boolean;
  loginuidImmutable: boolean;
  lockRules: boolean;
  watchIds: string[];
  customWatches: CustomWatch[];
  syscallIds: string[];
  privilegedPaths: string;
  customRules: string;
}

export interface AuditIssue {
  level: 'error' | 'warning';
  text: string;
  vars?: Record<string, string | number>;
}

export interface AuditRisk {
  level: RiskLevel;
  text: string;
}

export interface AuditPreset {
  key: string;
  label: string;
  patch: Partial<AuditInput>;
}

export const DEFAULT_PRIVILEGED_PATHS = [
  '/usr/bin/sudo', '/usr/bin/su', '/usr/bin/passwd', '/usr/bin/chage',
  '/usr/bin/newgrp', '/usr/bin/gpasswd', '/usr/bin/chsh', '/usr/bin/chfn',
  '/usr/bin/sudoedit', '/usr/sbin/visudo', '/usr/sbin/useradd', '/usr/sbin/userdel',
  '/usr/sbin/usermod', '/usr/sbin/groupadd', '/usr/sbin/groupdel', '/usr/sbin/groupmod',
  '/usr/sbin/vipw', '/usr/sbin/vigr', '/usr/bin/crontab',
].join('\n');

export const WATCH_GROUP_ORDER = [
  '身份与认证配置',
  '远程访问与密钥',
  '计划任务与系统启动',
  '内核与引导文件',
  '审计自身保护',
  '登录记录',
  '容器与编排（按需选择）',
];

export const WATCH_PRESETS: WatchPreset[] = [
  // 身份与认证配置
  { id: 'passwd', path: '/etc/passwd', name: '用户账户文件', desc: '新增用户、修改 shell/UID 等', perm: 'wa', key: 'identity', group: '身份与认证配置' },
  { id: 'shadow', path: '/etc/shadow', name: '密码哈希文件', desc: '密码修改、账户锁定状态变更', perm: 'wa', key: 'identity', group: '身份与认证配置' },
  { id: 'group', path: '/etc/group', name: '用户组文件', desc: '用户组与成员变更', perm: 'wa', key: 'identity', group: '身份与认证配置' },
  { id: 'gshadow', path: '/etc/gshadow', name: '组密码文件', desc: '组密码与管理员变更', perm: 'wa', key: 'identity', group: '身份与认证配置' },
  { id: 'sudoers', path: '/etc/sudoers', name: 'sudo 主配置', desc: 'sudo 权限规则变更', perm: 'wa', key: 'privilege', group: '身份与认证配置' },
  { id: 'sudoers-d', path: '/etc/sudoers.d/', name: 'sudo 子配置目录', desc: 'sudoers.d 下授权文件增删改', perm: 'wa', key: 'privilege', group: '身份与认证配置' },
  { id: 'pam', path: '/etc/pam.d/', name: 'PAM 配置目录', desc: '登录认证模块配置变更', perm: 'wa', key: 'pam', group: '身份与认证配置' },
  { id: 'security', path: '/etc/security/', name: 'PAM 安全策略', desc: 'limits、access.conf 等策略文件', perm: 'wa', key: 'pam', group: '身份与认证配置' },
  // 远程访问与密钥
  { id: 'ssh', path: '/etc/ssh/', name: 'SSH 配置与主机密钥', desc: 'sshd_config、主机私钥、authorized_keys 等变更', perm: 'wa', key: 'sshd', group: '远程访问与密钥' },
  // 计划任务与系统启动
  { id: 'crontab', path: '/etc/crontab', name: '系统 crontab', desc: '系统级定时任务配置', perm: 'wa', key: 'cron', group: '计划任务与系统启动' },
  { id: 'cron-d', path: '/etc/cron.d/', name: 'cron.d 目录', desc: '定时任务片段新增与修改', perm: 'wa', key: 'cron', group: '计划任务与系统启动' },
  { id: 'spool-cron', path: '/var/spool/cron/', name: '用户 crontab 目录', desc: 'crontab -e 创建/修改用户任务', perm: 'wa', key: 'cron', group: '计划任务与系统启动' },
  { id: 'systemd-custom', path: '/etc/systemd/system/', name: 'systemd 自定义 Unit', desc: '新增或修改自定义 service/timer', perm: 'wa', key: 'systemd', group: '计划任务与系统启动' },
  { id: 'systemd-lib', path: '/usr/lib/systemd/system/', name: 'systemd 系统 Unit', desc: '系统自带 service 文件被篡改', perm: 'wa', key: 'systemd', group: '计划任务与系统启动' },
  // 内核与引导文件
  { id: 'boot', path: '/boot/', name: '内核与引导文件', desc: 'vmlinuz、initramfs、grub 配置变更', perm: 'wa', key: 'boot', group: '内核与引导文件' },
  // 审计自身保护
  { id: 'auditd-conf', path: '/etc/audit/auditd.conf', name: 'auditd 主配置', desc: '防止篡改审计日志目录、轮转与失败策略', perm: 'wa', key: 'auditd', group: '审计自身保护' },
  { id: 'auditd-rules', path: '/etc/audit/rules.d/', name: '审计规则目录', desc: '监控审计规则文件被修改或删除', perm: 'wa', key: 'auditd', group: '审计自身保护' },
  // 登录记录
  { id: 'lastlog', path: '/var/log/lastlog', name: 'lastlog 登录记录', desc: '最近登录信息被清空或篡改', perm: 'wa', key: 'logins', group: '登录记录' },
  { id: 'wtmp', path: '/var/log/wtmp', name: 'wtmp 成功登录记录', desc: '登录/登出记录被删除或篡改', perm: 'wa', key: 'logins', group: '登录记录' },
  { id: 'btmp', path: '/var/log/btmp', name: 'btmp 失败登录记录', desc: '暴力破解失败记录被清除', perm: 'wa', key: 'logins', group: '登录记录' },
  // 容器与编排
  { id: 'docker-conf', path: '/etc/docker/', name: 'Docker 配置目录', desc: 'daemon.json、证书与配置变更', perm: 'wa', key: 'container', group: '容器与编排（按需选择）' },
  { id: 'docker-sock', path: '/var/run/docker.sock', name: 'Docker Socket', desc: 'Docker API socket 属性与访问权限变更', perm: 'wa', key: 'container', group: '容器与编排（按需选择）' },
  { id: 'containerd', path: '/etc/containerd/', name: 'containerd 配置目录', desc: 'containerd config.toml 等变更', perm: 'wa', key: 'container', group: '容器与编排（按需选择）' },
  { id: 'k8s', path: '/etc/kubernetes/', name: 'Kubernetes 配置目录', desc: 'kubelet、apiserver、kubeconfig 与 PKI 变更', perm: 'wa', key: 'k8s', group: '容器与编排（按需选择）' },
];

export const DEFAULT_WATCH_IDS = WATCH_PRESETS
  .filter((w) => w.key !== 'logins' && w.group !== '容器与编排（按需选择）')
  .map((w) => w.id);

export const SYSCALL_GROUPS: SyscallGroup[] = [
  { id: 'time', label: '时间修改', desc: 'adjtimex / settimeofday / clock_settime，防止篡改日志时间线', key: 'time-change' },
  { id: 'locale', label: '主机名与域名', desc: 'sethostname / setdomainname，检测系统标识变更', key: 'system-locale' },
  { id: 'identity', label: '身份切换与提权', desc: 'setuid/setgid 等系统调用 + execve 时 uid!=euid 或 gid!=egid（setuid 程序）', key: 'identity' },
  { id: 'perm', label: '权限与属性修改', desc: 'chmod / chown / xattr，按交互用户（auid>=1000）过滤降低守护进程噪声', key: 'perm_mod' },
  { id: 'delete', label: '文件删除与重命名', desc: 'unlink / unlinkat / rename / renameat，按交互用户过滤', key: 'delete' },
  { id: 'privileged', label: '特权命令执行', desc: '对 sudo、su、passwd 等二进制执行做 path + perm=x 监控（路径可编辑）', key: 'privileged' },
  { id: 'modules', label: '内核模块加载/卸载', desc: 'init_module / finit_module / delete_module，检测内核 rootkit', key: 'modules' },
  { id: 'mount', label: '挂载与卸载', desc: 'mount / umount2，按交互用户过滤', key: 'mount' },
  { id: 'ptrace', label: '进程跟踪与命名空间', desc: 'ptrace / unshare / setns，排查进程注入、容器逃逸与调试行为', key: 'ptrace' },
];

export const DEFAULT_SYSCALL_IDS = SYSCALL_GROUPS
  .filter((g) => g.id !== 'ptrace')
  .map((g) => g.id);

export const DEFAULT_AUDIT_INPUT: AuditInput = {
  arch: 'x86_64',
  backlog: 8192,
  failureMode: 1,
  rateLimit: 0,
  backlogWait: 60000,
  clearRules: true,
  loginuidImmutable: true,
  lockRules: false,
  watchIds: DEFAULT_WATCH_IDS,
  customWatches: [],
  syscallIds: DEFAULT_SYSCALL_IDS,
  privilegedPaths: DEFAULT_PRIVILEGED_PATHS,
  customRules: '',
};

const ALL_WATCH_IDS = WATCH_PRESETS.map((w) => w.id);
const ALL_SYSCALL_IDS = SYSCALL_GROUPS.map((g) => g.id);

export const AUDIT_PRESETS: AuditPreset[] = [
  {
    key: 'baseline',
    label: '安全基线（推荐）',
    patch: {},
  },
  {
    key: 'minimal',
    label: '最小化（身份与提权）',
    patch: {
      watchIds: [ 'passwd', 'shadow', 'group', 'gshadow', 'sudoers', 'sudoers-d' ],
      syscallIds: [ 'identity' ],
      backlog: 8192,
      lockRules: false,
    },
  },
  {
    key: 'compliance',
    label: '等保 / OSPP 合规加固',
    patch: {
      watchIds: ALL_WATCH_IDS.filter((id) => !['docker-conf', 'docker-sock', 'containerd', 'k8s'].includes(id)),
      syscallIds: ALL_SYSCALL_IDS,
      backlog: 32768,
      lockRules: true,
    },
  },
  {
    key: 'container',
    label: '容器 / K8s 宿主机',
    patch: {
      watchIds: [ ...DEFAULT_WATCH_IDS, 'docker-conf', 'docker-sock', 'containerd', 'k8s' ],
      syscallIds: ALL_SYSCALL_IDS,
      backlog: 32768,
      lockRules: false,
    },
  },
  {
    key: 'incident',
    label: '入侵排查（高强度）',
    patch: {
      watchIds: [ ...DEFAULT_WATCH_IDS, 'lastlog', 'wtmp', 'btmp' ],
      syscallIds: ALL_SYSCALL_IDS,
      backlog: 65536,
      lockRules: true,
    },
  },
];

export const ARCH_OPTIONS: { value: AuditArch; label: string }[] = [
  { value: 'x86_64', label: 'x86_64（b64 + b32 兼容）' },
  { value: 'x86_64-b64', label: 'x86_64（仅 b64）' },
  { value: 'aarch64', label: 'aarch64 / arm64（仅 b64）' },
];

export function archList(arch: AuditArch): string[] {
  return arch === 'x86_64' ? [ 'b64', 'b32' ] : [ 'b64' ];
}

export function archLabel(arch: AuditArch): string {
  const hit = ARCH_OPTIONS.find((x) => x.value === arch);
  return hit ? hit.label : 'x86_64（b64 + b32 兼容）';
}

/** 解析特权命令路径列表（每行一个，忽略空行与 # 注释） */
export function parsePrivilegedPaths(input: string): { paths: string[]; invalid: string[]; dup: string[] } {
  const paths: string[] = [];
  const invalid: string[] = [];
  const dup: string[] = [];
  const seen = new Set<string>();
  for (const raw of input.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    if (!line.startsWith('/') || /\s/.test(line)) {
      invalid.push(line);
      continue;
    }
    if (seen.has(line)) {
      dup.push(line);
      continue;
    }
    seen.add(line);
    paths.push(line);
  }
  return { paths, invalid, dup };
}

/** 校验输入, 返回错误与警告列表 */
export function validateAuditInput(inp: AuditInput): AuditIssue[] {
  const issues: AuditIssue[] = [];
  const err = (text: string, vars?: Record<string, string | number>) => issues.push({ level: 'error', text, vars });
  const warn = (text: string, vars?: Record<string, string | number>) => issues.push({ level: 'warning', text, vars });

  if (!Number.isInteger(inp.backlog) || inp.backlog < 64 || inp.backlog > 4194304) {
    err('backlog 缓冲区（-b）必须是 64 到 4194304 之间的整数');
  }
  if (![ 0, 1, 2 ].includes(inp.failureMode)) {
    err('失败模式（-f）只能为 0、1 或 2');
  }
  if (!Number.isInteger(inp.rateLimit) || inp.rateLimit < 0 || inp.rateLimit > 10000) {
    err('消息速率限制（-r）必须是 0 到 10000 之间的整数（0 表示不限制）');
  }
  if (!Number.isInteger(inp.backlogWait) || inp.backlogWait < 0 || inp.backlogWait > 3600000) {
    err('backlog 等待时间必须是 0 到 3600000 之间的整数（毫秒）');
  }

  // 自定义 watch 校验
  const watchPaths = new Set<string>();
  for (const w of WATCH_PRESETS) {
    if (inp.watchIds.includes(w.id)) watchPaths.add(w.path);
  }
  for (const w of inp.customWatches) {
    const path = w.path.trim();
    if (!path) {
      err('自定义 watch 路径不能为空');
    } else if (!path.startsWith('/') || /\s/.test(path)) {
      err('自定义 watch 路径必须以 / 开头且不能包含空白字符：{path}', { path });
    } else if (watchPaths.has(path)) {
      err('watch 路径重复：{path}', { path });
    } else {
      watchPaths.add(path);
    }
    const perm = w.perm.trim();
    if (!/^[rwxa]+$/.test(perm) || new Set(perm).size !== perm.length) {
      err('自定义 watch 权限无效（仅支持 r、w、x、a 的组合且不能重复）：{perm}', { perm: perm || '(empty)' });
    }
    const key = w.key.trim();
    if (!/^[A-Za-z0-9_.-]+$/.test(key)) {
      err('自定义 watch key 无效（仅允许字母、数字、下划线、点号和连字符）：{key}', { key: key || '(empty)' });
    }
  }

  // 特权命令路径校验
  if (inp.syscallIds.includes('privileged')) {
    const parsed = parsePrivilegedPaths(inp.privilegedPaths);
    for (const bad of parsed.invalid) {
      err('特权命令路径必须是绝对路径且不能包含空白字符：{path}', { path: bad });
    }
    for (const d of parsed.dup) {
      err('特权命令路径重复：{path}', { path: d });
    }
    if (parsed.paths.length === 0 && parsed.invalid.length === 0) {
      warn('已选择特权命令执行规则，但特权命令路径列表为空，不会生成 path + perm=x 规则');
    } else if (parsed.paths.length > 0) {
      warn('特权命令执行规则通过 path + perm=x 监控，要求列表中每个二进制路径都真实存在；部署前请按部署步骤中的路径检查结果注释或删除缺失项，否则规则加载可能失败。');
    }
  }

  // 自定义规则校验
  for (const raw of inp.customRules.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    if (/^-D(\s|$)/.test(line) || /^-e\s+2(\s|$)/.test(line)) {
      err('自定义规则不要重复添加 -D 或 -e 2');
      continue;
    }
    if (!/^-(w|a|A|W)(\s|$)/.test(line)) {
      err('自定义规则仅支持 -w、-a、-A、-W 开头的 auditctl 语法：{line}', { line });
    }
  }

  if (!inp.clearRules) warn('未启用开头 -D 清空已有规则：重复加载可能产生重复规则或冲突');
  if (!inp.loginuidImmutable) warn('未启用 --loginuid-immutable：登录审计 UID 可能被篡改');
  if (inp.lockRules) warn('已启用 -e 2 锁定规则：修改规则需重启系统，调试阶段请谨慎开启');
  if (inp.failureMode === 2) warn('失败模式设为 2（panic）：缓冲区满会导致内核崩溃，生产环境请谨慎');
  if (inp.rateLimit > 0) warn('已设置消息速率限制 -r {rate}：超出速率的审计事件会被内核丢弃，可能影响审计完整性', { rate: inp.rateLimit });
  if (inp.watchIds.length === 0 && inp.customWatches.length === 0) warn('未选择任何 watch 规则');
  if (inp.syscallIds.length === 0) warn('未选择任何系统调用规则');

  return issues;
}

const AUID_FILTER = '-F auid>=1000 -F auid!=4294967295';

function syscallLines(groupId: string, archs: string[], privilegedPaths: string[]): string[] {
  const out: string[] = [];
  const each = (fn: (a: string) => void) => archs.forEach(fn);
  switch (groupId) {
    case 'time':
      each((a) => out.push(`-a always,exit -F arch=${a} -S adjtimex -S settimeofday -S clock_settime -k time-change`));
      break;
    case 'locale':
      each((a) => out.push(`-a always,exit -F arch=${a} -S sethostname -S setdomainname -k system-locale`));
      break;
    case 'identity':
      each((a) => {
        out.push(`-a always,exit -F arch=${a} -S setuid -S setgid -S setreuid -S setregid -S setresuid -S setresgid ${AUID_FILTER} -k identity`);
        out.push(`-a always,exit -F arch=${a} -S execve -C uid!=euid -F euid=0 -k setuid`);
        out.push(`-a always,exit -F arch=${a} -S execve -C gid!=egid -F egid=0 -k setgid`);
      });
      break;
    case 'perm':
      each((a) => {
        out.push(`-a always,exit -F arch=${a} -S chmod -S fchmod -S fchmodat -S chown -S fchown -S fchownat -S lchown ${AUID_FILTER} -k perm_mod`);
        out.push(`-a always,exit -F arch=${a} -S setxattr -S lsetxattr -S fsetxattr -S removexattr -S lremovexattr -S fremovexattr ${AUID_FILTER} -k xattr`);
      });
      break;
    case 'delete':
      each((a) => out.push(`-a always,exit -F arch=${a} -S unlink -S unlinkat -S rename -S renameat ${AUID_FILTER} -k delete`));
      break;
    case 'privileged':
      for (const p of privilegedPaths) {
        out.push(`-a always,exit -F path=${p} -F perm=x ${AUID_FILTER} -k privileged`);
      }
      break;
    case 'modules':
      each((a) => out.push(`-a always,exit -F arch=${a} -S init_module -S finit_module -S delete_module -k modules`));
      break;
    case 'mount':
      each((a) => out.push(`-a always,exit -F arch=${a} -S mount -S umount2 ${AUID_FILTER} -k mount`));
      break;
    case 'ptrace':
      each((a) => out.push(`-a always,exit -F arch=${a} -S ptrace -S unshare -S setns ${AUID_FILTER} -k ptrace`));
      break;
    default:
      break;
  }
  return out;
}

/** 生成完整的 audit.rules 文本 */
export function buildAuditRules(inp: AuditInput): string {
  const lines: string[] = [];
  lines.push('# /etc/audit/rules.d/audit.rules');
  lines.push('# 由 GeekIt 极客在线工具箱「auditd 审计规则生成器」生成');
  lines.push(`# 架构：${archLabel(inp.arch)}`);
  lines.push('# 加载：sudo augenrules --load && sudo auditctl -l');
  lines.push('# 注意：watch 与 path 规则引用的路径必须真实存在，否则加载会失败');

  lines.push('# ===== 全局控制 =====');
  if (inp.clearRules) lines.push('-D');
  lines.push(`-b ${inp.backlog}`);
  lines.push(`-f ${inp.failureMode}`);
  lines.push(`-r ${inp.rateLimit}`);
  lines.push(`--backlog_wait_time ${inp.backlogWait}`);
  if (inp.loginuidImmutable) lines.push('--loginuid-immutable');

  lines.push('# ===== 文件与目录监控（watch） =====');
  for (const id of inp.watchIds) {
    const w = WATCH_PRESETS.find((x) => x.id === id);
    if (w) lines.push(`-w ${w.path} -p ${w.perm} -k ${w.key}`);
  }
  for (const w of inp.customWatches) {
    const path = w.path.trim();
    if (!path) continue;
    lines.push(`-w ${path} -p ${w.perm.trim()} -k ${w.key.trim()}`);
  }

  lines.push('# ===== 系统调用与特权命令监控 =====');
  const archs = archList(inp.arch);
  const privPaths = inp.syscallIds.includes('privileged')
    ? parsePrivilegedPaths(inp.privilegedPaths).paths
    : [];
  for (const id of inp.syscallIds) {
    const g = SYSCALL_GROUPS.find((x) => x.id === id);
    if (!g) continue;
    lines.push(`# ${g.label}`);
    lines.push(...syscallLines(g.id, archs, privPaths));
  }

  const customLines = inp.customRules
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (customLines.length > 0) {
    lines.push('# ===== 自定义规则 =====');
    lines.push(...customLines);
  }

  if (inp.lockRules) lines.push('-e 2');
  return lines.join('\n');
}

/** 收集需要在部署前检查存在的路径 */
export function collectCheckPaths(inp: AuditInput): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const add = (p: string) => {
    const path = p.trim();
    if (!path || seen.has(path)) return;
    seen.add(path);
    out.push(path);
  };
  for (const id of inp.watchIds) {
    const w = WATCH_PRESETS.find((x) => x.id === id);
    if (w) add(w.path);
  }
  for (const w of inp.customWatches) add(w.path);
  if (inp.syscallIds.includes('privileged')) {
    for (const p of parsePrivilegedPaths(inp.privilegedPaths).paths) add(p);
  }
  return out;
}

/** 生成部署与验证命令 */
export function buildDeployCommands(inp: AuditInput): string {
  const lines: string[] = [];
  const paths = collectCheckPaths(inp);
  if (paths.length > 0) {
    lines.push('# 1. 检查 watch 与 path 规则引用的路径是否存在（输出 MISS 的路径需在规则中注释或删除）');
    lines.push(`for p in ${paths.join(' ')}; do if [ -e "$p" ]; then echo "OK   $p"; else echo "MISS $p"; fi; done`);
  } else {
    lines.push('# 1. 当前规则未引用任何 watch / path 路径，跳过路径检查');
  }
  lines.push('# 2. 备份现有规则文件');
  lines.push('sudo cp -a /etc/audit/rules.d/audit.rules /etc/audit/rules.d/audit.rules.bak.$(date +%F) 2>/dev/null || true');
  lines.push('# 3. 保存生成的规则并加载');
  lines.push('sudo install -m 0640 -o root -g root audit.rules /etc/audit/rules.d/audit.rules');
  lines.push('sudo augenrules --check');
  lines.push('sudo augenrules --load');
  lines.push('# 4. 确认规则已加载（老系统未启用 augenrules 时可写入 /etc/audit/audit.rules 并重启 auditd）');
  lines.push('sudo auditctl -l');
  lines.push('sudo auditctl -s');
  lines.push('# 5. 验证审计日志是否产生');
  lines.push('sudo ausearch -k privileged -ts recent | tail -n 20');
  if (inp.lockRules) {
    lines.push('# 注意：已启用 -e 2 锁定规则，修改规则后需重启系统才能重新加载');
  }
  return lines.join('\n');
}

/** 生成常用查询命令 */
export function buildQueryCommands(inp: AuditInput): string {
  const keys = new Set<string>();
  for (const id of inp.watchIds) {
    const w = WATCH_PRESETS.find((x) => x.id === id);
    if (w) keys.add(w.key);
  }
  for (const w of inp.customWatches) {
    if (w.key.trim()) keys.add(w.key.trim());
  }
  for (const id of inp.syscallIds) {
    const g = SYSCALL_GROUPS.find((x) => x.id === id);
    if (g) keys.add(g.key);
  }
  const lines: string[] = [];
  if (keys.has('privileged')) {
    lines.push('# 查看特权命令执行记录');
    lines.push('sudo ausearch -k privileged -ts today | aureport -f -i');
  }
  if (keys.has('identity')) {
    lines.push('# 查看身份与提权相关事件');
    lines.push('sudo ausearch -k identity -ts today -i');
  }
  if (keys.has('time-change')) {
    lines.push('# 查看时间修改事件');
    lines.push('sudo ausearch -k time-change -ts today -i');
  }
  if (keys.has('delete')) {
    lines.push('# 查看文件删除与重命名事件');
    lines.push('sudo ausearch -k delete -ts today -i');
  }
  if (keys.has('logins')) {
    lines.push('# 查看登录记录相关事件');
    lines.push('sudo ausearch -k logins -ts today -i');
  }
  lines.push('# 汇总全部规则命中');
  lines.push('sudo aureport -k --summary');
  lines.push('sudo aureport -x --summary');
  lines.push('# 实时跟踪审计日志');
  lines.push('sudo tail -f /var/log/audit/audit.log');
  lines.push('# 查询被拒绝的操作（EPERM）');
  lines.push('sudo ausearch -m EPERM -ts today');
  lines.push('# 统计登录失败');
  lines.push('sudo aureport -l --failed --summary');
  return lines.join('\n');
}

/** 安全风险检查 */
export function checkAuditRisks(inp: AuditInput): AuditRisk[] {
  const risks: AuditRisk[] = [];
  if (inp.failureMode === 2) {
    risks.push({ level: 'high', text: '失败模式 2（panic）会让内核在审计缓冲区满时崩溃，生产环境请改为 1' });
  }
  if (inp.watchIds.length === 0 && inp.customWatches.length === 0 && inp.syscallIds.length === 0) {
    risks.push({ level: 'high', text: '未配置任何 watch 或系统调用规则，加载后不会监控任何行为' });
  }
  if (!inp.clearRules) {
    risks.push({ level: 'medium', text: '未在开头添加 -D 清空已有规则，重复加载会叠加规则并产生重复告警' });
  }
  if (!inp.loginuidImmutable) {
    risks.push({ level: 'medium', text: '未固定 loginuid，攻击者可能篡改审计会话 UID 以掩盖来源' });
  }
  if (inp.rateLimit > 0) {
    risks.push({ level: 'medium', text: '启用了消息速率限制，超出速率的审计事件会被内核丢弃' });
  }
  if (inp.lockRules) {
    risks.push({ level: 'low', text: '已启用 -e 2 锁定规则，后续修改需重启系统才能生效' });
  }
  if (inp.syscallIds.includes('privileged')) {
    risks.push({ level: 'low', text: '特权命令 path 规则要求二进制路径真实存在，部署前请先执行路径检查' });
  }
  if (inp.backlog < 8192) {
    risks.push({ level: 'low', text: 'backlog 缓冲区小于 8192，突发审计事件时可能丢弃记录' });
  }
  return risks;
}

export function overallAuditRisk(risks: AuditRisk[]): RiskLevel {
  if (risks.some((x) => x.level === 'high')) return 'high';
  if (risks.some((x) => x.level === 'medium')) return 'medium';
  return 'low';
}

export const AUDIT_RISK_LABEL: Record<RiskLevel, string> = { high: '高', medium: '中', low: '低' };

/** 规则说明与安全建议 */
export const AUDIT_NOTES: string[] = [
  '规则文件建议保存为 /etc/audit/rules.d/audit.rules 后执行 sudo augenrules --load；老系统或未启用 augenrules 时可直接写入 /etc/audit/audit.rules 并重启 auditd。',
  'watch 与 path 规则引用的路径必须真实存在，否则规则加载会失败；部署步骤会自动生成路径存在性检查命令。',
  '目录 watch 不会递归监控子目录，子目录需要单独添加。',
  'auditd 的 watch 规则与同一路径的 syscall 规则可能重复告警，请避免对同一路径同时配置 -w 与 -a always,exit -F path=...。',
  '-e 2 锁定规则后需重启系统才能修改审计规则；调试完成、确认规则无误后再启用。',
  'backlog 缓冲区与 -r 速率限制会影响审计完整性：事件速率过高时内核会丢弃告警，建议配合日志监控。',
  '定期使用 aureport / ausearch 检查审计日志，并将日志转发到远程 syslog 或 SIEM，防止本地日志被篡改。',
];

