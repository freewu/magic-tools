import {
  DEFAULT_LOG_CAPACITY_INPUT, LOG_CAPACITY_PRESETS, buildEsIlm, buildLogrotate,
  buildLokiConfig, calcLogCapacity, checkLogRisks, formatGb, formatRate,
  overallLogRisk, validateLogCapacity,
} from './lib';
import type { LogCapacityInput } from './lib';

const calc = (patch: Partial<LogCapacityInput> = {}) => calcLogCapacity({ ...DEFAULT_LOG_CAPACITY_INPUT, ...patch });
const cfg = (patch: Partial<LogCapacityInput> = {}): LogCapacityInput => ({ ...DEFAULT_LOG_CAPACITY_INPUT, ...patch });

describe('LogCapacityCalc 计算', () => {
  test('默认场景结果', () => {
    const r = calc();
    expect(r.dailyRawGb).toBe(50);
    expect(r.dailySingleStoredGb).toBeCloseTo(13.75, 6);
    expect(r.dailyTotalGb).toBeCloseTo(27.5, 6);
    expect(r.totalRawGb).toBe(1500);
    expect(r.storageGb).toBeCloseTo(825, 6);
    expect(r.avgWriteMbps).toBeCloseTo(50 * 1000 / 86400, 6);
    expect(r.monthlyGb).toBeCloseTo(825, 6);
    expect(r.effectiveRatio).toBeCloseTo(1.81818, 4);
    expect(r.shardsPerDay).toBe(1);
    expect(r.avgShardGb).toBeCloseTo(13.75, 6);
    expect(r.primaryShardsTotal).toBe(30);
    expect(r.totalShardsWithReplicas).toBe(60);
    expect(r.nodeBareTb).toBe(4);
    expect(r.nodeEffectiveTb).toBeCloseTo(3.4, 6);
    expect(r.minNodes).toBe(1);
    expect(r.clusterBareTb).toBe(4);
    expect(r.clusterEffectiveTb).toBeCloseTo(3.4, 6);
    expect(r.clusterUsagePct).toBeCloseTo(24.2647, 3);
    expect(r.rotatePerDay).toBe(6);
    expect(r.rotateFiles).toBe(42);
    expect(r.localDiskGb).toBeCloseTo(13.75, 6);
  });

  test('多节点与多分片场景', () => {
    const r = calc({ singleHostDailyGb: 50, hosts: 10 });
    expect(r.dailyRawGb).toBe(500);
    expect(r.storageGb).toBeCloseTo(8250, 6);
    expect(r.minNodes).toBe(3);
    expect(r.clusterBareTb).toBe(12);
    expect(r.clusterEffectiveTb).toBeCloseTo(10.2, 6);
    expect(r.clusterUsagePct).toBeCloseTo(80.882, 2);
    expect(r.shardsPerDay).toBe(5); // 137.5 / 30 = 4.58 -> 5
    expect(r.avgShardGb).toBeCloseTo(27.5, 6);
    expect(r.primaryShardsTotal).toBe(150);
    expect(r.totalShardsWithReplicas).toBe(300);
  });

  test('配置模板生成', () => {
    const ilm = buildEsIlm(DEFAULT_LOG_CAPACITY_INPUT);
    expect(ilm).toContain('PUT _ilm/policy/app-logs');
    expect(ilm).toContain('"max_primary_shard_size": "30gb"');
    expect(ilm).toContain('"max_age": "7d"');
    expect(ilm).toContain('"min_age": "7d"');
    expect(ilm).toContain('"min_age": "30d"');
    expect(ilm).toContain('"delete": {}');
    const shortIlm = buildEsIlm(cfg({ retentionDays: 3 }));
    expect(shortIlm).toContain('"min_age": "3d"');

    const lr = buildLogrotate(DEFAULT_LOG_CAPACITY_INPUT, 42);
    expect(lr).toContain('/var/log/app/*.log {');
    expect(lr).toContain('maxsize 1000M');
    expect(lr).toContain('rotate 42');
    expect(lr).toContain('copytruncate');

    const loki = buildLokiConfig(DEFAULT_LOG_CAPACITY_INPUT, 2);
    expect(loki).toContain('retention_period: 720h');
    expect(loki).toContain('retention_enabled: true');
    expect(loki).toContain('delete_request_store: s3');
    expect(loki).toContain('当前按 2 份副本估算');
    expect(buildLokiConfig(cfg({ retentionDays: 15 }), 3)).toContain('retention_period: 360h');
  });

  test('格式化函数', () => {
    expect(formatGb(825)).toBe('825 GB');
    expect(formatGb(1500)).toBe('1.5 TB');
    expect(formatGb(15000)).toBe('15 TB');
    expect(formatGb(13.75)).toBe('13.8 GB');
    expect(formatRate(0.5787)).toBe('0.58 MB/s');
  });

  test('风险检查', () => {
    const defRisks = checkLogRisks(DEFAULT_LOG_CAPACITY_INPUT, calc());
    expect(defRisks.some((x) => x.level === 'medium' && x.text.includes('偏小分片'))).toBe(true);
    expect(overallLogRisk(defRisks)).toBe('medium');

    const huge = cfg({ singleHostDailyGb: 50, hosts: 100 });
    const hugeR = calc({ singleHostDailyGb: 50, hosts: 100 });
    const hugeRisks = checkLogRisks(huge, hugeR);
    expect(hugeRisks.some((x) => x.level === 'high' && x.text.includes('80%'))).toBe(true);
    expect(hugeRisks.some((x) => x.text.includes('多个分片'))).toBe(true);
    expect(overallLogRisk(hugeRisks)).toBe('high');

    const single = cfg({ replicas: 1 });
    expect(checkLogRisks(single, calc({ replicas: 1 })).some((x) => x.text.includes('副本数为 1'))).toBe(true);
    const highWater = cfg({ watermarkPct: 95 });
    expect(checkLogRisks(highWater, calc({ watermarkPct: 95 })).some((x) => x.text.includes('90%'))).toBe(true);
    const lowComp = cfg({ compressionRatio: 1.2 });
    expect(checkLogRisks(lowComp, calc({ compressionRatio: 1.2 })).some((x) => x.level === 'low' && x.text.includes('压缩比低于 2'))).toBe(true);
    const longRet = cfg({ retentionDays: 120 });
    expect(checkLogRisks(longRet, calc({ retentionDays: 120 })).some((x) => x.text.includes('超过 90 天'))).toBe(true);
    const freq = cfg({ rotateSizeMb: 100 });
    expect(checkLogRisks(freq, calc({ rotateSizeMb: 100 })).some((x) => x.text.includes('超过 24 次'))).toBe(true);
    const manyFiles = cfg({ localRetentionDays: 30, rotateSizeMb: 100 });
    expect(checkLogRisks(manyFiles, calc({ localRetentionDays: 30, rotateSizeMb: 100 })).some((x) => x.text.includes('超过 100 份'))).toBe(true);
    const midUsage = cfg({ singleHostDailyGb: 14.4, hosts: 10 });
    expect(checkLogRisks(midUsage, calc({ singleHostDailyGb: 14.4, hosts: 10 })).some((x) => x.text.includes('超过 60%'))).toBe(true);
  });

  test('校验与预设', () => {
    expect(validateLogCapacity(DEFAULT_LOG_CAPACITY_INPUT)).toEqual([]);
    expect(validateLogCapacity(cfg({ singleHostDailyGb: 0 })).join(' ')).toContain('单机日均日志量');
    expect(validateLogCapacity(cfg({ hosts: 0 })).join(' ')).toContain('主机数量');
    expect(validateLogCapacity(cfg({ compressionRatio: 0.5 })).join(' ')).toContain('压缩比');
    expect(validateLogCapacity(cfg({ replicas: 0 })).join(' ')).toContain('存储副本数');
    expect(validateLogCapacity(cfg({ overheadPct: 300 })).join(' ')).toContain('开销');
    expect(validateLogCapacity(cfg({ retentionDays: 0 })).join(' ')).toContain('保留天数');
    expect(validateLogCapacity(cfg({ nodeDiskTb: 0 })).join(' ')).toContain('单节点磁盘容量');
    expect(validateLogCapacity(cfg({ nodeDiskCount: 0 })).join(' ')).toContain('单节点磁盘数');
    expect(validateLogCapacity(cfg({ watermarkPct: 0 })).join(' ')).toContain('水位上限');
    expect(validateLogCapacity(cfg({ shardTargetGb: 0 })).join(' ')).toContain('单分片目标');
    expect(validateLogCapacity(cfg({ localRetentionDays: 0 })).join(' ')).toContain('本机保留天数');
    expect(validateLogCapacity(cfg({ rotateSizeMb: 0 })).join(' ')).toContain('轮转阈值');
    for (const p of LOG_CAPACITY_PRESETS) {
      expect(validateLogCapacity(cfg(p.patch))).toEqual([]);
    }
    expect(LOG_CAPACITY_PRESETS.length).toBe(4);
  });
});
