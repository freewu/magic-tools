// 防火墙规则生成: 按默认策略、SSH 限速与放行规则生成 iptables 或 nftables 脚本
export type FirewallBackend = 'iptables' | 'nftables';
export type DefaultPolicy = 'DROP' | 'ACCEPT';
export type RuleProtocol = 'tcp' | 'udp' | 'both' | 'icmp' | 'all';
export type RiskLevel = 'high' | 'medium' | 'low';

export interface AllowRule {
  id: string;
  port: string;
  protocol: RuleProtocol;
  source: string;
  note: string;
}

export interface FirewallConfig {
  backend: FirewallBackend;
  defaultPolicy: DefaultPolicy;
  sshPort: string;
  sshRateLimit: boolean;
  sshRatePerMinute: number;
  allowIcmp: boolean;
  logDropped: boolean;
  loopback: boolean;
  established: boolean;
  rules: AllowRule[];
}

export interface FirewallRisk {
  level: RiskLevel;
  text: string;
}

let ruleSeq = 0;
export function nextRuleId(): string {
  ruleSeq += 1;
  return `rule-${ruleSeq}`;
}

export const PROTOCOL_LABELS: Record<RuleProtocol, string> = {
  tcp: 'TCP',
  udp: 'UDP',
  both: 'TCP + UDP',
  icmp: 'ICMP',
  all: '全部协议',
};

export const DEFAULT_FW_CONFIG: FirewallConfig = {
  backend: 'iptables',
  defaultPolicy: 'DROP',
  sshPort: '22',
  sshRateLimit: true,
  sshRatePerMinute: 10,
  allowIcmp: true,
  logDropped: true,
  loopback: true,
  established: true,
  rules: [
    { id: 'rule-http', port: '80', protocol: 'tcp', source: '', note: 'HTTP' },
    { id: 'rule-https', port: '443', protocol: 'tcp', source: '', note: 'HTTPS' },
  ],
};

export interface FirewallPreset {
  key: string;
  label: string;
  desc: string;
  patch: Partial<FirewallConfig>;
}

export const FIREWALL_PRESETS: FirewallPreset[] = [
  {
    key: 'web',
    label: '基础 Web 服务器',
    desc: 'DROP 默认策略，放行 SSH + HTTP/HTTPS，开启 SSH 限速与丢弃日志',
    patch: {
      defaultPolicy: 'DROP',
      sshPort: '22',
      sshRateLimit: true,
      sshRatePerMinute: 10,
      allowIcmp: true,
      logDropped: true,
      rules: [
        { id: 'rule-http', port: '80', protocol: 'tcp', source: '', note: 'HTTP' },
        { id: 'rule-https', port: '443', protocol: 'tcp', source: '', note: 'HTTPS' },
      ],
    },
  },
  {
    key: 'db',
    label: '数据库服务器（仅内网访问）',
    desc: 'SSH + 3306 仅放行内网网段，不开 ICMP',
    patch: {
      defaultPolicy: 'DROP',
      sshPort: '22',
      sshRateLimit: true,
      sshRatePerMinute: 5,
      allowIcmp: false,
      logDropped: true,
      rules: [
        { id: 'rule-mysql', port: '3306', protocol: 'tcp', source: '10.0.0.0/8', note: 'MySQL 仅内网' },
      ],
    },
  },
  {
    key: 'ssh-only',
    label: '仅 SSH 管理',
    desc: '最小暴露面：只放行 SSH 与回环，开启限速',
    patch: {
      defaultPolicy: 'DROP',
      sshPort: '22',
      sshRateLimit: true,
      sshRatePerMinute: 10,
      allowIcmp: false,
      logDropped: true,
      rules: [],
    },
  },
  {
    key: 'open',
    label: '宽松策略（不建议生产使用）',
    desc: '默认 ACCEPT、关闭 SSH 限速，用于对比或临时排障',
    patch: {
      defaultPolicy: 'ACCEPT',
      sshPort: '22',
      sshRateLimit: false,
      sshRatePerMinute: 10,
      allowIcmp: true,
      logDropped: false,
      rules: [],
    },
  },
];

