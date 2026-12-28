import { Alert, Button, Card, Descriptions, InputNumber, Space, Table, Tag, Typography, message } from 'antd';
import { useMemo, useState } from 'react';
import { copyTextToClipboard } from '../../lib';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import {
  DEFAULT_LOG_CAPACITY_INPUT, LOG_CAPACITY_PRESETS, LOG_RISK_LABEL,
  buildEsIlm, buildLogrotate, buildLokiConfig, calcLogCapacity, checkLogRisks,
  formatGb, formatRate, overallLogRisk, validateLogCapacity,
} from './lib';
import type { LogCapacityInput, RiskLevel } from './lib';

const { Text } = Typography;

const RISK_COLOR: Record<RiskLevel, string> = { high: 'red', medium: 'orange', low: 'green' };

const trim = (n: number, digits = 2): string => {
  if (!Number.isFinite(n)) return '—';
  const s = n.toFixed(digits);
  return s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s;
};

const LogCapacityCalc: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ inp, setInp ] = useState<LogCapacityInput>(DEFAULT_LOG_CAPACITY_INPUT);
  const [ notice, contextHolder ] = message.useMessage();

  const patch = (p: Partial<LogCapacityInput>) => setInp((c) => ({ ...c, ...p }));
  const errors = useMemo(() => validateLogCapacity(inp), [ inp ]);
  const r = useMemo(() => calcLogCapacity(inp), [ inp ]);
  const risks = useMemo(() => checkLogRisks(inp, r), [ inp, r ]);
  const level = overallLogRisk(risks);
  const ilm = useMemo(() => buildEsIlm(inp), [ inp ]);
  const logrotate = useMemo(() => buildLogrotate(inp, r.rotateFiles), [ inp, r.rotateFiles ]);
  const loki = useMemo(() => buildLokiConfig(inp, inp.replicas), [ inp ]);

  const copy = (text: string) => {
    copyTextToClipboard(text);
    notice.success(t('已复制'));
  };

  const num = (label: string, value: number, onChange: (v: number) => void, min = 0, max = 1e9, step = 1, unit?: string) => (
    <span>
      <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t(label)}</Text>
      <InputNumber min={min} max={max} step={step} value={value} onChange={(v) => onChange(typeof v === 'number' ? v : 0)} style={{ width: 180 }} addonAfter={unit ? t(unit) : undefined} />
    </span>
  );

  const referenceRows = useMemo(() => [
    { key: 'comp', item: '压缩比参考', advice: '纯文本 4–6 : 1；JSON 3–5 : 1；已压缩 / 二进制 1–1.5 : 1', note: '请以实际日志样本实测为准；已压缩或加密过的日志几乎不可再压缩' },
    { key: 'rep', item: '存储副本数', advice: 'ES 生产至少 1 副本（共 2 份）；Loki 建议 2–3 份', note: '副本数直接决定存储需求，单副本环境故障会丢失日志' },
    { key: 'overhead', item: '索引与元数据开销', advice: '5%–15%（默认 10%）', note: '包含倒排索引、doc_values、段合并临时空间与元数据' },
    { key: 'watermark', item: '磁盘水位上限', advice: '80%–85%', note: 'ES 默认 high watermark 90%，超过后分片不再分配；磁盘满会导致写入失败或索引只读' },
    { key: 'shard', item: 'ES 单分片目标大小', advice: '20–50 GB（常用 30 GB）', note: '按天索引单分片过小会浪费资源，建议用 ILM rollover 按大小滚动' },
    { key: 'buffer', item: '容量缓冲', advice: '额外预留 20%', note: '用于应对日志突增、段合并临时空间与快照 / 副本恢复' },
    { key: 'archive', item: '冷数据归档', advice: '超过 30–90 天转对象存储', note: '归档到对象存储或低频存储，降低热节点磁盘与副本成本' },
    { key: 'logrotate', item: '本机 logrotate', advice: '按天或按大小（100 MB–1 GB）轮转，保留 7–30 份', note: 'copytruncate 适用于不重开日志文件的进程；若应用支持信号重开，优先用 create + postrotate' },
  ], []);

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      {contextHolder}
      <Alert
        type="info"
        showIcon
        message={t('日志容量与保留估算器')}
        description={t('按日志量、压缩比、副本与保留天数，估算存储需求、节点与 ES 分片，生成 ILM / logrotate / Loki 建议')}
      />

      <Card size="small" title={t('场景预设')}>
        <Space wrap size={[ 8, 8 ]}>
          {LOG_CAPACITY_PRESETS.map((p) => (
            <Button key={p.key} onClick={() => setInp({ ...DEFAULT_LOG_CAPACITY_INPUT, ...p.patch })} title={t(p.desc)}>
              {t(p.label)}
            </Button>
          ))}
        </Space>
      </Card>

      <Card size="small" title={t('日志产生与存储')}>
        <Space wrap size={[ 16, 12 ]}>
          {num('单机日均日志量（GB/天）', inp.singleHostDailyGb, (v) => patch({ singleHostDailyGb: v }), 0, 1e6, 0.5, 'GB')}
          {num('主机数量（台）', inp.hosts, (v) => patch({ hosts: v }), 1, 1e6, 1, '台')}
          {num('压缩比（原始 : 压缩后）', inp.compressionRatio, (v) => patch({ compressionRatio: v }), 1, 100, 0.5, ': 1')}
          {num('存储副本数（含主副本）', inp.replicas, (v) => patch({ replicas: v }), 1, 10, 1, '份')}
          {num('索引与元数据开销（%）', inp.overheadPct, (v) => patch({ overheadPct: v }), 0, 200, 1, '%')}
          {num('日志保留天数（天）', inp.retentionDays, (v) => patch({ retentionDays: v }), 1, 3650, 1, '天')}
        </Space>
        <div style={{ marginTop: 8 }}>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('存储需求 = 原始日志量 ÷ 压缩比 × 副本数 × (1 + 索引/元数据开销)，压缩比与开销请以实际日志类型实测为准')}
          </Text>
        </div>
      </Card>

      <Card size="small" title={t('容量与分片规划')}>
        <Space wrap size={[ 16, 12 ]}>
          {num('单节点磁盘容量（TB）', inp.nodeDiskTb, (v) => patch({ nodeDiskTb: v }), 0, 1000, 0.5, 'TB')}
          {num('单节点磁盘数（块）', inp.nodeDiskCount, (v) => patch({ nodeDiskCount: v }), 1, 100, 1, '块')}
          {num('水位上限（%）', inp.watermarkPct, (v) => patch({ watermarkPct: v }), 1, 100, 1, '%')}
          {num('ES 单分片目标大小（GB）', inp.shardTargetGb, (v) => patch({ shardTargetGb: v }), 1, 500, 1, 'GB')}
        </Space>
      </Card>

      <Card size="small" title={t('本机 logrotate 规划')}>
        <Space wrap size={[ 16, 12 ]}>
          {num('本机保留天数（天）', inp.localRetentionDays, (v) => patch({ localRetentionDays: v }), 1, 365, 1, '天')}
          {num('单文件轮转阈值（MB）', inp.rotateSizeMb, (v) => patch({ rotateSizeMb: v }), 1, 100000, 10, 'MB')}
        </Space>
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
          <Card size="small" title={t('保留与存储结果')}>
            <Text type="secondary">{tt('保留 {d} 天日志的压缩后存储需求', { d: inp.retentionDays })}</Text>
            <div style={{ fontSize: 30, fontWeight: 700 }}>{formatGb(r.storageGb)}</div>
            <Text type="secondary" style={{ fontSize: 12 }}>
              {tt('原始日志总量 {raw} · 综合缩减比约 {ratio} :1（含 {rep} 份副本与 {oh}% 开销）', {
                raw: formatGb(r.totalRawGb), ratio: trim(r.effectiveRatio, 1), rep: inp.replicas, oh: trim(inp.overheadPct, 1),
              })}
            </Text>
          </Card>

          <Card size="small" title={t('复制结果')}>
            <Descriptions
              size="small"
              column={2}
              bordered
              items={[
                { key: 'dr', label: t('日均原始日志量'), children: `${formatGb(r.dailyRawGb)} / 天` },
                { key: 'ds', label: t('日均压缩后存储'), children: `${formatGb(r.dailyTotalGb)} / 天` },
                { key: 'wr', label: t('平均写入速率（原始）'), children: formatRate(r.avgWriteMbps) },
                { key: 'mo', label: t('月增存储'), children: formatGb(r.monthlyGb) },
                { key: 'mn', label: t('建议数据节点数'), children: tt('{v} 个', { v: r.minNodes }) },
                { key: 'sd', label: t('ES 每日主分片'), children: tt('{v} 个', { v: r.shardsPerDay }) },
                { key: 'sp', label: t('保留期主分片总数'), children: tt('{v} 个', { v: r.primaryShardsTotal }) },
                { key: 'sr', label: t('单节点分片数（含副本）'), children: tt('{v} 个', { v: r.totalShardsWithReplicas }) },
              ]}
            />
          </Card>

          <Card size="small" title={t('集群容量规划')}>
            <Text>
              {tt('单节点裸容量 {bare} TB（水位上限 {w}% → 有效 {eff} TB）， 至少需要 {min} 个数据节点；集群总裸容量 {cb} TB，有效容量 {ce} TB，预计占用 {u}%。', {
                bare: trim(r.nodeBareTb, 2), w: trim(inp.watermarkPct, 1), eff: trim(r.nodeEffectiveTb, 2),
                min: r.minNodes, cb: trim(r.clusterBareTb, 2), ce: trim(r.clusterEffectiveTb, 2),
                u: trim(r.clusterUsagePct, 1),
              })}
            </Text>
          </Card>

          <Card size="small" title={t('ES / Loki 容量建议')}>
            <Text>
              {tt('ES 按天索引每日 {sd} 个主分片，平均分片约 {avg} GB（目标 {target} GB），副本 {rep} 份，保留期总分片约 {total} 个。 Loki 按 {rep} 份副本估算，retention_period 设为 {hours}h，索引通常小于日志块的 1%。', {
                sd: r.shardsPerDay, avg: trim(r.avgShardGb, 2), target: trim(inp.shardTargetGb, 1),
                rep: inp.replicas, total: r.totalShardsWithReplicas, hours: inp.retentionDays * 24,
              })}
            </Text>
          </Card>

          <Card size="small" title={t('本机 logrotate 评估')}>
            <Text>
              {tt('单机 {per} GB/天，单文件阈值 {size} MB，约每天轮转 {times} 次；保留 {days} 天需 rotate {files} 份。 单机当前日志 + 压缩轮转约占用 {disk} 磁盘。', {
                per: trim(inp.singleHostDailyGb, 2), size: trim(inp.rotateSizeMb, 0),
                times: r.rotatePerDay, days: inp.localRetentionDays, files: r.rotateFiles,
                disk: formatGb(r.localDiskGb),
              })}
            </Text>
          </Card>

          <Card size="small" title={t('保留与归档提示')}>
            <Text>
              {tt('保留 {d} 天约需 {s}；建议在容量规划上额外预留 20% 缓冲应对日志突增、合并与快照。 重要日志可定期归档到对象存储，冷数据降副本或改用低频存储以降低成本。', {
                d: inp.retentionDays, s: formatGb(r.storageGb),
              })}
            </Text>
          </Card>

          <Card size="small" title={t('风险与优化建议')}>
            <Space direction="vertical" size={6} style={{ width: '100%' }}>
              <div>
                <Text strong>{t('风险等级')}：</Text>
                <Tag color={RISK_COLOR[level]}>{t(LOG_RISK_LABEL[level])}</Tag>
                {risks.length === 0 && <Text type="secondary">{t('未发现明显风险。')}</Text>}
              </div>
              {risks.map((x) => (
                <div key={x.text}>
                  <Tag color={RISK_COLOR[x.level]}>{t(LOG_RISK_LABEL[x.level])}</Tag>
                  <Text>{t(x.text)}</Text>
                </div>
              ))}
            </Space>
          </Card>

          <Card
            size="small"
            title={t('配置建议模板')}
            extra={<Button type="primary" size="small" onClick={() => copy(`${ilm}\n\n# /etc/logrotate.d/app\n${logrotate}\n\n# loki.yaml\n${loki}`)}>{t('复制配置')}</Button>}
          >
            <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 8 }}>
              {t('按当前输入自动生成 ES ILM、本机 logrotate 与 Loki 保留配置，可按实际索引名与路径调整')}
            </Text>
            <Space direction="vertical" size={12} style={{ width: '100%' }}>
              <div>
                <Space style={{ marginBottom: 4 }}>
                  <Text strong>{t('Elasticsearch ILM 策略')}</Text>
                  <Button size="small" onClick={() => copy(ilm)}>{t('复制')}</Button>
                </Space>
                <textarea readOnly rows={20} value={ilm} style={{ width: '100%', fontFamily: 'monospace', fontSize: 12 }} />
              </div>
              <div>
                <Space style={{ marginBottom: 4 }}>
                  <Text strong>{t('本机 logrotate 配置（/etc/logrotate.d/app）')}</Text>
                  <Button size="small" onClick={() => copy(logrotate)}>{t('复制')}</Button>
                </Space>
                <textarea readOnly rows={10} value={logrotate} style={{ width: '100%', fontFamily: 'monospace', fontSize: 12 }} />
              </div>
              <div>
                <Space style={{ marginBottom: 4 }}>
                  <Text strong>{t('Loki 保留配置')}</Text>
                  <Button size="small" onClick={() => copy(loki)}>{t('复制')}</Button>
                </Space>
                <textarea readOnly rows={5} value={loki} style={{ width: '100%', fontFamily: 'monospace', fontSize: 12 }} />
              </div>
            </Space>
          </Card>
        </>
      )}

      <Card size="small" title={t('规划参数参考')}>
        <Table
          size="small"
          rowKey="key"
          pagination={false}
          scroll={{ x: 'max-content' }}
          dataSource={referenceRows}
          columns={[
            { title: t('项目'), dataIndex: 'item', render: (v: string) => <Text strong>{t(v)}</Text> },
            { title: t('建议值'), dataIndex: 'advice', render: (v: string) => t(v) },
            { title: t('说明'), dataIndex: 'note', render: (v: string) => <Text type="secondary" style={{ fontSize: 12 }}>{t(v)}</Text> },
          ]}
        />
      </Card>
    </Space>
  );
};

export default LogCapacityCalc;
