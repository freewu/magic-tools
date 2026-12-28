// fail2ban 配置生成: 按 Jail 与封禁策略生成 jail.local, 附风险检查、验证与解封命令
export type BreakTimeUnit = 's' | 'm' | 'h' | 'd' | 'w';
export type BanAction = 'iptables-multiport' | 'nftables-multiport' | 'firewallcmd-rich-rules' | 'ufw';
export type SshLogPreset = 'debian' | 'rhel' | 'systemd';
export type RiskLevel = 'high' | 'medium' | 'low';

export interface Fail2banConfig {
  ignoreip: string;
  bantimeValue: number;
  bantimeUnit: BreakTimeUnit;
  findtimeValue: number;
  findtimeUnit: BreakTimeUnit;
  maxretry: number;
  banaction: BanAction;
  increment: boolean;
  sshLogPreset: SshLogPreset;
  sshPort: string;
  webPort: string;
  jails: {
    sshd: boolean;
    nginxHttpAuth: boolean;
    nginxLimitReq: boolean;
    nginxBotsearch: boolean;
  };
  customJails: string;
}

export interface RiskItem {
  level: RiskLevel;
  text: string;
}

export interface JailDef {
  key: string;
  label: string;
  configSection: string;
  desc: string;
  logPath: string;
  behavior: string;
  note: string;
  scene: string;
}

export const JAILS: JailDef[] = [
  {
    key: 'sshd',
    label: 'SSH 防爆破',
    configSection: 'sshd',
    desc: '监控 SSH 认证失败日志，多次失败后封禁来源 IP（推荐开启）',
    logPath: '/var/log/auth.log 或 /var/log/secure',
    behavior: 'SSH 密码/密钥认证失败',
    note: 'Debian/Ubuntu 与 RHEL 系日志路径不同；修改 SSH 端口需同步配置 port',
    scene: 'SSH 防爆破（推荐）',
  },
  {
    key: 'nginxHttpAuth',
    label: 'Nginx HTTP 认证失败',
    configSection: 'nginx-http-auth',
    desc: '检测 Basic Auth 多次失败，读取 /var/log/nginx/error.log',
    logPath: '/var/log/nginx/error.log',
    behavior: 'HTTP Basic 认证失败',
    note: '仅对开启 auth_basic 的站点生效',
    scene: 'SSH + Nginx 全防护',
  },
  {
    key: 'nginxLimitReq',
    label: 'Nginx 限流触发',
    configSection: 'nginx-limit-req',
    desc: '封禁频繁触发 limit_req 的 IP，需要 Nginx 配置限流并记录日志',
    logPath: '/var/log/nginx/error.log',
    behavior: '触发 Nginx limit_req 限流',
    note: '需配置 limit_req 并记录限流日志，且 fail2ban 含该 filter',
    scene: 'SSH + Nginx 全防护',
  },
  {
    key: 'nginxBotsearch',
    label: 'Nginx 恶意扫描',
    configSection: 'nginx-botsearch',
    desc: '识别常见敏感路径扫描与恶意请求，读取 /var/log/nginx/access.log',
    logPath: '/var/log/nginx/access.log',
    behavior: '敏感路径扫描、恶意探测',
    note: '依赖默认访问日志格式与内置 filter 规则',
    scene: 'SSH + Nginx 全防护',
  },
];

export const BAN_ACTIONS: Array<{ value: BanAction; label: string; desc: string }> = [
  { value: 'iptables-multiport', label: 'iptables-multiport', desc: '传统 iptables 环境，最通用' },
  { value: 'nftables-multiport', label: 'nftables-multiport', desc: '系统使用 nftables 防火墙' },
  { value: 'firewallcmd-rich-rules', label: 'firewallcmd-rich-rules', desc: 'RHEL/CentOS 使用 firewalld' },
  { value: 'ufw', label: 'ufw', desc: 'Ubuntu/Debian 使用 ufw（需 action.d/ufw.conf 存在）' },
];

export const SSH_LOG_PRESETS: Array<{ value: SshLogPreset; label: string; logPath: string }> = [
  { value: 'debian', label: 'Debian / Ubuntu（/var/log/auth.log）', logPath: '/var/log/auth.log' },
  { value: 'rhel', label: 'RHEL / CentOS / Rocky（/var/log/secure）', logPath: '/var/log/secure' },
  { value: 'systemd', label: 'systemd journal（无日志文件，backend=systemd）', logPath: '' },
];

