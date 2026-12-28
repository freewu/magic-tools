// 备份窗口与 RPO/RTO 计算: 按数据量、备份策略、压缩去重与带宽估算备份耗时、RPO/RTO 与保留容量
export type BackupMode = 'full' | 'incremental' | 'differential';

export interface BackupInput {
  dataTb: number;            // 数据集大小 (TB, 十进制)
  compressRatio: number;     // 压缩比 (原始 : 压缩后)
  dedupPct: number;          // 去重率 (%)
  mode: BackupMode;          // 备份策略
  freqPerDay: number;        // 备份频率 (次/天)
  fullCycleDays: number;     // 全量周期 (天)
  dailyChangePct: number;    // 日均变化率 (%)
  retentionDays: number;     // 保留天数
  windowHours: number;       // 可用备份窗口 (小时)
  backupBandwidthMbps: number; // 备份带宽 (MB/s)
  fixedOverheadMin: number;  // 单次固定开销 (分钟)
  restoreSpeedMbps: number;  // 恢复速度 (MB/s)
  restoreOverheadMin: number; // 恢复验证与切换开销 (分钟)
  targetRpoHours: number;    // 目标 RPO (小时)
  targetRtoHours: number;    // 目标 RTO (小时)
}

export interface BackupResult {
  effectiveRatioPct: number; // 有效数据占比 (%)
  fullDataGb: number;        // 单次全量有效数据量 (GB)
  fullDurationMin: number;   // 全量备份耗时 (分钟)
  incDataGb: number;         // 单次增量 / 差异有效数据量 (GB)
  incDurationMin: number;    // 单次增量 / 差异耗时 (分钟)
  backupIntervalHours: number; // 备份间隔 (小时)
  actualRpoHours: number;    // 实际 RPO (小时)
  maxDataLossGb: number;     // 最多丢失的原始数据量 (GB)
  rpoOk: boolean;
  restoreChainGb: number;    // 最坏恢复链数据量 (GB)
  restoreChainFull: number;  // 恢复链全量份数
  restoreChainInc: number;   // 恢复链增量 / 差异份数
  estimatedRtoMin: number;   // 估算 RTO (分钟)
  rtoOk: boolean;
  windowUsagePct: number;    // 备份窗口占用 (%)
  windowOk: boolean;
  minBandwidthMbps: number;  // 满足窗口的最低带宽 (MB/s)
  retentionFullCount: number;
  retentionIncCount: number;
  retentionTotalGb: number;
  retentionWithBufferGb: number;
  maxSingleBackupGb: number;
  fullBackupCountPerCycle: number;
}

export const BACKUP_PRESETS: Array<{ key: string; label: string; desc: string; patch: Partial<BackupInput> }> = [
  {
    key: 'core-db',
    label: '1TB 核心库 每日增量',
    desc: '每日增量 + 每周全量，保留 30 天',
    patch: {
      dataTb: 1, compressRatio: 2, dedupPct: 20, mode: 'incremental',
      freqPerDay: 1, fullCycleDays: 7, dailyChangePct: 5, retentionDays: 30,
      windowHours: 8, backupBandwidthMbps: 200, fixedOverheadMin: 15,
      restoreSpeedMbps: 300, restoreOverheadMin: 30, targetRpoHours: 24, targetRtoHours: 4,
    },
  },
  {
    key: 'vm',
    label: '10TB 虚拟化 周全量+日增量',
    desc: '10 TB 数据，每天一次增量，保留 14 天',
    patch: {
      dataTb: 10, compressRatio: 2.5, dedupPct: 35, mode: 'incremental',
      freqPerDay: 1, fullCycleDays: 7, dailyChangePct: 8, retentionDays: 14,
      windowHours: 6, backupBandwidthMbps: 500, fixedOverheadMin: 20,
      restoreSpeedMbps: 400, restoreOverheadMin: 45, targetRpoHours: 24, targetRtoHours: 8,
    },
  },
  {
    key: 'files',
    label: '20TB 文件服务器 每日差异',
    desc: '每天差异 + 每周全量，保留 30 天',
    patch: {
      dataTb: 20, compressRatio: 1.6, dedupPct: 10, mode: 'differential',
      freqPerDay: 1, fullCycleDays: 7, dailyChangePct: 4, retentionDays: 30,
      windowHours: 8, backupBandwidthMbps: 400, fixedOverheadMin: 20,
      restoreSpeedMbps: 250, restoreOverheadMin: 60, targetRpoHours: 24, targetRtoHours: 12,
    },
  },
  {
    key: 'hot',
    label: '500GB 高频业务 每4小时备份',
    desc: '每 4 小时增量，保留 7 天',
    patch: {
      dataTb: 0.5, compressRatio: 2, dedupPct: 15, mode: 'incremental',
      freqPerDay: 6, fullCycleDays: 1, dailyChangePct: 12, retentionDays: 7,
      windowHours: 2, backupBandwidthMbps: 100, fixedOverheadMin: 5,
      restoreSpeedMbps: 200, restoreOverheadMin: 15, targetRpoHours: 4, targetRtoHours: 1,
    },
  },
];

