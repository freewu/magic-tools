import {
  DEFAULT_PROM_STORAGE_INPUT, PROM_RISK_LABEL, PROM_STORAGE_PRESETS,
  buildPromAlertRules, buildPromAnalysisCommands, buildPromStartupArgs, buildPromSummary,
  calculatePromStorage, checkPromStorageRisks, fmtDailySize, fmtNumber, fmtPercent,
  fmtSampleRate, overallPromRisk, validatePromStorage,
} from './lib';
import type { PromStorageInput } from './lib';

const cfg = (patch: Partial<PromStorageInput> = {}): PromStorageInput => ({ ...DEFAULT_PROM_STORAGE_INPUT, ...patch });

describe('PrometheusStorageCalc 计算', () => {
  test('默认输入估算结果对齐原站', () => {
    const r = calculatePromStorage(DEFAULT_PROM_STORAGE_INPUT);
    expect(r.samplesPerSec).toBeCloseTo(6666.6667, 3);
    expect(r.dailySamples).toBe(576000000);
    expect(r.dailyBytes).toBeCloseTo(864000000, 0);
    expect(r.dailyGb).toBeCloseTo(0.864, 6);
    expect(r.retentionGb).toBeCloseTo(12.96, 6);
    expect(r.suggestedDiskGb).toBeCloseTo(16.2, 6);
    expect(r.diskUsagePct).toBeCloseTo(8.1, 6);
    expect(r.supportDays).toBeCloseTo(185.185, 2);
    expect(r.recommendedRetentionSizeGb).toBe(170);
    expect(r.writeRateMBps).toBeCloseTo(0.01, 6);
    expect(r.monthlyGb).toBeCloseTo(25.92, 6);
    expect(r.yearlyGb).toBeCloseTo(315.36, 6);
    expect(r.totalDiskGb).toBeCloseTo(16.2, 6);
    expect(r.headMemoryMb).toBeCloseTo(307.2, 6);
  });

  test('格式化函数', () => {
    expect(fmtSampleRate(6666.666666)).toBe('6,666.7');
    expect(fmtDailySize(0.864)).toBe('884.7 MB');
    expect(fmtDailySize(2.5)).toBe('2.50 GB');
    expect(fmtDailySize(0)).toBe('0 MB');
    expect(fmtNumber(576000000)).toBe('576,000,000');
    expect(fmtPercent(8.1)).toBe('8.1');
  });

  test('切换高频采集 5s 预设后结果变化', () => {
    const fast = PROM_STORAGE_PRESETS.find((p) => p.key === 'fast')!;
    const inp = cfg(fast.patch);
    expect(validatePromStorage(inp)).toEqual([]);
    const r = calculatePromStorage(inp);
    expect(r.samplesPerSec).toBeCloseTo(100000, 3);
    expect(r.dailySamples).toBeCloseTo(8640000000, 0);
    expect(r.dailyGb).toBeCloseTo(12.96, 6);
    expect(r.retentionGb).toBeCloseTo(194.4, 6);
    expect(r.suggestedDiskGb).toBeCloseTo(243, 6);
    expect(r.diskUsagePct).toBeCloseTo(24.3, 6);
    expect(r.recommendedRetentionSizeGb).toBe(850);
  });

  test('HA 双实例预设的总磁盘按实例数放大', () => {
    const ha = PROM_STORAGE_PRESETS.find((p) => p.key === 'ha')!;
    const r = calculatePromStorage(cfg(ha.patch));
    expect(r.totalDiskGb).toBeCloseTo(r.suggestedDiskGb * 2, 6);
    expect(checkPromStorageRisks(cfg(ha.patch), r).some((x) => x.text.includes('{n} 个 Prometheus 实例'))).toBe(false);
  });

  test('所有预设均合法且计算结果有限', () => {
    expect(PROM_STORAGE_PRESETS.length).toBe(5);
    for (const p of PROM_STORAGE_PRESETS) {
      const inp = cfg(p.patch);
      expect(validatePromStorage(inp)).toEqual([]);
      const r = calculatePromStorage(inp);
      expect(Number.isFinite(r.suggestedDiskGb)).toBe(true);
      expect(r.suggestedDiskGb).toBeGreaterThan(0);
    }
  });
});

