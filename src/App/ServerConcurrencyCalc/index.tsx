import { Alert, Button, Card, Checkbox, Col, InputNumber, Progress, Row, Space, Tabs, Tag, Typography, message } from 'antd';
import { useMemo, useState } from 'react';
import { copyTextToClipboard } from '../../lib';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import {
  CAPACITY_PRESETS, CAPACITY_RISK_LABEL, DEFAULT_CAPACITY_INPUT, buildBenchmarkCommands,
  buildNginxConfig, buildResultSummary, buildTomcatConfig, calculate, checkRisks,
  fmtInt, fmtNum, validateInput,
} from './lib';
import type { CapacityInput, RiskLevel } from './lib';

const { Text } = Typography;

const RISK_COLOR: Record<RiskLevel, string> = { high: 'red', medium: 'orange', low: 'green' };

const preStyle: React.CSSProperties = {
  margin: 0, padding: 12, background: 'rgba(127,127,127,0.08)', borderRadius: 4,
  fontSize: 12, overflowX: 'auto', whiteSpace: 'pre',
};

const Field: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <span>
    <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{label}</Text>
    {children}
  </span>
);

const Metric: React.FC<{ title: string; value: string; sub?: string }> = ({ title, value, sub }) => (
  <div style={{ padding: '10px 12px', background: 'rgba(127,127,127,0.06)', borderRadius: 6, height: '100%' }}>
    <Text type="secondary" style={{ fontSize: 12 }}>{title}</Text>
    <div style={{ fontSize: 20, fontWeight: 600, lineHeight: 1.4 }}>{value}</div>
    {sub && <Text type="secondary" style={{ fontSize: 12 }}>{sub}</Text>}
  </div>
);

const Meter: React.FC<{ title: string; value: number; desc: string }> = ({ title, value, desc }) => (
  <div style={{ marginTop: 8 }}>
    <Text>{title} {desc}</Text>
    <Progress
      percent={Math.max(0, Math.min(100, Number(value.toFixed(1))))}
      showInfo={false}
      status={value > 80 ? 'exception' : 'normal'}
    />
  </div>
);

