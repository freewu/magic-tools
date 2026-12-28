import {
  DEFAULT_F2B_CONFIG, F2B_PRESETS, JAILS, buildF2bCommands, buildJailLocal,
  checkF2bRisks, enabledJailNames, formatDuration, overallRisk, parseCustomJails,
  sshLogPath, toSeconds, validateF2b,
} from './lib';
import type { Fail2banConfig } from './lib';

const cfg = (patch: Partial<Fail2banConfig> = {}): Fail2banConfig => ({ ...DEFAULT_F2B_CONFIG, ...patch });

describe('Fail2banGenerator 配置生成', () => {
  test('默认配置生成 jail.local 与命令', () => {
    const text = buildJailLocal(DEFAULT_F2B_CONFIG);
    expect(text).toContain('[DEFAULT]');
    expect(text).toContain('ignoreip = 127.0.0.1/8 ::1');
    expect(text).toContain('bantime = 1h');
    expect(text).toContain('findtime = 10m');
    expect(text).toContain('maxretry = 5');
    expect(text).toContain('banaction = iptables-multiport');
    expect(text).toContain('[sshd]');
    expect(text).toContain('logpath = /var/log/auth.log');
    expect(text).not.toContain('bantime.increment');
    expect(text).not.toContain('nginx');
    const cmd = buildF2bCommands(DEFAULT_F2B_CONFIG);
    expect(cmd).toContain('sudo fail2ban-client -t');
    expect(cmd).toContain('sudo fail2ban-client status sshd');
    expect(cmd).toContain('unbanip');
    expect(cmd).toContain('fail2ban-regex /var/log/auth.log sshd');
  });

  test('RHEL 日志路径与 systemd backend', () => {
    expect(buildJailLocal(cfg({ sshLogPreset: 'rhel' }))).toContain('logpath = /var/log/secure');
    const sd = buildJailLocal(cfg({ sshLogPreset: 'systemd' }));
    expect(sd).toContain('backend = systemd');
    expect(sd).not.toContain('logpath = /var/log/secure');
    expect(sshLogPath('systemd')).toBe('');
  });

  test('累进封禁与全部 Jail 启用', () => {
    const full = cfg({
      increment: true,
      jails: { sshd: true, nginxHttpAuth: true, nginxLimitReq: true, nginxBotsearch: true },
      customJails: 'myapp\n# comment\nmy-app_2\nmyapp\nbad name\n',
    });
    const text = buildJailLocal(full);
    expect(text).toContain('bantime.increment = true');
    expect(text).toContain('[nginx-http-auth]');
    expect(text).toContain('[nginx-limit-req]');
    expect(text).toContain('[nginx-botsearch]');
    expect(text).toContain('logpath = /var/log/nginx/access.log');
    expect(text).toContain('[myapp]');
    expect(text).toContain('logpath = /var/log/myapp.log');
    expect(text).toContain('[my-app_2]');
    expect(text).not.toContain('bad name');
    expect(parseCustomJails(' a \n\n b \n a ')).toEqual([ 'a', 'b' ]);
    expect(enabledJailNames(full)).toEqual([ 'sshd', 'nginx-http-auth', 'nginx-limit-req', 'nginx-botsearch', 'myapp', 'my-app_2' ]);
    expect(JAILS.length).toBe(4);
  });

  test('时间换算与格式化', () => {
    expect(toSeconds(2, 'h')).toBe(7200);
    expect(toSeconds(1, 'w')).toBe(604800);
    expect(formatDuration(0)).toBe('0');
    expect(formatDuration(45)).toBe('45');
    expect(formatDuration(60)).toBe('1m');
    expect(formatDuration(3600)).toBe('1h');
    expect(formatDuration(5400)).toBe('90m');
    expect(formatDuration(86400)).toBe('1d');
    expect(formatDuration(604800)).toBe('1w');
    const p = cfg({ bantimeValue: 90, bantimeUnit: 'm', findtimeValue: 30, findtimeUnit: 's' });
    const text = buildJailLocal(p);
    expect(text).toContain('bantime = 90m');
    expect(text).toContain('findtime = 30');
  });

  test('校验与风险检查', () => {
    expect(validateF2b(DEFAULT_F2B_CONFIG)).toEqual([]);
    expect(validateF2b(cfg({ bantimeValue: 0 })).join(' ')).toContain('封禁时长');
    expect(validateF2b(cfg({ findtimeValue: 0 })).join(' ')).toContain('检测窗口');
    expect(validateF2b(cfg({ maxretry: 0 })).join(' ')).toContain('最大失败次数');
    expect(validateF2b(cfg({ sshPort: '  ' })).join(' ')).toContain('SSH 端口');
    expect(validateF2b(cfg({ jails: { sshd: false, nginxHttpAuth: false, nginxLimitReq: false, nginxBotsearch: false }, customJails: '# only comment' })).join(' ')).toContain('至少需要启用一个 Jail');

    const defRisks = checkF2bRisks(DEFAULT_F2B_CONFIG);
    expect(defRisks).toEqual([]);
    expect(overallRisk(defRisks)).toBe('low');

    const emptyJail = cfg({ jails: { sshd: false, nginxHttpAuth: false, nginxLimitReq: false, nginxBotsearch: false }, bantimeValue: 1, bantimeUnit: 'm', maxretry: 2 });
    const risks = checkF2bRisks(emptyJail);
    expect(overallRisk(risks)).toBe('high');
    expect(risks.some((r) => r.text.includes('未启用任何 Jail'))).toBe(true);
    expect(risks.some((r) => r.text.includes('maxretry 偏低'))).toBe(true);
    expect(risks.some((r) => r.text.includes('不足 10 分钟'))).toBe(true);

    const wildcard = checkF2bRisks(cfg({ ignoreip: '0.0.0.0/0' }));
    expect(wildcard.some((r) => r.level === 'high' && r.text.includes('包含全部地址'))).toBe(true);
    const broadWindow = checkF2bRisks(cfg({ findtimeValue: 1, findtimeUnit: 'd', bantimeValue: 1, bantimeUnit: 'h' }));
    expect(broadWindow.some((r) => r.text.includes('检测窗口远大于封禁时长'))).toBe(true);
  });

  test('预设均合法且可生成配置', () => {
    for (const p of F2B_PRESETS) {
      const c = cfg(p.patch);
      expect(validateF2b(c)).toEqual([]);
      expect(buildJailLocal(c)).toContain('[sshd]');
    }
    expect(F2B_PRESETS.length).toBe(4);
  });
});