export const F2B_PRESETS: Array<{ key: string; label: string; desc: string; patch: Partial<Fail2banConfig> }> = [
  {
    key: 'ssh',
    label: 'SSH 防爆破（推荐）',
    desc: '只开 sshd，1 小时封禁 / 10 分钟窗口 / 5 次失败',
    patch: {
      bantimeValue: 1, bantimeUnit: 'h', findtimeValue: 10, findtimeUnit: 'm', maxretry: 5,
      banaction: 'iptables-multiport', increment: true, sshPort: 'ssh',
      jails: { sshd: true, nginxHttpAuth: false, nginxLimitReq: false, nginxBotsearch: false },
    },
  },
  {
    key: 'ssh-nginx',
    label: 'SSH + Nginx 全防护',
    desc: 'sshd + Nginx HTTP 认证 / 限流 / 恶意扫描',
    patch: {
      bantimeValue: 2, bantimeUnit: 'h', findtimeValue: 10, findtimeUnit: 'm', maxretry: 5,
      banaction: 'iptables-multiport', increment: true, sshPort: 'ssh', webPort: 'http,https',
      jails: { sshd: true, nginxHttpAuth: true, nginxLimitReq: true, nginxBotsearch: true },
    },
  },
  {
    key: 'centos',
    label: 'CentOS + firewalld',
    desc: 'RHEL 系日志路径与 firewallcmd-rich-rules',
    patch: {
      bantimeValue: 1, bantimeUnit: 'h', findtimeValue: 10, findtimeUnit: 'm', maxretry: 5,
      banaction: 'firewallcmd-rich-rules', increment: false, sshLogPreset: 'rhel', sshPort: 'ssh',
      jails: { sshd: true, nginxHttpAuth: false, nginxLimitReq: false, nginxBotsearch: false },
    },
  },
  {
    key: 'strict',
    label: '严格模式（长封禁+累进）',
    desc: '1 天封禁 / 5 分钟窗口 / 3 次失败 / 累进封禁',
    patch: {
      bantimeValue: 1, bantimeUnit: 'd', findtimeValue: 5, findtimeUnit: 'm', maxretry: 3,
      banaction: 'iptables-multiport', increment: true, sshPort: 'ssh', webPort: 'http,https',
      jails: { sshd: true, nginxHttpAuth: true, nginxLimitReq: true, nginxBotsearch: true },
    },
  },
];

export const DEFAULT_F2B_CONFIG: Fail2banConfig = {
  ignoreip: '127.0.0.1/8 ::1',
  bantimeValue: 1,
  bantimeUnit: 'h',
  findtimeValue: 10,
  findtimeUnit: 'm',
  maxretry: 5,
  banaction: 'iptables-multiport',
  increment: false,
  sshLogPreset: 'debian',
  sshPort: 'ssh',
  webPort: 'http,https',
  jails: { sshd: true, nginxHttpAuth: false, nginxLimitReq: false, nginxBotsearch: false },
  customJails: '',
};

const UNIT_SECONDS: Record<BreakTimeUnit, number> = { s: 1, m: 60, h: 3600, d: 86400, w: 604800 };

export function toSeconds(value: number, unit: BreakTimeUnit): number {
  return Math.max(0, value) * UNIT_SECONDS[unit];
}

/** 规范化为 fail2ban 支持的时间写法 (秒数不带后缀, 其余取最大整除单位) */
export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  if (s === 0) return '0';
  if (s % 604800 === 0) return `${s / 604800}w`;
  if (s % 86400 === 0) return `${s / 86400}d`;
  if (s % 3600 === 0) return `${s / 3600}h`;
  if (s % 60 === 0) return `${s / 60}m`;
  return `${s}`;
}

export function sshLogPath(preset: SshLogPreset): string {
  return SSH_LOG_PRESETS.find((p) => p.value === preset)?.logPath ?? '';
}

/** 解析自定义 Jail (每行一个名称) */
export function parseCustomJails(text: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const name = raw.trim();
    if (!name || name.startsWith('#')) continue;
    if (!/^[A-Za-z0-9_.-]+$/.test(name)) continue;
    if (seen.has(name)) continue;
    seen.add(name);
    out.push(name);
  }
  return out;
}

export function enabledJailNames(cfg: Fail2banConfig): string[] {
  const names: string[] = [];
  if (cfg.jails.sshd) names.push('sshd');
  if (cfg.jails.nginxHttpAuth) names.push('nginx-http-auth');
  if (cfg.jails.nginxLimitReq) names.push('nginx-limit-req');
  if (cfg.jails.nginxBotsearch) names.push('nginx-botsearch');
  for (const c of parseCustomJails(cfg.customJails)) {
    if (!names.includes(c)) names.push(c);
  }
  return names;
}

