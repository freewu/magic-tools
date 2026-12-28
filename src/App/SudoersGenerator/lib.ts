// sudoers 配置生成: 按用户/组、主机与命令白名单生成 /etc/sudoers.d 片段, 附风险检查与校验部署步骤
export type SudoTargetType = 'user' | 'group';
export type SudoCommandMode = 'whitelist' | 'all';
export type RiskLevel = 'high' | 'medium' | 'low';

export interface SudoersInput {
  targetType: SudoTargetType;
  target: string;
  runas: string;
  hosts: string;
  policyName: string;
  comment: string;
  mode: SudoCommandMode;
  commands: string;
  nopasswd: boolean;
  noexec: boolean;
  setenv: boolean;
  logIo: boolean;
}

export interface SudoRisk {
  level: RiskLevel;
  text: string;
  vars?: Record<string, string>;
}

export interface SudoParsedCommands {
  commands: string[];
  invalidPaths: string[];
  invalidChars: string[];
}

export const DEFAULT_SUDOERS_INPUT: SudoersInput = {
  targetType: 'user',
  target: 'deploy',
  runas: 'root',
  hosts: 'web01, web02',
  policyName: 'app-ops',
  comment: '应用日常运维操作',
  mode: 'whitelist',
  commands: '/bin/systemctl status nginx\n/bin/systemctl restart nginx\n/bin/systemctl reload nginx\n/usr/bin/journalctl -u nginx -n 100 --no-pager',
  nopasswd: false,
  noexec: false,
  setenv: false,
  logIo: false,
};

export interface SudoersPreset {
  key: string;
  label: string;
  desc: string;
  patch: Partial<SudoersInput>;
}

export const SUDOERS_PRESETS: SudoersPreset[] = [
  {
    key: 'nginx',
    label: 'Nginx 运维（需密码）',
    desc: 'deploy 用户对 web01/web02 的 nginx 状态查询与启停重载',
    patch: {
      targetType: 'user', target: 'deploy', runas: 'root', hosts: 'web01, web02',
      policyName: 'app-ops', comment: '应用日常运维操作', mode: 'whitelist',
      commands: '/bin/systemctl status nginx\n/bin/systemctl restart nginx\n/bin/systemctl reload nginx\n/usr/bin/journalctl -u nginx -n 100 --no-pager',
      nopasswd: false, noexec: false, setenv: false, logIo: false,
    },
  },
  {
    key: 'restart',
    label: '应用重启（免密）',
    desc: 'deploy 用户免密重启与查看应用服务',
    patch: {
      targetType: 'user', target: 'deploy', runas: 'root', hosts: 'ALL',
      policyName: 'app-restart', comment: '发布脚本免密重启应用', mode: 'whitelist',
      commands: '/bin/systemctl restart app\n/bin/systemctl status app',
      nopasswd: true, noexec: false, setenv: false, logIo: false,
    },
  },
  {
    key: 'logreaders',
    label: '日志查看（用户组）',
    desc: 'ops 用户组只读查看 journal 与 Nginx 日志',
    patch: {
      targetType: 'group', target: 'ops', runas: 'root', hosts: 'ALL',
      policyName: 'log-readers', comment: '值班人员只读查看日志', mode: 'whitelist',
      commands: '/usr/bin/journalctl -u nginx -n 200 --no-pager --no-hostname\n/usr/bin/tail -n 200 /var/log/nginx/access.log\n/usr/bin/tail -n 200 /var/log/nginx/error.log',
      nopasswd: false, noexec: false, setenv: false, logIo: false,
    },
  },
  {
    key: 'check',
    label: '巡检脚本（免密）',
    desc: 'monitor 用户免密执行 /usr/local/bin 下的巡检脚本',
    patch: {
      targetType: 'user', target: 'monitor', runas: 'root', hosts: 'ALL',
      policyName: 'check-scripts', comment: '监控巡检脚本', mode: 'whitelist',
      commands: '/usr/local/bin/check_disk.sh\n/usr/local/bin/check_service.sh',
      nopasswd: true, noexec: false, setenv: false, logIo: false,
    },
  },
];

const NAME_RE = /^[A-Za-z_][A-Za-z0-9_.-]*$/;
const POLICY_RE = /^[A-Za-z0-9_-]+$/;
const HOST_RE = /^[A-Za-z0-9_.*-]+$/;

