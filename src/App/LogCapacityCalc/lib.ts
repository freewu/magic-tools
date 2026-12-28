// 日志容量与保留估算: 估算日志存储需求、ES 分片与节点容量, 并生成 ILM / logrotate / Loki 配置建议
export type RiskLevel = 'high' | 'medium' | 'low';

export interface LogCapacityInput {
  singleHostDailyGb: number;
  hosts: number;
  compressionRatio: number;
  replicas: number;
  overheadPct: number;
  retentionDays: number;
  nodeDiskTb: number;
  nodeDiskCount: number;
  watermarkPct: number;
  shardTargetGb: number;
  localRetentionDays: number;
  rotateSizeMb: number;
}

export interface LogCapacityResult {
  dailyRawGb: number;
  dailySingleStoredGb: number;
  dailyTotalGb: number;
  totalRawGb: number;
  storageGb: number;
  avgWriteMbps: number;
  monthlyGb: number;
  effectiveRatio: number;
  shardsPerDay: number;
  avgShardGb: number;
  primaryShardsTotal: number;
  totalShardsWithReplicas: number;
  nodeBareTb: number;
  nodeEffectiveTb: number;
  storageTb: number;
  minNodes: number;
  clusterBareTb: number;
  clusterEffectiveTb: number;
  clusterUsagePct: number;
  rotatePerDay: number;
  rotateFiles: number;
  localDiskGb: number;
}

export interface LogRisk {
  level: RiskLevel;
  text: string;
}

export const DEFAULT_LOG_CAPACITY_INPUT: LogCapacityInput = {
  singleHostDailyGb: 5,
  hosts: 10,
  compressionRatio: 4,
  replicas: 2,
  overheadPct: 10,
  retentionDays: 30,
  nodeDiskTb: 4,
  nodeDiskCount: 1,
  watermarkPct: 85,
  shardTargetGb: 30,
  localRetentionDays: 7,
  rotateSizeMb: 1000,
};

export interface LogCapacityPreset {
  key: string;
  label: string;
  desc: string;
  patch: Partial<LogCapacityInput>;
}

export const LOG_CAPACITY_PRESETS: LogCapacityPreset[] = [
  {
    key: 'p1',
    label: '10 台 × 5GB/天 保留 30 天',
    desc: '10 台主机，单机 5 GB/天，保留 30 天',
    patch: { hosts: 10, singleHostDailyGb: 5, retentionDays: 30 },
  },
  {
    key: 'p2',
    label: '50 台 × 20GB/天 保留 15 天',
    desc: '50 台主机，单机 20 GB/天，保留 15 天',
    patch: { hosts: 50, singleHostDailyGb: 20, retentionDays: 15 },
  },
  {
    key: 'p3',
    label: '3 台 × 1GB/天 保留 90 天',
    desc: '3 台主机，单机 1 GB/天，保留 90 天',
    patch: { hosts: 3, singleHostDailyGb: 1, retentionDays: 90 },
  },
  {
    key: 'p4',
    label: '100 台 × 50GB/天 保留 7 天',
    desc: '100 台主机，单机 50 GB/天，保留 7 天',
    patch: { hosts: 100, singleHostDailyGb: 50, retentionDays: 7 },
  },
];

export function validateLogCapacity(inp: LogCapacityInput): string[] {
  const errors: string[] = [];
  if (!(inp.singleHostDailyGb > 0)) errors.push('单机日均日志量必须大于 0');
  if (!(inp.hosts >= 1)) errors.push('主机数量必须 ≥ 1');
  if (!(inp.compressionRatio >= 1)) errors.push('压缩比必须 ≥ 1');
  if (!(inp.replicas >= 1)) errors.push('存储副本数必须 ≥ 1');
  if (inp.overheadPct < 0 || inp.overheadPct > 200) errors.push('索引与元数据开销需在 0-200% 之间');
  if (!(inp.retentionDays >= 1)) errors.push('日志保留天数必须 ≥ 1');
  if (!(inp.nodeDiskTb > 0)) errors.push('单节点磁盘容量必须大于 0');
  if (!(inp.nodeDiskCount >= 1)) errors.push('单节点磁盘数必须 ≥ 1');
  if (!(inp.watermarkPct > 0) || inp.watermarkPct > 100) errors.push('水位上限需在 1-100% 之间');
  if (!(inp.shardTargetGb > 0)) errors.push('ES 单分片目标大小必须大于 0');
  if (!(inp.localRetentionDays >= 1)) errors.push('本机保留天数必须 ≥ 1');
  if (!(inp.rotateSizeMb >= 1)) errors.push('单文件轮转阈值必须 ≥ 1');
  return errors;
}