describe('PrometheusStorageCalc 校验', () => {
  test('默认输入无错误', () => {
    expect(validatePromStorage(DEFAULT_PROM_STORAGE_INPUT)).toEqual([]);
  });

  test('非法输入给出中文错误', () => {
    expect(validatePromStorage(cfg({ series: 0 })).join(' ')).toContain('活跃时间序列数必须大于 0');
    expect(validatePromStorage(cfg({ series: Number.NaN })).join(' ')).toContain('活跃时间序列数必须大于 0');
    expect(validatePromStorage(cfg({ series: 1.5 })).join(' ')).toContain('活跃时间序列数必须为整数');
    expect(validatePromStorage(cfg({ scrapeInterval: 0 })).join(' ')).toContain('采集间隔必须大于 0 秒');
    expect(validatePromStorage(cfg({ scrapeInterval: 7200 })).join(' ')).toContain('采集间隔不应超过 3600 秒');
    expect(validatePromStorage(cfg({ bytesPerSample: 0 })).join(' ')).toContain('每样本占用字节数必须大于 0');
    expect(validatePromStorage(cfg({ bytesPerSample: 20 })).join(' ')).toContain('每样本占用字节数不应超过 10');
    expect(validatePromStorage(cfg({ retentionDays: 0 })).join(' ')).toContain('保留天数必须大于 0');
    expect(validatePromStorage(cfg({ diskMargin: -1 })).join(' ')).toContain('磁盘安全余量不能小于 0');
    expect(validatePromStorage(cfg({ diskMargin: 95 })).join(' ')).toContain('磁盘安全余量不应超过 90%');
    expect(validatePromStorage(cfg({ tsdbPath: '' })).join(' ')).toContain('TSDB 数据目录不能为空');
    expect(validatePromStorage(cfg({ tsdbPath: 'var/lib/prometheus' })).join(' ')).toContain('TSDB 数据目录必须为绝对路径');
    expect(validatePromStorage(cfg({ diskCapacityGb: 0 })).join(' ')).toContain('单节点可用磁盘容量必须大于 0');
    expect(validatePromStorage(cfg({ instances: 0 })).join(' ')).toContain('Prometheus 实例数不能小于 1');
    expect(validatePromStorage(cfg({ instances: 1.5 })).join(' ')).toContain('Prometheus 实例数必须为整数');
  });

  test('边界值', () => {
    expect(validatePromStorage(cfg({ scrapeInterval: 3600, diskMargin: 0, bytesPerSample: 10 }))).toEqual([]);
    expect(validatePromStorage(cfg({ scrapeInterval: 0.5, diskMargin: 90, bytesPerSample: 0.5 }))).toEqual([]);
  });
});

describe('PrometheusStorageCalc 风险与建议', () => {
  test('默认输入提示单实例无高可用', () => {
    const r = calculatePromStorage(DEFAULT_PROM_STORAGE_INPUT);
    const risks = checkPromStorageRisks(DEFAULT_PROM_STORAGE_INPUT, r);
    expect(risks.length).toBe(1);
    expect(risks[0].text).toContain('当前按 {n} 个 Prometheus 实例估算');
    expect(risks[0].vars?.n).toBe(1);
    expect(overallPromRisk(risks)).toBe('medium');
    expect(PROM_RISK_LABEL.high).toBe('高');
  });

  test('各类风险分支', () => {
    const check = (patch: Partial<PromStorageInput>) => {
      const inp = cfg(patch);
      return checkPromStorageRisks(inp, calculatePromStorage(inp));
    };
    expect(check({ series: 2000000 }).some((x) => x.text.includes('高基数场景'))).toBe(true);
    expect(check({ scrapeInterval: 5 }).some((x) => x.text.includes('采集间隔仅 {interval} 秒'))).toBe(true);
    expect(check({ bytesPerSample: 3 }).some((x) => x.text.includes('偏离常见经验范围'))).toBe(true);
    expect(check({ bytesPerSample: 0.5 }).some((x) => x.text.includes('偏离常见经验范围'))).toBe(true);
    expect(check({ diskMargin: 10 }).some((x) => x.level === 'high' && x.text.includes('磁盘安全余量仅'))).toBe(true);
    expect(check({ retentionDays: 120 }).some((x) => x.text.includes('长期保留'))).toBe(true);
    expect(check({ diskCapacityGb: 10 }).some((x) => x.level === 'high' && x.text.includes('已超过单节点可用容量'))).toBe(true);
    expect(check({ diskCapacityGb: 18 }).some((x) => x.text.includes('已超过 85% 安全阈值'))).toBe(true);
    expect(check({ instances: 2 }).some((x) => x.text.includes('{n} 个 Prometheus 实例'))).toBe(false);
    expect(overallPromRisk([ { level: 'low', text: 'x' } ])).toBe('low');
    expect(overallPromRisk([ { level: 'low', text: 'x' }, { level: 'high', text: 'y' } ])).toBe('high');
  });
});

