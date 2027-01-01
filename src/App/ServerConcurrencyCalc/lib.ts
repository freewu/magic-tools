// 服务器并发与带宽估算: 按日均 PV、峰值系数、响应时间/大小与 Keep-Alive 参数估算 QPS、并发、带宽与服务器台数

export interface CapacityInput {
  dailyPv: number;
  peakFactor: number;
  responseTimeMs: number;
  responseSizeKb: number;
  requestBodyKb: number;
  keepAlive: boolean;
  keepAliveTimeoutSec: number;
  requestsPerConnection: number;
  safetyMarginPct: number;
  instanceMaxConnections: number;
  nicBandwidthMbps: number;
  targetUtilizationPct: number;
  cpuCores: number;
  highAvailability: boolean;
}

export type Bottleneck = 'connections' | 'bandwidth' | 'balanced';
export type RiskLevel = 'high' | 'medium' | 'low';

export interface CapacityResult {
  avgQps: number;
  peakQps: number;
  activeConcurrency: number;
  idleConnections: number;
  totalConnections: number;
  plannedConnections: number;
  outboundMbps: number;
  inboundMbps: number;
  totalMbps: number;
  plannedMbps: number;
  effectiveBandwidthMbps: number;
  connServers: number;
  bwServers: number;
  minServers: number;
  servers: number;
  bottleneck: Bottleneck;
  perServerConnections: number;
  perServerPeakQps: number;
  perServerMbps: number;
  perServerActive: number;
  maxQpsPerInstance: number;
  connUtilPct: number;
  bwUtilPct: number;
  dailyOutGb: number;
  dailyInGb: number;
  dailyTotalGb: number;
  monthlyOutTb: number;
  monthlyInTb: number;
  monthlyTotalTb: number;
}

export interface CapacityRisk {
  level: RiskLevel;
  text: string;
  vars?: Record<string, string | number>;
}

export interface CapacityPreset {
  key: string;
  label: string;
  desc: string;
  patch: Partial<CapacityInput>;
}

export const DEFAULT_CAPACITY_INPUT: CapacityInput = {
  dailyPv: 1000000,
  peakFactor: 3,
  responseTimeMs: 200,
  responseSizeKb: 100,
  requestBodyKb: 2,
  keepAlive: true,
  keepAliveTimeoutSec: 5,
  requestsPerConnection: 10,
  safetyMarginPct: 30,
  instanceMaxConnections: 2000,
  nicBandwidthMbps: 1000,
  targetUtilizationPct: 70,
  cpuCores: 8,
  highAvailability: true,
};

export const CAPACITY_PRESETS: CapacityPreset[] = [
  {
    key: 'web',
    label: '中小型 Web 站点',
    desc: '100 万 PV/天 · 1Gbps 网卡 · 单机 2000 并发',
    patch: { ...DEFAULT_CAPACITY_INPUT },
  },
  {
    key: 'seckill',
    label: '高并发电商 / 秒杀',
    desc: '5000 万 PV/天 · 峰值系数 10 · 10Gbps 网卡',
    patch: {
      dailyPv: 50000000, peakFactor: 10, responseTimeMs: 300, responseSizeKb: 120,
      requestBodyKb: 8, keepAlive: true, keepAliveTimeoutSec: 10, requestsPerConnection: 20,
      safetyMarginPct: 50, instanceMaxConnections: 10000, nicBandwidthMbps: 10000,
      targetUtilizationPct: 60, cpuCores: 16, highAvailability: true,
    },
  },
  {
    key: 'api',
    label: 'API 微服务',
    desc: '1 亿 PV/天 · 50ms 响应 · 小包高频',
    patch: {
      dailyPv: 100000000, peakFactor: 4, responseTimeMs: 50, responseSizeKb: 4,
      requestBodyKb: 1, keepAlive: true, keepAliveTimeoutSec: 10, requestsPerConnection: 50,
      safetyMarginPct: 30, instanceMaxConnections: 5000, nicBandwidthMbps: 10000,
      targetUtilizationPct: 60, cpuCores: 8, highAvailability: true,
    },
  },
  {
    key: 'video',
    label: '视频 / 文件下载服务',
    desc: '1000 万 PV/天 · 单响应 5MB · 带宽瓶颈',
    patch: {
      dailyPv: 10000000, peakFactor: 3, responseTimeMs: 800, responseSizeKb: 5120,
      requestBodyKb: 1, keepAlive: false, keepAliveTimeoutSec: 5, requestsPerConnection: 2,
      safetyMarginPct: 40, instanceMaxConnections: 5000, nicBandwidthMbps: 10000,
      targetUtilizationPct: 70, cpuCores: 8, highAvailability: true,
    },
  },
  {
    key: 'internal',
    label: '内部低并发系统',
    desc: '10 万 PV/天 · 4 核 · 高可用至少 2 台',
    patch: {
      dailyPv: 100000, peakFactor: 2, responseTimeMs: 150, responseSizeKb: 50,
      requestBodyKb: 2, keepAlive: true, keepAliveTimeoutSec: 5, requestsPerConnection: 10,
      safetyMarginPct: 30, instanceMaxConnections: 1000, nicBandwidthMbps: 1000,
      targetUtilizationPct: 70, cpuCores: 4, highAvailability: true,
    },
  },
];

