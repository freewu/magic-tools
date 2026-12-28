import {
  BACKUP_PRESETS, DEFAULT_BACKUP_INPUT,
  calcBackup, describeChain, formatGb, formatHours, formatMinutes, validateBackup,
} from './lib';
import type { BackupInput } from './lib';

const run = (patch: Partial<BackupInput> = {}) => calcBackup({ ...DEFAULT_BACKUP_INPUT, ...patch });

describe('BackupWindowCalc 计算', () => {
  test('默认场景 (1TB / 每日增量 / 保留 30 天) 与典型结果吻合', () => {
    const r = run();
    // 1000 GB × (1-20%) / 2 = 400 GB 有效数据
    expect(r.effectiveRatioPct).toBeCloseTo(40, 6);
    expect(r.fullDataGb).toBeCloseTo(400, 6);
    // 400 GB @ 200 MB/s = 33.3 min + 15 min 固定开销
    expect(r.fullDurationMin).toBeCloseTo(48.33, 1);
    // 1000 GB × 5% × 0.4 = 20 GB
    expect(r.incDataGb).toBeCloseTo(20, 6);
    expect(r.incDurationMin).toBeCloseTo(16.67, 1);
    // 每天一次 → 间隔 24h，恰等于目标 RPO
    expect(r.backupIntervalHours).toBe(24);
    expect(r.actualRpoHours).toBe(24);
    expect(r.maxDataLossGb).toBeCloseTo(50, 6);
    expect(r.rpoOk).toBe(true);
    // 恢复链 = 400 + 6 × 20 = 520 GB → 520000/300/60 = 28.9 min + 30 min
    expect(r.restoreChainGb).toBeCloseTo(520, 6);
    expect(r.estimatedRtoMin).toBeCloseTo(58.89, 1);
    expect(r.rtoOk).toBe(true);
    // 保留 30 天：5 份全量 + 25 份增量 = 2500 GB
    expect(r.retentionFullCount).toBe(5);
    expect(r.retentionIncCount).toBe(25);
    expect(r.retentionTotalGb).toBeCloseTo(2500, 6);
    expect(r.retentionWithBufferGb).toBeCloseTo(3000, 6);
    // 窗口 8h，全量占 48.3 min ≈ 10%
    expect(r.windowUsagePct).toBeCloseTo(10.07, 0);
    expect(r.windowOk).toBe(true);
    expect(r.minBandwidthMbps).toBeCloseTo(14.34, 1);
  });

  test('每次全量策略: 恢复链只需 1 份全量, 保留按次数计', () => {
    const r = run({ mode: 'full', retentionDays: 7, freqPerDay: 1 });
    expect(r.restoreChainFull).toBe(1);
    expect(r.restoreChainInc).toBe(0);
    expect(r.restoreChainGb).toBeCloseTo(400, 6);
    expect(r.retentionFullCount).toBe(7);
    expect(r.retentionIncCount).toBe(0);
    expect(r.retentionTotalGb).toBeCloseTo(2800, 6);
  });

  test('差异备份: 恢复链为 1 全量 + 1 差异, 数据量按周期变化', () => {
    const r = run({ mode: 'differential', fullCycleDays: 7, dailyChangePct: 5 });
    // 7 天 × 5% = 35% of 1000 × 0.4 = 140 GB
    expect(r.incDataGb).toBeCloseTo(140, 6);
    expect(r.restoreChainInc).toBe(1);
    expect(r.restoreChainGb).toBeCloseTo(540, 6);
    expect(r.retentionFullCount).toBe(Math.ceil(30 / 7));
    expect(r.retentionIncCount).toBe(30 - 5);
  });

  test('单次备份耗时超过间隔时实际 RPO 被拉长', () => {
    const r = run({ freqPerDay: 24, backupBandwidthMbps: 20, targetRpoHours: 1 });
    // 全量 400 GB @ 20 MB/s = 333 min + 15 = 348 min > 1h 间隔
    expect(r.fullDurationMin).toBeGreaterThan(300);
    expect(r.actualRpoHours).toBeCloseTo(r.fullDurationMin / 60, 6);
    expect(r.rpoOk).toBe(false);
  });

  test('窗口不足时 windowOk=false, RTO 超标时 rtoOk=false', () => {
    const r = run({ windowHours: 0.5, restoreSpeedMbps: 5, targetRtoHours: 0.1 });
    expect(r.windowOk).toBe(false);
    expect(r.rtoOk).toBe(false);
    expect(r.minBandwidthMbps).toBeGreaterThan(200);
  });

  test('校验非法输入', () => {
    expect(validateBackup(DEFAULT_BACKUP_INPUT)).toEqual([]);
    const bad = validateBackup({
      ...DEFAULT_BACKUP_INPUT,
      dataTb: 0, compressRatio: 0.5, dedupPct: 120, freqPerDay: 0,
      fullCycleDays: 0, retentionDays: 0, windowHours: 0, backupBandwidthMbps: 0,
      restoreSpeedMbps: 0, targetRpoHours: 0, targetRtoHours: 0,
    });
    expect(bad.length).toBeGreaterThanOrEqual(8);
    expect(validateBackup({ ...DEFAULT_BACKUP_INPUT, dedupPct: -1 }).length).toBe(1);
    expect(validateBackup({ ...DEFAULT_BACKUP_INPUT, fixedOverheadMin: -1 }).length).toBe(1);
  });

  test('预设与默认值都在合法范围, 文案函数可用', () => {
    expect(BACKUP_PRESETS.length).toBeGreaterThanOrEqual(4);
    for (const p of BACKUP_PRESETS) {
      expect(validateBackup({ ...DEFAULT_BACKUP_INPUT, ...p.patch })).toEqual([]);
    }
    const r = run();
    expect(describeChain(DEFAULT_BACKUP_INPUT, r)).toContain('恢复链');
    expect(formatGb(2500)).toBe('2.50 TB');
    expect(formatGb(520)).toBe('520.0 GB');
    expect(formatMinutes(120)).toBe('2 小时');
    expect(formatMinutes(90)).toBe('1 小时 30 分钟');
    expect(formatHours(24)).toBe('1 天');
    expect(formatHours(4)).toBe('4 小时');
  });
});
