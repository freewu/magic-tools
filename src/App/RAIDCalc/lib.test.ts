import {
  CAP_UNITS, GB_TO_TIB, RAID_LEVELS, RAID_LEVEL_INFO, RAID_PRESETS,
  autoGroupSize, calcRaid, formatCapacity, formatInt, formatPercent,
} from './lib';
import type { RaidInput, RaidResult } from './lib';

const CAP = 4000; // 单盘 4 TB (十进制 GB)

/** 取结果, 失败时抛出错误信息方便定位 */
const run = (input: Partial<RaidInput> & { level: RaidInput['level'] }): RaidResult => {
  const out = calcRaid({ disks: 8, capGb: CAP, spare: 0, groupSize: 4, ...input });
  if (!out.ok) throw new Error(out.error);
  return out.result;
};

describe('各 RAID 级别可用容量 (8 盘 × 4TB)', () => {
  test('RAID0: n × 单盘容量, 无冗余', () => {
    const r = run({ level: 'RAID0' });
    expect(r.usableGb).toBe(32000);
    expect(r.parityDisks).toBe(0);
    expect(r.tolerance).toBe(0);
    expect(r.utilizationPct).toBe(100);
  });

  test('RAID1: ⌊n ÷ 2⌋ × 单盘容量', () => {
    const r = run({ level: 'RAID1' });
    expect(r.dataDisks).toBe(4);
    expect(r.usableGb).toBe(16000);
    expect(r.tolerance).toBe(4);
  });

  test('RAID5: (n − 1) × 单盘容量, 利用率 87.5%', () => {
    const r = run({ level: 'RAID5' });
    expect(r.usableGb).toBe(28000);
    expect(r.parityDisks).toBe(1);
    expect(r.overheadGb).toBe(4000);
    expect(r.tolerance).toBe(1);
    expect(formatPercent(r.utilizationPct)).toBe('87.5%');
    // 系统内显示: 28000 GB ≈ 25.47 TiB
    expect(r.usableTiB).toBeCloseTo(25.47, 2);
    expect(r.usableTiB).toBeCloseTo(28000 * GB_TO_TIB, 6);
  });

  test('RAID6: (n − 2) × 单盘容量', () => {
    const r = run({ level: 'RAID6' });
    expect(r.usableGb).toBe(24000);
    expect(r.parityDisks).toBe(2);
    expect(r.tolerance).toBe(2);
  });

  test('RAID10: (n ÷ 2) × 单盘容量', () => {
    const r = run({ level: 'RAID10' });
    expect(r.usableGb).toBe(16000);
    expect(r.dataDisks).toBe(4);
    expect(r.tolerance).toBe(4);
  });

  test('RAID50: 组数 × (每组盘数 − 1) × 单盘容量', () => {
    const r = run({ level: 'RAID50', groupSize: 4 });
    expect(r.groups).toBe(2);
    expect(r.dataDisks).toBe(6);
    expect(r.parityDisks).toBe(2);
    expect(r.usableGb).toBe(24000);
    expect(r.tolerance).toBe(2);
  });

  test('RAID60: 组数 × (每组盘数 − 2) × 单盘容量', () => {
    const r = run({ level: 'RAID60', groupSize: 4 });
    expect(r.groups).toBe(2);
    expect(r.dataDisks).toBe(4);
    expect(r.parityDisks).toBe(4);
    expect(r.usableGb).toBe(16000);
    expect(r.tolerance).toBe(4);
  });

  test('JBOD: n × 单盘容量, 无冗余', () => {
    const r = run({ level: 'JBOD' });
    expect(r.usableGb).toBe(32000);
    expect(r.utilizationPct).toBe(100);
  });
});