const IPV4_RE = /^(\d{1,3}\.){3}\d{1,3}(\/\d{1,2})?$/;
const IPV6_RE = /^[0-9a-fA-F:]+(\/\d{1,3})?$/;
const IPV4_RE_PLAIN = /^(\d{1,3}\.){3}\d{1,3}$/;

/** 解析端口列表为单个端口/范围/逗号列表 */
function parsePorts(raw: string): { valid: boolean; ports: string[]; } {
  const text = raw.trim();
  if (!text) return { valid: false, ports: [] };
  if (/[^0-9,\-\s]/.test(text)) return { valid: false, ports: [] };
  const parts = text.split(',').map((s) => s.trim()).filter(Boolean);
  if (parts.length === 0) return { valid: false, ports: [] };
  const ports: string[] = [];
  for (const p of parts) {
    if (p.includes('-')) {
      const [ a, b ] = p.split('-');
      if (!/^\d+$/.test(a) || !/^\d+$/.test(b)) return { valid: false, ports: [] };
      const start = Number(a);
      const end = Number(b);
      if (start < 1 || end > 65535 || start >= end) return { valid: false, ports: [] };
      ports.push(`${start}-${end}`);
    } else {
      if (!/^\d+$/.test(p)) return { valid: false, ports: [] };
      const n = Number(p);
      if (n < 1 || n > 65535) return { valid: false, ports: [] };
      ports.push(String(n));
    }
  }
  return { valid: true, ports };
}

export function isValidSource(raw: string): boolean {
  const s = raw.trim();
  if (!s || s === 'any') return true;
  if (IPV4_RE.test(s)) {
    if (s.includes('/')) {
      const [ ip, mask ] = s.split('/');
      const bits = Number(mask);
      if (bits < 0 || bits > 32) return false;
      return ip.split('.').every((o) => Number(o) >= 0 && Number(o) <= 255);
    }
    return s.split('.').every((o) => Number(o) >= 0 && Number(o) <= 255);
  }
  return IPV6_RE.test(s) && s.includes(':');
}

export function validateFirewall(cfg: FirewallConfig): string[] {
  const errors: string[] = [];
  const ssh = Number(cfg.sshPort);
  if (!/^\d+$/.test(cfg.sshPort.trim()) || ssh < 1 || ssh > 65535) {
    errors.push('SSH 端口必须是 1-65535 的整数');
  }
  if (cfg.sshRateLimit && (!(cfg.sshRatePerMinute >= 1) || cfg.sshRatePerMinute > 600)) {
    errors.push('SSH 限速需在 1-600 次/分钟之间');
  }
  cfg.rules.forEach((r, i) => {
    const label = `第 ${i + 1} 条规则`;
    if (r.protocol === 'tcp' || r.protocol === 'udp' || r.protocol === 'both') {
      if (!parsePorts(r.port).valid) errors.push(`${label}端口格式无效（需 1-65535，可用逗号分隔或 start-end 范围）`);
    }
    if (!isValidSource(r.source)) errors.push(`${label}来源地址格式无效（留空或 any 表示任意来源，支持 IP / CIDR）`);
    if (r.note.includes('\n')) errors.push(`${label}备注不能包含换行`);
  });
  return errors;
}

function normalizedSource(source: string): string {
  const s = source.trim();
  if (!s || s === 'any') return '';
  return s;
}

function withPorts(ports: string[], tcp: boolean): string {
  // 单端口 vs 多端口
  if (ports.length === 1) {
    const p = ports[0];
    if (tcp) return p.includes('-') ? `--dport ${p.replace('-', ':')}` : `--dport ${p}`;
    return `--dport ${p.replace('-', ':')}`;
  }
  const joined = ports.map((p) => p.replace('-', ':')).join(',');
  return `-m multiport --dports ${joined}`;
}

export function buildFirewallScript(cfg: FirewallConfig): string {
  if (cfg.backend === 'nftables') return buildNftables(cfg);
  return buildIptables(cfg);
}

