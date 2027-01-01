import {
  CAPACITY_PRESETS, DEFAULT_CAPACITY_INPUT, buildBenchmarkCommands, buildNginxConfig,
  buildResultSummary, buildTomcatConfig, calculate, checkRisks, fmtInt, fmtNum, validateInput,
} from './lib';
import type { CapacityInput } from './lib';

const cfg = (patch: Partial<CapacityInput> = {}): CapacityInput => ({ ...DEFAULT_CAPACITY_INPUT, ...patch });

describe('ServerConcurrencyCalc 计算与校验', () => {
  test('默认输入的关键数值', () => {
    expect(validateInput(DEFAULT_CAPACITY_INPUT)).toEqual([]);
    const r = calculate(DEFAULT_CAPACITY_INPUT);
    expect(fmtNum(r.avgQps, 2)).toBe('11.57');
    expect(fmtNum(r.peakQps, 2)).toBe('34.72');
    expect(fmtNum(r.activeConcurrency, 1)).toBe('6.9');
    expect(fmtNum(r.idleConnections, 1)).toBe('17.4');
    expect(fmtInt(r.totalConnections)).toBe('24');
    expect(fmtInt(r.plannedConnections)).toBe('32');
    expect(fmtNum(r.outboundMbps, 1)).toBe('28.4');
    expect(fmtNum(r.inboundMbps, 1)).toBe('0.6');
    expect(fmtNum(r.totalMbps, 1)).toBe('29');
    expect(fmtNum(r.plannedMbps, 1)).toBe('37.7');
    expect(r.effectiveBandwidthMbps).toBe(700);
    expect(r.connServers).toBe(1);
    expect(r.bwServers).toBe(1);
    expect(r.minServers).toBe(1);
    expect(r.servers).toBe(2);
    expect(r.bottleneck).toBe('balanced');
    expect(fmtInt(r.perServerConnections)).toBe('16');
    expect(fmtNum(r.perServerPeakQps, 1)).toBe('17.4');
    expect(fmtNum(r.perServerMbps, 1)).toBe('18.9');
    expect(fmtInt(r.maxQpsPerInstance)).toBe('10,000');
    expect(fmtNum(r.connUtilPct, 1)).toBe('0.8');
    expect(fmtNum(r.bwUtilPct, 1)).toBe('1.9');
    expect(fmtNum(r.dailyTotalGb, 1)).toBe('104.4');
    expect(fmtNum(r.monthlyTotalTb, 2)).toBe('3.13');
    expect(fmtNum(r.monthlyOutTb, 2)).toBe('3.07');
    expect(fmtNum(r.monthlyInTb, 2)).toBe('0.06');
  });

  test('切换预设与关键参数后结果变化', () => {
    const video = calculate(cfg(CAPACITY_PRESETS[3].patch));
    expect(video.bottleneck).toBe('bandwidth');
    expect(video.servers).toBe(3);
    expect(video.connServers).toBe(1);
    expect(video.bwServers).toBe(3);
    expect(video.idleConnections).toBe(0);

    const noHa = calculate(cfg({ highAvailability: false }));
    expect(noHa.servers).toBe(1);

    const fast = calculate(cfg({ responseTimeMs: 100 }));
    expect(fmtNum(fast.activeConcurrency, 1)).toBe('3.5');
    expect(fmtNum(fast.maxQpsPerInstance, 0)).toBe('20000');

    const smallNic = calculate(cfg({ nicBandwidthMbps: 20, targetUtilizationPct: 50 }));
    expect(smallNic.effectiveBandwidthMbps).toBe(10);
    expect(smallNic.bottleneck).toBe('bandwidth');
  });

  test('Keep-Alive 关闭与边界条件', () => {
    const off = calculate(cfg({ keepAlive: false, keepAliveTimeoutSec: 0, requestsPerConnection: 0 }));
    expect(off.idleConnections).toBe(0);
    expect(fmtInt(off.totalConnections)).toBe('7');
    expect(validateInput(cfg({ keepAlive: false, keepAliveTimeoutSec: 0, requestsPerConnection: 0 }))).toEqual([]);

    const min = calculate(cfg({ peakFactor: 1, safetyMarginPct: 0, requestBodyKb: 0, highAvailability: false }));
    expect(min.servers).toBe(1);
    expect(min.inboundMbps).toBe(0);
    expect(validateInput(cfg({ peakFactor: 1, safetyMarginPct: 0, requestBodyKb: 0 }))).toEqual([]);
  });

  test('校验错误分支', () => {
    expect(validateInput(cfg({ dailyPv: 0 })).join(' ')).toContain('日均请求量');
    expect(validateInput(cfg({ peakFactor: 0.5 })).join(' ')).toContain('峰值系数');
    expect(validateInput(cfg({ responseTimeMs: 0 })).join(' ')).toContain('响应时间');
    expect(validateInput(cfg({ responseSizeKb: 0 })).join(' ')).toContain('响应大小');
    expect(validateInput(cfg({ requestBodyKb: -1 })).join(' ')).toContain('请求体大小');
    expect(validateInput(cfg({ safetyMarginPct: 95 })).join(' ')).toContain('安全余量');
    expect(validateInput(cfg({ instanceMaxConnections: 0 })).join(' ')).toContain('单实例最大并发');
    expect(validateInput(cfg({ nicBandwidthMbps: 0 })).join(' ')).toContain('网卡带宽');
    expect(validateInput(cfg({ targetUtilizationPct: 101 })).join(' ')).toContain('目标带宽利用率');
    expect(validateInput(cfg({ cpuCores: 1.5 })).join(' ')).toContain('CPU 核数');
    expect(validateInput(cfg({ keepAliveTimeoutSec: 0 })).join(' ')).toContain('Keep-Alive 空闲超时');
    expect(validateInput(cfg({ requestsPerConnection: 0 })).join(' ')).toContain('每连接请求数');
  });

  test('格式化辅助', () => {
    expect(fmtNum(29.01, 1)).toBe('29');
    expect(fmtNum(0, 1)).toBe('0');
    expect(fmtInt(10000)).toBe('10,000');
    expect(fmtInt(24.3)).toBe('24');
  });
});