describe('PrometheusStorageCalc 配置与命令生成', () => {
  test('默认启动参数对齐原站', () => {
    const out = buildPromStartupArgs(DEFAULT_PROM_STORAGE_INPUT, calculatePromStorage(DEFAULT_PROM_STORAGE_INPUT));
    expect(out).toContain('# Prometheus 启动参数建议（systemd ExecStart 或容器 args 均可参考）');
    expect(out).toContain('--config.file=/etc/prometheus/prometheus.yml');
    expect(out).toContain('--storage.tsdb.path=/var/lib/prometheus');
    expect(out).toContain('--storage.tsdb.retention.time=15d');
    expect(out).toContain('--storage.tsdb.retention.size=170GB');
    expect(out).toContain('--storage.tsdb.wal-compression');
    expect(out).toContain('--web.enable-lifecycle');
    expect(out).toContain('retention.size=170GB 为单节点磁盘 85% 安全上限');
    expect(out).toContain('若预计保留期数据 16.2 GB 超过磁盘');
  });

  test('启动参数随输入变化', () => {
    const inp = cfg({ retentionDays: 90, diskCapacityGb: 1000, tsdbPath: '/data/prometheus' });
    const out = buildPromStartupArgs(inp, calculatePromStorage(inp));
    expect(out).toContain('--storage.tsdb.path=/data/prometheus');
    expect(out).toContain('--storage.tsdb.retention.time=90d');
    expect(out).toContain('--storage.tsdb.retention.size=850GB');
  });

  test('告警规则与分析命令', () => {
    const inp = DEFAULT_PROM_STORAGE_INPUT;
    const r = calculatePromStorage(inp);
    const alerts = buildPromAlertRules(inp, r);
    expect(alerts).toContain('PrometheusTSDBDiskFullIn7Days');
    expect(alerts).toContain('predict_linear(node_filesystem_avail_bytes{mountpoint="/var/lib/prometheus"}[6h], 7 * 86400) < 0');
    expect(alerts).toContain('PrometheusTSDBDiskUsageHigh');
    expect(alerts).toContain('> 85');
    expect(alerts).toContain('PrometheusTSDBHighSeriesGrowth');
    expect(alerts).toContain('prometheus_tsdb_head_series');
    expect(alerts).toContain('PrometheusTSDBCompactionFailed');
    expect(alerts).toContain('prometheus_tsdb_compactions_failed_total');

    const cmd = buildPromAnalysisCommands(inp, r);
    expect(cmd).toContain('promtool tsdb analyze /var/lib/prometheus');
    expect(cmd).toContain('du -sh /var/lib/prometheus');
    expect(cmd).toContain('prometheus_tsdb_head_series');
    expect(cmd).toContain('prometheus_tsdb_head_samples_appended_total');
    expect(cmd).toContain('prometheus_tsdb_storage_blocks_bytes');
    expect(cmd).toContain('topk(20, count by (__name__)');
  });

  test('估算结果摘要文本', () => {
    const summary = buildPromSummary(DEFAULT_PROM_STORAGE_INPUT, calculatePromStorage(DEFAULT_PROM_STORAGE_INPUT));
    expect(summary).toContain('每秒样本数: 6,666.7 samples/s');
    expect(summary).toContain('日增数据量: 884.7 MB / 天');
    expect(summary).toContain('单实例建议磁盘: 16.2 GB');
    expect(summary).toContain('推荐 --storage.tsdb.retention.size=170GB');
  });
});