function buildIptables(cfg: FirewallConfig): string {
  const lines: string[] = [];
  const ssh = cfg.sshPort.trim() || '22';
  const policy = cfg.defaultPolicy;
  lines.push('#!/usr/bin/env bash');
  lines.push('set -euo pipefail');
  lines.push('# iptables 防火墙规则（请用 sudo 执行）');
  lines.push(`# 默认策略: ${policy} · SSH 端口: ${ssh}${cfg.sshRateLimit ? `（限速 ${cfg.sshRatePerMinute} 次/分钟）` : ''}`);
  lines.push('# 注意: 执行前确保当前会话可通过控制台访问，避免误断 SSH');
  lines.push('');
  lines.push('# 清空现有规则');
  lines.push('iptables -F');
  lines.push('iptables -X');
  lines.push('iptables -Z');
  lines.push('');
  lines.push('# 默认策略');
  lines.push(`iptables -P INPUT ${policy}`);
  lines.push('iptables -P FORWARD DROP');
  lines.push('iptables -P OUTPUT ACCEPT');
  lines.push('');
  if (cfg.loopback) {
    lines.push('# 放行回环流量');
    lines.push('iptables -A INPUT -i lo -j ACCEPT');
    lines.push('');
  }
  if (cfg.established) {
    lines.push('# 放行已建立连接');
    lines.push('iptables -A INPUT -m conntrack --ctstate ESTABLISHED,RELATED -j ACCEPT');
    lines.push('');
  }
  lines.push('# SSH');
  if (cfg.sshRateLimit) {
    lines.push(`# SSH 防爆破: 单 IP 每 60 秒最多 ${cfg.sshRatePerMinute} 次新连接`);
    lines.push(`iptables -A INPUT -p tcp --dport ${ssh} -m conntrack --ctstate NEW -m recent --set --name SSH`);
    lines.push(`iptables -A INPUT -p tcp --dport ${ssh} -m conntrack --ctstate NEW -m recent --update --seconds 60 --hitcount ${cfg.sshRatePerMinute} --name SSH -j DROP`);
  }
  lines.push(`iptables -A INPUT -p tcp --dport ${ssh} -j ACCEPT`);
  lines.push('');
  if (cfg.allowIcmp) {
    lines.push('# 允许 ICMP（ping）');
    lines.push('iptables -A INPUT -p icmp --icmp-type echo-request -j ACCEPT');
    lines.push('');
  }
  if (cfg.rules.length > 0) {
    lines.push('# 放行规则');
    for (const r of cfg.rules) {
      if (r.note.trim()) lines.push(`# ${r.note.trim().replace(/\n/g, ' ')}`);
      const src = normalizedSource(r.source);
      const srcFlag = src ? `-s ${src} ` : '';
      if (r.protocol === 'icmp') {
        lines.push(`iptables -A INPUT ${srcFlag}-p icmp -j ACCEPT`);
        continue;
      }
      if (r.protocol === 'all') {
        lines.push(`iptables -A INPUT ${srcFlag}-j ACCEPT`);
        continue;
      }
      const parsed = parsePorts(r.port);
      const ports = parsed.valid ? parsed.ports : [];
      if (r.protocol === 'tcp' || r.protocol === 'both') {
        lines.push(`iptables -A INPUT ${srcFlag}-p tcp ${withPorts(ports, true)} -j ACCEPT`);
      }
      if (r.protocol === 'udp' || r.protocol === 'both') {
        lines.push(`iptables -A INPUT ${srcFlag}-p udp ${withPorts(ports, false)} -j ACCEPT`);
      }
    }
    lines.push('');
  }
  if (policy === 'DROP') {
    lines.push('# 默认拒绝（可选记录被丢弃的包）');
    if (cfg.logDropped) {
      lines.push('iptables -A INPUT -j LOG --log-prefix "IPT-DROP: " --log-level 4');
    }
    lines.push('iptables -A INPUT -j DROP');
    lines.push('');
  } else {
    lines.push('# 默认策略为 ACCEPT: 未匹配流量将被放行，不做丢弃处理');
    lines.push('');
  }
  lines.push('# 查看生效规则');
  lines.push('iptables -L -n -v --line-numbers');
  return lines.join('\n');
}

