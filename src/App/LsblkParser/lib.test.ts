import {
  LSBLK_SAMPLE, formatDeviceTable, getDeviceCommands, parseLsblk,
} from './lib';

function table(headers: string[], rows: string[][]): string {
  const widths = headers.map((h, i) => Math.max(h.length, ...rows.map((r) => (r[i] || '').length)));
  const line = (cells: string[]) =>
    cells.map((c, i) => (i === cells.length - 1 ? c : c.padEnd(widths[i] + 2))).join('');
  return [ line(headers), ...rows.map(line) ].join('\n');
}

describe('LsblkParser', () => {
  test('解析带 TYPE 列的示例并统计问题', () => {
    const res = parseLsblk(LSBLK_SAMPLE);
    expect(res.errors).toEqual([]);
    expect(res.nodes.map((n) => [ n.name, n.depth, n.type, n.parent ])).toEqual([
      [ 'sda', 0, 'disk', null ],
      [ 'sda1', 1, 'part', 'sda' ],
      [ 'sda2', 1, 'part', 'sda' ],
      [ 'sda3', 1, 'part', 'sda' ],
      [ 'sdb', 0, 'disk', null ],
    ]);
    expect(res.nodes[1].fstype).toBe('ext4');
    expect(res.nodes[1].mountpoints).toEqual([ '/boot' ]);
    expect(res.nodes[1].size).toBe('1G');
    expect(res.stats).toEqual({ total: 5, disks: 2, parts: 3, lvms: 0, mounted: 1, unmounted: 1 });
    expect(res.issues.map((i) => `${i.code}:${i.device}`).sort()).toEqual([
      'empty-disk:sdb', 'no-fs:sda3', 'unmounted:sda2',
    ]);
    const msg = res.issues.map((i) => i.message).join('\n');
    expect(msg).toContain('磁盘 sdb 下没有任何子设备');
    expect(msg).toContain('sda3 没有文件系统');
    expect(msg).toContain('sda2 已格式化为 ext4 但未挂载');
    const text = formatDeviceTable(res.nodes);
    expect(text).toContain('NAME');
    expect(text).toContain('  └─ sda1');
    expect(text).toContain('/boot');
  });

  test('解析 lsblk -f 无 TYPE 列: 推断类型、多行挂载点、LUKS 与 LVM', () => {
    const txt = table(
      [ 'NAME', 'FSTYPE', 'FSVER', 'LABEL', 'UUID', 'MOUNTPOINTS' ],
      [
        [ 'sda', '', '', '', '', '' ],
        [ '├─sda1', 'ext4', '1.0', '', 'aaaa', '/boot' ],
        [ '├─sda2', 'LVM2_member', 'LVM2 001', '', 'cccc', '' ],
        [ '│ └─vg--lv', 'xfs', '5.14', '', 'eeee', '/data' ],
        [ '  ', '', '', '', '', '/data2' ],
        [ '├─sda3', 'crypto_LUKS', '2', '', 'gggg', '' ],
        [ '└─sda4', 'ext4', '1.0', '', 'iiii', '' ],
      ],
    );
    const res = parseLsblk(txt);
    expect(res.errors).toEqual([]);
    expect(res.nodes.map((n) => [ n.name, n.depth, n.type ])).toEqual([
      [ 'sda', 0, 'disk' ],
      [ 'sda1', 1, 'part' ],
      [ 'sda2', 1, 'part' ],
      [ 'vg--lv', 2, 'lvm' ],
      [ 'sda3', 1, 'crypt' ],
      [ 'sda4', 1, 'part' ],
    ]);
    expect(res.nodes[3].parent).toBe('sda2');
    expect(res.nodes[3].mountpoints).toEqual([ '/data', '/data2' ]);
    expect(res.stats).toEqual({ total: 6, disks: 1, parts: 3, lvms: 1, mounted: 2, unmounted: 1 });
    const codes = res.issues.map((i) => `${i.code}:${i.device}`);
    expect(codes).toContain('luks-closed:sda3');
    expect(codes).toContain('unmounted:sda4');
    expect(codes).toContain('lvm-grow:vg--lv');
    expect(codes).not.toContain('unmounted:sda2');
    expect(codes).not.toContain('unmounted:sda3');
  });

  test('自定义 -o 列顺序与缺失列', () => {
    const txt = table(
      [ 'NAME', 'SIZE', 'TYPE', 'MOUNTPOINT' ],
      [
        [ 'sda', '10G', 'disk', '' ],
        [ '└─sda1', '10G', 'part', '/data' ],
      ],
    );
    const res = parseLsblk(txt);
    expect(res.nodes[1].name).toBe('sda1');
    expect(res.nodes[1].mountpoints).toEqual([ '/data' ]);
    expect(res.nodes[0].type).toBe('disk');
    expect(res.issues).toEqual([]);
    const text = formatDeviceTable(res.nodes);
    expect(text).toMatch(/sda\s+10G\s+disk/);
  });

  test('错误输入', () => {
    expect(parseLsblk('').errors[0]).toContain('未找到 lsblk 表头行');
    expect(parseLsblk('hello world').errors[0]).toContain('未找到 lsblk 表头行');
    const onlyHeader = parseLsblk('NAME SIZE TYPE FSTYPE MOUNTPOINTS');
    expect(onlyHeader.nodes).toEqual([]);
    expect(onlyHeader.errors[0]).toContain('未解析到设备行');
  });

  test('针对性命令', () => {
    const sample = parseLsblk(LSBLK_SAMPLE);
    const sda3 = sample.nodes.find((n) => n.name === 'sda3')!;
    const c3 = getDeviceCommands(sda3);
    expect(c3).toContain('lsblk -f /dev/sda3');
    expect(c3).toContain('sudo blkid /dev/sda3');
    expect(c3).toContain('sudo mkfs.ext4 /dev/sda3');
    expect(c3).not.toContain('fdisk -l');

    const sda1 = sample.nodes.find((n) => n.name === 'sda1')!;
    const c1 = getDeviceCommands(sda1);
    expect(c1).toContain('sudo fsck -n /dev/sda1');
    expect(c1).not.toContain('mkdir -p /mnt/sda1');

    const sda2 = sample.nodes.find((n) => n.name === 'sda2')!;
    const c2 = getDeviceCommands(sda2);
    expect(c2).toContain('sudo mkdir -p /mnt/sda2');
    expect(c2).toContain('sudo mount /dev/sda2 /mnt/sda2');
    expect(c2).toContain('/etc/fstab: UUID=$(sudo blkid -s UUID -o value /dev/sda2)');

    const sdb = sample.nodes.find((n) => n.name === 'sdb')!;
    const cb = getDeviceCommands(sdb);
    expect(cb).toContain('sudo fdisk -l /dev/sdb');
    expect(cb).toContain('sudo parted /dev/sdb print');

    const fTxt = table(
      [ 'NAME', 'FSTYPE', 'FSVER', 'LABEL', 'UUID', 'MOUNTPOINTS' ],
      [
        [ 'sda', '', '', '', '', '' ],
        [ '├─sda1', 'crypto_LUKS', '2', '', 'x', '' ],
        [ '└─sda2', 'xfs', '', '', 'y', '/data' ],
        [ '  └─vg-lv', 'xfs', '', '', 'z', '/data' ],
      ],
    );
    // vg-lv 由于父级为 xfs 分区（无 TYPE 列且名称含 -）会推断为 lvm
    const fRes = parseLsblk(fTxt);
    const luks = fRes.nodes.find((n) => n.name === 'sda1')!;
    const cl = getDeviceCommands(luks);
    expect(cl).toContain('sudo cryptsetup open /dev/sda1 cryptdata');
    const lv = fRes.nodes.find((n) => n.name === 'vg-lv');
    if (lv) {
      const clv = getDeviceCommands(lv);
      expect(clv).toContain('sudo pvs && sudo vgs && sudo lvs');
      expect(clv).toContain('xfs_growfs /data');
    }
  });
});