export const DEFAULT_BACKUP_INPUT: BackupInput = {
  dataTb: 1,
  compressRatio: 2,
  dedupPct: 20,
  mode: 'incremental',
  freqPerDay: 1,
  fullCycleDays: 7,
  dailyChangePct: 5,
  retentionDays: 30,
  windowHours: 8,
  backupBandwidthMbps: 200,
  fixedOverheadMin: 15,
  restoreSpeedMbps: 300,
  restoreOverheadMin: 30,
  targetRpoHours: 24,
  targetRtoHours: 4,
};

export const BACKUP_MODE_INFO: Record<BackupMode, { label: string; chain: string; feature: string; scene: string }> = {
  full: {
    label: '每次全量',
    chain: '只需 1 份最新全量',
    feature: '备份最慢，恢复最快',
    scene: '数据量小、恢复时间敏感、备份窗口充足',
  },
  incremental: {
    label: '全量 + 增量',
    chain: '1 份全量 + 多份增量',
    feature: '备份最快，恢复链最长',
    scene: '数据量大、备份窗口紧张',
  },
  differential: {
    label: '全量 + 差异',
    chain: '1 份全量 + 1 份最新差异',
    feature: '备份与恢复速度折中',
    scene: '平衡备份窗口与恢复时间',
  },
};

/** 校验输入, 返回错误文案列表 (空数组 = 合法) */
export function validateBackup(inp: BackupInput): string[] {
  const errors: string[] = [];
  if (!(inp.dataTb > 0)) errors.push('数据集大小必须大于 0');
  if (!(inp.compressRatio >= 1)) errors.push('压缩比不能小于 1');
  if (inp.dedupPct < 0 || inp.dedupPct > 99) errors.push('去重率需在 0-99% 之间');
  if (!(inp.freqPerDay > 0)) errors.push('备份频率必须大于 0');
  if (!(inp.fullCycleDays > 0)) errors.push('全量周期必须大于 0');
  if (inp.dailyChangePct < 0 || inp.dailyChangePct > 100) errors.push('日均变化率需在 0-100% 之间');
  if (!(inp.retentionDays > 0)) errors.push('保留天数必须大于 0');
  if (!(inp.windowHours > 0)) errors.push('可用备份窗口必须大于 0');
  if (!(inp.backupBandwidthMbps > 0)) errors.push('备份带宽必须大于 0');
  if (inp.fixedOverheadMin < 0) errors.push('单次固定开销不能为负');
  if (!(inp.restoreSpeedMbps > 0)) errors.push('恢复速度必须大于 0');
  if (inp.restoreOverheadMin < 0) errors.push('恢复验证与切换开销不能为负');
  if (!(inp.targetRpoHours > 0)) errors.push('目标 RPO 必须大于 0');
  if (!(inp.targetRtoHours > 0)) errors.push('目标 RTO 必须大于 0');
  return errors;
}

const minutesFromGb = (gb: number, mbps: number): number => (gb * 1000) / mbps / 60;

