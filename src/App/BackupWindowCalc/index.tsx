import { Alert, Button, Card, Checkbox, Descriptions, InputNumber, Select, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import {
  BACKUP_MODE_INFO, BACKUP_PRESETS, DEFAULT_BACKUP_INPUT,
  calcBackup, describeChain, formatGb, formatHours, formatMinutes, validateBackup,
} from './lib';
import type { BackupInput, BackupMode } from './lib';

const { Text } = Typography;

const MODES: BackupMode[] = [ 'full', 'incremental', 'differential' ];

const BackupWindowCalc: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);

  const [ cfg, setCfg ] = useState<BackupInput>(DEFAULT_BACKUP_INPUT);
  const [ copies3, setCopies3 ] = useState(true);
  const [ media2, setMedia2 ] = useState(true);
  const [ offsite1, setOffsite1 ] = useState(false);

  const patch = (p: Partial<BackupInput>) => setCfg((c) => ({ ...c, ...p }));
  const errors = useMemo(() => validateBackup(cfg), [ cfg ]);
  const r = useMemo(() => calcBackup(cfg), [ cfg ]);

  const num = (key: keyof BackupInput, min = 0, max = 1e9, step = 1, unit?: string) => (
    <span>
      <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t(labelOf(key))}</Text>
      <InputNumber
        min={min}
        max={max}
        step={step}
        value={cfg[key] as number}
        onChange={(v) => patch({ [key]: typeof v === 'number' ? v : 0 } as Partial<BackupInput>)}
        style={{ width: 170 }}
        addonAfter={unit ? t(unit) : undefined}
      />
    </span>
  );

  const labelOf = (key: keyof BackupInput): string => ({
    dataTb: '数据集大小',
    compressRatio: '压缩比（原始 : 压缩后）',
    dedupPct: '去重率（%）',
    mode: '备份策略',
    freqPerDay: '备份频率（次/天）',
    fullCycleDays: '全量周期（天）',
    dailyChangePct: '日均变化率（%）',
    retentionDays: '备份保留天数（天）',
    windowHours: '可用备份窗口（小时）',
    backupBandwidthMbps: '备份带宽（MB/s）',
    fixedOverheadMin: '单次固定开销（分钟）',
    restoreSpeedMbps: '恢复速度（MB/s）',
    restoreOverheadMin: '恢复验证与切换开销（分钟）',
    targetRpoHours: '目标 RPO（小时）',
    targetRtoHours: '目标 RTO（小时）',
  } as Record<keyof BackupInput, string>)[key];

  type ModeRow = { mode: BackupMode };
  const modeColumns: ColumnsType<ModeRow> = [
    { title: t('模式'), dataIndex: 'mode', key: 'mode', render: (v: BackupMode) => <Text strong>{t(BACKUP_MODE_INFO[v].label)} {cfg.mode === v && <Tag color="blue">{t('当前')}</Tag>}</Text> },
    { title: t('单次备份数据'), dataIndex: 'mode', key: 'data', render: (v: BackupMode) => <Text style={{ fontSize: 12 }}>{t(v === 'full' ? '每次都是全量数据' : v === 'incremental' ? '首次全量，之后仅备份变化数据' : '首次全量，之后备份相对上次全量的变化')}</Text> },
    { title: t('恢复链'), dataIndex: 'mode', key: 'chain', render: (v: BackupMode) => t(BACKUP_MODE_INFO[v].chain) },
    { title: t('特点'), dataIndex: 'mode', key: 'feature', render: (v: BackupMode) => t(BACKUP_MODE_INFO[v].feature) },
    { title: t('适用场景'), dataIndex: 'mode', key: 'scene', render: (v: BackupMode) => <Text type="secondary" style={{ fontSize: 12 }}>{t(BACKUP_MODE_INFO[v].scene)}</Text> },
  ];

  const checklist = [
    { key: 'copies', checked: copies3, onChange: setCopies3, label: '至少 3 份副本（含生产数据）', tip: '生产之外保留至少 2 份独立备份' },
    { key: 'media', checked: media2, onChange: setMedia2, label: '至少 2 种不同介质或设备', tip: '备份不依赖单一存储设备' },
    { key: 'offsite', checked: offsite1, onChange: setOffsite1, label: '至少 1 份异地或离线副本', tip: '缺少异地/离线或不可变（WORM）副本，建议补齐' },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message={t('备份窗口与 RPO/RTO 计算器')}
        description={t('按数据量、备份策略、压缩去重与带宽，估算备份窗口、实际 RPO/RTO、恢复链与保留容量')}
      />

      <Card size="small" title={t('常用场景')}>
        <Space wrap size={[ 8, 8 ]}>
          {BACKUP_PRESETS.map((p) => (
            <Button key={p.key} onClick={() => setCfg({ ...DEFAULT_BACKUP_INPUT, ...p.patch })} title={t(p.desc)}>
              {t(p.label)}
            </Button>
          ))}
        </Space>
      </Card>

      <Card size="small" title={t('数据量与缩减')}>
        <Space wrap size={[ 16, 12 ]}>
          {num('dataTb', 0, 1e6, 0.1, 'TB')}
          {num('compressRatio', 1, 100, 0.1)}
          {num('dedupPct', 0, 99, 1, '%')}
          <Text type="secondary" style={{ fontSize: 12 }}>
            {tt('有效数据量 = 原始数据 × (1 − 去重率) ÷ 压缩比，当前有效比例约 {p}%', { p: r.effectiveRatioPct.toFixed(0) })}
          </Text>
        </Space>
      </Card>

      <Card size="small" title={t('备份策略')}>
        <Space wrap size={[ 16, 12 ]}>
          <span>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('备份策略')}</Text>
            <Select<BackupMode>
              style={{ width: 190 }}
              value={cfg.mode}
              onChange={(v) => patch({ mode: v })}
              options={MODES.map((m) => ({ value: m, label: t(BACKUP_MODE_INFO[m].label) }))}
            />
          </span>
          {num('freqPerDay', 1, 48, 1, '次/天')}
          {num('fullCycleDays', 1, 365, 1, '天')}
          {num('dailyChangePct', 0, 100, 1, '%')}
          {num('retentionDays', 1, 3650, 1, '天')}
        </Space>
      </Card>

      <Card size="small" title={t('窗口、性能与目标')}>
        <Space wrap size={[ 16, 12 ]}>
          {num('windowHours', 0.1, 168, 0.5, '小时')}
          {num('backupBandwidthMbps', 1, 1e6, 10, 'MB/s')}
          {num('fixedOverheadMin', 0, 1440, 1, '分钟')}
          {num('restoreSpeedMbps', 1, 1e6, 10, 'MB/s')}
          {num('restoreOverheadMin', 0, 1440, 5, '分钟')}
          {num('targetRpoHours', 0.1, 8760, 1, '小时')}
          {num('targetRtoHours', 0.1, 8760, 0.5, '小时')}
        </Space>
      </Card>

      <Card size="small" title={t('3-2-1 备份原则自查')}>
        <Space direction="vertical" size={4}>
          {checklist.map((c) => (
            <Checkbox key={c.key} checked={c.checked} onChange={(e) => c.onChange(e.target.checked)}>
              {t(c.label)}
              <Text type="secondary" style={{ fontSize: 12, marginLeft: 8 }}>{t(c.tip)}</Text>
            </Checkbox>
          ))}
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

      <Card size="small" title={t('计算结果')}>
        <Space wrap size={[ 24, 16 ]} style={{ marginBottom: 16 }}>
          <div>
            <Text type="secondary">{t('实际 RPO（最多可丢失数据的时间）')}</Text>
            <div style={{ fontSize: 22, fontWeight: 600 }}>{formatHours(r.actualRpoHours)} <Tag color={r.rpoOk ? 'green' : 'red'}>{r.rpoOk ? t('达标') : t('未达标')}</Tag></div>
            <Text type="secondary" style={{ fontSize: 12 }}>
              {tt('目标 {x} 小时 · 最多丢失约 {gb} 原始数据', { x: cfg.targetRpoHours, gb: formatGb(r.maxDataLossGb) })}
            </Text>
          </div>
          <div>
            <Text type="secondary">{t('估算 RTO（从故障到恢复业务）')}</Text>
            <div style={{ fontSize: 22, fontWeight: 600 }}>{formatMinutes(r.estimatedRtoMin)} <Tag color={r.rtoOk ? 'green' : 'red'}>{r.rtoOk ? t('达标') : t('未达标')}</Tag></div>
            <Text type="secondary" style={{ fontSize: 12 }}>
              {tt('目标 {x} 小时 · 恢复数据量 {gb}', { x: cfg.targetRtoHours, gb: formatGb(r.restoreChainGb) })}
            </Text>
          </div>
          <div>
            <Text type="secondary">{t('备份窗口')}</Text>
            <div style={{ fontSize: 22, fontWeight: 600 }}>
              <Tag color={r.windowOk ? 'green' : 'red'}>{r.windowOk ? tt('满足（占用 {p}%）', { p: r.windowUsagePct.toFixed(0) }) : tt('超出（占用 {p}%）', { p: r.windowUsagePct.toFixed(0) })}</Tag>
            </div>
            <Text type="secondary" style={{ fontSize: 12 }}>{tt('满足窗口最低带宽 {bw} MB/s', { bw: Math.ceil(r.minBandwidthMbps) })}</Text>
          </div>
        </Space>

        <Descriptions size="small" column={2} bordered items={[
          { key: 'full', label: t('单次全量有效数据量'), children: formatGb(r.fullDataGb) },
          { key: 'fullTime', label: t('全量备份耗时'), children: formatMinutes(r.fullDurationMin) },
          { key: 'inc', label: t('单次增量数据量'), children: formatGb(r.incDataGb) },
          { key: 'incTime', label: t('单次增量耗时'), children: formatMinutes(r.incDurationMin) },
          { key: 'chain', label: t('恢复链数据量'), children: formatGb(r.restoreChainGb) },
          { key: 'ret', label: t('保留期存储估算'), children: `${formatGb(r.retentionTotalGb)}（${tt('含全量 {f} 份 + 增量/差异 {i} 份', { f: r.retentionFullCount, i: r.retentionIncCount })}）` },
          { key: 'buf', label: t('建议预留（1.2 倍）'), children: formatGb(r.retentionWithBufferGb) },
          { key: 'bw', label: t('满足窗口最低带宽'), children: `${r.minBandwidthMbps.toFixed(1)} MB/s` },
        ]} />
      </Card>

      <Card size="small" title={t('备份窗口评估')}>
        <Space direction="vertical" size={6} style={{ width: '100%' }}>
          <Text>{tt('全量 {gb} 以 {bw} MB/s 备份约需 {dur}，可用窗口 {win} 小时，余量约 {left} 小时；单次增量约 {inc}，耗时 {incDur}。', {
            gb: formatGb(r.fullDataGb),
            bw: cfg.backupBandwidthMbps,
            dur: formatMinutes(r.fullDurationMin),
            win: cfg.windowHours,
            left: Math.max(0, cfg.windowHours - r.fullDurationMin / 60).toFixed(2),
            inc: formatGb(r.incDataGb),
            incDur: formatMinutes(r.incDurationMin),
          })}</Text>
          <Text>{describeChain(cfg, r)}，{tt('按 {sp} MB/s 恢复约 {dur}（含 {ov} 分钟验证切换开销）。', {
            sp: cfg.restoreSpeedMbps,
            dur: formatMinutes(r.estimatedRtoMin),
            ov: cfg.restoreOverheadMin,
          })}</Text>
          <Text>{tt('保留 {d} 天约需 {f} 份全量 + {i} 份增量/差异，共 {total}，建议预留 1.2 倍约 {buf}。', {
            d: cfg.retentionDays,
            f: r.retentionFullCount,
            i: r.retentionIncCount,
            total: formatGb(r.retentionTotalGb),
            buf: formatGb(r.retentionWithBufferGb),
          })}</Text>
        </Space>
      </Card>

      <Card size="small" title={t('3-2-1 备份原则自查结果')}>
        <Space direction="vertical" size={4}>
          {checklist.map((c) => (
            <div key={c.key}>
              <Tag color={c.checked ? 'green' : 'red'}>{c.checked ? t('满足') : t('待补齐')}</Tag>
              <Text>{t(c.label)}</Text>
              <Text type="secondary" style={{ fontSize: 12, marginLeft: 8 }}>{c.checked ? t(c.tip) : t('建议补齐后重新自查')}</Text>
            </div>
          ))}
        </Space>
      </Card>

      <Card size="small" title={t('备份模式对照')}>
        <Table<ModeRow>
          size="small"
          rowKey="mode"
          pagination={false}
          columns={modeColumns}
          dataSource={MODES.map((m) => ({ mode: m }))}
          scroll={{ x: 'max-content' }}
        />
      </Card>

      <Card size="small" title={t('计算说明')}>
        <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12 }}>
          <li>{t('有效数据量 = 原始数据 × (1 − 去重率) ÷ 压缩比；实际缩减效果受数据类型、备份软件与去重粒度影响，请以实测缩减率为准。')}</li>
          <li>{t('备份耗时 = 有效数据量 ÷ 备份带宽 + 单次固定开销；全量周期内增量按「日变化率 ÷ 每天备份次数」估算，差异按「日变化率 × 距上次全量天数」估算，最坏情况取完整周期。')}</li>
          <li>{t('实际 RPO = max(备份间隔, 单次计划备份耗时)：若备份能在间隔内完成，RPO 等于备份间隔；若单次备份耗时超过间隔，实际可恢复点会被拉长。')}</li>
          <li>{t('RTO 按最坏恢复链估算：恢复链数据量 ÷ 恢复速度 + 恢复定位、验证与切换固定开销；增量备份需要回放全量后的所有增量，全量周期越长恢复越慢。')}</li>
          <li>{t('保留容量按当前策略估算全量与增量/差异份数，采用十进制容量（1 TB = 1000 GB），未包含元数据、校验与快照开销，建议按 1.2 倍预留。')}</li>
          <li>{t('3-2-1 原则：至少 3 份副本、2 种不同介质、1 份异地或离线副本；建议定期做恢复演练，验证备份文件可恢复且 RTO 符合预期。')}</li>
        </ul>
      </Card>
    </Space>
  );
};

export default BackupWindowCalc;