const ServerConcurrencyCalc: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ inp, setInp ] = useState<CapacityInput>(DEFAULT_CAPACITY_INPUT);
  const [ notice, contextHolder ] = message.useMessage();

  const patch = (p: Partial<CapacityInput>) => setInp((c) => ({ ...c, ...p }));
  const errors = useMemo(() => validateInput(inp), [ inp ]);
  const result = useMemo(() => calculate(inp), [ inp ]);
  const risks = useMemo(() => checkRisks(inp, result), [ inp, result ]);
  const nginx = useMemo(() => buildNginxConfig(inp, result), [ inp, result ]);
  const tomcat = useMemo(() => buildTomcatConfig(inp, result), [ inp, result ]);
  const benchmark = useMemo(() => buildBenchmarkCommands(inp, result), [ inp, result ]);
  const summary = useMemo(() => buildResultSummary(inp, result), [ inp, result ]);

  const copy = (text: string) => {
    copyTextToClipboard(text);
    notice.success(t('已复制'));
  };

  const bottleneckText = result.bottleneck === 'balanced'
    ? t('并发与带宽均衡')
    : result.bottleneck === 'connections' ? t('并发连接/响应时间') : t('带宽');

  const onNumber = (key: keyof CapacityInput) => (v: number | null) => patch({ [key]: Number(v ?? 0) } as Partial<CapacityInput>);

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      {contextHolder}
      <Alert
        type="info"
        showIcon
        message={t('服务器并发与带宽估算器')}
        description={t('按日均 PV、峰值系数、响应时间与响应大小估算 QPS、并发连接与带宽，给出服务器台数及 Nginx/Tomcat 配置建议')}
      />

      <Card size="small" title={t('场景预设')}>
        <Space wrap size={[ 8, 8 ]}>
          {CAPACITY_PRESETS.map((p) => (
            <Button key={p.key} title={t(p.desc)} onClick={() => setInp({ ...DEFAULT_CAPACITY_INPUT, ...p.patch })}>
              {t(p.label)}
            </Button>
          ))}
        </Space>
      </Card>

      <Card size="small" title={t('流量与请求模型')}>
        <Space wrap size={[ 16, 12 ]}>
          <Field label={t('日均请求量（PV/天）')}>
            <InputNumber value={inp.dailyPv} min={0} style={{ width: 180 }} onChange={onNumber('dailyPv')} />
          </Field>
          <Field label={t('峰值系数（峰值 QPS ÷ 平均 QPS）')}>
            <InputNumber value={inp.peakFactor} min={0} step={0.5} style={{ width: 180 }} onChange={onNumber('peakFactor')} />
          </Field>
          <Field label={t('单请求平均响应时间（ms）')}>
            <InputNumber value={inp.responseTimeMs} min={0} style={{ width: 180 }} onChange={onNumber('responseTimeMs')} />
          </Field>
          <Field label={t('单请求响应大小（KB）')}>
            <InputNumber value={inp.responseSizeKb} min={0} style={{ width: 180 }} onChange={onNumber('responseSizeKb')} />
          </Field>
          <Field label={t('单请求请求体大小（KB）')}>
            <InputNumber value={inp.requestBodyKb} min={0} style={{ width: 180 }} onChange={onNumber('requestBodyKb')} />
          </Field>
        </Space>
        <div style={{ marginTop: 12 }}>
          <Checkbox checked={inp.keepAlive} onChange={(e) => patch({ keepAlive: e.target.checked })}>
            {t('启用 Keep-Alive 并计入空闲连接')}
          </Checkbox>
        </div>
        <Space wrap size={[ 16, 12 ]} style={{ marginTop: 12 }}>
          <Field label={t('Keep-Alive 空闲超时（秒）')}>
            <InputNumber value={inp.keepAliveTimeoutSec} min={0} disabled={!inp.keepAlive} style={{ width: 180 }} onChange={onNumber('keepAliveTimeoutSec')} />
          </Field>
          <Field label={t('平均每连接请求数')}>
            <InputNumber value={inp.requestsPerConnection} min={0} disabled={!inp.keepAlive} style={{ width: 180 }} onChange={onNumber('requestsPerConnection')} />
          </Field>
        </Space>
        <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 10 }}>
          {t('平均 QPS = 日均 PV ÷ 86400，峰值 QPS = 平均 QPS × 峰值系数；活跃请求并发采用 Little\'s Law：峰值 QPS × 平均响应时间（秒）。开启 Keep-Alive 时，空闲连接约等于（峰值 QPS ÷ 每连接请求数）× 空闲超时。')}
        </Text>
      </Card>

      <Card size="small" title={t('单机容量与冗余规划')}>
        <Space wrap size={[ 16, 12 ]}>
          <Field label={t('安全余量（%）')}>
            <InputNumber value={inp.safetyMarginPct} min={0} max={90} style={{ width: 180 }} onChange={onNumber('safetyMarginPct')} />
          </Field>
          <Field label={t('单实例最大并发连接数')}>
            <InputNumber value={inp.instanceMaxConnections} min={0} style={{ width: 180 }} onChange={onNumber('instanceMaxConnections')} />
          </Field>
          <Field label={t('单机网卡带宽（Mbps）')}>
            <InputNumber value={inp.nicBandwidthMbps} min={0} style={{ width: 180 }} onChange={onNumber('nicBandwidthMbps')} />
          </Field>
          <Field label={t('目标带宽利用率（%）')}>
            <InputNumber value={inp.targetUtilizationPct} min={0} max={100} style={{ width: 180 }} onChange={onNumber('targetUtilizationPct')} />
          </Field>
          <Field label={t('单机 CPU 核数（Nginx worker 估算）')}>
            <InputNumber value={inp.cpuCores} min={1} precision={0} style={{ width: 180 }} onChange={onNumber('cpuCores')} />
          </Field>
        </Space>
        <div style={{ marginTop: 12 }}>
          <Checkbox checked={inp.highAvailability} onChange={(e) => patch({ highAvailability: e.target.checked })}>
            {t('高可用要求至少 2 台（推荐生产开启）')}
          </Checkbox>
        </div>
        <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 10 }}>
          {t('服务器台数同时按连接并发与带宽两条线计算并取较大值，再叠加安全余量：单机有效带宽 = 网卡带宽 × 目标利用率；单实例可承载 QPS ≈ 单实例并发连接数 ÷ 平均响应时间。')}
        </Text>
      </Card>

      {errors.length > 0 && (
        <Alert
          type="error"
          showIcon
          message={t('参数有误')}
          description={<ul style={{ margin: 0, paddingLeft: 18 }}>{errors.map((e) => <li key={e}>{t(e)}</li>)}</ul>}
        />
      )}

      {errors.length === 0 && (
        <>
          <Card
            size="small"
            title={t('估算结果')}
            extra={<Button type="primary" size="small" onClick={() => copy(summary)}>{t('复制估算结果')}</Button>}
          >
            <Row gutter={[ 12, 12 ]}>
              <Col xs={24} sm={12} md={8} lg={6}>
                <Metric
                  title={t('峰值 QPS')}
                  value={fmtNum(result.peakQps, 1)}
                  sub={tt('平均 {n} QPS', { n: fmtNum(result.avgQps, 1) })}
                />
              </Col>
              <Col xs={24} sm={12} md={8} lg={6}>
                <Metric
                  title={t('活跃请求并发')}
                  value={fmtNum(result.activeConcurrency, 1)}
                  sub={tt('响应时间 {n} ms', { n: fmtNum(inp.responseTimeMs, 0) })}
                />
              </Col>
              <Col xs={24} sm={12} md={8} lg={6}>
                <Metric
                  title={t('峰值总连接数')}
                  value={fmtInt(result.totalConnections)}
                  sub={tt('空闲 Keep-Alive {n}', { n: fmtInt(result.idleConnections) })}
                />
              </Col>
              <Col xs={24} sm={12} md={8} lg={6}>
                <Metric
                  title={t('峰值带宽（双向）')}
                  value={`${fmtNum(result.totalMbps, 1)} Mbps`}
                  sub={tt('出 {out} / 入 {in}', { out: fmtNum(result.outboundMbps, 1), in: fmtNum(result.inboundMbps, 1) })}
                />
              </Col>
              <Col xs={24} sm={12} md={8} lg={6}>
                <Metric
                  title={t('推荐服务器台数')}
                  value={`${result.servers} ${t('台')}`}
                  sub={tt('计算最少 {n} 台 · 瓶颈：{b}', { n: result.minServers, b: bottleneckText })}
                />
              </Col>
              <Col xs={24} sm={12} md={8} lg={6}>
                <Metric
                  title={t('单机分摊连接 / 带宽')}
                  value={`${fmtInt(result.perServerConnections)} / ${fmtNum(result.perServerMbps, 1)} Mbps`}
                  sub={tt('峰值 QPS 约 {n}', { n: fmtNum(result.perServerPeakQps, 1) })}
                />
              </Col>
              <Col xs={24} sm={12} md={8} lg={6}>
                <Metric
                  title={t('单机可承载 QPS')}
                  value={fmtInt(result.maxQpsPerInstance)}
                  sub={tt('单实例 {c} 并发 ÷ {ms}ms', { c: fmtInt(inp.instanceMaxConnections), ms: fmtNum(inp.responseTimeMs, 0) })}
                />
              </Col>
              <Col xs={24} sm={12} md={8} lg={6}>
                <Metric
                  title={t('月流量估算')}
                  value={`${fmtNum(result.monthlyTotalTb, 2)} TB`}
                  sub={tt('出 {out} / 入 {in} TB', { out: fmtNum(result.monthlyOutTb, 2), in: fmtNum(result.monthlyInTb, 2) })}
                />
              </Col>
            </Row>

            <div style={{ marginTop: 14 }}>
              <Text strong>{t('单机利用率（含安全余量分摊）')}</Text>
              <Meter
                title={t('连接利用率')}
                value={result.connUtilPct}
                desc={`${fmtInt(result.perServerConnections)} / ${fmtInt(inp.instanceMaxConnections)}（${fmtNum(result.connUtilPct, 1)}%）`}
              />
              <Meter
                title={t('带宽利用率')}
                value={result.bwUtilPct}
                desc={`${fmtNum(result.perServerMbps, 1)} / ${fmtInt(inp.nicBandwidthMbps)} Mbps（${fmtNum(result.bwUtilPct, 1)}%，${tt('目标 ≤ {n}%', { n: fmtNum(inp.targetUtilizationPct, 0) })}）`}
              />
            </div>

            <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 10 }}>
              {tt('日流量约 {gb} GB（双向）；含 {margin}% 冗余后规划连接 {conn}，规划带宽 {bw} Mbps。', {
                gb: fmtNum(result.dailyTotalGb, 1), margin: fmtNum(inp.safetyMarginPct, 0),
                conn: fmtNum(result.plannedConnections, 0), bw: fmtNum(result.plannedMbps, 1),
              })}
            </Text>
          </Card>

          <Card size="small" title={t('计算过程摘要')}>
            <Space direction="vertical" size={6} style={{ width: '100%' }}>
              <div>
                <Text type="secondary">{t('平均 QPS / 峰值 QPS')}：</Text>
                <Text strong>{fmtNum(result.avgQps, 2)} / {fmtNum(result.peakQps, 2)}</Text>
              </div>
              <div>
                <Text type="secondary">{t('活跃并发 = 峰值 QPS × 响应时间')}：</Text>
                <Text strong>{fmtNum(result.peakQps, 2)} × {fmtNum(inp.responseTimeMs / 1000, 2)} s = {fmtNum(result.activeConcurrency, 2)}</Text>
              </div>
              <div>
                <Text type="secondary">{t('并发线需要 / 带宽线需要')}：</Text>
                <Text strong>{tt('{a} 台 / {b} 台', { a: result.connServers, b: result.bwServers })}</Text>
              </div>
              <div>
                <Text type="secondary">{t('单机有效带宽（网卡 × 目标利用率）')}：</Text>
                <Text strong>{fmtNum(result.effectiveBandwidthMbps, 1)} Mbps</Text>
              </div>
              <div>
                <Text type="secondary">{t('高可用至少 2 台')}：</Text>
                <Text strong>{inp.highAvailability ? t('是') : t('否')}</Text>
              </div>
            </Space>
          </Card>

          <Card size="small" title={t('风险与优化建议')}>
            <Space direction="vertical" size={6} style={{ width: '100%' }}>
              {risks.length === 0 ? (
                <Text type="secondary">{t('未发现明显风险。仍建议结合线上监控与压测结果持续校准容量规划。')}</Text>
              ) : (
                risks.map((x, i) => (
                  <div key={`${x.level}-${i}`}>
                    <Tag color={RISK_COLOR[x.level]}>{t(CAPACITY_RISK_LABEL[x.level])}</Tag>
                    <Text>{tt(x.text, x.vars)}</Text>
                  </div>
                ))
              )}
            </Space>
          </Card>

          <Card size="small" title={t('配置建议与压测命令')}>
            <Tabs
              items={[
                {
                  key: 'nginx',
                  label: t('Nginx 建议'),
                  children: (
                    <Space direction="vertical" size={8} style={{ width: '100%' }}>
                      <Button size="small" onClick={() => copy(nginx)}>{t('复制')}</Button>
                      <pre style={preStyle}>{nginx}</pre>
                    </Space>
                  ),
                },
                {
                  key: 'tomcat',
                  label: t('Tomcat / Java 建议'),
                  children: (
                    <Space direction="vertical" size={8} style={{ width: '100%' }}>
                      <Button size="small" onClick={() => copy(tomcat)}>{t('复制')}</Button>
                      <pre style={preStyle}>{tomcat}</pre>
                    </Space>
                  ),
                },
                {
                  key: 'benchmark',
                  label: t('压测与观测命令'),
                  children: (
                    <Space direction="vertical" size={8} style={{ width: '100%' }}>
                      <Button size="small" onClick={() => copy(benchmark)}>{t('复制')}</Button>
                      <pre style={preStyle}>{benchmark}</pre>
                    </Space>
                  ),
                },
              ]}
            />
            <Alert
              type="warning"
              showIcon
              style={{ marginTop: 12 }}
              message={t('配置建议与压测连接数基于当前估算，实际容量请以压测结果与线上监控（QPS、P99 延迟、连接数、带宽、CPU/内存）持续校准；变更 Nginx/Tomcat 配置后逐步放量并观察错误率与尾延迟。')}
            />
          </Card>
        </>
      )}

      <Card size="small" title={t('估算说明')}>
        <ul style={{ margin: 0, paddingLeft: 18 }}>
          <li>{t('平均 QPS = 日均 PV ÷ 86400；峰值 QPS = 平均 QPS × 峰值系数（峰值系数需结合业务曲线，如活动/秒杀可能达到 5–10 倍以上）。')}</li>
          <li>{t('活跃请求并发按 Little\'s Law 估算：并发 = 峰值 QPS × 平均响应时间（秒）；响应时间应按服务端处理与响应耗时取值，慢接口会显著放大并发与线程需求。')}</li>
          <li>{t('峰值总连接数 = 活跃请求并发 + Keep-Alive 空闲连接；空闲连接约等于（峰值 QPS ÷ 每连接请求数）× Keep-Alive 空闲超时，短连接可关闭 Keep-Alive 或把超时设为 0。')}</li>
          <li>{t('带宽按双向合计估算：峰值 QPS ×（响应大小 + 请求体大小）× 1024 × 8 ÷ 10⁶ Mbps；月流量按 30 天估算（1 TB = 10¹² 字节、1 GB = 10⁹ 字节）。')}</li>
          <li>{t('服务器台数分别按连接并发（规划连接 ÷ 单实例最大并发）与带宽（规划带宽 ÷（网卡带宽 × 目标利用率））计算并取较大值，再叠加安全余量与高可用下限；真实瓶颈还可能来自 CPU、数据库连接池、下游依赖与 GC。')}</li>
          <li>{t('单机可承载 QPS = 单实例最大并发连接数 ÷ 平均响应时间（秒），该值忽略 CPU/下游限制，仅作理论上限参考；Tomcat 的线程数与 Nginx 的 worker_connections 需结合压测验证。')}</li>
          <li>{t('Nginx 建议按反向代理每客户端连接约占 2 个连接槽估算，worker_rlimit_nofile 还需与 systemd LimitNOFILE、ulimit -n、fs.file-max 配合；纯静态场景可适当调低。')}</li>
          <li>{t('上云时出向流量通常单独计费，请重点关注月出向流量估算；启用压缩、HTTP/2、CDN、对象存储与图片处理可显著降低带宽与连接开销。')}</li>
        </ul>
      </Card>
    </Space>
  );
};

export default ServerConcurrencyCalc;