/** 计算备份窗口、RPO/RTO、恢复链与保留容量 */
export function calcBackup(inp: BackupInput): BackupResult {
  const dataGb = Math.max(0, inp.dataTb) * 1000;
  const compress = Math.max(1, inp.compressRatio);
  const dedupFactor = 1 - Math.min(99, Math.max(0, inp.dedupPct)) / 100;
  const effFactor = dedupFactor / compress;

  const fullDataGb = dataGb * effFactor;
  const fullDurationMin = minutesFromGb(fullDataGb, Math.max(1, inp.backupBandwidthMbps)) + Math.max(0, inp.fixedOverheadMin);

  const freq = Math.max(1, inp.freqPerDay);
  const fullCycle = Math.max(1, inp.fullCycleDays);
  const intervalHours = 24 / freq;
  const backupsPerCycle = Math.max(1, Math.round(freq * fullCycle));

  let incDataGb: number;
  let restoreChainFull: number;
  let restoreChainInc: number;
  if (inp.mode === 'full') {
    incDataGb = fullDataGb;
    restoreChainFull = 1;
    restoreChainInc = 0;
  } else if (inp.mode === 'incremental') {
    const changesPerBackup = (inp.dailyChangePct / 100) / freq;
    incDataGb = Math.min(dataGb, dataGb * changesPerBackup) * effFactor;
    restoreChainFull = 1;
    restoreChainInc = Math.max(0, backupsPerCycle - 1);
  } else {
    const changesPerCycle = (inp.dailyChangePct / 100) * fullCycle;
    incDataGb = Math.min(dataGb, dataGb * changesPerCycle) * effFactor;
    restoreChainFull = 1;
    restoreChainInc = 1;
  }

  const incDurationMin = minutesFromGb(incDataGb, Math.max(1, inp.backupBandwidthMbps)) + Math.max(0, inp.fixedOverheadMin);
  const longestBackupMin = Math.max(fullDurationMin, incDurationMin);

  // 实际 RPO = max(备份间隔, 单次计划备份耗时)
  const actualRpoHours = Math.max(intervalHours, longestBackupMin / 60);
  // 最多丢失的数据: 一个 RPO 窗口内产生的原始变化量
  const maxDataLossGb = Math.min(dataGb, dataGb * (inp.dailyChangePct / 100) * (actualRpoHours / 24));
  const rpoOk = actualRpoHours <= inp.targetRpoHours + 1e-9;

  const restoreChainGb = fullDataGb * restoreChainFull + incDataGb * restoreChainInc;
  const estimatedRtoMin = minutesFromGb(restoreChainGb, Math.max(1, inp.restoreSpeedMbps)) + Math.max(0, inp.restoreOverheadMin);
  const rtoOk = estimatedRtoMin <= inp.targetRtoHours * 60 + 1e-9;

  // 备份窗口按最长的一次备份 (全量) 评估
  const windowMinutes = Math.max(1, inp.windowHours * 60);
  const windowUsagePct = (fullDurationMin / windowMinutes) * 100;
  const windowOk = fullDurationMin <= windowMinutes + 1e-9;
  const windowSec = Math.max(1, windowMinutes * 60 - Math.max(0, inp.fixedOverheadMin) * 60);
  const minBandwidthMbps = (fullDataGb * 1000) / windowSec;

  // 保留容量
  let retentionFullCount: number;
  let retentionIncCount: number;
  if (inp.mode === 'full') {
    retentionFullCount = Math.max(1, Math.ceil(inp.retentionDays * freq));
    retentionIncCount = 0;
  } else {
    retentionFullCount = Math.max(1, Math.ceil(inp.retentionDays / fullCycle));
    const totalBackups = Math.max(1, Math.ceil(inp.retentionDays * freq));
    retentionIncCount = Math.max(0, totalBackups - retentionFullCount);
  }
  const retentionTotalGb = retentionFullCount * fullDataGb + retentionIncCount * incDataGb;

  return {
    effectiveRatioPct: effFactor * 100,
    fullDataGb,
    fullDurationMin,
    incDataGb,
    incDurationMin,
    backupIntervalHours: intervalHours,
    actualRpoHours,
    maxDataLossGb,
    rpoOk,
    restoreChainGb,
    restoreChainFull,
    restoreChainInc,
    estimatedRtoMin,
    rtoOk,
    windowUsagePct,
    windowOk,
    minBandwidthMbps,
    retentionFullCount,
    retentionIncCount,
    retentionTotalGb,
    retentionWithBufferGb: retentionTotalGb * 1.2,
    maxSingleBackupGb: Math.max(fullDataGb, incDataGb),
    fullBackupCountPerCycle: inp.mode === 'full' ? 1 : 0,
  };
}

/** 把输入转成恢复链与保留策略的说明文案 (中文, 界面可再经 t 翻译) */
export function describeChain(inp: BackupInput, r: BackupResult): string {
  const chainParts: string[] = [];
  if (r.restoreChainFull > 0) chainParts.push(`${r.restoreChainFull} 份全量`);
  if (r.restoreChainInc > 0) chainParts.push(`${r.restoreChainInc} 份${inp.mode === 'differential' ? '差异' : '增量'}`);
  return `恢复链：${chainParts.join(' + ')}（最坏情况），共 ${formatGb(r.restoreChainGb)}`;
}

export function formatGb(gb: number): string {
  if (!Number.isFinite(gb)) return '—';
  if (gb >= 1000) return `${(gb / 1000).toFixed(2)} TB`;
  return `${gb.toFixed(1)} GB`;
}

export function formatMinutes(min: number): string {
  if (!Number.isFinite(min)) return '—';
  if (min >= 60) {
    const h = Math.floor(min / 60);
    const m = Math.round(min % 60);
    return m > 0 ? `${h} 小时 ${m} 分钟` : `${h} 小时`;
  }
  return `${Math.round(min)} 分钟`;
}

export function formatHours(h: number): string {
  if (!Number.isFinite(h)) return '—';
  if (h >= 24 && h % 24 === 0) return `${h / 24} 天`;
  return `${h % 1 === 0 ? h : h.toFixed(1)} 小时`;
}
