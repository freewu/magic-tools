// 磁盘水位预估: 按当前使用量与增速推算到达水位线与写满的时间, 并反推扩容容量
export type UsedMode = 'percent' | 'capacity';
export type RateUnit = 'GB/day' | 'GB/month' | '%/day' | '%/month';

export interface DiskInput {
  totalGB: number;
  usedMode: UsedMode;
  usedValue: number;
  rateUnit: RateUnit;
  rateValue: number;
  thresholdPercent: number;
  sustainDays: number;
  baseDate?: string;
}

export interface DiskResult {
  totalGB: number;
  usedGB: number;
  usedPercent: number;
  dailyGB: number;
  monthlyGB: number;
  yearlyGB: number;
  remainingGB: number;
  thresholdGB: number;
  daysToThreshold: number | null;
  daysToFull: number | null;
  thresholdDate: string;
  fullDate: string;
  maxDailyToSustain: number;
  overBudget: boolean;
  suggestedTotalGB: number;
  extraGB: number;
}

export const DEFAULT_DISK_INPUT: DiskInput = {
  totalGB: 2048,
  usedMode: 'percent',
  usedValue: 62,
  rateUnit: 'GB/day',
  rateValue: 5,
  thresholdPercent: 85,
  sustainDays: 180,
  baseDate: '',
};

/** 解析 yyyy-mm-dd; 非法返回 null */
export function parseDate(text?: string): Date | null {
  if (!text) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text.trim());
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (Number.isNaN(d.getTime())) return null;
  if (d.getFullYear() !== Number(m[1]) || d.getMonth() !== Number(m[2]) - 1 || d.getDate() !== Number(m[3])) return null;
  return d;
}

/** 日期加天数, 返回 yyyy-mm-dd; 无基准日期返回空串 */
export function addDays(base: Date | null, days: number): string {
  if (!base || !Number.isFinite(days)) return '';
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  d.setDate(d.getDate() + Math.floor(days));
  const p2 = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
}

/** 核心计算 */
export function computeDiskWatermark(input: DiskInput): DiskResult {
  const totalGB = Math.max(0, input.totalGB);
  const usedGB = input.usedMode === 'percent'
    ? totalGB * Math.max(0, input.usedValue) / 100
    : Math.max(0, input.usedValue);
  const usedPercent = totalGB > 0 ? usedGB / totalGB * 100 : 0;

  const rateValue = Math.max(0, input.rateValue);
  let dailyGB = 0;
  if (input.rateUnit === 'GB/day') dailyGB = rateValue;
  else if (input.rateUnit === 'GB/month') dailyGB = rateValue / 30;
  else if (input.rateUnit === '%/day') dailyGB = totalGB * rateValue / 100;
  else dailyGB = totalGB * rateValue / 100 / 30;

  const thresholdPercent = Math.min(100, Math.max(0, input.thresholdPercent));
  const thresholdGB = totalGB * thresholdPercent / 100;
  const remainingGB = Math.max(0, totalGB - usedGB);
  const daysToThreshold = dailyGB > 0 && totalGB > 0 ? Math.max(0, (thresholdGB - usedGB) / dailyGB) : null;
  const daysToFull = dailyGB > 0 && totalGB > 0 ? Math.max(0, (totalGB - usedGB) / dailyGB) : null;

  const sustainDays = Math.max(1, input.sustainDays);
  const maxDailyToSustain = (thresholdGB - usedGB) / sustainDays;
  const suggestedTotalGB = thresholdPercent > 0
    ? (usedGB + dailyGB * sustainDays) / (thresholdPercent / 100)
    : totalGB;

  const base = parseDate(input.baseDate);

  return {
    totalGB,
    usedGB,
    usedPercent,
    dailyGB,
    monthlyGB: dailyGB * 30,
    yearlyGB: dailyGB * 365,
    remainingGB,
    thresholdGB,
    daysToThreshold,
    daysToFull,
    thresholdDate: daysToThreshold === null ? '' : addDays(base, daysToThreshold),
    fullDate: daysToFull === null ? '' : addDays(base, daysToFull),
    maxDailyToSustain,
    overBudget: dailyGB > maxDailyToSustain,
    suggestedTotalGB,
    extraGB: Math.max(0, suggestedTotalGB - totalGB),
  };
}

/** 以 1024 进位格式化容量 */
export function formatCapacity(gb: number): string {
  if (!Number.isFinite(gb)) return '—';
  if (Math.abs(gb) >= 1024) return `${(gb / 1024).toFixed(2)} TB`;
  return `${gb.toFixed(2)} GB`;
}

/** 天数 -> 月/天描述变量 (月按 30 天) */
export function splitDuration(days: number): { months: string; days: number } {
  const d = Math.max(0, Math.floor(days));
  if (d >= 30) return { months: (d / 30).toFixed(1), days: d };
  return { months: '', days: d };
}

export const DISK_COMMANDS = `# 1. 记录当前用量（建议每天定时执行，方便算真实增速）
df -hT /data
du -sh /data 2>/dev/null

# 2. 两次差值算日均增长：
#    例如 7 天增加 35G → 日均 5G
echo "$(( (当前已用KB - 上次已用KB) / 1024 / 1024 / 天数 )) GB/天"

# 3. 只统计大目录，定位增长来源
du -h -d 1 /data | sort -hr | head -20
du -sh /data/* | sort -hr | head -20

# 4. 清理前的安全检查：先看被删除但仍被占用的文件
lsof +L1 | sort -k7 -nr | head -20

# 5. 长期监控：写进定时任务，超阈值告警
df -P /data | awk 'NR==2 && $5+0 >= 85 {print "水位告警: "$5}'
`;
