import {
  DEFAULT_LVM_INPUT, buildLvmCommands, computeLvm, deviceNames, diskUnitToGB, formatGB,
} from './lib';
import type { LvmInput } from './lib';

describe('LVMCalc', () => {
  test('容量单位换算与设备名生成', () => {
    expect(diskUnitToGB(2, 'TB')).toBe(2048);
    expect(diskUnitToGB(500, 'GB')).toBe(500);
    expect(deviceNames(4)).toEqual([ '/dev/sdb', '/dev/sdc', '/dev/sdd', '/dev/sde' ]);
    expect(formatGB(8 * 1024)).toBe('8 TB');
    expect(formatGB(358.68)).toBe('358.68 GB');
  });

  test('默认规划: 4 x 2TB, 10% 预留, 4MB PE', () => {
    const r = computeLvm(DEFAULT_LVM_INPUT);
    expect(r.error).toBeNull();
    expect(r.rawGB).toBe(8192);
    expect(r.vgReserveGB).toBeCloseTo(819.2, 1);
    expect(r.peCount).toBeGreaterThan(1_800_000);
    expect(r.peAlignedGB).toBeCloseTo(r.vgTotalGB - r.metadataGB, 1);
    expect(r.allocatedGB).toBe(366);
    expect(r.remainingGB).toBeCloseTo(r.peAlignedGB - 366, 3);
    expect(r.writableGB).toBeCloseTo(366 - 350 * 0.02, 3);
    expect(r.usagePercent).toBeGreaterThan(0);
  });

  test('超出容量/无 LV/非法数量返回错误', () => {
    const over: LvmInput = { ...DEFAULT_LVM_INPUT, lvs: [ { name: 'lv_root', sizeGB: 999999, fs: 'xfs' } ] };
    expect(computeLvm(over).error).toContain('超出');
    expect(computeLvm({ ...DEFAULT_LVM_INPUT, lvs: [] }).error).toContain('至少');
    expect(computeLvm({ ...DEFAULT_LVM_INPUT, diskCount: 0 }).error).toContain('磁盘数量');
    expect(computeLvm({ ...DEFAULT_LVM_INPUT, diskSize: 0 }).error).toContain('单盘容量');
  });

  test('只分一个根分区时大小 0 占满 VG, 并生成命令', () => {
    const input: LvmInput = { ...DEFAULT_LVM_INPUT, lvs: [ { name: 'lv_root', sizeGB: 0, fs: 'xfs' } ] };
    const r = computeLvm(input);
    expect(r.error).toBeNull();
    expect(r.allocatedGB).toBeCloseTo(r.peAlignedGB, 3);
    expect(r.remainingGB).toBeCloseTo(0, 3);
    const cmds = buildLvmCommands(input, r);
    expect(cmds).toContain('pvcreate /dev/sdb /dev/sdc /dev/sdd /dev/sde');
    expect(cmds).toContain('vgcreate -s 4M vg_data /dev/sdb');
    expect(cmds).toContain('lvcreate -L');
    expect(cmds).toContain('-n lv_root vg_data');
    expect(cmds).toContain('mkfs.xfs /dev/vg_data/lv_root && mount /dev/vg_data/lv_root /mnt/lv_root');
  });

  test('swap 分区生成 mkswap 命令且不参与文件系统开销', () => {
    const input: LvmInput = {
      ...DEFAULT_LVM_INPUT,
      lvs: [
        { name: 'lv_root', sizeGB: 100, fs: 'xfs' },
        { name: 'lv_swap', sizeGB: 16, fs: 'swap' },
      ],
    };
    const r = computeLvm(input);
    expect(r.fsOverheadGB).toBeCloseTo(2, 3);
    const cmds = buildLvmCommands(input, r);
    expect(cmds).toContain('mkswap /dev/vg_data/lv_swap && swapon /dev/vg_data/lv_swap');
    expect(cmds).toContain('# 剩余');
  });
});
