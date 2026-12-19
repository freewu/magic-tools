import {
  FSTAB_PRESETS, buildApplyCommands, buildFstab, presetEntries, validateFstab,
} from './lib';

describe('FstabGen', () => {
  test('内置模板均可通过校验且无警告', () => {
    for (const p of FSTAB_PRESETS) {
      const issues = validateFstab(presetEntries(p.key));
      expect(issues.filter((i) => i.level === 'error')).toEqual([]);
      expect(issues.filter((i) => i.level === 'warning')).toEqual([]);
    }
  });

  test('识别常见错误与建议', () => {
    const issues = validateFstab([
      { spec: '', mountPoint: 'data', fsType: 'ext4', options: 'defaults ro', dump: 3, pass: 9 },
      { spec: 'UUID=a', mountPoint: '/data', fsType: 'ext4', options: 'defaults', dump: 0, pass: 2 },
      { spec: 'UUID=b', mountPoint: '/data', fsType: 'ext4', options: 'defaults', dump: 0, pass: 2 },
      { spec: '192.168.1.1:/x', mountPoint: '/mnt/x', fsType: 'nfs4', options: 'defaults', dump: 0, pass: 0 },
      { spec: 'tmpfs', mountPoint: '/tmp', fsType: 'tmpfs', options: 'defaults', dump: 0, pass: 0 },
      { spec: '/a', mountPoint: '/b', fsType: 'none', options: 'ro', dump: 0, pass: 0 },
      { spec: 'UUID=swap', mountPoint: 'none', fsType: 'swap', options: 'defaults', dump: 0, pass: 1 },
      { spec: 'UUID=root', mountPoint: '/', fsType: 'xfs', options: 'defaults', dump: 0, pass: 2 },
      { spec: 'UUID=c', mountPoint: '/var', fsType: 'ext4', options: 'defaults', dump: 0, pass: 1 },
    ]);
    const msgs = issues.map((i) => i.message).join('\n');
    expect(msgs).toContain('设备标识不能为空');
    expect(msgs).toContain('挂载点必须是绝对路径');
    expect(msgs).toContain('不能含空格');
    expect(msgs).toContain('dump 只能是 0/1/2');
    expect(msgs).toContain('pass 只能是 0/1/2');
    expect(msgs).toContain('挂载点 /data 与第 2 行重复');
    expect(msgs).toContain('_netdev');
    expect(msgs).toContain('tmpfs 建议指定 size=');
    expect(msgs).toContain('通常需要 bind 选项');
    expect(msgs).toContain('swap 条目选项通常为 sw');
    expect(msgs).toContain('swap 条目的 pass 应为 0');
    expect(msgs).toContain('根分区 pass 建议为 1');
    expect(msgs).toContain('非根分区 pass 一般为 2');
  });

  test('生成对齐的 fstab 与验证命令', () => {
    const entries = presetEntries('system');
    const text = buildFstab(entries);
    expect(text).toContain('# /etc/fstab');
    expect(text).toContain('UUID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx  /  ');
    expect(text).toMatch(/none\s+swap\s+sw/);
    const cmds = buildApplyCommands(entries);
    expect(cmds).toContain('sudo mkdir -p /boot');
    expect(cmds).toContain('sudo mount /boot');
    expect(cmds).toContain('sudo swapon UUID=zzzzzzzz-zzzz-zzzz-zzzz-zzzzzzzzzzzz');
    expect(cmds).toContain('sudo mount -a');
    expect(cmds).toContain('findmnt --verify --verbose');
  });

  test('空列表与只有根分区时命令简洁', () => {
    expect(buildFstab([])).toContain('# <file system>');
    const cmds = buildApplyCommands(presetEntries('data'));
    expect(cmds).toContain('sudo mkdir -p /data');
    expect(buildApplyCommands([ { spec: 'UUID=x', mountPoint: '/', fsType: 'ext4', options: 'defaults', dump: 0, pass: 1 } ])).toContain('无需要创建的挂载点');
  });
});