/** 保留 digits 位小数并去掉多余的 0 */
export function fmtNum(v: number, digits = 1): string {
  if (!Number.isFinite(v)) return '0';
  const s = v.toFixed(digits);
  const trimmed = s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s;
  return trimmed === '' || trimmed === '-' ? '0' : trimmed;
}

/** 四位以上整数加千分位 */
export function fmtInt(v: number): string {
  if (!Number.isFinite(v)) return '0';
  return Math.round(v).toLocaleString('en-US');
}

export function validateInput(inp: CapacityInput): string[] {
  const errors: string[] = [];
  if (!Number.isFinite(inp.dailyPv) || inp.dailyPv <= 0) errors.push('日均请求量（PV/天）必须大于 0');
  if (!Number.isFinite(inp.peakFactor) || inp.peakFactor < 1) errors.push('峰值系数必须大于等于 1');
  if (!Number.isFinite(inp.responseTimeMs) || inp.responseTimeMs <= 0) errors.push('单请求平均响应时间必须大于 0');
  if (!Number.isFinite(inp.responseSizeKb) || inp.responseSizeKb <= 0) errors.push('单请求响应大小必须大于 0');
  if (!Number.isFinite(inp.requestBodyKb) || inp.requestBodyKb < 0) errors.push('单请求请求体大小不能小于 0');
  if (!Number.isFinite(inp.safetyMarginPct) || inp.safetyMarginPct < 0 || inp.safetyMarginPct > 90) errors.push('安全余量需在 0% 到 90% 之间');
  if (!Number.isFinite(inp.instanceMaxConnections) || inp.instanceMaxConnections <= 0) errors.push('单实例最大并发连接数必须大于 0');
  if (!Number.isFinite(inp.nicBandwidthMbps) || inp.nicBandwidthMbps <= 0) errors.push('单机网卡带宽必须大于 0');
  if (!Number.isFinite(inp.targetUtilizationPct) || inp.targetUtilizationPct <= 0 || inp.targetUtilizationPct > 100) errors.push('目标带宽利用率需在 0% 到 100% 之间');
  if (!Number.isFinite(inp.cpuCores) || inp.cpuCores < 1 || !Number.isInteger(inp.cpuCores)) errors.push('单机 CPU 核数必须为大于等于 1 的整数');
  if (inp.keepAlive) {
    if (!Number.isFinite(inp.keepAliveTimeoutSec) || inp.keepAliveTimeoutSec <= 0) errors.push('Keep-Alive 空闲超时必须大于 0');
    if (!Number.isFinite(inp.requestsPerConnection) || inp.requestsPerConnection < 1) errors.push('平均每连接请求数必须大于等于 1');
  }
  return errors;
}

