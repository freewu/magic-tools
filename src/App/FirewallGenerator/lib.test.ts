import {
  DEFAULT_FW_CONFIG, FIREWALL_PRESETS, buildFirewallScript, buildPersistenceCommands,
  checkFirewallRisks, isValidSource, nextRuleId, overallFirewallRisk, validateFirewall,
} from './lib';
import type { FirewallConfig } from './lib';

const cfg = (patch: Partial<FirewallConfig> = {}): FirewallConfig => ({ ...DEFAULT_FW_CONFIG, ...patch });

describe('FirewallGenerator 脚本生成', () => {
  test('默认 iptables 脚本包含各段规则', () => {
    const s = buildFirewallScript(DEFAULT_FW_CONFIG);
    expect(s).toContain('#!/usr/bin/env bash');
    expect(s).toContain('iptables -P INPUT DROP');
    expect(s).toContain('iptables -A INPUT -i lo -j ACCEPT');
    expect(s).toContain('iptables -A INPUT -m conntrack --ctstate ESTABLISHED,RELATED -j ACCEPT');
    expect(s).toContain('--hitcount 10 --name SSH -j DROP');
    expect(s).toContain('iptables -A INPUT -p tcp --dport 22 -j ACCEPT');
    expect(s).toContain('--icmp-type echo-request -j ACCEPT');
    expect(s).toContain('iptables -A INPUT -p tcp --dport 80 -j ACCEPT');
    expect(s).toContain('iptables -A INPUT -p tcp --dport 443 -j ACCEPT');
    expect(s).toContain('--log-prefix "IPT-DROP: " --log-level 4');
    expect(s).toContain('iptables -A INPUT -j DROP');
    expect(s).not.toContain('NFT-DROP');
  });

  test('nftables 脚本语法结构', () => {
    const s = buildFirewallScript(cfg({ backend: 'nftables' }));
    expect(s).toContain('#!/usr/sbin/nft -f');
    expect(s).toContain('flush ruleset');
    expect(s).toContain('table inet filter {');
    expect(s).toContain('type filter hook input priority 0; policy drop;');
    expect(s).toContain('iif "lo" accept');
    expect(s).toContain('ct state established,related accept');
    expect(s).toContain('meter ssh_ratelimit { ip saddr limit rate over 10/minute } drop');
    expect(s).toContain('tcp dport 22 accept');
    expect(s).toContain('ip protocol icmp accept');
    expect(s).toContain('tcp dport 80 accept');
    expect(s).toContain('tcp dport 443 accept');
    expect(s).toContain('counter log prefix "NFT-DROP: " drop');
  });

  test('自定义规则: 多端口、范围、来源限制、双协议、ICMP 与全部协议', () => {
    const c = cfg({
      rules: [
        { id: 'a', port: '8000-8100,8080', protocol: 'tcp', source: '10.0.0.0/8', note: 'app' },
        { id: 'b', port: '53', protocol: 'both', source: '', note: 'DNS' },
        { id: 'c', port: '', protocol: 'icmp', source: '192.168.1.0/24', note: '' },
        { id: 'd', port: '', protocol: 'all', source: '172.16.0.0/12', note: 'trusted' },
      ],
    });
    const ipt = buildFirewallScript(c);
    expect(ipt).toContain('# app');
    expect(ipt).toContain('iptables -A INPUT -s 10.0.0.0/8 -p tcp -m multiport --dports 8000:8100,8080 -j ACCEPT');
    expect(ipt).toContain('iptables -A INPUT -p tcp --dport 53 -j ACCEPT');
    expect(ipt).toContain('iptables -A INPUT -p udp --dport 53 -j ACCEPT');
    expect(ipt).toContain('iptables -A INPUT -s 192.168.1.0/24 -p icmp -j ACCEPT');
    expect(ipt).toContain('iptables -A INPUT -s 172.16.0.0/12 -j ACCEPT');

    const nft = buildFirewallScript({ ...c, backend: 'nftables' });
    expect(nft).toContain('ip saddr 10.0.0.0/8 tcp dport { 8000-8100, 8080 } accept');
    expect(nft).toContain('tcp dport 53 accept');
    expect(nft).toContain('udp dport 53 accept');
    expect(nft).toContain('ip saddr 192.168.1.0/24 ip protocol icmp accept');
    expect(nft).toContain('ip saddr 172.16.0.0/12 accept');
  });

  test('ACCEPT 策略与关闭选项', () => {
    const c = cfg({
      defaultPolicy: 'ACCEPT', sshRateLimit: false, allowIcmp: false, logDropped: false,
      loopback: false, established: false, sshPort: '2222',
    });
    const ipt = buildFirewallScript(c);
    expect(ipt).toContain('iptables -P INPUT ACCEPT');
    expect(ipt).toContain('--dport 2222 -j ACCEPT');
    expect(ipt).not.toContain('--hitcount');
    expect(ipt).not.toContain('echo-request');
    expect(ipt).not.toContain('IPT-DROP');
    expect(ipt).not.toContain('-i lo');
    expect(ipt).not.toContain('ESTABLISHED,RELATED');
    const nft = buildFirewallScript({ ...c, backend: 'nftables' });
    expect(nft).toContain('policy accept;');
    expect(nft).not.toContain('meter ssh_ratelimit');
    expect(nft).not.toContain('icmp accept');
    expect(nft).not.toContain('NFT-DROP');
  });

  test('持久化命令', () => {
    expect(buildPersistenceCommands('iptables')).toContain('netfilter-persistent save');
    expect(buildPersistenceCommands('iptables')).toContain('iptables-save');
    const n = buildPersistenceCommands('nftables');
    expect(n).toContain('sudo nft -c -f ruleset.nft');
    expect(n).toContain('systemctl enable --now nftables');
  });

  test('校验端口与来源', () => {
    expect(validateFirewall(DEFAULT_FW_CONFIG)).toEqual([]);
    expect(validateFirewall(cfg({ sshPort: '' })).join(' ')).toContain('SSH 端口');
    expect(validateFirewall(cfg({ sshPort: '70000' })).join(' ')).toContain('SSH 端口');
    expect(validateFirewall(cfg({ sshRatePerMinute: 0 })).join(' ')).toContain('SSH 限速');
    expect(validateFirewall(cfg({ sshRateLimit: false, sshRatePerMinute: 0 }))).toEqual([]);
    expect(validateFirewall(cfg({ rules: [{ id: 'x', port: 'abc', protocol: 'tcp', source: '', note: '' }] })).join(' ')).toContain('端口格式无效');
    expect(validateFirewall(cfg({ rules: [{ id: 'x', port: '0', protocol: 'tcp', source: '', note: '' }] }))).toEqual(expect.any(Array));
    expect(validateFirewall(cfg({ rules: [{ id: 'x', port: '100-50', protocol: 'tcp', source: '', note: '' }] })).join(' ')).toContain('端口格式无效');
    expect(validateFirewall(cfg({ rules: [{ id: 'x', port: '80', protocol: 'tcp', source: '999.1.1.1', note: '' }] })).join(' ')).toContain('来源地址格式无效');
    expect(validateFirewall(cfg({ rules: [{ id: 'x', port: '80', protocol: 'tcp', source: '10.0.0.0/8', note: '' }] }))).toEqual([]);
    expect(validateFirewall(cfg({ rules: [{ id: 'x', port: '', protocol: 'all', source: 'any', note: '' }] }))).toEqual([]);
    expect(isValidSource('')).toBe(true);
    expect(isValidSource('any')).toBe(true);
    expect(isValidSource('2001:db8::/32')).toBe(true);
    expect(isValidSource('10.0.0.0/33')).toBe(false);
    expect(isValidSource('not-an-ip')).toBe(false);
    expect(nextRuleId()).not.toBe(nextRuleId());
  });

  test('风险检查', () => {
    expect(checkFirewallRisks(DEFAULT_FW_CONFIG)).toEqual([]);
    expect(overallFirewallRisk(checkFirewallRisks(DEFAULT_FW_CONFIG))).toBe('low');

    const openRisks = checkFirewallRisks(cfg({ defaultPolicy: 'ACCEPT', sshRateLimit: false, loopback: false, established: false, logDropped: false, rules: [] }));
    expect(overallFirewallRisk(openRisks)).toBe('high');
    expect(openRisks.some((r) => r.text.includes('默认策略为 ACCEPT'))).toBe(true);
    expect(openRisks.some((r) => r.text.includes('未开启 SSH 限速'))).toBe(true);
    expect(openRisks.some((r) => r.text.includes('回环'))).toBe(true);
    expect(openRisks.some((r) => r.text.includes('已建立连接'))).toBe(true);
    expect(openRisks.some((r) => r.text.includes('未配置其他放行规则'))).toBe(true);

    const dbRisks = checkFirewallRisks(cfg({ rules: [{ id: 'db', port: '3306', protocol: 'tcp', source: '', note: 'MySQL' }] }));
    expect(dbRisks.some((r) => r.level === 'medium' && r.text.includes('3306'))).toBe(true);

    const allRisk = checkFirewallRisks(cfg({ rules: [{ id: 'all', port: '', protocol: 'all', source: '0.0.0.0/0', note: 'everything' }] }));
    expect(allRisk.some((r) => r.level === 'high')).toBe(true);

    const sshRisk = checkFirewallRisks(cfg({ rules: [{ id: 'ssh', port: '22', protocol: 'tcp', source: '', note: 'SSH' }] }));
    expect(sshRisk.some((r) => r.text.includes('SSH 端口'))).toBe(true);

    const loose = checkFirewallRisks(cfg({ sshRatePerMinute: 50 }));
    expect(loose.some((r) => r.text.includes('阈值较宽松'))).toBe(true);
    const noIcmp = checkFirewallRisks(cfg({ allowIcmp: false }));
    expect(noIcmp.some((r) => r.text.includes('ICMP'))).toBe(true);
  });

  test('预设均合法且可生成脚本', () => {
    for (const p of FIREWALL_PRESETS) {
      const c = cfg(p.patch);
      expect(validateFirewall(c)).toEqual([]);
      expect(buildFirewallScript(c)).toContain('iptables');
    }
    expect(FIREWALL_PRESETS.length).toBe(4);
  });
});
