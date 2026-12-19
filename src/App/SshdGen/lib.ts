// sshd_config 生成器: 按安全基线生成配置片段, 并给出校验、生效与连接测试命令
export type PermitRootLogin = 'yes' | 'no' | 'prohibit-password' | 'forced-commands-only';
export type ForwardMode = 'yes' | 'no' | 'local' | 'remote';
export type SshdLogLevel = 'QUIET' | 'FATAL' | 'ERROR' | 'INFO' | 'VERBOSE';
export type SftpSubsystem = 'internal-sftp' | '/usr/lib/openssh/sftp-server' | '/usr/libexec/openssh/sftp-server';

export interface SshdConfig {
  port: number;
  listenAddress: string;
  permitRootLogin: PermitRootLogin;
  passwordAuthentication: boolean;
  pubkeyAuthentication: boolean;
  kbdInteractiveAuthentication: boolean;
  permitEmptyPasswords: boolean;
  usePAM: boolean;
  maxAuthTries: number;
  maxSessions: number;
  loginGraceTime: string;
  clientAliveInterval: number;
  clientAliveCountMax: number;
  authorizedKeysFile: string;
  subsystemSftp: SftpSubsystem;
  allowUsers: string;
  allowGroups: string;
  denyUsers: string;
  x11Forwarding: boolean;
  allowTcpForwarding: ForwardMode;
  allowAgentForwarding: boolean;
  useDNS: boolean;
  gssapiAuthentication: boolean;
  printMotd: boolean;
  banner: string;
  logLevel: SshdLogLevel;
}

export interface SshdIssue {
  level: 'error' | 'warning';
  message: string;
}

export const PERMIT_ROOT_OPTIONS: Array<{ value: PermitRootLogin; desc: string }> = [
  { value: 'prohibit-password', desc: '禁止密码登录 root（保留密钥登录）' },
  { value: 'no', desc: '完全禁止 root 登录' },
  { value: 'yes', desc: '允许密码登录 root' },
  { value: 'forced-commands-only', desc: '仅允许强制命令密钥' },
];

export const FORWARD_MODES: ForwardMode[] = [ 'yes', 'no', 'local', 'remote' ];
export const LOG_LEVELS: SshdLogLevel[] = [ 'QUIET', 'FATAL', 'ERROR', 'INFO', 'VERBOSE' ];
export const SFTP_SUBSYSTEMS: SftpSubsystem[] = [ 'internal-sftp', '/usr/lib/openssh/sftp-server', '/usr/libexec/openssh/sftp-server' ];

export const DEFAULT_SSHD_CONFIG: SshdConfig = {
  port: 22,
  listenAddress: '',
  permitRootLogin: 'prohibit-password',
  passwordAuthentication: false,
  pubkeyAuthentication: true,
  kbdInteractiveAuthentication: false,
  permitEmptyPasswords: false,
  usePAM: true,
  maxAuthTries: 3,
  maxSessions: 10,
  loginGraceTime: '30s',
  clientAliveInterval: 300,
  clientAliveCountMax: 3,
  authorizedKeysFile: '.ssh/authorized_keys',
  subsystemSftp: 'internal-sftp',
  allowUsers: '',
  allowGroups: '',
  denyUsers: '',
  x11Forwarding: false,
  allowTcpForwarding: 'no',
  allowAgentForwarding: false,
  useDNS: false,
  gssapiAuthentication: false,
  printMotd: false,
  banner: '',
  logLevel: 'INFO',
};

