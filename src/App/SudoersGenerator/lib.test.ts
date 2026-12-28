import {
  DEFAULT_SUDOERS_INPUT, SUDOERS_PRESETS, aliasPrefix, buildSudoers,
  buildSudoersCommands, checkSudoRisks, overallSudoRisk, parseCommands,
  parseHosts, validateSudoers,
} from './lib';
import type { SudoersInput } from './lib';

const cfg = (patch: Partial<SudoersInput> = {}): SudoersInput => ({ ...DEFAULT_SUDOERS_INPUT, ...patch });

describe('SudoersGen 解析与校验', () => {
  test('主机解析', () => {
    expect(parseHosts('')).toEqual({ lines: [ 'ALL' ], invalid: [], isAll: true });
    expect(parseHosts('  ').isAll).toBe(true);
    expect(parseHosts('web01, web02')).toEqual({ lines: [ 'web01', 'web02' ], invalid: [], isAll: false });
    expect(parseHosts('ALL, web01').isAll).toBe(true);
    expect(parseHosts('web01, bad host')).toEqual({ lines: [ 'web01' ], invalid: [ 'bad host' ], isAll: false });
  });

  test('命令解析', () => {
    const p = parseCommands('\n# comment\n /bin/systemctl   status nginx \n/usr/bin/journalctl -u nginx --no-pager\nrelative/cmd\n/bin/echo a,b\n/bin/echo a\\b\n');
    expect(p.commands).toEqual([
      '/bin/systemctl status nginx',
      '/usr/bin/journalctl -u nginx --no-pager',
    ]);
    expect(p.invalidPaths).toEqual([ 'relative/cmd' ]);
    expect(p.invalidChars).toEqual([ '/bin/echo a,b', '/bin/echo a\\b' ]);
  });

  test('aliasPrefix', () => {
    expect(aliasPrefix('app-ops')).toBe('APP_OPS');
    expect(aliasPrefix('foo.bar')).toBe('FOO_BAR');
    expect(aliasPrefix('123')).toBe('P_123');
    expect(aliasPrefix('---')).toBe('POLICY');
  });

  test('参数校验', () => {
    expect(validateSudoers(DEFAULT_SUDOERS_INPUT)).toEqual([]);
    expect(validateSudoers(cfg({ target: '' })).join(' ')).toContain('授权对象不能为空');
    expect(validateSudoers(cfg({ targetType: 'group', target: '%ops' })).join(' ')).toContain('无需带 %');
    expect(validateSudoers(cfg({ target: 'bad user' })).join(' ')).toContain('格式无效');
    expect(validateSudoers(cfg({ runas: '' })).join(' ')).toContain('Runas');
    expect(validateSudoers(cfg({ runas: 'bad user' })).join(' ')).toContain('Runas');
    expect(validateSudoers(cfg({ policyName: '' })).join(' ')).toContain('策略名称不能为空');
    expect(validateSudoers(cfg({ policyName: 'app.ops' })).join(' ')).toContain('只能包含字母');
    expect(validateSudoers(cfg({ policyName: 'app~' })).join(' ')).toContain('只能包含字母');
    expect(validateSudoers(cfg({ hosts: 'bad host' })).join(' ')).toContain('生效主机格式无效');
    expect(validateSudoers(cfg({ commands: '' })).join(' ')).toContain('至少需要一条');
    expect(validateSudoers(cfg({ commands: '# only comment' })).join(' ')).toContain('至少需要一条');
    expect(validateSudoers(cfg({ commands: 'systemctl restart nginx' })).join(' ')).toContain('绝对路径');
    expect(validateSudoers(cfg({ commands: '/bin/echo a,b' })).join(' ')).toContain('逗号');
    expect(validateSudoers(cfg({ mode: 'all', commands: '' }))).toEqual([]);
  });
});

describe('SudoersGen 配置生成', () => {
  test('默认白名单配置', () => {
    const out = buildSudoers(DEFAULT_SUDOERS_INPUT);
    expect(out).toContain('# 由 MagicTools 生成 - sudoers 配置片段');
    expect(out).toContain('# 目标: deploy（用户）  Runas: root');
    expect(out).toContain('# 生效主机: web01, web02');
    expect(out).toContain('# 授权范围: 4 条白名单命令');
    expect(out).toContain('# 用途: 应用日常运维操作');
    expect(out).toContain('# 建议保存为: /etc/sudoers.d/app-ops（属主 root，权限 0440）');
    expect(out).toContain('# 校验命令: visudo -cf /etc/sudoers.d/app-ops');
    expect(out).toContain('Host_Alias APP_OPS_HOSTS = web01, web02');
    expect(out).toContain('Cmnd_Alias APP_OPS_CMDS = /bin/systemctl status nginx, \\\n/bin/systemctl restart nginx, \\\n/bin/systemctl reload nginx, \\\n/usr/bin/journalctl -u nginx -n 100 --no-pager');
    expect(out).toContain('deploy APP_OPS_HOSTS=(root) APP_OPS_CMDS');
  });

  test('ALL 主机 / 用户组 / 全部命令 / 所有选项', () => {
    const out = buildSudoers(cfg({
      targetType: 'group', target: 'ops', runas: 'deploy', hosts: 'ALL',
      policyName: 'ops-all', comment: '', mode: 'all',
      nopasswd: true, noexec: true, setenv: true, logIo: true,
    }));
    expect(out).not.toContain('Host_Alias');
    expect(out).not.toContain('Cmnd_Alias');
    expect(out).toContain('# 目标: %ops（用户组）  Runas: deploy');
    expect(out).toContain('# 生效主机: ALL');
    expect(out).toContain('# 授权范围: 全部命令（ALL）');
    expect(out).not.toContain('# 用途:');
    expect(out).toContain('%ops ALL=(deploy) NOPASSWD: NOEXEC: SETENV: LOG_INPUT: LOG_OUTPUT: ALL');
  });

  test('单条命令与多主机', () => {
    const out = buildSudoers(cfg({ hosts: 'web01', policyName: 'single', commands: '/bin/ls -l', comment: 'view' }));
    expect(out).toContain('Host_Alias SINGLE_HOSTS = web01');
    expect(out).toContain('Cmnd_Alias SINGLE_CMDS = /bin/ls -l');
    expect(out).toContain('deploy SINGLE_HOSTS=(root) SINGLE_CMDS');
  });

  test('部署命令', () => {
    const cmds = buildSudoersCommands(DEFAULT_SUDOERS_INPUT);
    expect(cmds).toContain('visudo -cf ./app-ops.sudoers');
    expect(cmds).toContain('sudo install -o root -g root -m 0440 ./app-ops.sudoers /etc/sudoers.d/app-ops');
    expect(cmds).toContain('sudo visudo -cf /etc/sudoers.d/app-ops');
    expect(cmds).toContain('grep -E "^(@includedir|#includedir)[[:space:]]+/etc/sudoers.d" /etc/sudoers');
    expect(cmds).toContain('sudo -l -U deploy');
    expect(buildSudoersCommands(cfg({ targetType: 'group', target: 'ops' }))).toContain('sudo -l -U <组内用户名>');
  });
});

