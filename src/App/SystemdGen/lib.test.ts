import {
  DEFAULT_SYSTEMD_CONFIG, SYSTEMD_TEMPLATES, buildInstallCommands, buildUnitFile,
  serviceShortName, unitName, validateSystemd,
} from './lib';

describe('SystemdGen', () => {
  test('服务名规范化', () => {
    expect(unitName('myapp')).toBe('myapp.service');
    expect(unitName('my app')).toBe('my-app.service');
    expect(unitName('api.service')).toBe('api.service');
    expect(serviceShortName('api.service')).toBe('api');
    expect(unitName('')).toBe('myapp.service');
  });

  test('默认配置生成完整 unit 文件', () => {
    const text = buildUnitFile(DEFAULT_SYSTEMD_CONFIG);
    expect(text).toContain('[Unit]');
    expect(text).toContain('[Service]');
    expect(text).toContain('[Install]');
    expect(text).toContain('Description=My Application');
    expect(text).toContain('ExecStart=/usr/local/bin/myapp');
    expect(text).toContain('Restart=on-failure');
    expect(text).toContain('LimitNOFILE=65536');
    expect(text).toContain('WantedBy=multi-user.target');
    expect(text).not.toContain('RemainAfterExit');
  });

  test('python 模板含 Environment, oneshot 模板含 RemainAfterExit', () => {
    const py = { ...DEFAULT_SYSTEMD_CONFIG, ...SYSTEMD_TEMPLATES[1].patch };
    const pyText = buildUnitFile(py);
    expect(pyText).toContain('Environment="PYTHONUNBUFFERED=1"');
    expect(pyText).toContain('Environment="TZ=Asia/Shanghai"');
    const once = { ...DEFAULT_SYSTEMD_CONFIG, ...SYSTEMD_TEMPLATES[2].patch };
    const onceText = buildUnitFile(once);
    expect(onceText).toContain('Type=oneshot');
    expect(onceText).toContain('RemainAfterExit=yes');
  });

  test('校验规则: 空字段 / 相对路径 / oneshot 冲突', () => {
    expect(validateSystemd(DEFAULT_SYSTEMD_CONFIG)).toEqual([]);
    const errs = validateSystemd({
      ...DEFAULT_SYSTEMD_CONFIG,
      name: '',
      description: '',
      execStart: 'node app.js',
      limitNofile: 'abc',
      restartSec: 'xx',
    });
    expect(errs.join('|')).toContain('服务名不能为空');
    expect(errs.join('|')).toContain('绝对路径');
    expect(errs.join('|')).toContain('LimitNOFILE');
    expect(errs.join('|')).toContain('RestartSec');
    const oneshot = validateSystemd({ ...DEFAULT_SYSTEMD_CONFIG, type: 'oneshot', restart: 'always' });
    expect(oneshot.join('|')).toContain('oneshot');
  });

  test('安装命令包含 heredoc 与 systemctl 步骤', () => {
    const cmd = buildInstallCommands({ ...DEFAULT_SYSTEMD_CONFIG, name: 'api' });
    expect(cmd).toContain('tee /etc/systemd/system/api.service');
    expect(cmd).toContain('systemctl daemon-reload');
    expect(cmd).toContain('systemctl enable --now api.service');
    expect(cmd).toContain('journalctl -u api');
  });

  test('三套模板都能生成合法 unit', () => {
    for (const tpl of SYSTEMD_TEMPLATES) {
      const cfg = { ...DEFAULT_SYSTEMD_CONFIG, ...tpl.patch };
      expect(validateSystemd(cfg)).toEqual([]);
      expect(buildUnitFile(cfg)).toContain('[Service]');
    }
  });
});
