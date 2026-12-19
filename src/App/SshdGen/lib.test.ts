import {
  DEFAULT_SSHD_CONFIG, SSHD_PRESETS, buildSshdConfig, buildTestCommands, validateSshd,
} from './lib';
import type { SshdConfig } from './lib';

const cfg = (p: Partial<SshdConfig> = {}): SshdConfig => ({ ...DEFAULT_SSHD_CONFIG, ...p });
const levels = (c: SshdConfig) => {
  const issues = validateSshd(c);
  return {
    errors: issues.filter((i) => i.level === 'error').map((i) => i.message),
    warnings: issues.filter((i) => i.level === 'warning').map((i) => i.message),
  };
};

describe('SshdGen', () => {
  test('默认配置安全且通过校验', () => {
    expect(levels(DEFAULT_SSHD_CONFIG)).toEqual({ errors: [], warnings: [] });
    const text = buildSshdConfig(DEFAULT_SSHD_CONFIG);
    expect(text).toContain('# /etc/ssh/sshd_config.d/99-custom.conf');
    expect(text).toContain('Port 22');
    expect(text).toContain('PermitRootLogin prohibit-password');
    expect(text).toContain('PasswordAuthentication no');
    expect(text).toContain('PubkeyAuthentication yes');
    expect(text).toContain('# AllowUsers user1 user2');
    expect(text).toContain('Subsystem sftp internal-sftp');
    expect(text).not.toContain('Banner ');
    expect(text).not.toContain('ListenAddress');
  });

  test('预设叠加后保持可校验', () => {
    for (const preset of SSHD_PRESETS) {
      const c = cfg(preset.patch);
      expect(levels(c).errors).toEqual([]);
    }
    const hardened = cfg(SSHD_PRESETS[0].patch);
    expect(hardened.passwordAuthentication).toBe(false);
    expect(hardened.allowTcpForwarding).toBe('no');
    const intranet = cfg(SSHD_PRESETS[2].patch);
    expect(intranet.passwordAuthentication).toBe(true);
    expect(intranet.allowTcpForwarding).toBe('yes');
    expect(levels(intranet).warnings.length).toBeGreaterThan(0);
  });

  test('配置包含可选字段与命令生成', () => {
    const c = cfg({
      port: 2222, listenAddress: '0.0.0.0', allowUsers: 'alice bob', allowGroups: 'ssh-users',
      denyUsers: 'root', banner: '/etc/ssh/banner.txt',
    });
    const text = buildSshdConfig(c);
    expect(text).toContain('ListenAddress 0.0.0.0');
    expect(text).toContain('AllowUsers alice bob');
    expect(text).toContain('AllowGroups ssh-users');
    expect(text).toContain('DenyUsers root');
    expect(text).toContain('Banner /etc/ssh/banner.txt');
    const cmds = buildTestCommands(c);
    expect(cmds).toContain('sshd -t -f /etc/ssh/sshd_config.d/99-custom.conf');
    expect(cmds).toContain('systemctl reload sshd');
    expect(cmds).toContain('ssh -p 2222');
    expect(cmds).toContain("grep ':2222'");
  });

  test('校验错误', () => {
    const errors = levels(cfg({
      port: 70000, listenAddress: 'bad addr!', maxAuthTries: 12, maxSessions: 0,
      clientAliveInterval: -1, clientAliveCountMax: -2, loginGraceTime: 'abc',
      banner: 'relative/path', allowUsers: 'a,b', permitEmptyPasswords: true,
      pubkeyAuthentication: false, passwordAuthentication: false, kbdInteractiveAuthentication: false,
    })).errors;
    expect(errors.join('\n')).toContain('端口必须是 1-65535 的整数');
    expect(errors.join('\n')).toContain('MaxAuthTries 建议为 1-10');
    expect(errors.join('\n')).toContain('MaxSessions 必须大于等于 1');
    expect(errors.join('\n')).toContain('ClientAliveInterval 不能为负数');
    expect(errors.join('\n')).toContain('ClientAliveCountMax 不能为负数');
    expect(errors.join('\n')).toContain('LoginGraceTime 格式不正确');
    expect(errors.join('\n')).toContain('Banner 必须是绝对路径');
    expect(errors.join('\n')).toContain('用户/组列表条目用空格分隔，不要用逗号');
    expect(errors.join('\n')).toContain('禁止 PermitEmptyPasswords yes');
    expect(errors.join('\n')).toContain('ListenAddress 格式不正确');
    expect(errors.length).toBeGreaterThanOrEqual(9);
  });

  test('校验警告', () => {
    const c = cfg({
      permitRootLogin: 'yes', passwordAuthentication: true, maxAuthTries: 8,
      x11Forwarding: true, allowTcpForwarding: 'yes', allowAgentForwarding: true,
      useDNS: true, gssapiAuthentication: true, usePAM: false,
    });
    const warnings = levels(c).warnings.join('\n');
    expect(levels(c).errors).toEqual([]);
    expect(warnings).toContain('MaxAuthTries 大于 6');
    expect(warnings).toContain('允许 root 密码登录风险很高');
    expect(warnings).toContain('开启密码登录会面临暴力破解风险');
    expect(warnings).toContain('X11 转发会扩大攻击面');
    expect(warnings).toContain('允许任意 TCP 转发');
    expect(warnings).toContain('Agent 转发会暴露本机密钥');
    expect(warnings).toContain('UseDNS yes 会拖慢登录速度');
    expect(warnings).toContain('GSSAPI 认证一般不需要');
    expect(warnings).toContain('密码认证通常需要 UsePAM yes');
    expect(levels(cfg({ pubkeyAuthentication: false, passwordAuthentication: false })).warnings.join('\n'))
      .toContain('将无法登录');
  });
});