export const SSHD_PRESETS: Array<{ key: string; label: string; desc: string; patch: Partial<SshdConfig> }> = [
  {
    key: 'hardened',
    label: '安全加固（推荐）',
    desc: '禁 root 密码登录、仅密钥认证、关闭转发',
    patch: {
      permitRootLogin: 'prohibit-password',
      passwordAuthentication: false,
      pubkeyAuthentication: true,
      kbdInteractiveAuthentication: false,
      permitEmptyPasswords: false,
      maxAuthTries: 3,
      loginGraceTime: '30s',
      x11Forwarding: false,
      allowTcpForwarding: 'no',
      allowAgentForwarding: false,
      useDNS: false,
      gssapiAuthentication: false,
      logLevel: 'INFO',
    },
  },
  {
    key: 'key-only',
    label: '仅密钥登录',
    desc: '禁止所有密码认证，保留 sftp 与端口转发限制',
    patch: {
      permitRootLogin: 'no',
      passwordAuthentication: false,
      pubkeyAuthentication: true,
      kbdInteractiveAuthentication: false,
      permitEmptyPasswords: false,
      maxAuthTries: 3,
      x11Forwarding: false,
      allowTcpForwarding: 'no',
      allowAgentForwarding: false,
      useDNS: false,
      gssapiAuthentication: false,
    },
  },
  {
    key: 'intranet',
    label: '内网宽松',
    desc: '允许密码登录与端口转发，适合受信内网',
    patch: {
      permitRootLogin: 'yes',
      passwordAuthentication: true,
      pubkeyAuthentication: true,
      kbdInteractiveAuthentication: true,
      maxAuthTries: 6,
      loginGraceTime: '2m',
      x11Forwarding: false,
      allowTcpForwarding: 'yes',
      allowAgentForwarding: false,
      useDNS: false,
      gssapiAuthentication: false,
      printMotd: true,
      logLevel: 'VERBOSE',
    },
  },
];

const yesNo = (v: boolean): string => (v ? 'yes' : 'no');

export function buildSshdConfig(cfg: SshdConfig): string {
  const lines: string[] = [
    '# /etc/ssh/sshd_config.d/99-custom.conf',
    '# 修改后执行: sshd -t && systemctl reload sshd',
  ];
  lines.push('');
  lines.push('# 网络与认证');
  lines.push(`Port ${cfg.port}`);
  if (cfg.listenAddress.trim()) lines.push(`ListenAddress ${cfg.listenAddress.trim()}`);
  lines.push(`PermitRootLogin ${cfg.permitRootLogin}`);
  lines.push(`PubkeyAuthentication ${yesNo(cfg.pubkeyAuthentication)}`);
  lines.push(`PasswordAuthentication ${yesNo(cfg.passwordAuthentication)}`);
  lines.push(`KbdInteractiveAuthentication ${yesNo(cfg.kbdInteractiveAuthentication)}`);
  lines.push(`PermitEmptyPasswords ${yesNo(cfg.permitEmptyPasswords)}`);
  lines.push(`UsePAM ${yesNo(cfg.usePAM)}`);
  lines.push(`AuthorizedKeysFile ${cfg.authorizedKeysFile.trim() || '.ssh/authorized_keys'}`);
  lines.push(`MaxAuthTries ${cfg.maxAuthTries}`);
  lines.push(`LoginGraceTime ${cfg.loginGraceTime.trim() || '30s'}`);
  lines.push(`LogLevel ${cfg.logLevel}`);
  lines.push('');
  lines.push('# 会话保活');
  lines.push(`ClientAliveInterval ${cfg.clientAliveInterval}`);
  lines.push(`ClientAliveCountMax ${cfg.clientAliveCountMax}`);
  lines.push(`MaxSessions ${cfg.maxSessions}`);
  lines.push('');
  lines.push('# 访问控制');
  lines.push(cfg.allowUsers.trim() ? `AllowUsers ${cfg.allowUsers.trim()}` : '# AllowUsers user1 user2');
  lines.push(cfg.allowGroups.trim() ? `AllowGroups ${cfg.allowGroups.trim()}` : '# AllowGroups ssh-users');
  lines.push(cfg.denyUsers.trim() ? `DenyUsers ${cfg.denyUsers.trim()}` : '# DenyUsers baduser');
  lines.push('');
  lines.push('# 转发与其他');
  lines.push(`X11Forwarding ${yesNo(cfg.x11Forwarding)}`);
  lines.push(`AllowTcpForwarding ${cfg.allowTcpForwarding}`);
  lines.push(`AllowAgentForwarding ${yesNo(cfg.allowAgentForwarding)}`);
  lines.push(`UseDNS ${yesNo(cfg.useDNS)}`);
  lines.push(`GSSAPIAuthentication ${yesNo(cfg.gssapiAuthentication)}`);
  lines.push(`PrintMotd ${yesNo(cfg.printMotd)}`);
  if (cfg.banner.trim()) lines.push(`Banner ${cfg.banner.trim()}`);
  lines.push(`Subsystem sftp ${cfg.subsystemSftp}`);
  return lines.join('\n');
}

