// Prometheus 存储容量估算: 按活跃序列数、采集间隔、每样本字节、保留天数与磁盘余量
// 估算 TSDB 磁盘需求、写入速率, 生成启动参数、告警规则与分析命令, 并给出风险提示
export type PromRiskLevel = 'high' | 'medium' | 'low';

export interface PromStorageInput {
  /** 活跃时间序列数 (active series) */
  series: number;
  /** 采集间隔 (秒) */
  scrapeInterval: number;
  /** 每样本占用字节 (压缩后, 常见 1-2) */
  bytesPerSample: number;
  /** 保留天数 */
  retentionDays: number;
  /** 磁盘安全余量 (%) */
  diskMargin: number;
  /** TSDB 数据目录 (--storage.tsdb.path) */
  tsdbPath: string;
  /** 单节点可用磁盘容量 (GB) */
  diskCapacityGb: number;
  /** Prometheus 实例数 (HA 双副本填 2) */
  instances: number;
}

export interface PromStorageResult {
  /** 每秒样本数 */
  samplesPerSec: number;
  /** 每日样本数 */
  dailySamples: number;
  /** 日增字节数 */
  dailyBytes: number;
  /** 日增数据量 (GB, 1 GB = 10^9 字节) */
  dailyGb: number;
  /** 保留期单实例数据量 (GB) */
  retentionGb: number;
  /** 单实例建议磁盘 (GB, 含磁盘余量) */
  suggestedDiskGb: number;
  /** 单节点磁盘占用率 (%) */
  diskUsagePct: number;
  /** 按当前磁盘容量可支撑天数 */
  supportDays: number;
  /** 推荐 --storage.tsdb.retention.size (GB, 磁盘容量 85%) */
  recommendedRetentionSizeGb: number;
  /** 写入速率 (MB/s, 压缩后) */
  writeRateMBps: number;
  /** 月增数据量 (GB) */
  monthlyGb: number;
  /** 年增数据量 (GB) */
  yearlyGb: number;
  /** 全部实例总磁盘需求 (GB) */
  totalDiskGb: number;
  /** Head 内存粗估 (MB, 3 KB/序列) */
  headMemoryMb: number;
}

export interface PromRisk {
  level: PromRiskLevel;
  text: string;
  vars?: Record<string, string | number>;
}

export interface PromStoragePreset {
  key: string;
  label: string;
  desc: string;
  patch: Partial<PromStorageInput>;
}

/** 默认输入: 中小规模监控 (100,000 序列 / 15s / 15 天 / 200GB / 1 实例) */
export const DEFAULT_PROM_STORAGE_INPUT: PromStorageInput = {
  series: 100000,
  scrapeInterval: 15,
  bytesPerSample: 1.5,
  retentionDays: 15,
  diskMargin: 25,
  tsdbPath: '/var/lib/prometheus',
  diskCapacityGb: 200,
  instances: 1,
};

export const PROM_STORAGE_PRESETS: PromStoragePreset[] = [
  {
    key: 'small',
    label: '中小规模监控',
    desc: '100,000 序列 · 15 s · 15 天 · 200 GB × 1 实例',
    patch: {
      series: 100000, scrapeInterval: 15, retentionDays: 15,
      diskCapacityGb: 200, instances: 1, bytesPerSample: 1.5, diskMargin: 25,
      tsdbPath: '/var/lib/prometheus',
    },
  },
  {
    key: 'ha',
    label: '生产标准（HA 双实例）',
    desc: '500,000 序列 · 15 s · 30 天 · 500 GB × 2 实例',
    patch: {
      series: 500000, scrapeInterval: 15, retentionDays: 30,
      diskCapacityGb: 500, instances: 2, bytesPerSample: 1.5, diskMargin: 25,
      tsdbPath: '/var/lib/prometheus',
    },
  },
  {
    key: 'large',
    label: '大规模监控集群',
    desc: '2,000,000 序列 · 15 s · 30 天 · 2000 GB × 2 实例',
    patch: {
      series: 2000000, scrapeInterval: 15, retentionDays: 30,
      diskCapacityGb: 2000, instances: 2, bytesPerSample: 1.5, diskMargin: 25,
      tsdbPath: '/var/lib/prometheus',
    },
  },
  {
    key: 'fast',
    label: '高频采集（5s）',
    desc: '500,000 序列 · 5 s · 15 天 · 1000 GB × 1 实例',
    patch: {
      series: 500000, scrapeInterval: 5, retentionDays: 15,
      diskCapacityGb: 1000, instances: 1, bytesPerSample: 1.5, diskMargin: 25,
      tsdbPath: '/var/lib/prometheus',
    },
  },
  {
    key: 'long',
    label: '长期保留（90 天）',
    desc: '200,000 序列 · 30 s · 90 天 · 1000 GB × 1 实例',
    patch: {
      series: 200000, scrapeInterval: 30, retentionDays: 90,
      diskCapacityGb: 1000, instances: 1, bytesPerSample: 1.5, diskMargin: 25,
      tsdbPath: '/var/lib/prometheus',
    },
  },
];