/** 校验配置, 返回错误文案列表 */
export function validateF2b(cfg: Fail2banConfig): string[] {
  const errors: string[] = [];
  if (!(cfg.bantimeValue > 0)) errors.push('封禁时长必须大于 0');
  if (!(cfg.findtimeValue > 0)) errors.push('检测窗口必须大于 0');
  if (!(cfg.maxretry > 0)) errors.push('最大失败次数必须大于 0');
  if (enabledJailNames(cfg).length === 0) errors.push('至少需要启用一个 Jail');
  if (cfg.jails.sshd && cfg.sshPort.trim() === '') errors.push('启用 sshd Jail 时 SSH 端口不能为空');
  if (cfg.sshPort.includes('\n')) errors.push('SSH 端口不能包含换行');
  if (cfg.webPort.trim() === '' && (cfg.jails.nginxHttpAuth || cfg.jails.nginxLimitReq || cfg.jails.nginxBotsearch)) {
    errors.push('启用 Nginx 相关 Jail 时 Web 端口不能为空');
  }
  return errors;
}

/** 生成 jail.local 内容 */
export function buildJailLocal(cfg: Fail2banConfig): string {
  const bantime = formatDuration(toSeconds(cfg.bantimeValue, cfg.bantimeUnit));
  const findtime = formatDuration(toSeconds(cfg.findtimeValue, cfg.findtimeUnit));
  const jailNames = enabledJailNames(cfg);
  const lines: string[] = [];
  lines.push('# fail2ban 配置（jail.local）');
  lines.push('# 建议保存为: /etc/fail2ban/jail.local');
  lines.push(`# 全局: bantime=${bantime} findtime=${findtime} maxretry=${cfg.maxretry} banaction=${cfg.banaction}`);
  lines.push(`# 启用 Jail: ${jailNames.length > 0 ? jailNames.join(', ') : '(无)'}`);
  lines.push('# 校验命令: sudo fail2ban-client -t');
  lines.push('# 应用配置: sudo systemctl restart fail2ban');
  lines.push('# 注意: 修改前先备份现有配置；本文件覆盖 /etc/fail2ban/jail.conf，不要直接修改 jail.conf');
  lines.push('[DEFAULT]');
  lines.push(`ignoreip = ${cfg.ignoreip.trim() || '127.0.0.1/8 ::1'}`);
  lines.push(`bantime = ${bantime}`);
  lines.push(`findtime = ${findtime}`);
  lines.push(`maxretry = ${cfg.maxretry}`);
  lines.push(`banaction = ${cfg.banaction}`);
  if (cfg.increment) {
    lines.push('bantime.increment = true');
    lines.push('bantime.factor = 2');
    lines.push('bantime.maxtime = 1w');
  }

  if (cfg.jails.sshd) {
    lines.push('[sshd]');
    lines.push('enabled = true');
    lines.push('filter = sshd');
    lines.push(`port = ${cfg.sshPort.trim() || 'ssh'}`);
    if (cfg.sshLogPreset === 'systemd') {
      lines.push('backend = systemd');
    } else {
      lines.push(`logpath = ${sshLogPath(cfg.sshLogPreset)}`);
    }
  }
  const webPort = cfg.webPort.trim() || 'http,https';
  const nginxJails: Array<{ on: boolean; section: string; filter: string; log: string }> = [
    { on: cfg.jails.nginxHttpAuth, section: 'nginx-http-auth', filter: 'nginx-http-auth', log: '/var/log/nginx/error.log' },
    { on: cfg.jails.nginxLimitReq, section: 'nginx-limit-req', filter: 'nginx-limit-req', log: '/var/log/nginx/error.log' },
    { on: cfg.jails.nginxBotsearch, section: 'nginx-botsearch', filter: 'nginx-botsearch', log: '/var/log/nginx/access.log' },
  ];
  for (const j of nginxJails) {
    if (!j.on) continue;
    lines.push(`[${j.section}]`);
    lines.push('enabled = true');
    lines.push(`filter = ${j.filter}`);
    lines.push('port = http,https');
    lines.push(`logpath = ${j.log}`);
  }
  if (cfg.jails.nginxHttpAuth || cfg.jails.nginxLimitReq || cfg.jails.nginxBotsearch) {
    // Web 端口在端口行生效, 这里附注释以便自定义
    lines.push(`# Nginx 端口参考: ${webPort}`);
  }
  for (const name of parseCustomJails(cfg.customJails)) {
    lines.push(`[${name}]`);
    lines.push('enabled = true');
    lines.push(`filter = ${name}`);
    lines.push(`logpath = /var/log/${name}.log`);
  }
  return lines.join('\n');
}