export function validateSshd(cfg: SshdConfig): SshdIssue[] {
  const issues: SshdIssue[] = [];
  const err = (message: string) => issues.push({ level: 'error', message });
  const warn = (message: string) => issues.push({ level: 'warning', message });

  if (!Number.isInteger(cfg.port) || cfg.port < 1 || cfg.port > 65535) err('端口必须是 1-65535 的整数');
  if (cfg.listenAddress.trim() && !/^[0-9a-fA-F:.]+$/.test(cfg.listenAddress.trim())) err('ListenAddress 格式不正确');
  if (!Number.isFinite(cfg.maxAuthTries) || cfg.maxAuthTries < 1 || cfg.maxAuthTries > 10) err('MaxAuthTries 建议为 1-10');
  else if (cfg.maxAuthTries > 6) warn('MaxAuthTries 大于 6 会放宽暴力破解尝试空间');
  if (!Number.isFinite(cfg.maxSessions) || cfg.maxSessions < 1) err('MaxSessions 必须大于等于 1');
  if (!Number.isFinite(cfg.clientAliveInterval) || cfg.clientAliveInterval < 0) err('ClientAliveInterval 不能为负数');
  if (!Number.isFinite(cfg.clientAliveCountMax) || cfg.clientAliveCountMax < 0) err('ClientAliveCountMax 不能为负数');
  if (!/^\d+[smhd]?$/.test(cfg.loginGraceTime.trim())) err('LoginGraceTime 格式不正确（如 30s / 2m）');
  if (cfg.banner.trim() && !cfg.banner.trim().startsWith('/')) err('Banner 必须是绝对路径');
  if ([ cfg.allowUsers, cfg.allowGroups, cfg.denyUsers ].some((v) => v.includes(','))) {
    err('用户/组列表条目用空格分隔，不要用逗号');
  }
  if (cfg.permitEmptyPasswords) err('禁止 PermitEmptyPasswords yes');
  if (!cfg.pubkeyAuthentication && !cfg.passwordAuthentication && !cfg.kbdInteractiveAuthentication) {
    warn('公钥、密码、键盘交互认证全部关闭，将无法登录');
  }
  if (cfg.permitRootLogin === 'yes') warn('允许 root 密码登录风险很高，建议改为 prohibit-password 或 no');
  if (cfg.passwordAuthentication) warn('开启密码登录会面临暴力破解风险，建议仅使用密钥');
  if (cfg.x11Forwarding) warn('X11 转发会扩大攻击面，如非必要建议关闭');
  if (cfg.allowTcpForwarding === 'yes') warn('允许任意 TCP 转发可被用作隧道，建议限制为 local 或 no');
  if (cfg.allowAgentForwarding) warn('Agent 转发会暴露本机密钥，建议关闭');
  if (cfg.useDNS) warn('UseDNS yes 会拖慢登录速度');
  if (cfg.gssapiAuthentication) warn('GSSAPI 认证一般不需要，建议关闭');
  if (!cfg.usePAM && cfg.passwordAuthentication) warn('密码认证通常需要 UsePAM yes');
  return issues;
}

export function buildTestCommands(cfg: SshdConfig): string {
  const port = Number.isInteger(cfg.port) && cfg.port > 0 ? cfg.port : 22;
  return [
    '# 1. 校验配置语法',
    'sudo sshd -t -f /etc/ssh/sshd_config.d/99-custom.conf',
    '# 2. 查看最终生效值',
    'sudo sshd -T | grep -Ei \'^(port|permitrootlogin|passwordauthentication|pubkeyauthentication|maxauthtries)\'',
    '# 3. 平滑重载（保持当前会话不断开）',
    'sudo systemctl reload sshd || sudo systemctl reload ssh',
    '# 4. 从另一终端验证登录',
    `ssh -p ${port} -o PubkeyAuthentication=yes -o PasswordAuthentication=no user@host`,
    '# 5. 端口监听确认',
    `ss -tlnp | grep ':${port}'`,
  ].join('\n');
}
