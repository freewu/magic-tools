import {
  BITRATE_REFERENCE, DISK_SIZES_TB, GB_PER_TB, NVR_PRESETS, SECONDS_PER_HOUR,
  calcNvr, diskCount, formatCapacity, formatInt,
} from './lib';

const base = { cameras: 4, bitrateMbps: 4, hoursPerDay: 24, days: 30, overheadPct: 0 };

describe('NVR 容量计算', () => {
  test('4 路 1080P (4 Mbps) 24h × 30 天 = 5184 GB', () => {
    const r = calcNvr(base)!;
    expect(r.gbPerCamPerHour).toBeCloseTo(1.8, 10);   // 4 ÷ 8 × 3600 ÷ 1000
    expect(r.gbPerCamPerDay).toBeCloseTo(43.2, 10);
    expect(r.gbPerDayTotal).toBeCloseTo(172.8, 10);
    expect(r.gbRaw).toBeCloseTo(5184, 10);
    expect(r.gbTotal).toBeCloseTo(5184, 10);
    expect(r.tbTotal).toBeCloseTo(5.184, 10);
  });

  test('每小时容量 = 码率 × 0.45 (GB)', () => {
    [ 1, 2, 4, 8, 12, 16 ].forEach((mbps) => {
      const r = calcNvr({ ...base, bitrateMbps: mbps })!;
      expect(r.gbPerCamPerHour).toBeCloseTo(mbps * SECONDS_PER_HOUR / 8 / 1000, 10);
    });
  });

  test('冗余预留按百分比叠加', () => {
    const r = calcNvr({ ...base, overheadPct: 10 })!;
    expect(r.gbRaw).toBeCloseTo(5184, 10);
    expect(r.gbTotal).toBeCloseTo(5702.4, 10);
  });

  test('移动侦测按有效录像时长折算 (6 小时/天)', () => {
    const r = calcNvr({ ...base, cameras: 16, hoursPerDay: 6 })!;
    expect(r.gbPerDayTotal).toBeCloseTo(1.8 * 6 * 16, 10);
  });

  test('非法参数返回 null', () => {
    expect(calcNvr({ ...base, cameras: 0 })).toBeNull();
    expect(calcNvr({ ...base, bitrateMbps: 0 })).toBeNull();
    expect(calcNvr({ ...base, hoursPerDay: 0 })).toBeNull();
    expect(calcNvr({ ...base, hoursPerDay: 25 })).toBeNull();
    expect(calcNvr({ ...base, days: 0 })).toBeNull();
    expect(calcNvr({ ...base, overheadPct: -1 })).toBeNull();
    expect(calcNvr({ ...base, overheadPct: 101 })).toBeNull();
    expect(calcNvr({ ...base, cameras: NaN })).toBeNull();
  });
});

describe('硬盘数量', () => {
  test('含冗余容量按单盘容量向上取整', () => {
    // 5702.4 GB ÷ 4000 GB = 1.43 → 2 块
    expect(diskCount(5702.4, 4)).toBe(2);
    expect(diskCount(4000, 4)).toBe(1);
    expect(diskCount(4001, 4)).toBe(2);
    expect(diskCount(5184, 8)).toBe(1);
    expect(diskCount(5184, 2)).toBe(3);
  });

  test('非法输入返回 0', () => {
    expect(diskCount(0, 4)).toBe(0);
    expect(diskCount(-100, 4)).toBe(0);
    expect(diskCount(NaN, 4)).toBe(0);
    expect(diskCount(1000, 0)).toBe(0);
  });

  test('可选硬盘容量列表与十进制换算常量', () => {
    expect(DISK_SIZES_TB).toContain(4);
    expect(DISK_SIZES_TB).toContain(16);
    expect(GB_PER_TB).toBe(1000);
  });
});

describe('格式化', () => {
  test('千分位整数', () => {
    expect(formatInt(0)).toBe('0');
    expect(formatInt(5184)).toBe('5,184');
    expect(formatInt(-1234)).toBe('-1,234');
    expect(formatInt(NaN)).toBe('0');
  });

  test('容量显示: ≥ 1000 GB 折算 TB', () => {
    expect(formatCapacity(0)).toBe('0 GB');
    expect(formatCapacity(1.8)).toBe('1.8 GB');
    expect(formatCapacity(43.2)).toBe('43.2 GB');
    expect(formatCapacity(172.8)).toBe('172.8 GB');
    expect(formatCapacity(5184)).toBe('5.18 TB');
    expect(formatCapacity(24000)).toBe('24 TB');
    expect(formatCapacity(-1)).toBe('0 GB');
  });
});

describe('参考数据', () => {
  test('码率参考表按分辨率递增, H.265 约为 H.264 的一半', () => {
    expect(BITRATE_REFERENCE.length).toBeGreaterThan(0);
    BITRATE_REFERENCE.forEach((row) => {
      expect(row.name).not.toBe('');
      expect(row.h264).toBeGreaterThan(0);
      expect(row.h265).toBeGreaterThan(0);
      expect(row.h265).toBeLessThan(row.h264);
    });
  });

  test('快速示例参数均能算出结果', () => {
    expect(NVR_PRESETS.length).toBeGreaterThan(0);
    NVR_PRESETS.forEach(({ label, ...params }) => {
      expect(label).not.toBe('');
      expect(calcNvr(params)).not.toBeNull();
    });
  });
});