describe('热备盘与分组余数', () => {
  test('热备盘从阵列中扣除, 但仍计入裸容量', () => {
    const r = run({ level: 'RAID5', spare: 2 });
    expect(r.arrayDisks).toBe(6);
    expect(r.dataDisks).toBe(5);
    expect(r.usableGb).toBe(20000);
    expect(r.rawGb).toBe(32000);
    expect(r.overheadGb).toBe(12000);
  });

  test('RAID50 不足一组的磁盘不计入容量 (11 盘 / 每组 4)', () => {
    const r = run({ level: 'RAID50', disks: 11, groupSize: 4 });
    expect(r.groups).toBe(2);
    expect(r.usedDisks).toBe(8);
    expect(r.leftoverDisks).toBe(3);
    expect(r.dataDisks).toBe(6);
    expect(r.usableGb).toBe(24000);
    expect(r.rawGb).toBe(44000);
  });

  test('autoGroupSize 取整除后能组成 2 组的最大值', () => {
    expect(autoGroupSize('RAID50', 6)).toBe(3);
    expect(autoGroupSize('RAID50', 24)).toBe(12);
    expect(autoGroupSize('RAID60', 8)).toBe(4);
    expect(autoGroupSize('RAID5', 8)).toBe(0);
  });
});

describe('参数校验', () => {
  const err = (input: Partial<RaidInput> & { level: RaidInput['level'] }) => {
    const out = calcRaid({ disks: 8, capGb: CAP, spare: 0, groupSize: 4, ...input });
    return out.ok ? '' : out.error;
  };

  test('盘数不足 / 非法输入给出错误', () => {
    expect(err({ level: 'RAID5', disks: 2 })).toContain('至少需要');
    expect(err({ level: 'RAID6', disks: 3 })).toContain('至少需要');
    expect(err({ level: 'RAID10', disks: 5 })).toBe('RAID10 需要偶数块盘');
    expect(err({ level: 'RAID5', disks: 0 })).toBe('磁盘数量必须大于 0');
    expect(err({ level: 'RAID5', capGb: 0 })).toBe('单盘容量必须大于 0');
    expect(err({ level: 'RAID5', spare: 8 })).toBe('热备盘数量必须小于磁盘总数');
    expect(err({ level: 'RAID5', spare: -1 })).toBe('热备盘数量不能为负数');
  });

  test('RAID50/60 分组校验', () => {
    expect(err({ level: 'RAID50', groupSize: 2 })).toContain('每组盘数至少为');
    expect(err({ level: 'RAID60', groupSize: 3 })).toContain('每组盘数至少为');
    expect(err({ level: 'RAID50', disks: 6, groupSize: 4 })).toBe('{level} 至少需要 2 个完整分组');
    expect(err({ level: 'RAID50', disks: 8, groupSize: 8 })).toBe('{level} 至少需要 2 个完整分组');
    expect(err({ level: 'RAID50', disks: 8, groupSize: 10 })).toBe('每组盘数不能大于阵列磁盘数');
  });
});

describe('格式化', () => {
  test('容量与百分比', () => {
    expect(formatCapacity(0)).toBe('0 GB');
    expect(formatCapacity(12)).toBe('12 GB');
    expect(formatCapacity(172.8)).toBe('172.8 GB');
    expect(formatCapacity(28000)).toBe('28 TB');
    expect(formatCapacity(5000)).toBe('5 TB');
    expect(formatPercent(87.5)).toBe('87.5%');
    expect(formatPercent(50)).toBe('50%');
    expect(formatInt(384000)).toBe('384,000');
  });
});

describe('参考数据', () => {
  test('级别列表 / 元信息 / 预设齐备', () => {
    expect(RAID_LEVELS).toEqual([ 'RAID0', 'RAID1', 'RAID5', 'RAID6', 'RAID10', 'RAID50', 'RAID60', 'JBOD' ]);
    RAID_LEVELS.forEach((lv) => {
      const info = RAID_LEVEL_INFO[lv];
      expect(info.minDisks).toBeGreaterThan(0);
      expect(info.formula).not.toBe('');
      expect(info.tolerance).not.toBe('');
      expect(info.scenario).not.toBe('');
    });
    expect(CAP_UNITS).toEqual([ 'TB', 'GB' ]);
    RAID_PRESETS.forEach(({ label, ...params }) => {
      expect(label).not.toBe('');
      expect(calcRaid(params).ok).toBe(true);
    });
  });
});
