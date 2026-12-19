import {
  PERM_TABLE, chmodCommands, octalOf, parseUmask, symbolicOf, symbolicSpec, umaskPerms,
} from './lib';

describe('UmaskCalc', () => {
  test('解析 umask 并识别非法输入', () => {
    expect(parseUmask('022')).toBe(0o022);
    expect(parseUmask(' 027 ')).toBe(0o027);
    expect(parseUmask('077')).toBe(0o077);
    expect(parseUmask('0')).toBeNull();
    expect(parseUmask('888')).toBeNull();
    expect(parseUmask('abc')).toBeNull();
  });

  test('umask 换算默认文件/目录权限', () => {
    const p = umaskPerms(0o022);
    expect(octalOf(p.fileMode)).toBe('644');
    expect(octalOf(p.dirMode)).toBe('755');
    expect(octalOf(p.removed)).toBe('022');
    expect(octalOf(umaskPerms(0o077).fileMode)).toBe('600');
    expect(octalOf(umaskPerms(0o077).dirMode)).toBe('700');
    expect(octalOf(umaskPerms(0o027).dirMode)).toBe('750');
  });

  test('八进制与符号互转 (含特殊位)', () => {
    expect(symbolicOf(0o644)).toBe('rw-r--r--');
    expect(symbolicOf(0o755)).toBe('rwxr-xr-x');
    expect(symbolicOf(0o4755)).toBe('rwsr-xr-x');
    expect(symbolicOf(0o2755)).toBe('rwxr-sr-x');
    expect(symbolicOf(0o1777)).toBe('rwxrwxrwt');
    expect(symbolicOf(0o4644)).toBe('rwSr--r--');
    expect(octalOf(0o4755)).toBe('4755');
    expect(octalOf(0)).toBe('000');
  });

  test('符号写法与 chmod 命令', () => {
    expect(symbolicSpec(0o644)).toBe('u=rw,g=r,o=r');
    expect(symbolicSpec(0o755)).toBe('u=rwx,g=rx,o=rx');
    expect(symbolicSpec(0o4755)).toContain('u+s');
    const cmd = chmodCommands(0o644, 'a.txt');
    expect(cmd.octal).toBe('chmod 644 a.txt');
    expect(cmd.symbolic).toBe('chmod u=rw,g=r,o=r a.txt');
  });

  test('常见权限对照表结构完整', () => {
    expect(PERM_TABLE.length).toBeGreaterThan(8);
    expect(PERM_TABLE.every((r) => r.octal && r.symbolic && r.usage && r.note)).toBe(true);
    const tmp = PERM_TABLE.find((r) => r.octal === '1777');
    expect(tmp).toBeTruthy();
  });
});