/** 核心估算: Little's Law + 连接/带宽双线台数计算 */
export function calculate(inp: CapacityInput): CapacityResult {
  const avgQps = inp.dailyPv / 86400;
  const peakQps = avgQps * inp.peakFactor;
  const responseSec = inp.responseTimeMs / 1000;
  const activeConcurrency = peakQps * responseSec;
  const idleConnections = inp.keepAlive
    ? (peakQps / Math.max(inp.requestsPerConnection, 1)) * inp.keepAliveTimeoutSec
    : 0;
  const totalConnections = activeConcurrency + idleConnections;
  const margin = 1 + inp.safetyMarginPct / 100;
  const plannedConnections = totalConnections * margin;
  const outboundMbps = peakQps * inp.responseSizeKb * 1024 * 8 / 1e6;
  const inboundMbps = peakQps * inp.requestBodyKb * 1024 * 8 / 1e6;
  const totalMbps = outboundMbps + inboundMbps;
  const plannedMbps = totalMbps * margin;
  const effectiveBandwidthMbps = inp.nicBandwidthMbps * inp.targetUtilizationPct / 100;
  const connServers = Math.max(1, Math.ceil(plannedConnections / Math.max(inp.instanceMaxConnections, 1)));
  const bwServers = Math.max(1, Math.ceil(plannedMbps / Math.max(effectiveBandwidthMbps, 1)));
  const minServers = Math.max(connServers, bwServers);
  const servers = inp.highAvailability ? Math.max(minServers, 2) : minServers;
  const bottleneck: Bottleneck = connServers > bwServers
    ? 'connections'
    : bwServers > connServers ? 'bandwidth' : 'balanced';
  const perServerConnections = plannedConnections / servers;
  const perServerPeakQps = peakQps / servers;
  const perServerMbps = plannedMbps / servers;
  const perServerActive = activeConcurrency / servers;
  const maxQpsPerInstance = inp.instanceMaxConnections / Math.max(responseSec, 0.001);
  const connUtilPct = perServerConnections / Math.max(inp.instanceMaxConnections, 1) * 100;
  const bwUtilPct = perServerMbps / Math.max(inp.nicBandwidthMbps, 1) * 100;
  const dailyOutGb = inp.dailyPv * inp.responseSizeKb * 1024 / 1e9;
  const dailyInGb = inp.dailyPv * inp.requestBodyKb * 1024 / 1e9;
  const dailyTotalGb = dailyOutGb + dailyInGb;
  const monthlyOutTb = dailyOutGb * 30 / 1000;
  const monthlyInTb = dailyInGb * 30 / 1000;
  const monthlyTotalTb = dailyTotalGb * 30 / 1000;
  return {
    avgQps, peakQps, activeConcurrency, idleConnections, totalConnections, plannedConnections,
    outboundMbps, inboundMbps, totalMbps, plannedMbps, effectiveBandwidthMbps,
    connServers, bwServers, minServers, servers, bottleneck,
    perServerConnections, perServerPeakQps, perServerMbps, perServerActive, maxQpsPerInstance,
    connUtilPct, bwUtilPct, dailyOutGb, dailyInGb, dailyTotalGb,
    monthlyOutTb, monthlyInTb, monthlyTotalTb,
  };
}

function nextPow2(n: number): number {
  let p = 1;
  while (p < n) p *= 2;
  return p;
}

/** 生成 Nginx 并发配置建议 */
export function buildNginxConfig(inp: CapacityInput, r: CapacityResult): string {
  const perServerConn = Math.ceil(r.perServerConnections);
  const workerConnections = Math.max(1024, nextPow2(perServerConn * 2));
  const rlimit = workerConnections * 2;
  const timeout = inp.keepAlive ? fmtNum(inp.keepAliveTimeoutSec, 1) : '0';
  return [
    '# Nginx 并发配置建议',
    '# 由 GeekIt 极客在线工具箱「服务器并发与带宽估算器」生成',
    `# 单机按 ${r.servers} 台分摊：规划连接约 ${fmtInt(perServerConn)}，峰值 QPS 约 ${fmtNum(r.perServerPeakQps, 1)}，带宽约 ${fmtNum(r.perServerMbps, 1)} Mbps`,
    `# 计算假设：单机 ${inp.cpuCores} 核，反向代理每客户端连接约占 2 个连接槽；纯静态站点可把 worker_connections 减半`,
    'worker_processes auto;',
    `worker_rlimit_nofile ${rlimit};   # 需同时确保 systemd LimitNOFILE 不小于该值`,
    'events {',
    `  worker_connections ${workerConnections};`,
    '  multi_accept on;',
    '}',
    'http {',
    `  keepalive_timeout ${timeout}s;`,
    '  # 建议同时开启 gzip/brotli、静态资源 CDN 与上游 keepalive，降低带宽与连接占用',
    '  # sendfile on; tcp_nopush on; tcp_nodelay on;',
    '}',
    '# 提示：worker_connections × worker_processes 应大于单机规划总连接数，并同步检查系统 ulimit -n 与 fs.file-max。',
  ].join('\n');
}