const isPos = (n: number) => Number.isFinite(n) && n > 0;

/** 校验输入, 返回中文错误列表 (空数组表示合法) */
export function validatePromStorage(inp: PromStorageInput): string[] {
  const errors: string[] = [];
  if (!isPos(inp.series)) {
    errors.push('活跃时间序列数必须大于 0');
  } else if (!Number.isInteger(inp.series)) {
    errors.push('活跃时间序列数必须为整数');
  }
  if (!isPos(inp.scrapeInterval)) {
    errors.push('采集间隔必须大于 0 秒');
  } else if (inp.scrapeInterval > 3600) {
    errors.push('采集间隔不应超过 3600 秒');
  }
  if (!isPos(inp.bytesPerSample)) {
    errors.push('每样本占用字节数必须大于 0');
  } else if (inp.bytesPerSample > 10) {
    errors.push('每样本占用字节数不应超过 10（常见 1–2 字节）');
  }
  if (!isPos(inp.retentionDays)) {
    errors.push('保留天数必须大于 0');
  }
  if (!Number.isFinite(inp.diskMargin) || inp.diskMargin < 0) {
    errors.push('磁盘安全余量不能小于 0');
  } else if (inp.diskMargin > 90) {
    errors.push('磁盘安全余量不应超过 90%');
  }
  const path = inp.tsdbPath.trim();
  if (!path) {
    errors.push('TSDB 数据目录不能为空');
  } else if (!path.startsWith('/')) {
    errors.push('TSDB 数据目录必须为绝对路径（以 / 开头）');
  }
  if (!isPos(inp.diskCapacityGb)) {
    errors.push('单节点可用磁盘容量必须大于 0');
  }
  if (!Number.isFinite(inp.instances) || inp.instances < 1) {
    errors.push('Prometheus 实例数不能小于 1');
  } else if (!Number.isInteger(inp.instances)) {
    errors.push('Prometheus 实例数必须为整数');
  }
  return errors;
}

/** 核心计算: 估算样本量、磁盘需求、占用率与各类派生指标 */
export function calculatePromStorage(inp: PromStorageInput): PromStorageResult {
  const safeInterval = isPos(inp.scrapeInterval) ? inp.scrapeInterval : 1;
  const safeSeries = isPos(inp.series) ? inp.series : 0;
  const safeBytes = isPos(inp.bytesPerSample) ? inp.bytesPerSample : 0;
  const safeDays = isPos(inp.retentionDays) ? inp.retentionDays : 0;
  const safeMargin = Number.isFinite(inp.diskMargin) && inp.diskMargin >= 0 ? inp.diskMargin : 0;
  const safeCapacity = isPos(inp.diskCapacityGb) ? inp.diskCapacityGb : 0;
  const safeInstances = isPos(inp.instances) ? inp.instances : 1;

  const samplesPerSec = safeSeries / safeInterval;
  const dailySamples = samplesPerSec * 86400;
  const dailyBytes = dailySamples * safeBytes;
  const dailyGb = dailyBytes / 1e9;
  const retentionGb = dailyGb * safeDays;
  const marginFactor = 1 + safeMargin / 100;
  const suggestedDiskGb = retentionGb * marginFactor;
  const diskUsagePct = safeCapacity > 0 ? (suggestedDiskGb / safeCapacity) * 100 : 0;
  const supportDays = dailyGb > 0 ? safeCapacity / (dailyGb * marginFactor) : 0;
  const recommendedRetentionSizeGb = Math.floor(safeCapacity * 0.85);
  const writeRateMBps = dailyBytes / 86400 / 1e6;
  const monthlyGb = dailyGb * 30;
  const yearlyGb = dailyGb * 365;
  const totalDiskGb = suggestedDiskGb * safeInstances;
  const headMemoryMb = (safeSeries * 3 * 1024) / 1e6;

  return {
    samplesPerSec,
    dailySamples,
    dailyBytes,
    dailyGb,
    retentionGb,
    suggestedDiskGb,
    diskUsagePct,
    supportDays,
    recommendedRetentionSizeGb,
    writeRateMBps,
    monthlyGb,
    yearlyGb,
    totalDiskGb,
    headMemoryMb,
  };
}

