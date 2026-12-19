import {
  DEFAULT_DISK_INPUT, addDays, computeDiskWatermark, formatCapacity, parseDate, splitDuration,
} from './lib';

describe('DiskWatermark', () => {
  test('默认输入: 62% of 2TB, 5GB/day, 85% 阈值', () => {
    const r = computeDiskWatermark(DEFAULT_DISK_INPUT);
    expect(r.totalGB).toBe(2048);
    expect(r.usedGB).toBeCloseTo(1269.76, 2);
    expect(r.dailyGB).toBe(5);
    expect(r.monthlyGB).toBe(150);
    expect(r.yearlyGB).toBeCloseTo(1825, 2);
    expect(r.remainingGB).toBeCloseTo(778.24, 2);
    // (2048*0.85 - 1269.76) / 5 = (1740.8 - 1269.76)/5 = 94.208
    expect(r.daysToThreshold).toBeCloseTo(94.208, 3);
    expect(r.daysToFull).toBeCloseTo(155.648, 3);
  });

  test('按容量模式与速率单位换算', () => {
    const r = computeDiskWatermark({
      totalGB: 1024, usedMode: 'capacity', usedValue: 512,
      rateUnit: 'GB/month', rateValue: 30,
      thresholdPercent: 80, sustainDays: 90,
    });
    expect(r.usedPercent).toBeCloseTo(50, 5);
    expect(r.dailyGB).toBeCloseTo(1, 5);
    expect(r.daysToThreshold).toBeCloseTo(1024 * 0.8 - 512, 5);
    const pct = computeDiskWatermark({
      totalGB: 1000, usedMode: 'percent', usedValue: 50,
      rateUnit: '%/day', rateValue: 1,
      thresholdPercent: 80, sustainDays: 30,
    });
    expect(pct.dailyGB).toBeCloseTo(10, 5);
    expect(pct.daysToFull).toBeCloseTo(50, 5);
    const pctMonth = computeDiskWatermark({
      totalGB: 1000, usedMode: 'percent', usedValue: 50,
      rateUnit: '%/month', rateValue: 3,
      thresholdPercent: 80, sustainDays: 30,
    });
    expect(pctMonth.dailyGB).toBeCloseTo(1, 5);
  });

  test('零增长返回 null 且不崩溃', () => {
    const r = computeDiskWatermark({ ...DEFAULT_DISK_INPUT, rateValue: 0 });
    expect(r.daysToThreshold).toBeNull();
    expect(r.daysToFull).toBeNull();
    const empty = computeDiskWatermark({ ...DEFAULT_DISK_INPUT, totalGB: 0, usedValue: 0 });
    expect(empty.daysToThreshold).toBeNull();
    expect(empty.usedPercent).toBe(0);
  });

  test('预算判断与建议容量', () => {
    const over = computeDiskWatermark({ ...DEFAULT_DISK_INPUT, rateValue: 5 });
    expect(over.overBudget).toBe(true);
    expect(over.maxDailyToSustain).toBeCloseTo((2048 * 0.85 - 2048 * 0.62) / 180, 4);
    expect(over.extraGB).toBeGreaterThan(0);
    const under = computeDiskWatermark({ ...DEFAULT_DISK_INPUT, rateValue: 0.5 });
    expect(under.overBudget).toBe(false);
  });

  test('日期计算与格式化', () => {
    const d = parseDate('2026-01-30');
    expect(d).not.toBeNull();
    expect(addDays(d, 3)).toBe('2026-02-02');
    expect(parseDate('2026-02-30')).toBeNull();
    expect(parseDate('bad')).toBeNull();
    expect(addDays(null, 3)).toBe('');
    const withDate = computeDiskWatermark({ ...DEFAULT_DISK_INPUT, baseDate: '2026-01-01', rateValue: 5 });
    expect(withDate.thresholdDate).toMatch(/^2026-\d{2}-\d{2}$/);
    expect(formatCapacity(1024)).toBe('1.00 TB');
    expect(formatCapacity(778.24)).toBe('778.24 GB');
    expect(splitDuration(94)).toEqual({ months: '3.1', days: 94 });
    expect(splitDuration(10)).toEqual({ months: '', days: 10 });
  });
});