/** 生成 Spring Boot / Tomcat 并发配置建议 */
export function buildTomcatConfig(inp: CapacityInput, r: CapacityResult): string {
  const threadsMax = Math.min(2000, Math.max(200, Math.ceil(r.perServerActive * 4)));
  const minSpare = Math.max(20, Math.ceil(threadsMax * 0.1));
  const maxConnections = Math.max(10000, Math.ceil(r.perServerConnections * 10));
  const acceptCount = Math.max(100, Math.min(1000, threadsMax));
  return [
    '# Spring Boot / Tomcat 并发配置建议',
    `# 单机分摊：活跃并发约 ${fmtNum(r.perServerActive, 1)}，规划连接约 ${fmtInt(r.perServerConnections)}，单机 QPS 约 ${fmtNum(r.perServerPeakQps, 1)}`,
    `# 当前按 ${r.servers} 台分摊、单机 ${inp.cpuCores} 核估算，实际线程数请以压测 P99 延迟与 CPU 使用率校准`,
    `server.tomcat.threads.max=${threadsMax}`,
    `server.tomcat.threads.min-spare=${minSpare}`,
    `server.tomcat.max-connections=${maxConnections}`,
    `server.tomcat.accept-count=${acceptCount}`,
    'server.tomcat.connection-timeout=5s',
    '# 如使用连接池/下游依赖，请同时评估数据库连接池、HTTP 客户端连接池与 GC 停顿影响',
  ].join('\n');
}

/** 生成压测与观测命令 */
export function buildBenchmarkCommands(inp: CapacityInput, r: CapacityResult): string {
  const conc = Math.max(16, Math.min(2000, Math.ceil(r.perServerConnections * 4)));
  const threads = Math.max(1, Math.min(8, inp.cpuCores));
  return [
    '# 压测与观测命令',
    `# 峰值 QPS 约 ${fmtNum(r.peakQps, 1)}，单机峰值 QPS 约 ${fmtNum(r.perServerPeakQps, 1)}，建议先用较低并发摸底再逐步加压`,
    '# 将 http://your-service.example.com 替换为实际地址',
    `wrk -t${threads} -c${conc} -d60s --latency http://your-service.example.com/`,
    `ab -n 100000 -c ${conc} -k http://your-service.example.com/`,
    `hey -z 60s -c ${conc} -q 100 http://your-service.example.com/`,
    '',
    '# 服务端 TCP 连接、重传与带宽观测',
    'ss -s',
    "ss -ant | awk '{print $1}' | sort | uniq -c",
    'nstat -az TcpExtListenOverflows TcpExtListenDrops TcpRetransSegs',
    'sar -n DEV 1 10',
    'iftop -i eth0',
  ].join('\n');
}

