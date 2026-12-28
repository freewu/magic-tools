import {
  DEFAULT_IOPS_INPUT, DISK_TYPES, IOPS_PRESETS, RAID_LEVELS, RAID_META,
  calcIops, calcLayout, formatCapGb, formatHours, formatIops, formatLatency, formatNumber, validateIops,
} from './lib';
import type { IopsInput } from './lib';

const run = (patch: Partial<IopsInput> = {}) => calcIops({ ...DEFAULT_IOPS_INPUT, ...patch });

describe('DiskIopsCalc 阵列结构与性能', () => {
  test('各 RAID 级别的数据盘 / 校验盘 / 并行度', () => {
    expect(calcLayout('RAID0', 4, 1000, 4)).toMatchObject({ dataDisks: 4, parityDisks: 0, readParallel: 4, writePenalty: 1 });
    expect(calcLayout('RAID1', 4, 1000, 4)).toMatchObject({ dataDisks: 2, parityDisks: 2, readParallel: 4, writeParallel: 2 });
    expect(calcLayout('RAID5', 4, 1000, 4)).toMatchObject({ dataDisks: 3, parityDisks: 1, readParallel: 3, writePenalty: 4 });
    expect(calcLayout('RAID6', 6, 1000, 4)).toMatchObject({ dataDisks: 4, parityDisks: 2, writePenalty: 6 });
    expect(calcLayout('RAID10', 6, 1000, 4)).toMatchObject({ dataDisks: 3, parityDisks: 3, readParallel: 6, writeParallel: 3 });
    const r50 = calcLayout('RAID50', 10, 1000, 5);
    expect(r50).toMatchObject({ groups: 2, dataDisks: 8, parityDisks: 2, spareDisks: 0 });
    const r60 = calcLayout('RAID60', 10, 1000, 4);
    expect(r60).toMatchObject({ groups: 2, dataDisks: 4, parityDisks: 4, spareDisks: 2 });
  });

  test('默认配置 (4 盘 4TB HDD RAID5, 70% 读) 结果', () => {
    const r = run();
    expect(r.maxReadIops).toBe(270);
    expect(r.maxWriteIops).toBe(67.5);
    expect(r.mixedIops).toBeCloseTo(142.105, 2);
    expect(r.seqReadMbps).toBe(540);
    expect(r.seqWriteMbps).toBe(540);
    expect(r.mixedSeqMbps).toBe(540);
    expect(r.random4kMbps).toBeCloseTo(0.555, 3);
    expect(r.readLatencyMs).toBe(8.3);
    expect(r.writeLatencyMs).toBeCloseTo(16.6, 6);
    expect(r.rebuildHours).toBeCloseTo(13.889, 3);
  });

  test('纯读 / 纯写混合 IOPS 退化为读写上限', () => {
    expect(run({ readPct: 100 }).mixedIops).toBe(270);
    expect(run({ readPct: 0 }).mixedIops).toBe(67.5);
    expect(run({ readPct: 0 }).mixedSeqMbps).toBe(540);
  });

  test('RAID0 无写惩罚; RAID6 写惩罚 6', () => {
    const r0 = run({ level: 'RAID0', disks: 4 });
    expect(r0.layout.writePenalty).toBe(1);
    expect(r0.maxWriteIops).toBe(360);
    expect(r0.writeLatencyMs).toBe(8.3);
    const r6 = run({ level: 'RAID6', disks: 6 });
    expect(r6.layout.writePenalty).toBe(6);
    expect(r6.maxWriteIops).toBeCloseTo(90 * 4 / 6, 6);
  });

  test('重建速度不超过单盘顺序带宽', () => {
    const r = run({ rebuildMbps: 9999, diskSeqMbps: 180 });
    expect(r.rebuildHours).toBeCloseTo(4000 * 1000 / 180 / 3600, 6);
  });

  test('校验非法输入', () => {
    expect(validateIops(DEFAULT_IOPS_INPUT)).toEqual([]);
    expect(validateIops({ ...DEFAULT_IOPS_INPUT, disks: 2, level: 'RAID5' }).join(' ')).toContain('至少需要 3');
    expect(validateIops({ ...DEFAULT_IOPS_INPUT, level: 'RAID10', disks: 5 }).join(' ')).toContain('偶数');
    expect(validateIops({ ...DEFAULT_IOPS_INPUT, level: 'RAID10', disks: 6 }).length).toBe(0);
    expect(validateIops({ ...DEFAULT_IOPS_INPUT, level: 'RAID50', disks: 4, groupSize: 2 }).join(' ')).toContain('每组至少需要 3');
    expect(validateIops({ ...DEFAULT_IOPS_INPUT, readPct: 120 }).length).toBeGreaterThan(0);
    expect(validateIops({ ...DEFAULT_IOPS_INPUT, diskIops: 0, capGb: 0 }).length).toBeGreaterThanOrEqual(2);
  });

  test('预设与基线表, 文案格式化函数', () => {
    expect(DISK_TYPES.length).toBe(6);
    expect(RAID_LEVELS.length).toBe(7);
    expect(IOPS_PRESETS.length).toBe(6);
    for (const p of IOPS_PRESETS) {
      expect(validateIops({ ...DEFAULT_IOPS_INPUT, ...p.patch })).toEqual([]);
    }
    expect(RAID_META.RAID60.writePenalty).toBe(6);
    expect(formatNumber(1421)).toBe('1,421');
    expect(formatIops(142.1)).toBe('142.1');
    expect(formatIops(20000)).toBe('20.0K');
    expect(formatLatency(0.25)).toBe('250 μs');
    expect(formatLatency(8.3)).toBe('8.3 ms');
    expect(formatHours(13.89)).toBe('13.9 小时');
    expect(formatHours(0.5)).toBe('30 分钟');
    expect(formatCapGb(12000)).toBe('12.00 TB');
  });
});