export function calcLogCapacity(inp: LogCapacityInput): LogCapacityResult {
  const dailyRawGb = inp.singleHostDailyGb * inp.hosts;
  const dailySingleStoredGb = dailyRawGb / inp.compressionRatio * (1 + inp.overheadPct / 100);
  const dailyTotalGb = dailySingleStoredGb * inp.replicas;
  const totalRawGb = dailyRawGb * inp.retentionDays;
  const storageGb = dailyTotalGb * inp.retentionDays;
  // 1 GB = 1000 MB, 1 天 = 86400 秒
  const avgWriteMbps = dailyRawGb * 1000 / 86400;
  const monthlyGb = dailyTotalGb * 30;
  const effectiveRatio = storageGb > 0 ? totalRawGb / storageGb : 0;
  const shardsPerDay = Math.max(1, Math.ceil(dailySingleStoredGb / inp.shardTargetGb));
  const avgShardGb = dailySingleStoredGb / shardsPerDay;
  const primaryShardsTotal = shardsPerDay * inp.retentionDays;
  const totalShardsWithReplicas = primaryShardsTotal * inp.replicas;
  const nodeBareTb = inp.nodeDiskTb * inp.nodeDiskCount;
  const nodeEffectiveTb = nodeBareTb * inp.watermarkPct / 100;
  const storageTb = storageGb / 1000;
  const minNodes = nodeEffectiveTb > 0 ? Math.max(1, Math.ceil(storageTb / nodeEffectiveTb)) : 1;
  const clusterBareTb = nodeBareTb * minNodes;
  const clusterEffectiveTb = nodeEffectiveTb * minNodes;
  const clusterUsagePct = clusterEffectiveTb > 0 ? storageTb / clusterEffectiveTb * 100 : 0;
  // logrotate: 单机 GB -> MB (1GB = 1024MB), 按每天轮转次数向上取整
  const rotatePerDay = Math.max(1, Math.ceil(inp.singleHostDailyGb * 1024 / inp.rotateSizeMb));
  const rotateFiles = rotatePerDay * inp.localRetentionDays;
  const localDiskGb = inp.singleHostDailyGb + inp.singleHostDailyGb * inp.localRetentionDays / inp.compressionRatio;
  return {
    dailyRawGb,
    dailySingleStoredGb,
    dailyTotalGb,
    totalRawGb,
    storageGb,
    avgWriteMbps,
    monthlyGb,
    effectiveRatio,
    shardsPerDay,
    avgShardGb,
    primaryShardsTotal,
    totalShardsWithReplicas,
    nodeBareTb,
    nodeEffectiveTb,
    storageTb,
    minNodes,
    clusterBareTb,
    clusterEffectiveTb,
    clusterUsagePct,
    rotatePerDay,
    rotateFiles,
    localDiskGb,
  };
}

function trim(n: number, digits = 2): string {
  if (!Number.isFinite(n)) return '—';
  const s = n.toFixed(digits);
  return s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s;
}

export function formatGb(gb: number): string {
  if (!Number.isFinite(gb)) return '—';
  if (Math.abs(gb) >= 1000) return `${trim(gb / 1000, 2)} TB`;
  return `${trim(gb, 1)} GB`;
}

export function formatRate(mbps: number): string {
  return `${trim(mbps, 2)} MB/s`;
}