/** 风险与优化建议 */
export function checkRisks(inp: CapacityInput, r: CapacityResult): CapacityRisk[] {
  const risks: CapacityRisk[] = [];
  if (r.idleConnections > r.activeConcurrency && r.idleConnections > 0) {
    risks.push({
      level: 'medium',
      text: 'Keep-Alive 空闲连接约 {idle}，已超过活跃请求并发 {active}；注意连接数与文件描述符消耗，可适当降低 keepalive_timeout 或增加每连接请求数。',
      vars: { idle: fmtInt(r.idleConnections), active: fmtInt(r.activeConcurrency) },
    });
  }
  if (inp.highAvailability && r.minServers < 2) {
    risks.push({
      level: 'low',
      text: '按当前流量计算最少 {min} 台即可承载，但已启用高可用至少 2 台；可接受冗余成本以换取故障切换能力。',
      vars: { min: r.minServers },
    });
  }
  if (!inp.highAvailability && r.minServers < 2) {
    risks.push({ level: 'medium', text: '未启用高可用至少 2 台：单台故障会导致服务中断，生产环境建议开启。' });
  }
  if (inp.safetyMarginPct < 20) {
    risks.push({ level: 'medium', text: '安全余量仅 {v}%，建议至少保留 20% 到 30% 余量应对流量突发与发布抖动。', vars: { v: fmtNum(inp.safetyMarginPct, 1) } });
  }
  if (inp.targetUtilizationPct > 80) {
    risks.push({ level: 'medium', text: '目标带宽利用率 {v}% 偏高，建议控制在 70% 以内，避免突发流量打满网卡。', vars: { v: fmtNum(inp.targetUtilizationPct, 1) } });
  }
  if (inp.responseTimeMs > 1000) {
    risks.push({ level: 'medium', text: '单请求响应时间 {v} ms 偏长，慢接口会显著放大并发与线程占用，建议排查慢查询或增加缓存。', vars: { v: fmtNum(inp.responseTimeMs, 0) } });
  }
  if (inp.responseSizeKb >= 1024) {
    risks.push({ level: 'medium', text: '单请求响应大小约 {v} KB（≥1MB），大响应体容易成为带宽瓶颈，建议启用压缩、CDN 或对象存储分片下载。', vars: { v: fmtNum(inp.responseSizeKb, 0) } });
  }
  if (inp.peakFactor >= 8) {
    risks.push({ level: 'medium', text: '峰值系数 {v} 偏高，请结合活动或秒杀流量曲线预留足够余量并提前压测。', vars: { v: fmtNum(inp.peakFactor, 1) } });
  }
  if (r.connUtilPct > 60) {
    risks.push({ level: 'medium', text: '单机连接利用率约 {v}%，接近单实例并发上限，建议增加服务器或提升单实例最大连接数。', vars: { v: fmtNum(r.connUtilPct, 1) } });
  }
  if (r.bottleneck === 'connections') {
    risks.push({ level: 'low', text: '当前瓶颈为并发连接与响应时间：连接需求高于带宽需求，优先优化响应时间、减少空闲连接或增加服务器。' });
  }
  if (r.bottleneck === 'bandwidth') {
    risks.push({ level: 'low', text: '当前瓶颈为带宽：建议启用 gzip/brotli 压缩、静态资源 CDN，或升级网卡/出口带宽。' });
  }
  if (!inp.keepAlive) {
    risks.push({ level: 'low', text: '未启用 Keep-Alive：短连接会增加 TCP 握手开销，但可避免空闲连接占用，请结合业务实测取舍。' });
  }
  return risks;
}

export const CAPACITY_RISK_LABEL: Record<RiskLevel, string> = { high: '高', medium: '中', low: '低' };

/** 复制估算结果用的纯文本摘要 */
export function buildResultSummary(inp: CapacityInput, r: CapacityResult): string {
  const bottleneckText = r.bottleneck === 'balanced' ? '并发与带宽均衡' : r.bottleneck === 'connections' ? '并发连接/响应时间' : '带宽';
  return [
    '服务器并发与带宽估算结果',
    `日均 PV：${fmtInt(inp.dailyPv)}`,
    `平均 QPS：${fmtNum(r.avgQps, 2)}`,
    `峰值 QPS：${fmtNum(r.peakQps, 2)}`,
    `活跃请求并发：${fmtNum(r.activeConcurrency, 2)}`,
    `Keep-Alive 空闲连接：${fmtNum(r.idleConnections, 2)}（峰值总连接 ${fmtNum(r.totalConnections, 2)}）`,
    `峰值带宽（双向）：${fmtNum(r.totalMbps, 2)} Mbps（出 ${fmtNum(r.outboundMbps, 1)} / 入 ${fmtNum(r.inboundMbps, 1)}）`,
    `推荐服务器台数：${r.servers} 台（计算最少 ${r.minServers} 台，瓶颈：${bottleneckText}）`,
    `单机分摊：连接 ${fmtNum(r.perServerConnections, 1)} / 带宽 ${fmtNum(r.perServerMbps, 1)} Mbps / 峰值 QPS 约 ${fmtNum(r.perServerPeakQps, 1)}`,
    `单机可承载 QPS：${fmtInt(r.maxQpsPerInstance)}`,
    `日流量：${fmtNum(r.dailyTotalGb, 1)} GB（出 ${fmtNum(r.dailyOutGb, 1)} / 入 ${fmtNum(r.dailyInGb, 2)}）`,
    `月流量：${fmtNum(r.monthlyTotalTb, 2)} TB（出 ${fmtNum(r.monthlyOutTb, 2)} / 入 ${fmtNum(r.monthlyInTb, 2)}）`,
  ].join('\n');
}
