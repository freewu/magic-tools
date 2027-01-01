import {
  AUDIT_NOTES, AUDIT_PRESETS, DEFAULT_AUDIT_INPUT, buildAuditRules, buildDeployCommands,
  buildQueryCommands, checkAuditRisks, overallAuditRisk, parsePrivilegedPaths, validateAuditInput,
} from './lib';
import type { AuditInput } from './lib';

const cfg = (patch: Partial<AuditInput> = {}): AuditInput => ({ ...DEFAULT_AUDIT_INPUT, ...patch });
const countLines = (s: string, prefix: string) => s.split('\n').filter((l) => l.startsWith(prefix)).length;

describe('AuditdRulesGenerator 纯逻辑', () => {
  test('默认输入生成与原站一致的规则头部与全局控制', () => {
    const out = buildAuditRules(DEFAULT_AUDIT_INPUT);
    expect(out).toContain('# /etc/audit/rules.d/audit.rules');
    expect(out).toContain('# 由 GeekIt 极客在线工具箱「auditd 审计规则生成器」生成');
    expect(out).toContain('# 架构：x86_64（b64 + b32 兼容）');
    expect(out).toContain('# 加载：sudo augenrules --load && sudo auditctl -l');
    expect(out).toContain('# 注意：watch 与 path 规则引用的路径必须真实存在，否则加载会失败');
    expect(out).toContain('-D\n-b 8192\n-f 1\n-r 0\n--backlog_wait_time 60000\n--loginuid-immutable');
    expect(countLines(out, '-w ')).toBe(17);
    expect(out).toContain('-w /etc/passwd -p wa -k identity');
    expect(out).toContain('-w /etc/audit/rules.d/ -p wa -k auditd');
    expect(out).not.toContain('/var/log/lastlog');
    expect(out).toContain('-a always,exit -F arch=b64 -S adjtimex -S settimeofday -S clock_settime -k time-change');
    expect(out).toContain('-a always,exit -F arch=b32 -S mount -S umount2 -F auid>=1000 -F auid!=4294967295 -k mount');
    expect(out).toContain('-a always,exit -F path=/usr/bin/sudo -F perm=x -F auid>=1000 -F auid!=4294967295 -k privileged');
    expect(countLines(out, '-a always,exit -F path=')).toBe(19);
    expect(out).not.toContain('-S ptrace');
    expect(out).not.toContain('-e 2');
  });

  test('默认校验为 0 错误 1 警告', () => {
    const issues = validateAuditInput(DEFAULT_AUDIT_INPUT);
    expect(issues.filter((x) => x.level === 'error')).toHaveLength(0);
    expect(issues.filter((x) => x.level === 'warning')).toHaveLength(1);
    expect(issues[0].text).toContain('特权命令执行规则通过 path + perm=x 监控');
  });

  test('场景预设计数与输出随预设变化', () => {
    const byKey = (k: string) => ({ ...DEFAULT_AUDIT_INPUT, ...AUDIT_PRESETS.find((p) => p.key === k)!.patch });
    const compliance = byKey('compliance');
    expect(compliance.watchIds).toHaveLength(20);
    expect(compliance.syscallIds).toHaveLength(9);
    const out = buildAuditRules(compliance);
    expect(out).toContain('-b 32768');
    expect(out.endsWith('-e 2')).toBe(true);
    expect(out).toContain('-S ptrace -S unshare -S setns');
    expect(validateAuditInput(compliance).some((x) => x.level === 'warning' && x.text.includes('-e 2'))).toBe(true);

    const minimal = byKey('minimal');
    expect(minimal.watchIds).toHaveLength(6);
    expect(minimal.syscallIds).toEqual([ 'identity' ]);
    const minOut = buildAuditRules(minimal);
    expect(countLines(minOut, '-w ')).toBe(6);
    expect(minOut).not.toContain('-k privileged');
    expect(minOut).not.toContain('-k time-change');

    const container = byKey('container');
    expect(container.watchIds).toHaveLength(21);
    expect(buildAuditRules(container)).toContain('-w /var/run/docker.sock -p wa -k container');
  });

  test('架构切换与关闭开关', () => {
    const b64 = buildAuditRules(cfg({ arch: 'x86_64-b64', clearRules: false, loginuidImmutable: false }));
    expect(b64).toContain('# 架构：x86_64（仅 b64）');
    expect(b64).not.toContain('arch=b32');
    expect(b64).not.toContain('\n-D\n');
    expect(b64).not.toContain('--loginuid-immutable');
    expect(b64).toContain('arch=b64');
    const arm = buildAuditRules(cfg({ arch: 'aarch64' }));
    expect(arm).toContain('# 架构：aarch64 / arm64（仅 b64）');
  });

  test('自定义 watch、自定义规则与顺序', () => {
    const inp = cfg({
      customWatches: [ { path: '/etc/myapp/', perm: 'wa', key: 'myapp' } ],
      customRules: '# my rule\n-w /etc/myapp/conf -p wa -k myapp',
      lockRules: true,
    });
    const out = buildAuditRules(inp);
    expect(out).toContain('-w /etc/myapp/ -p wa -k myapp');
    expect(out).toContain('# ===== 自定义规则 =====\n# my rule\n-w /etc/myapp/conf -p wa -k myapp\n-e 2');
    expect(out.endsWith('-e 2')).toBe(true);
  });

  test('校验错误分支', () => {
    expect(validateAuditInput(cfg({ backlog: 0 })).some((x) => x.level === 'error' && x.text.includes('64 到 4194304'))).toBe(true);
    expect(validateAuditInput(cfg({ failureMode: 9 as never })).some((x) => x.text.includes('只能为 0、1 或 2'))).toBe(true);
    expect(validateAuditInput(cfg({ rateLimit: -1 })).some((x) => x.text.includes('0 到 10000'))).toBe(true);
    expect(validateAuditInput(cfg({ backlogWait: -5 })).some((x) => x.text.includes('等待时间'))).toBe(true);
    const badWatch = validateAuditInput(cfg({
      customWatches: [
        { path: '', perm: 'wa', key: 'x' },
        { path: 'relative/path', perm: 'wa', key: 'x' },
        { path: '/etc/passwd', perm: 'wa', key: 'x' },
        { path: '/etc/ok', perm: 'zz', key: 'bad key' },
      ],
    }));
    const texts = badWatch.filter((x) => x.level === 'error').map((x) => x.text).join(' | ');
    expect(texts).toContain('路径不能为空');
    expect(texts).toContain('必须以 / 开头');
    expect(texts).toContain('watch 路径重复');
    expect(texts).toContain('权限无效');
    expect(texts).toContain('key 无效');

    const badRules = validateAuditInput(cfg({ customRules: '-D\n-e 2\n-D\nfoo bar' }));
    const rt = badRules.filter((x) => x.level === 'error').map((x) => x.text).join(' | ');
    expect(rt).toContain('不要重复添加 -D 或 -e 2');
    expect(rt).toContain('仅支持 -w、-a、-A、-W');

    const badPriv = validateAuditInput(cfg({ privilegedPaths: 'relative\n/usr/bin/sudo\n/usr/bin/sudo\n/usr/bin/bad path' }));
    const pt = badPriv.filter((x) => x.level === 'error').map((x) => x.text).join(' | ');
    expect(pt).toContain('必须是绝对路径');
    expect(pt).toContain('特权命令路径重复');

    const emptyPriv = validateAuditInput(cfg({ privilegedPaths: '' }));
    expect(emptyPriv.some((x) => x.level === 'warning' && x.text.includes('路径列表为空'))).toBe(true);
    const noRules = validateAuditInput(cfg({ watchIds: [], syscallIds: [], customWatches: [] }));
    expect(noRules.some((x) => x.text.includes('未选择任何 watch'))).toBe(true);
    expect(noRules.some((x) => x.text.includes('未选择任何系统调用'))).toBe(true);
  });

  test('路径解析与部署/查询命令', () => {
    const parsed = parsePrivilegedPaths('/usr/bin/sudo\n\n# c\n/usr/bin/su\n/usr/bin/sudo\nbad');
    expect(parsed.paths).toEqual([ '/usr/bin/sudo', '/usr/bin/su' ]);
    expect(parsed.dup).toEqual([ '/usr/bin/sudo' ]);
    expect(parsed.invalid).toEqual([ 'bad' ]);

    const deploy = buildDeployCommands(DEFAULT_AUDIT_INPUT);
    expect(deploy).toContain('for p in /etc/passwd');
    expect(deploy).toContain('/usr/bin/sudo');
    expect(deploy).toContain('sudo augenrules --load');
    expect(deploy).toContain('sudo auditctl -l');
    expect(buildDeployCommands(cfg({ lockRules: true }))).toContain('已启用 -e 2 锁定规则');

    const query = buildQueryCommands(DEFAULT_AUDIT_INPUT);
    expect(query).toContain('sudo ausearch -k privileged');
    expect(query).toContain('sudo ausearch -k identity');
    expect(query).toContain('sudo aureport -l --failed --summary');
    expect(buildQueryCommands(cfg({ watchIds: [], syscallIds: [], customWatches: [] }))).not.toContain('privileged');
  });

  test('风险检查与说明条目', () => {
    const risks = checkAuditRisks(DEFAULT_AUDIT_INPUT);
    expect(risks.length).toBe(1);
    expect(risks[0].level).toBe('low');
    expect(overallAuditRisk(risks)).toBe('low');
    const high = checkAuditRisks(cfg({ failureMode: 2, clearRules: false, rateLimit: 100 }));
    expect(overallAuditRisk(high)).toBe('high');
    expect(high.some((x) => x.text.includes('失败模式 2'))).toBe(true);
    expect(high.some((x) => x.text.includes('-D'))).toBe(true);
    expect(high.some((x) => x.text.includes('速率限制'))).toBe(true);
    expect(AUDIT_NOTES.length).toBeGreaterThanOrEqual(5);
    expect(AUDIT_NOTES.join(' ')).toContain('augenrules --load');
  });
});
