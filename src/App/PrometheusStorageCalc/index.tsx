import { Alert, Button, Card, Col, Input, Progress, Row, Space, Tabs, Tag, Typography, message } from 'antd';
import { useMemo, useState } from 'react';
import { copyTextToClipboard } from '../../lib';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import {
  DEFAULT_PROM_STORAGE_INPUT, PROM_RISK_LABEL, PROM_STORAGE_PRESETS,
  buildPromAlertRules, buildPromAnalysisCommands, buildPromStartupArgs, buildPromSummary,
  calculatePromStorage, checkPromStorageRisks, fmtDailySize, fmtNumber, fmtPercent,
  fmtSampleRate, overallPromRisk, validatePromStorage,
} from './lib';
import type { PromRiskLevel, PromStorageInput } from './lib';

const { Text } = Typography;

const RISK_COLOR: Record<PromRiskLevel, string> = { high: 'red', medium: 'orange', low: 'green' };

const preStyle: React.CSSProperties = {
  margin: 0,
  padding: 12,
  background: 'rgba(127,127,127,0.08)',
  borderRadius: 4,
  fontSize: 12,
  overflowX: 'auto',
};

const PrometheusStorageCalc: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ inp, setInp ] = useState<PromStorageInput>(DEFAULT_PROM_STORAGE_INPUT);
  const [ tab, setTab ] = useState('args');
  const [ notice, contextHolder ] = message.useMessage();

  const patch = (p: Partial<PromStorageInput>) => setInp((c) => ({ ...c, ...p }));
  const num = (raw: string) => (raw.trim() === '' ? 0 : Number(raw));

  const errors = useMemo(() => validatePromStorage(inp), [ inp ]);
  const result = useMemo(() => calculatePromStorage(inp), [ inp ]);
  const risks = useMemo(() => checkPromStorageRisks(inp, result), [ inp, result ]);
  const level = overallPromRisk(risks);
  const args = useMemo(() => buildPromStartupArgs(inp, result), [ inp, result ]);
  const alerts = useMemo(() => buildPromAlertRules(inp, result), [ inp, result ]);
  const analysis = useMemo(() => buildPromAnalysisCommands(inp, result), [ inp, result ]);
  const summary = useMemo(() => buildPromSummary(inp, result), [ inp, result ]);

  const activeConfig = tab === 'args' ? args : tab === 'alerts' ? alerts : analysis;

  const copy = (text: string) => {
    copyTextToClipboard(text);
    notice.success(t('已复制'));
  };

  const numField = (
    label: string,
    key: keyof Pick<PromStorageInput, 'series' | 'scrapeInterval' | 'bytesPerSample' | 'retentionDays' | 'diskMargin' | 'diskCapacityGb' | 'instances'>,
    step = 1,
    width = 180,
  ) => (
    <span>
      <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t(label)}</Text>
      <Input
        type="number"
        step={step}
        value={String(inp[key])}
        style={{ width }}
        onChange={(e) => patch({ [key]: num(e.target.value) } as Partial<PromStorageInput>)}
      />
    </span>
  );

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      {contextHolder}
      <Alert
        type="info"
        showIcon
        message={t('Prometheus 存储容量估算器')}
        description={t('按活跃序列数、采集间隔与保留天数估算 TSDB 磁盘需求、写入速率，生成启动参数、告警规则与分析命令')}
      />

      <Card size="small" title={t('场景预设')}>
        <Space wrap size={[ 8, 8 ]}>
          {PROM_STORAGE_PRESETS.map((p) => (
            <Button
              key={p.key}
              style={{ height: 'auto', padding: '6px 12px', textAlign: 'left' }}
              onClick={() => setInp({ ...DEFAULT_PROM_STORAGE_INPUT, ...p.patch })}
            >
              <div>{t(p.label)}</div>
              <div><Text type="secondary" style={{ fontSize: 11 }}>{t(p.desc)}</Text></div>
            </Button>
          ))}
        </Space>
      </Card>

      <Card size="small" title={t('采集规模与保留策略')}>
        <Space wrap size={[ 16, 12 ]}>
          {numField('活跃时间序列数（active series）', 'series', 1000, 180)}
          {numField('采集间隔（秒）', 'scrapeInterval', 1, 140)}
          {numField('每样本占用字节（压缩后，常见 1–2）', 'bytesPerSample', 0.1, 200)}
          {numField('保留天数（天）', 'retentionDays', 1, 140)}
          {numField('磁盘安全余量（%）', 'diskMargin', 1, 160)}
          <span>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('TSDB 数据目录（--storage.tsdb.path）')}</Text>
            <Input
              value={inp.tsdbPath}
              spellCheck={false}
              style={{ width: 240, fontFamily: 'monospace' }}
              placeholder="/var/lib/prometheus"
              onChange={(e) => patch({ tsdbPath: e.target.value })}
            />
          </span>
        </Space>
        <div style={{ marginTop: 10 }}>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('活跃时间序列数可在 Prometheus 中查询')} <Text code>prometheus_tsdb_head_series</Text>
            {t('；每秒样本数 = 活跃序列数 ÷ 采集间隔，磁盘需求 = 日增数据量 × 保留天数 × (1 + 磁盘余量)。')}
          </Text>
        </div>
      </Card>

      <Card size="small" title={t('磁盘与部署规模')}>
        <Space wrap size={[ 16, 12 ]}>
          {numField('单节点可用磁盘容量（GB）', 'diskCapacityGb', 10, 200)}
          {numField('Prometheus 实例数（HA 双副本填 2）', 'instances', 1, 220)}
        </Space>
        <div style={{ marginTop: 10 }}>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('容量按')} <Text code>1 GB = 10^9 字节</Text>
            {t('估算；磁盘余量用于覆盖 WAL、Head block、2h block 压缩合并与快照等临时空间峰值。')}
          </Text>
          <br />
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('Prometheus HA 是双实例各自采集与存储完整数据（不是分片），总存储约为单实例的实例数倍。')}
          </Text>
        </div>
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
            <Row gutter={[ 16, 12 ]}>
              <Col xs={24} sm={12} md={8}>
                <Text type="secondary">{t('每秒样本数')}</Text>
                <div style={{ fontSize: 20, fontWeight: 600 }}>{fmtSampleRate(result.samplesPerSec)} samples/s</div>
              </Col>
              <Col xs={24} sm={12} md={8}>
                <Text type="secondary">{t('日增数据量')}</Text>
                <div style={{ fontSize: 20, fontWeight: 600 }}>{tt('{size} / 天', { size: fmtDailySize(result.dailyGb) })}</div>
              </Col>
              <Col xs={24} sm={12} md={8}>
                <Text type="secondary">{t('保留期单实例数据')}</Text>
                <div style={{ fontSize: 20, fontWeight: 600 }}>{result.retentionGb.toFixed(2)} GB</div>
              </Col>
              <Col xs={24} sm={12} md={8}>
                <Text type="secondary">{t('单实例建议磁盘')}</Text>
                <div style={{ fontSize: 20, fontWeight: 600 }}>{result.suggestedDiskGb.toFixed(1)} GB</div>
              </Col>
              <Col xs={24} sm={12} md={16}>
                <Text type="secondary">{t('单节点磁盘占用')}</Text>
                <div style={{ fontSize: 20, fontWeight: 600 }}>
                  {result.suggestedDiskGb.toFixed(1)} GB / {inp.diskCapacityGb} GB
                  <Text type="secondary" style={{ fontSize: 14, marginLeft: 8 }}>{fmtPercent(result.diskUsagePct)} %</Text>
                </div>
                <Progress percent={Math.min(100, Number(result.diskUsagePct.toFixed(1)))} showInfo={false} size="small" />
              </Col>
            </Row>

            <div style={{ marginTop: 10 }}>
              <Text>
                {tt('按当前磁盘容量约可支撑 {days} 天（目标保留 {retention} 天，含 {margin}% 余量）；推荐 --storage.tsdb.retention.size={size}GB。', {
                  days: result.supportDays.toFixed(1),
                  retention: inp.retentionDays,
                  margin: inp.diskMargin,
                  size: result.recommendedRetentionSizeGb,
                })}
              </Text>
            </div>

            <div style={{ marginTop: 16 }}>
              <Text strong>{t('其他指标')}</Text>
              <Row gutter={[ 16, 8 ]} style={{ marginTop: 8 }}>
                <Col xs={24} sm={12} md={8}>
                  <Text type="secondary">{t('每日样本数')}: </Text>
                  <Text strong>{fmtNumber(result.dailySamples)}</Text>
                </Col>
                <Col xs={24} sm={12} md={8}>
                  <Text type="secondary">{t('写入速率（压缩后）')}: </Text>
                  <Text strong>{result.writeRateMBps.toFixed(2)} MB/s</Text>
                </Col>
                <Col xs={24} sm={12} md={8}>
                  <Text type="secondary">{t('月增 / 年增数据量')}: </Text>
                  <Text strong>{result.monthlyGb.toFixed(2)} GB / {result.yearlyGb.toFixed(2)} GB</Text>
                </Col>
                <Col xs={24} sm={12} md={8}>
                  <Text type="secondary">{tt('全部 {n} 个实例总磁盘需求', { n: inp.instances })}: </Text>
                  <Text strong>{result.totalDiskGb.toFixed(1)} GB</Text>
                </Col>
                <Col xs={24} sm={12} md={8}>
                  <Text type="secondary">{t('Head 内存粗估（3 KB/序列）')}: </Text>
                  <Text strong>{result.headMemoryMb.toFixed(1)} MB</Text>
                </Col>
              </Row>
            </div>
          </Card>

          <Card size="small" title={t('风险与建议')}>
            <Space direction="vertical" size={8} style={{ width: '100%' }}>
              <div>
                <Text strong>{t('风险等级')}：</Text>
                <Tag color={RISK_COLOR[level]}>{t(PROM_RISK_LABEL[level])}</Tag>
              </div>
              {risks.map((x, i) => (
                <div key={`${x.level}-${i}`}>
                  <Tag color={RISK_COLOR[x.level]}>{t(PROM_RISK_LABEL[x.level])}</Tag>
                  <Text>{tt(x.text, x.vars)}</Text>
                </div>
              ))}
            </Space>
          </Card>

          <Card
            size="small"
            title={t('配置与排查命令')}
            extra={<Button size="small" onClick={() => copy(activeConfig)}>{t('复制')}</Button>}
          >
            <Tabs
              activeKey={tab}
              onChange={setTab}
              items={[
                { key: 'args', label: t('启动参数'), children: <pre style={preStyle}>{args}</pre> },
                { key: 'alerts', label: t('告警规则'), children: <pre style={preStyle}>{alerts}</pre> },
                { key: 'analysis', label: t('分析命令'), children: <pre style={preStyle}>{analysis}</pre> },
              ]}
            />
          </Card>
        </>
      )}

      <Card size="small" title={t('估算说明')}>
        <ul style={{ margin: 0, paddingLeft: 18 }}>
          <li>{t('核心公式：每秒样本数 = 活跃时间序列数 ÷ 采集间隔（秒）；日增数据量 = 每秒样本数 × 86400 × 每样本字节数；保留期存储 = 日增数据量 × 保留天数 × (1 + 磁盘余量)。')}</li>
          <li>{t('Prometheus 对样本做差值时间戳与 XOR 浮点压缩，官方经验值约为 1–2 字节/样本；默认取 1.5 字节，实际值受指标值变化幅度、是否启用 native histogram、exemplars 与乱序写入影响，建议用 promtool tsdb analyze 与真实磁盘占用校准。')}</li>
          <li>{t('磁盘余量用于覆盖 WAL、Head block、2h block 与后续压缩合并、快照等临时空间峰值，生产环境建议保留 20%–30%。')}</li>
          <li>{t('Prometheus 的 --storage.tsdb.retention.time 与 --storage.tsdb.retention.size 同时生效，任一条件先达到即清理旧 block；retention.size 建议设置为磁盘容量的 85% 左右，避免 compaction 期间写满磁盘。')}</li>
          <li>{t('这里只估算本地 TSDB 磁盘；如使用 remote_write、Thanos / Mimir / VictoriaMetrics 做长期存储，需另行估算对象存储或远端集群容量。')}</li>
          <li>{t('Prometheus 单实例没有高可用，生产通常部署双实例采集相同目标；两个实例各存一份完整数据，因此总磁盘约为单实例的 2 倍。')}</li>
        </ul>
      </Card>
    </Space>
  );
};

export default PrometheusStorageCalc;