describe('ServerConcurrencyCalc 配置与风险', () => {
  test('默认 Nginx / Tomcat / 压测配置', () => {
    const r = calculate(DEFAULT_CAPACITY_INPUT);
    const nginx = buildNginxConfig(DEFAULT_CAPACITY_INPUT, r);
    expect(nginx).toContain('# 由 GeekIt 极客在线工具箱「服务器并发与带宽估算器」生成');
    expect(nginx).toContain('# 单机按 2 台分摊：规划连接约 16，峰值 QPS 约 17.4，带宽约 18.9 Mbps');
    expect(nginx).toContain('worker_rlimit_nofile 2048;');
    expect(nginx).toContain('worker_connections 1024;');
    expect(nginx).toContain('keepalive_timeout 5s;');
    expect(nginx).toContain('multi_accept on;');

    const tomcat = buildTomcatConfig(DEFAULT_CAPACITY_INPUT, r);
    expect(tomcat).toContain('server.tomcat.threads.max=200');
    expect(tomcat).toContain('server.tomcat.max-connections=10000');
    expect(tomcat).toContain('server.tomcat.accept-count=200');
    expect(tomcat).toContain('server.tomcat.connection-timeout=5s');

    const bench = buildBenchmarkCommands(DEFAULT_CAPACITY_INPUT, r);
    expect(bench).toContain('wrk -t8 -c64 -d60s --latency');
    expect(bench).toContain('ab -n 100000 -c 64 -k');
    expect(bench).toContain('ss -s');
    expect(bench).toContain('nstat -az');
    expect(bench).toContain('sar -n DEV 1 10');
    expect(bench).toContain('iftop -i eth0');

    const summary = buildResultSummary(DEFAULT_CAPACITY_INPUT, r);
    expect(summary).toContain('峰值 QPS：34.72');
    expect(summary).toContain('推荐服务器台数：2 台');
  });

  test('Nginx 参数随规模调整与关闭 Keep-Alive', () => {
    const inp = cfg({ keepAlive: false, instanceMaxConnections: 5000 });
    const r = calculate(inp);
    const nginx = buildNginxConfig(inp, r);
    expect(nginx).toContain('keepalive_timeout 0s;');
    expect(nginx).not.toContain('keepalive_timeout 5s;');
  });

  test('默认风险建议', () => {
    const r = calculate(DEFAULT_CAPACITY_INPUT);
    const risks = checkRisks(DEFAULT_CAPACITY_INPUT, r);
    expect(risks.length).toBe(2);
    expect(risks[0].text).toContain('Keep-Alive 空闲连接约 {idle}');
    expect(risks[0].vars?.idle).toBe('17');
    expect(risks[0].vars?.active).toBe('7');
    expect(risks[1].text).toContain('最少 {min} 台');
    expect(risks[1].vars?.min).toBe(1);
  });

  test('风险分支: 安全余量 / 带宽利用率 / 慢响应 / 大响应 / 高并发 / 瓶颈', () => {
    const slow = cfg({ safetyMarginPct: 10, targetUtilizationPct: 90, responseTimeMs: 1500, responseSizeKb: 2048, peakFactor: 10, keepAlive: false });
    const risks = checkRisks(slow, calculate(slow));
    const texts = risks.map((x) => x.text).join('\n');
    expect(texts).toContain('安全余量仅');
    expect(texts).toContain('目标带宽利用率');
    expect(texts).toContain('响应时间');
    expect(texts).toContain('大响应体');
    expect(texts).toContain('峰值系数');
    expect(texts).toContain('未启用 Keep-Alive');
    expect(texts).toContain('当前瓶颈为带宽');

    const noHa = cfg({ highAvailability: false });
    expect(checkRisks(noHa, calculate(noHa)).map((x) => x.text).join('\n')).toContain('未启用高可用');

    const conns = cfg({ responseTimeMs: 5000, responseSizeKb: 1, requestBodyKb: 0, instanceMaxConnections: 10, nicBandwidthMbps: 100000, highAvailability: false });
    const connRisks = checkRisks(conns, calculate(conns)).map((x) => x.text).join('\n');
    expect(connRisks).toContain('单机连接利用率');
    expect(connRisks).toContain('当前瓶颈为并发连接');
  });

  test('全部预设默认合法', () => {
    expect(CAPACITY_PRESETS.length).toBe(5);
    for (const p of CAPACITY_PRESETS) {
      expect(validateInput(cfg(p.patch))).toEqual([]);
    }
  });
});