/** 生成部署 / 验证 / 解封命令 */
export function buildF2bCommands(cfg: Fail2banConfig): string {
  const jailNames = enabledJailNames(cfg);
  const sampleJail = jailNames[0] ?? 'sshd';
  const logFile = cfg.sshLogPreset === 'systemd' ? '/var/log/auth.log' : sshLogPath(cfg.sshLogPreset);
  const lines = [
    '# 1. 备份现有配置（如不存在则忽略）',
    'sudo cp -a /etc/fail2ban/jail.local /etc/fail2ban/jail.local.bak 2>/dev/null || true',
    '# 2. 将生成内容保存为 /etc/fail2ban/jail.local 后校验语法',
    'sudo fail2ban-client -t',
    '# 3. 重启服务并查看 jail 状态',
    'sudo systemctl restart fail2ban',
    'sudo systemctl status fail2ban --no-pager',
    'sudo fail2ban-client status',
    `sudo fail2ban-client status ${sampleJail}`,
    '# 4. 查看/解封封禁 IP（示例 IP 请替换为实际地址）',
    `sudo fail2ban-client set ${sampleJail} unbanip 203.0.113.10`,
    '# 5. 测试 filter 是否匹配本机日志（按需执行）',
    `sudo fail2ban-regex ${logFile} ${sampleJail}`,
    '# 6. 测试封禁与解封动作（使用测试 IP，避免误封自己）',
    `sudo fail2ban-client set ${sampleJail} banip 203.0.113.50`,
    `sudo fail2ban-client set ${sampleJail} unbanip 203.0.113.50`,
    '# 7. 跟踪 fail2ban 日志确认封禁动作生效',
    'sudo tail -f /var/log/fail2ban.log',
  ];
  return lines.join('\n');
}

/** 风险检查 */
export function checkF2bRisks(cfg: Fail2banConfig): RiskItem[] {
  const risks: RiskItem[] = [];
  const jailNames = enabledJailNames(cfg);
  if (jailNames.length === 0) {
    risks.push({ level: 'high', text: '未启用任何 Jail，配置不会产生防护效果' });
  }
  if (cfg.jails.sshd && cfg.sshPort.trim() === '') {
    risks.push({ level: 'high', text: '已启用 sshd Jail 但 SSH 端口为空，规则可能无法匹配' });
  }
  const ignore = cfg.ignoreip.trim();
  if (ignore === '') {
    risks.push({ level: 'medium', text: 'ignoreip 为空：请至少保留 127.0.0.1/8 ::1，避免误封管理地址' });
  }
  if (/(^|[\s,])0\.0\.0\.0\/0([\s,]|$)/.test(ignore) || /(^|\s)\*(\s|$)/.test(ignore)) {
    risks.push({ level: 'high', text: 'ignoreip 包含全部地址（0.0.0.0/0 或 *），封禁规则将完全失效' });
  }
  if (cfg.maxretry < 3) {
    risks.push({ level: 'high', text: '最大失败次数 maxretry 偏低，正常用户输错密码也可能被误封' });
  }
  const banSec = toSeconds(cfg.bantimeValue, cfg.bantimeUnit);
  if (banSec < 600) {
    risks.push({ level: 'medium', text: '封禁时长不足 10 分钟，攻击者可快速重试爆破' });
  }
  const findSec = toSeconds(cfg.findtimeValue, cfg.findtimeUnit);
  if (findSec > banSec * 4) {
    risks.push({ level: 'low', text: '检测窗口远大于封禁时长，低频慢速爆破不易被拦截' });
  }
  if (cfg.jails.sshd && cfg.banaction === 'ufw') {
    risks.push({ level: 'low', text: 'banaction=ufw 依赖 action.d/ufw.conf 且需 ufw 正常运行，请先在目标机验证' });
  }
  if (cfg.jails.sshd && cfg.sshLogPreset !== 'systemd' && cfg.sshLogPreset === 'debian' && cfg.banaction === 'firewallcmd-rich-rules') {
    risks.push({ level: 'low', text: 'firewallcmd-rich-rules 常见于 RHEL 系，Debian 日志路径可能不匹配，请确认发行版' });
  }
  if (cfg.increment && banSec < 600) {
    risks.push({ level: 'low', text: '初始封禁时长很短时累进封禁效果有限，建议初始 ≥ 10 分钟' });
  }
  if (cfg.jails.nginxHttpAuth || cfg.jails.nginxLimitReq || cfg.jails.nginxBotsearch) {
    risks.push({ level: 'low', text: 'Nginx 相关 Jail 依赖 /var/log/nginx 日志路径与内置 filter 规则，请确认日志格式一致' });
  }
  return risks;
}

export function overallRisk(risks: RiskItem[]): RiskLevel {
  if (risks.some((r) => r.level === 'high')) return 'high';
  if (risks.some((r) => r.level === 'medium')) return 'medium';
  return 'low';
}

export const RISK_LABEL: Record<RiskLevel, string> = { high: '高', medium: '中', low: '低' };