/** 生成 ES ILM 策略 JSON */
export function buildEsIlm(inp: LogCapacityInput): string {
  const warmAge = Math.min(7, Math.max(1, inp.retentionDays));
  const policy = {
    policy: {
      phases: {
        hot: {
          actions: {
            rollover: {
              max_primary_shard_size: `${trim(inp.shardTargetGb, 2)}gb`,
              max_age: '7d',
            },
          },
        },
        warm: {
          min_age: `${warmAge}d`,
          actions: {
            forcemerge: { max_num_segments: 1 },
            shrink: { number_of_shards: 1 },
          },
        },
        delete: {
          min_age: `${inp.retentionDays}d`,
          actions: { delete: {} },
        },
      },
    },
  };
  return `PUT _ilm/policy/app-logs\n${JSON.stringify(policy, null, 2)}`;
}

/** 生成 logrotate 配置 */
export function buildLogrotate(inp: LogCapacityInput, rotateFiles: number): string {
  return [
    '/var/log/app/*.log {',
    '  daily',
    `  maxsize ${Math.round(inp.rotateSizeMb)}M`,
    `  rotate ${rotateFiles}`,
    '  compress',
    '  delaycompress',
    '  missingok',
    '  notifempty',
    '  copytruncate',
    '}',
  ].join('\n');
}

/** 生成 Loki 保留配置 */
export function buildLokiConfig(inp: LogCapacityInput, replicas: number): string {
  return [
    'limits_config:',
    `  retention_period: ${inp.retentionDays * 24}h`,
    'compactor:',
    '  retention_enabled: true',
    `  delete_request_store: s3   # 当前按 ${replicas} 份副本估算，建议对象存储保存日志块`,
  ].join('\n');
}

/** 生成本机 logrotate 规划/说明文案不便在 lib 里翻译, 返回结构化参数由页面拼装 */

export function checkLogRisks(inp: LogCapacityInput, r: LogCapacityResult): LogRisk[] {
  const risks: LogRisk[] = [];
  if (r.dailySingleStoredGb < inp.shardTargetGb / 2) {
    risks.push({
      level: 'medium',
      text: '日均单副本存储量小于单分片目标的一半，按天建索引会产生偏小分片；建议使用 ILM rollover 按大小滚动，或改为每周索引',
    });
  }
  if (r.shardsPerDay > 1) {
    risks.push({
      level: 'medium',
      text: '日均单副本存储量超过单分片目标，按天建索引会产生多个分片；建议用 ILM rollover 控制分片大小，避免分片数量过多',
    });
  }
  if (inp.replicas < 2) {
    risks.push({ level: 'medium', text: '副本数为 1：数据节点故障时可能丢失日志或导致索引不可用' });
  }
  if (inp.watermarkPct > 90) {
    risks.push({ level: 'medium', text: '水位上限高于 90% 容易因磁盘写满导致索引只读或节点异常，建议保留至少 15% 余量' });
  }
  if (inp.compressionRatio < 2) {
    risks.push({ level: 'low', text: '压缩比低于 2：建议确认日志类型是否可压缩（如 JSON / 纯文本通常可达 4:1 以上）' });
  }
  if (inp.retentionDays > 90) {
    risks.push({ level: 'low', text: '保留天数超过 90 天：建议将冷数据归档到对象存储或降副本 / 改用低频存储以降低成本' });
  }
  if (r.clusterUsagePct > 80) {
    risks.push({ level: 'high', text: '存储需求占用集群有效容量超过 80%，建议增加数据节点或缩短保留天数' });
  } else if (r.clusterUsagePct > 60) {
    risks.push({ level: 'medium', text: '存储需求占用集群有效容量超过 60%，请预留突增与合并缓冲' });
  }
  if (r.rotateFiles > 100) {
    risks.push({ level: 'low', text: 'logrotate 保留文件数较多（超过 100 份），请确认磁盘空间与 inode 足够' });
  }
  if (r.rotatePerDay > 24) {
    risks.push({ level: 'low', text: '单机每天轮转次数超过 24 次，轮转过频可能影响性能，建议调大单文件轮转阈值' });
  }
  return risks;
}

export function overallLogRisk(risks: LogRisk[]): RiskLevel {
  if (risks.some((x) => x.level === 'high')) return 'high';
  if (risks.some((x) => x.level === 'medium')) return 'medium';
  return 'low';
}

export const LOG_RISK_LABEL: Record<RiskLevel, string> = { high: '高', medium: '中', low: '低' };