function nftPorts(ports: string[]): string {
  if (ports.length === 1) return ports[0];
  return `{ ${ports.join(', ')} }`;
}

function buildNftables(cfg: FirewallConfig): string {
  const lines: string[] = [];
  const ssh = cfg.sshPort.trim() || '22';
  const policy = cfg.defaultPolicy.toLowerCase();
  lines.push('#!/usr/sbin/nft -f');
  lines.push('# nftables 防火墙规则（请用 sudo nft -f ruleset.nft 加载）');
  lines.push(`# 默认策略: ${cfg.defaultPolicy} · SSH 端口: ${ssh}${cfg.sshRateLimit ? `（限速 ${cfg.sshRatePerMinute} 次/分钟）` : ''}`);
  lines.push('# 注意: 加载前先确认当前会话有控制台兜底，避免误断 SSH');
  lines.push('');
  lines.push('flush ruleset');
  lines.push('');
  lines.push('table inet filter {');
  lines.push('  chain input {');
  lines.push(`    type filter hook input priority 0; policy ${policy};`);
  if (cfg.loopback) lines.push('    iif "lo" accept');
  if (cfg.established) lines.push('    ct state established,related accept');
  // SSH
  if (cfg.sshRateLimit) {
    lines.push(`    # SSH 防爆破: 单 IP 每分钟新连接超过 ${cfg.sshRatePerMinute} 次则丢弃`);
    lines.push(`    tcp dport ${ssh} ct state new meter ssh_ratelimit { ip saddr limit rate over ${cfg.sshRatePerMinute}/minute } drop`);
  }
  lines.push(`    tcp dport ${ssh} accept`);
  if (cfg.allowIcmp) {
    lines.push('    # 允许 ICMP（ping）');
    lines.push('    ip protocol icmp accept');
    lines.push('    ip6 nexthdr icmpv6 accept');
  }
  if (cfg.rules.length > 0) {
    lines.push('    # 放行规则');
    for (const r of cfg.rules) {
      if (r.note.trim()) lines.push(`    # ${r.note.trim().replace(/\n/g, ' ')}`);
      const src = normalizedSource(r.source);
      const srcPref = src ? `ip saddr ${src} ` : '';
      if (r.protocol === 'icmp') {
        lines.push(`    ${srcPref}ip protocol icmp accept`);
        continue;
      }
      if (r.protocol === 'all') {
        lines.push(`    ${srcPref}accept`);
        continue;
      }
      const parsed = parsePorts(r.port);
      const ports = parsed.valid ? parsed.ports : [];
      if (r.protocol === 'tcp' || r.protocol === 'both') {
        lines.push(`    ${srcPref}tcp dport ${nftPorts(ports)} accept`);
      }
      if (r.protocol === 'udp' || r.protocol === 'both') {
        lines.push(`    ${srcPref}udp dport ${nftPorts(ports)} accept`);
      }
    }
  }
  if (policy === 'drop') {
    if (cfg.logDropped) {
      lines.push('    # 记录并丢弃未匹配流量');
      lines.push('    counter log prefix "NFT-DROP: " drop');
    }
  } else {
    lines.push('    # 默认策略为 ACCEPT: 未匹配流量将被放行');
  }
  lines.push('  }');
  lines.push('');
  lines.push('  chain forward {');
  lines.push('    type filter hook forward priority 0; policy drop;');
  lines.push('  }');
  lines.push('');
  lines.push('  chain output {');
  lines.push('    type filter hook output priority 0; policy accept;');
  lines.push('  }');
  lines.push('}');
  return lines.join('\n');
}