export function parseHosts(hosts: string): { lines: string[]; invalid: string[]; isAll: boolean; } {
  const raw = hosts.trim();
  if (!raw) return { lines: [ 'ALL' ], invalid: [], isAll: true };
  const parts = raw.split(',').map((s) => s.trim()).filter(Boolean);
  const invalid: string[] = [];
  const lines: string[] = [];
  for (const p of parts) {
    if (p.toUpperCase() === 'ALL') {
      lines.push('ALL');
    } else if (HOST_RE.test(p)) {
      lines.push(p);
    } else {
      invalid.push(p);
    }
  }
  const isAll = lines.length === 0 || lines.includes('ALL');
  return { lines, invalid, isAll };
}

export function parseCommands(commands: string): SudoParsedCommands {
  const out: string[] = [];
  const invalidPaths: string[] = [];
  const invalidChars: string[] = [];
  for (const raw of commands.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    if (!line.startsWith('/')) {
      invalidPaths.push(line);
      continue;
    }
    if (/[,\\#]/.test(line)) {
      invalidChars.push(line);
      continue;
    }
    out.push(line.replace(/\s+/g, ' '));
  }
  return { commands: out, invalidPaths, invalidChars };
}

/** 生成 Alias 前缀, 例如 app-ops -> APP_OPS */
export function aliasPrefix(policyName: string): string {
  let p = policyName.toUpperCase().replace(/[^A-Z0-9_]+/g, '_').replace(/^_+|_+$/g, '');
  if (!p) p = 'POLICY';
  if (!/^[A-Z]/.test(p)) p = `P_${p}`;
  return p;
}

export function validateSudoers(inp: SudoersInput): string[] {
  const errors: string[] = [];
  const target = inp.target.trim();
  if (!target) {
    errors.push('授权对象不能为空');
  } else if (inp.targetType === 'group' && target.startsWith('%')) {
    errors.push('用户组名称无需带 % 前缀（生成时会自动添加）');
  } else if (!NAME_RE.test(target)) {
    errors.push('授权对象名称格式无效（仅允许字母、数字、下划线、点号、连字符）');
  }
  const runas = inp.runas.trim();
  if (!runas) {
    errors.push('Runas 执行身份不能为空');
  } else if (!runas.split(',').every((u) => NAME_RE.test(u.trim()))) {
    errors.push('Runas 执行身份格式无效');
  }
  const policy = inp.policyName.trim();
  if (!policy) {
    errors.push('策略名称不能为空');
  } else if (!POLICY_RE.test(policy)) {
    errors.push('策略名称只能包含字母、数字、下划线和连字符（不能含点号，也不能以 ~ 结尾）');
  }
  const parsedHosts = parseHosts(inp.hosts);
  if (parsedHosts.invalid.length > 0) {
    errors.push('生效主机格式无效（仅支持主机名、IP、通配符与 ALL，多个用逗号分隔）');
  }
  if (inp.mode === 'whitelist') {
    const parsed = parseCommands(inp.commands);
    if (parsed.commands.length === 0 && parsed.invalidPaths.length === 0 && parsed.invalidChars.length === 0) {
      errors.push('命令白名单至少需要一条以 / 开头的绝对路径命令');
    }
    if (parsed.invalidPaths.length > 0) {
      errors.push('命令必须使用绝对路径（以 / 开头）');
    }
    if (parsed.invalidChars.length > 0) {
      errors.push('命令暂不支持英文逗号、# 与反斜杠');
    }
  }
  return errors;
}

function commandList(inp: SudoersInput): string[] {
  return parseCommands(inp.commands).commands;
}

function targetPrefix(inp: SudoersInput): string {
  return inp.targetType === 'group' ? `%${inp.target.trim()}` : inp.target.trim();
}

/** 生成 sudoers 配置片段 */
export function buildSudoers(inp: SudoersInput): string {
  const alias = aliasPrefix(inp.policyName.trim() || 'policy');
  const hostParsed = parseHosts(inp.hosts);
  const cmds = commandList(inp);
  const target = targetPrefix(inp);
  const runas = inp.runas.trim() || 'root';
  const policy = inp.policyName.trim() || 'policy';
  const tags: string[] = [];
  if (inp.nopasswd) tags.push('NOPASSWD:');
  if (inp.noexec) tags.push('NOEXEC:');
  if (inp.setenv) tags.push('SETENV:');
  if (inp.logIo) {
    tags.push('LOG_INPUT:');
    tags.push('LOG_OUTPUT:');
  }
  const tagStr = tags.length > 0 ? `${tags.join(' ')} ` : '';
  const scope = inp.mode === 'all' ? '全部命令（ALL）' : `${cmds.length} 条白名单命令`;

  const lines: string[] = [];
  lines.push('# 由 MagicTools 生成 - sudoers 配置片段');
  lines.push(`# 目标: ${target}（${inp.targetType === 'group' ? '用户组' : '用户'}）  Runas: ${runas}`);
  lines.push(`# 生效主机: ${hostParsed.lines.join(', ')}`);
  lines.push(`# 授权范围: ${scope}`);
  if (inp.comment.trim()) lines.push(`# 用途: ${inp.comment.trim().replace(/\r?\n/g, ' ')}`);
  lines.push(`# 建议保存为: /etc/sudoers.d/${policy}（属主 root，权限 0440）`);
  lines.push(`# 校验命令: visudo -cf /etc/sudoers.d/${policy}`);
  lines.push('# 注意: 修改 sudoers 时请保持另一个 root 会话，避免配置错误导致无法提权');

  const hostRef = hostParsed.isAll ? 'ALL' : `${alias}_HOSTS`;
  if (!hostParsed.isAll) {
    lines.push(`Host_Alias ${alias}_HOSTS = ${hostParsed.lines.join(', ')}`);
  }
  let cmndRef = 'ALL';
  if (inp.mode === 'whitelist') {
    cmndRef = `${alias}_CMDS`;
    if (cmds.length === 1) {
      lines.push(`Cmnd_Alias ${cmndRef} = ${cmds[0]}`);
    } else {
      lines.push(`Cmnd_Alias ${cmndRef} = ${cmds.join(', \\\n')}`);
    }
  }
  lines.push(`${target} ${hostRef}=(${runas}) ${tagStr}${cmndRef}`);
  return lines.join('\n');
}

/** 生成校验与部署命令 */
export function buildSudoersCommands(inp: SudoersInput): string {
  const policy = inp.policyName.trim() || 'policy';
  const testUser = inp.targetType === 'user' ? inp.target.trim() : '<组内用户名>';
  return [
    '# 1. 将生成内容保存为临时文件后，先检查语法',
    `visudo -cf ./${policy}.sudoers`,
    '# 2. 安装到 sudoers.d（属主 root、权限 0440；文件名不能包含点号，也不能以 ~ 结尾）',
    `sudo install -o root -g root -m 0440 ./${policy}.sudoers /etc/sudoers.d/${policy}`,
    '# 3. 再次校验文件，并确认主配置已引入 sudoers.d 目录',
    `sudo visudo -cf /etc/sudoers.d/${policy}`,
    'grep -E "^(@includedir|#includedir)[[:space:]]+/etc/sudoers.d" /etc/sudoers',
    '# 4. 验证目标用户被授权的命令（另开终端测试，避免锁死）',
    `sudo -l -U ${testUser}`,
  ].join('\n');
}

const DANGEROUS_BINS = new Set([
  'vi', 'vim', 'nvim', 'nano', 'emacs', 'pico', 'ed', 'man',
  'bash', 'sh', 'zsh', 'csh', 'ksh', 'dash', 'fish',
  'python', 'python2', 'python3', 'perl', 'ruby', 'node', 'nodejs', 'php', 'lua',
  'find', 'less', 'more', 'tar', 'git', 'docker', 'podman', 'kubectl', 'busybox',
  'chroot', 'su', 'sudo', 'passwd', 'chmod', 'chown', 'chgrp', 'mount', 'umount',
  'awk', 'gawk', 'sed', 'gdb', 'screen', 'tmux', 'nc', 'ncat', 'socat', 'ssh', 'scp', 'sftp', 'rsync',
  'curl', 'wget', 'env', 'xargs', 'tee', 'dd',
]);

function firstToken(cmd: string): string {
  return cmd.split(/\s+/)[0] ?? '';
}

function baseName(path: string): string {
  const parts = path.split('/');
  return parts[parts.length - 1] || path;
}

export function checkSudoRisks(inp: SudoersInput): SudoRisk[] {
  const risks: SudoRisk[] = [];
  const target = inp.target.trim();
  const cmds = inp.mode === 'whitelist' ? commandList(inp) : [];
  const hosts = parseHosts(inp.hosts);

  if (inp.targetType === 'user' && target === 'root') {
    risks.push({ level: 'high', text: '给 root 配置 sudo 规则没有意义，可能掩盖权限问题或扩大攻击面' });
  }
  if (inp.mode === 'all') {
    if (inp.nopasswd) {
      risks.push({ level: 'high', text: '全部命令（ALL）加 NOPASSWD：任何获得该账号权限的人都可以免密取得 root 权限' });
    } else {
      risks.push({ level: 'high', text: '授权范围包含全部命令（ALL）：等价于该账号可直接以运行身份执行任意操作，建议改为命令白名单' });
    }
  }
  const flaggedDangerous = new Set<string>();
  for (const cmd of cmds) {
    const exec = firstToken(cmd);
    const bin = baseName(exec);
    if (exec.endsWith('/')) {
      risks.push({ level: 'high', text: '授权目录或路径 {path}：授权范围过大，建议只授权具体可执行文件', vars: { path: exec } });
    }
    if (exec.startsWith('/home/') || exec.startsWith('/tmp/') || exec.startsWith('/var/tmp/')) {
      risks.push({ level: 'high', text: '命令位于 /home 或 /tmp 等普通用户可写目录：{path}，攻击者可替换脚本提权，建议移入 /usr/local/bin 并确保仅 root 可写', vars: { path: exec } });
    }
    if (DANGEROUS_BINS.has(bin) && !flaggedDangerous.has(bin)) {
      flaggedDangerous.add(bin);
      risks.push({ level: 'high', text: '白名单包含高权限命令 {bin}：可借其执行子进程或修改系统文件，基本等价于 root 权限', vars: { bin } });
    }
    if (bin === 'systemctl' && /\bedit\b/.test(cmd)) {
      risks.push({ level: 'high', text: '授权 systemctl edit 可修改 systemd unit 文件并影响其他服务，请改为具体服务与操作' });
    }
    if (bin === 'journalctl' && !cmd.includes('--no-pager')) {
      risks.push({ level: 'medium', text: 'journalctl 未加 --no-pager：分页器可能提供 shell 逃逸，建议追加 --no-pager' });
    }
    if (cmd.includes('*')) {
      risks.push({ level: 'medium', text: '命令包含通配符 *：{cmd}，可能匹配未预期参数或文件，建议写全参数', vars: { cmd } });
    }
  }
  if (inp.setenv) {
    risks.push({ level: 'high', text: 'SETENV 允许保留环境变量（如 LD_PRELOAD），可能带来提权风险，非必要请关闭' });
  }
  if (inp.nopasswd && inp.mode !== 'all') {
    risks.push({ level: 'low', text: '已启用 NOPASSWD：授权命令无需输入密码，请确保账号与授权命令范围最小化' });
  }
  if (inp.noexec) {
    risks.push({ level: 'low', text: '已启用 NOEXEC：部分需要派生子进程的命令可能无法正常工作，请实测验证' });
  }
  if (inp.logIo) {
    risks.push({ level: 'low', text: '已启用 LOG_INPUT / LOG_OUTPUT：需要系统启用 sudo I/O 日志（iolog_dir），否则命令可能报错' });
  }
  if (inp.targetType === 'group') {
    risks.push({ level: 'low', text: '以用户组授权：组内所有成员都会获得这些权限，请确认组成员范围' });
  }
  if (hosts.isAll) {
    risks.push({ level: 'low', text: '生效主机为 ALL：规则将在所有主机生效，建议按主机别名收敛范围' });
  }
  return risks;
}

export function overallSudoRisk(risks: SudoRisk[]): RiskLevel {
  if (risks.some((x) => x.level === 'high')) return 'high';
  if (risks.some((x) => x.level === 'medium')) return 'medium';
  return 'low';
}

export const SUDO_RISK_LABEL: Record<RiskLevel, string> = { high: '高', medium: '中', low: '低' };