/** 千分位格式化, 固定小数位 */
export function fmtNumber(n: number, digits = 0): string {
  if (!Number.isFinite(n)) return '0';
  return n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

/** 每秒样本数, 例如 6,666.7 */
export function fmtSampleRate(n: number): string {
  return fmtNumber(n, 1);
}

/** 日增数据量: 小于 1 GB 时换算为 MB (按 1 GB = 1024 MB 展示), 否则显示 GB */
export function fmtDailySize(dailyGb: number): string {
  if (!Number.isFinite(dailyGb) || dailyGb <= 0) return '0 MB';
  if (dailyGb < 1) return `${(dailyGb * 1024).toFixed(1)} MB`;
  return `${dailyGb.toFixed(2)} GB`;
}

/** 磁盘占用百分比, 例如 8.1 */
export function fmtPercent(n: number): string {
  if (!Number.isFinite(n)) return '0.0';
  return n.toFixed(1);
}

/** 依据输入与结果给出风险与建议 */
export function checkPromStorageRisks(inp: PromStorageInput, result: PromStorageResult): PromRisk[] {
  const risks: PromRisk[] = [];
  const instances = Number.isFinite(inp.instances) && inp.instances >= 1 ? inp.instances : 1;

  if (instances < 2) {
    risks.push({
      level: 'medium',
      text: '当前按 {n} 个 Prometheus 实例估算；Prometheus 本身无高可用能力，生产环境建议部署双实例采集相同目标（存储按 2 份计算）或使用支持多副本的远程存储。',
      vars: { n: instances },
    });
  }
  if (inp.series >= 1_000_000) {
    risks.push({
      level: 'medium',
      text: '活跃时间序列数达到 {series}，属于高基数场景：TSDB 内存与磁盘开销会快速上升，建议控制标签基数或拆分采集。',
      vars: { series: fmtNumber(inp.series) },
    });
  }
  if (isPos(inp.scrapeInterval) && inp.scrapeInterval < 10) {
    risks.push({
      level: 'medium',
      text: '采集间隔仅 {interval} 秒，过短的采集间隔会显著放大样本量、磁盘与内存占用，建议不低于 15 秒。',
      vars: { interval: inp.scrapeInterval },
    });
  }
  if (isPos(inp.bytesPerSample) && (inp.bytesPerSample < 1 || inp.bytesPerSample > 2)) {
    risks.push({
      level: 'medium',
      text: '每样本占用字节数 {bytes} 偏离常见经验范围（1–2 字节/样本），估算结果可能偏差较大，建议用 promtool tsdb analyze 校准。',
      vars: { bytes: inp.bytesPerSample },
    });
  }
  if (Number.isFinite(inp.diskMargin) && inp.diskMargin < 20) {
    risks.push({
      level: 'high',
      text: '磁盘安全余量仅 {margin}%，低于建议的 20%，WAL 与 compaction 峰值可能写满磁盘，建议提高到 20%–30%。',
      vars: { margin: inp.diskMargin },
    });
  }
  if (isPos(inp.retentionDays) && inp.retentionDays > 90) {
    risks.push({
      level: 'low',
      text: '保留天数达到 {days} 天，长期保留会显著增加磁盘需求，建议配合 remote_write / Thanos / Mimir 等长期存储方案。',
      vars: { days: inp.retentionDays },
    });
  }
  if (isPos(inp.diskCapacityGb) && result.suggestedDiskGb > inp.diskCapacityGb) {
    risks.push({
      level: 'high',
      text: '预计单实例需要 {need} GB 磁盘，已超过单节点可用容量 {cap} GB，请扩容磁盘或缩短保留天数 / 降低序列规模。',
      vars: { need: result.suggestedDiskGb.toFixed(1), cap: inp.diskCapacityGb },
    });
  } else if (result.diskUsagePct > 85) {
    risks.push({
      level: 'high',
      text: '单节点磁盘占用率约 {pct}%，已超过 85% 安全阈值，建议扩容或调整 retention.size 与保留策略。',
      vars: { pct: fmtPercent(result.diskUsagePct) },
    });
  }
  return risks;
}

export function overallPromRisk(risks: PromRisk[]): PromRiskLevel {
  if (risks.some((x) => x.level === 'high')) return 'high';
  if (risks.some((x) => x.level === 'medium')) return 'medium';
  return 'low';
}

export const PROM_RISK_LABEL: Record<PromRiskLevel, string> = { high: '高', medium: '中', low: '低' };

/** 生成 Prometheus 启动参数建议 */
export function buildPromStartupArgs(inp: PromStorageInput, result: PromStorageResult): string {
  const path = inp.tsdbPath.trim() || '/var/lib/prometheus';
  const retentionDays = isPos(inp.retentionDays) ? inp.retentionDays : 0;
  const retentionSize = result.recommendedRetentionSizeGb;
  return [
    '# Prometheus 启动参数建议（systemd ExecStart 或容器 args 均可参考）',
    'prometheus \\',
    '  --config.file=/etc/prometheus/prometheus.yml \\',
    `  --storage.tsdb.path=${path} \\`,
    `  --storage.tsdb.retention.time=${retentionDays}d \\`,
    `  --storage.tsdb.retention.size=${retentionSize}GB \\`,
    '  --storage.tsdb.wal-compression \\',
    '  --web.enable-lifecycle',
    '# 说明：',
    `# - retention.time 按 ${retentionDays} 天保留；retention.size=${retentionSize}GB 为单节点磁盘 85% 安全上限`,
    `# - 两者同时生效，任一条件先达到都会触发清理；若预计保留期数据 ${result.suggestedDiskGb.toFixed(1)} GB 超过磁盘，请优先扩容或缩短保留时间`,
    '# - 数据目录建议独立分区或独立磁盘，文件系统预留至少 20% 空间给 WAL 与 compaction 峰值',
  ].join('\n');
}

/** 生成告警规则 (node_exporter 磁盘预测 + TSDB 指标) */
export function buildPromAlertRules(inp: PromStorageInput, result: PromStorageResult): string {
  const path = inp.tsdbPath.trim() || '/var/lib/prometheus';
  const days = isPos(inp.retentionDays) ? inp.retentionDays : 0;
  return [
    '# Prometheus 磁盘与 TSDB 告警规则建议（保存为 /etc/prometheus/rules/tsdb-storage.yml）',
    'groups:',
    '  - name: prometheus-tsdb-storage',
    '    rules:',
    '      - alert: PrometheusTSDBDiskFullIn7Days',
    '        expr: |',
    `          predict_linear(node_filesystem_avail_bytes{mountpoint="${path}"}[6h], 7 * 86400) < 0`,
    '        for: 30m',
    '        labels:',
    '          severity: critical',
    '        annotations:',
    '          summary: "Prometheus TSDB 磁盘预计 7 天内写满"',
    `          description: "按当前增长趋势，{{ $labels.instance }} 的数据目录将在 7 天内写满（目标保留 ${days} 天，预计需要 ${result.suggestedDiskGb.toFixed(1)} GB），请扩容或缩短 --storage.tsdb.retention.time。"`,
    '      - alert: PrometheusTSDBDiskUsageHigh',
    '        expr: |',
    `          (1 - node_filesystem_avail_bytes{mountpoint="${path}"} / node_filesystem_size_bytes{mountpoint="${path}"}) * 100 > 85`,
    '        for: 15m',
    '        labels:',
    '          severity: warning',
    '        annotations:',
    '          summary: "Prometheus TSDB 磁盘使用率超过 85%"',
    '          description: "{{ $labels.instance }} 磁盘使用率 {{ $value | printf \\"%.1f\\" }}%，请检查 retention.size 与磁盘容量。"',
    '      - alert: PrometheusTSDBHighSeriesGrowth',
    '        expr: |',
    '          (prometheus_tsdb_head_series - prometheus_tsdb_head_series offset 1h) / prometheus_tsdb_head_series * 100 > 20',
    '        for: 30m',
    '        labels:',
    '          severity: warning',
    '        annotations:',
    '          summary: "Prometheus 活跃序列数 1 小时内增长超过 20%"',
    '          description: "{{ $labels.instance }} 活跃序列增长异常，请排查高基数指标或新接入目标。"',
    '      - alert: PrometheusTSDBCompactionFailed',
    '        expr: |',
    '          increase(prometheus_tsdb_compactions_failed_total[1h]) > 0',
    '        for: 10m',
    '        labels:',
    '          severity: critical',
    '        annotations:',
    '          summary: "Prometheus TSDB compaction 失败"',
    '          description: "{{ $labels.instance }} 最近 1 小时出现 compaction 失败，请检查磁盘空间与 promtool tsdb analyze 结果。"',
  ].join('\n');
}

/** 生成分析排查命令 (promtool / du / PromQL) */
export function buildPromAnalysisCommands(inp: PromStorageInput, result: PromStorageResult): string {
  const path = inp.tsdbPath.trim() || '/var/lib/prometheus';
  const series = isPos(inp.series) ? fmtNumber(inp.series) : '0';
  return [
    '# 1. 分析 TSDB 块与标签基数（在 Prometheus 数据目录本机执行）',
    `promtool tsdb analyze ${path}`,
    '# 2. 查看数据目录占用与各 block 大小',
    `du -sh ${path}`,
    `du -sh ${path}/*`,
    '# 3. 查看活跃序列数、样本写入量、block 占用与 compaction 失败次数',
    "curl -s 'http://localhost:9090/api/v1/query?query=prometheus_tsdb_head_series'",
    "curl -s 'http://localhost:9090/api/v1/query?query=prometheus_tsdb_head_samples_appended_total'",
    "curl -s 'http://localhost:9090/api/v1/query?query=prometheus_tsdb_storage_blocks_bytes'",
    "curl -s 'http://localhost:9090/api/v1/query?query=prometheus_tsdb_compactions_failed_total'",
    '# 4. 按指标名统计序列基数 Top 20（定位高基数指标；当前估算活跃序列数 ' + series + '）',
    'topk(20, count by (__name__) ({__name__=~".+"}))',
    '# 5. 按 job 汇总抓取样本数 Top 20，定位采集规模增长来源',
    'topk(20, sum by (job) (scrape_samples_scraped))',
    '# 6. 对比估算值与实际磁盘占用，回填每样本字节数进行校准',
    `du -sb ${path}`,
  ].join('\n');
}

/** 生成可复制的估算结果摘要文本 */
export function buildPromSummary(inp: PromStorageInput, result: PromStorageResult): string {
  return [
    'Prometheus 存储容量估算结果',
    `每秒样本数: ${fmtSampleRate(result.samplesPerSec)} samples/s`,
    `日增数据量: ${fmtDailySize(result.dailyGb)} / 天`,
    `保留期单实例数据: ${result.retentionGb.toFixed(2)} GB`,
    `单实例建议磁盘: ${result.suggestedDiskGb.toFixed(1)} GB`,
    `单节点磁盘占用: ${result.suggestedDiskGb.toFixed(1)} GB / ${inp.diskCapacityGb} GB (${fmtPercent(result.diskUsagePct)}%)`,
    `按当前磁盘容量约可支撑: ${result.supportDays.toFixed(1)} 天（目标保留 ${inp.retentionDays} 天，含 ${inp.diskMargin}% 余量）`,
    `推荐 --storage.tsdb.retention.size=${result.recommendedRetentionSizeGb}GB`,
    `每日样本数: ${fmtNumber(result.dailySamples)}`,
    `写入速率（压缩后）: ${result.writeRateMBps.toFixed(2)} MB/s`,
    `月增 / 年增数据量: ${result.monthlyGb.toFixed(2)} GB / ${result.yearlyGb.toFixed(2)} GB`,
    `全部 ${inp.instances} 个实例总磁盘需求: ${result.totalDiskGb.toFixed(1)} GB`,
    `Head 内存粗估（3 KB/序列）: ${result.headMemoryMb.toFixed(1)} MB`,
  ].join('\n');
}