export function buildPersistenceCommands(backend: FirewallBackend): string {
  if (backend === 'nftables') {
    return [
      '# 1. 语法检查（不会立即生效）',
      'sudo nft -c -f ruleset.nft',
      '# 2. 备份当前规则并加载',
      'sudo nft list ruleset | sudo tee /etc/nftables.conf.bak > /dev/null',
      'sudo nft -f ruleset.nft',
      'sudo nft list ruleset',
      '# 3. 写入开机持久化',
      'sudo cp ruleset.nft /etc/nftables.conf',
      'sudo systemctl enable --now nftables',
    ].join('\n');
  }
  return [
    '# 1. 备份当前规则',
    'sudo iptables-save | sudo tee /root/iptables.rules.bak > /dev/null',
    '# 2. 执行规则脚本（先确保不会断开当前 SSH）',
    'sudo bash firewall.sh',
    '# 3. 查看生效规则',
    'sudo iptables -L -n -v --line-numbers',
    '# 4. 持久化（按发行版选择其一）',
    '# Debian/Ubuntu: sudo apt-get install -y iptables-persistent && sudo netfilter-persistent save',
    '# RHEL/CentOS:   sudo dnf install -y iptables-services && sudo service iptables save',
    '# 通用导出:      sudo iptables-save | sudo tee /etc/iptables/rules.v4',
  ].join('\n');
}

export function checkFirewallRisks(cfg: FirewallConfig): FirewallRisk[] {
  const risks: FirewallRisk[] = [];
  if (cfg.defaultPolicy === 'ACCEPT') {
    risks.push({ level: 'high', text: '默认策略为 ACCEPT：未匹配流量全部放行，防火墙几乎不起拦截作用' });
  }
  if (!cfg.sshRateLimit) {
    risks.push({ level: 'medium', text: '未开启 SSH 限速：SSH 端口暴露时更容易被暴力破解' });
  }
  if (cfg.sshRateLimit && cfg.sshRatePerMinute > 30) {
    risks.push({ level: 'low', text: 'SSH 限速阈值较宽松，防爆破效果有限' });
  }
  if (cfg.defaultPolicy === 'DROP' && !cfg.logDropped) {
    risks.push({ level: 'low', text: '未开启丢弃包日志，排障时看不到被拦截的流量' });
  }
  if (!cfg.loopback) {
    risks.push({ level: 'medium', text: '未放行回环流量可能导致本机服务访问 127.0.0.1 失败' });
  }
  if (!cfg.established) {
    risks.push({ level: 'medium', text: '未放行已建立连接可能导致响应包被拦截、业务异常' });
  }
  for (const r of cfg.rules) {
    const src = normalizedSource(r.source);
    const openToAll = !src || src === '0.0.0.0/0' || src === '::/0';
    if (openToAll && r.protocol === 'all') {
      risks.push({ level: 'high', text: `放行规则「${r.note || r.port || '全部协议'}」允许任意来源的全部协议，等于开放所有端口` });
    } else if (openToAll && (r.port === '22' || r.port === cfg.sshPort.trim())) {
      risks.push({ level: 'low', text: '放行规则中包含 SSH 端口且对任意来源开放，建议限制来源网段' });
    } else if (openToAll && r.protocol === 'tcp' && r.port.includes('3306')) {
      risks.push({ level: 'medium', text: '数据库端口 3306 对任意来源开放，建议限制为内网网段' });
    }
  }
  if (cfg.rules.length === 0) {
    risks.push({ level: 'low', text: '除 SSH 外未配置其他放行规则，请确认业务端口是否需要放行' });
  }
  if (cfg.defaultPolicy === 'DROP' && !cfg.allowIcmp) {
    risks.push({ level: 'low', text: '未允许 ICMP：ping 不可达可能影响网络连通性排查' });
  }
  return risks;
}

export function overallFirewallRisk(risks: FirewallRisk[]): RiskLevel {
  if (risks.some((r) => r.level === 'high')) return 'high';
  if (risks.some((r) => r.level === 'medium')) return 'medium';
  return 'low';
}

export const FW_RISK_LABEL: Record<RiskLevel, string> = { high: '高', medium: '中', low: '低' };
