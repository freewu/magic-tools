import {
  SYSCTL_PARAMS, SYSCTL_PRESETS, applyPreset, buildSysctlCommand, buildSysctlConfig,
  validateSelection, validateSysctlValue,
} from './lib';

describe('SysctlGen', () => {
  test('参数表与预设非空且值合法', () => {
    expect(SYSCTL_PARAMS.length).toBeGreaterThanOrEqual(30);
    expect(SYSCTL_PRESETS.length).toBeGreaterThanOrEqual(5);
    for (const p of SYSCTL_PARAMS) expect(validateSysctlValue(p.key, p.value)).toBeNull();
    for (const preset of SYSCTL_PRESETS) {
      for (const [ k, v ] of Object.entries(preset.params)) {
        expect(SYSCTL_PARAMS.some((p) => p.key === k)).toBe(true);
        expect(validateSysctlValue(k, v)).toBeNull();
      }
    }
  });

  test('预设追加不覆盖取消已有参数, 可叠加', () => {
    const web = SYSCTL_PRESETS.find((p) => p.key === 'web')!;
    const sec = SYSCTL_PRESETS.find((p) => p.key === 'security')!;
    let sel: Record<string, string> = {};
    sel = applyPreset(sel, web);
    sel = applyPreset(sel, sec);
    expect(sel['net.core.somaxconn']).toBe('8192');
    expect(sel['net.ipv4.tcp_syncookies']).toBe('1');
    expect(sel['vm.swappiness']).toBeUndefined();
  });

  test('生成 sysctl.d 配置与 sysctl -w 命令', () => {
    const sel = { 'vm.swappiness': '10', 'net.core.somaxconn': '4096' };
    const cfg = buildSysctlConfig(sel);
    expect(cfg).toContain('# /etc/sysctl.d/99-tuning.conf');
    expect(cfg).toContain('# 网络');
    expect(cfg).toContain('net.core.somaxconn = 4096');
    expect(cfg).toContain('# 内存');
    expect(cfg.indexOf('net.core.somaxconn')).toBeLessThan(cfg.indexOf('vm.swappiness'));
    expect(buildSysctlConfig({})).toContain('尚未选择任何参数');
    const cmd = buildSysctlCommand(sel);
    expect(cmd).toContain('sysctl -w');
    expect(cmd).toContain('net.core.somaxconn="4096"');
    expect(buildSysctlCommand({})).toBe('sysctl -w');
  });

  test('校验空值/换行/端口范围', () => {
    expect(validateSysctlValue('vm.swappiness', '10')).toBeNull();
    expect(validateSysctlValue('vm.swappiness', '  ')).toContain('不能为空');
    expect(validateSysctlValue('vm.swappiness', '1\n2')).toContain('换行');
    expect(validateSysctlValue('net.ipv4.ip_local_port_range', '1024 65000')).toBeNull();
    expect(validateSysctlValue('net.ipv4.ip_local_port_range', '1024')).toContain('start end');
    expect(validateSysctlValue('net.ipv4.ip_local_port_range', '65000 1024')).toContain('start < end');
    expect(validateSysctlValue('net.ipv4.ip_local_port_range', '0 70000')).toContain('65535');
    expect(validateSelection({ 'vm.swappiness': '' }).length).toBe(1);
  });
});