describe('SudoersGen 风险检查', () => {
  test('默认无风险', () => {
    expect(checkSudoRisks(DEFAULT_SUDOERS_INPUT)).toEqual([]);
    expect(overallSudoRisk([])).toBe('low');
  });

  test('高危风险', () => {
    const root = checkSudoRisks(cfg({ target: 'root' }));
    expect(root.some((x) => x.level === 'high' && x.text.includes('给 root'))).toBe(true);

    const all = checkSudoRisks(cfg({ mode: 'all' }));
    expect(all.some((x) => x.level === 'high' && x.text.includes('全部命令（ALL）'))).toBe(true);
    const allNp = checkSudoRisks(cfg({ mode: 'all', nopasswd: true }));
    expect(allNp.some((x) => x.level === 'high' && x.text.includes('加 NOPASSWD'))).toBe(true);

    const vim = checkSudoRisks(cfg({ commands: '/usr/bin/vim /etc/hosts' }));
    expect(vim.some((x) => x.level === 'high' && x.text.includes('高权限命令') && x.vars?.bin === 'vim')).toBe(true);

    const edit = checkSudoRisks(cfg({ commands: '/bin/systemctl edit nginx' }));
    expect(edit.some((x) => x.level === 'high' && x.text.includes('systemctl edit'))).toBe(true);

    const home = checkSudoRisks(cfg({ commands: '/home/deploy/check.sh' }));
    expect(home.some((x) => x.level === 'high' && x.text.includes('/home 或 /tmp') && x.vars?.path === '/home/deploy/check.sh')).toBe(true);

    const dir = checkSudoRisks(cfg({ commands: '/usr/local/bin/' }));
    expect(dir.some((x) => x.level === 'high' && x.text.includes('授权目录') && x.vars?.path === '/usr/local/bin/')).toBe(true);

    const setenv = checkSudoRisks(cfg({ setenv: true }));
    expect(setenv.some((x) => x.level === 'high' && x.text.includes('SETENV'))).toBe(true);

    expect(overallSudoRisk([ ...setenv, { level: 'medium', text: 'm' } ])).toBe('high');
  });

  test('中低风险', () => {
    const j = checkSudoRisks(cfg({ commands: '/usr/bin/journalctl -u nginx' }));
    expect(j.some((x) => x.level === 'medium' && x.text.includes('--no-pager'))).toBe(true);

    const wild = checkSudoRisks(cfg({ commands: '/bin/cat /var/log/nginx/*.log' }));
    expect(wild.some((x) => x.level === 'medium' && x.text.includes('通配符') && x.vars?.cmd === '/bin/cat /var/log/nginx/*.log')).toBe(true);

    const np = checkSudoRisks(cfg({ nopasswd: true }));
    expect(np.some((x) => x.level === 'low' && x.text.includes('已启用 NOPASSWD'))).toBe(true);
    expect(overallSudoRisk(np)).toBe('low');

    expect(checkSudoRisks(cfg({ noexec: true })).some((x) => x.text.includes('NOEXEC'))).toBe(true);
    expect(checkSudoRisks(cfg({ logIo: true })).some((x) => x.text.includes('LOG_INPUT'))).toBe(true);
    expect(checkSudoRisks(cfg({ targetType: 'group', target: 'ops' })).some((x) => x.text.includes('用户组授权'))).toBe(true);
    expect(checkSudoRisks(cfg({ hosts: 'ALL' })).some((x) => x.text.includes('生效主机为 ALL'))).toBe(true);
    expect(overallSudoRisk([ { level: 'low', text: 'x' } ])).toBe('low');
    expect(overallSudoRisk([ { level: 'low', text: 'x' }, { level: 'medium', text: 'y' } ])).toBe('medium');
  });

  test('预设均合法', () => {
    expect(SUDOERS_PRESETS.length).toBe(4);
    for (const p of SUDOERS_PRESETS) {
      expect(validateSudoers(cfg(p.patch))).toEqual([]);
    }
    const nginx = checkSudoRisks(cfg(SUDOERS_PRESETS[0].patch));
    expect(nginx).toEqual([]);
    for (const p of SUDOERS_PRESETS.slice(1)) {
      expect(overallSudoRisk(checkSudoRisks(cfg(p.patch)))).toBe('low');
    }
  });
});
