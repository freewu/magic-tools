import { Alert, Button, Card, Descriptions, InputNumber, Select, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import {
  DEFAULT_IOPS_INPUT, DISK_TYPES, IOPS_PRESETS, RAID_LEVELS, RAID_META,
  calcIops, formatCapGb, formatHours as fmtHoursH, formatLatency as fmtLatencyH,
  formatNumber as fmtNum, validateIops,
} from './lib';
import type { DiskType, IopsInput, RaidLevel } from './lib';

const { Text } = Typography;

const DiskIopsCalc: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);

  const [ cfg, setCfg ] = useState<IopsInput>(DEFAULT_IOPS_INPUT);
  const [ capVal, setCapVal ] = useState(4);
  const [ capUnit, setCapUnit ] = useState<'TB' | 'GB'>('TB');

  const patch = (p: Partial<IopsInput>) => setCfg((c) => ({ ...c, ...p }));
  const capGb = capUnit === 'TB' ? capVal * 1000 : capVal;
  const input: IopsInput = { ...cfg, capGb };

  const errors = useMemo(() => validateIops(input), [ cfg, capGb ]);
  const r = useMemo(() => calcIops(input), [ cfg, capGb ]);
  const meta = RAID_META[cfg.level];

  const applyPreset = (patchIn: Partial<IopsInput>) => {
    const next = { ...DEFAULT_IOPS_INPUT, ...patchIn };
    setCfg(next);
    if (next.capGb >= 1000 && next.capGb % 1000 === 0) {
      setCapUnit('TB');
      setCapVal(next.capGb / 1000);
    } else {
      setCapUnit('GB');
      setCapVal(next.capGb);
    }
  };

  const applyDiskType = (d: DiskType) => {
    patch({ diskIops: d.randomIops, diskSeqMbps: d.seqMbps, diskLatencyMs: d.latencyMs });
  };

  const diskColumns: ColumnsType<DiskType> = [
    { title: t('类型'), dataIndex: 'label', render: (v: string, row) => <Text strong>{t(v)} {cfg.diskIops === row.randomIops && cfg.diskSeqMbps === row.seqMbps && <Tag color="blue">{t('当前')}</Tag>}</Text> },
    { title: t('随机 IOPS（4K）'), dataIndex: 'randomIops', align: 'right', render: (v: number) => fmtNum(v) },
    { title: t('顺序带宽'), dataIndex: 'seqMbps', align: 'right', render: (v: number) => `${v} MB/s` },
    { title: t('平均延迟'), dataIndex: 'latencyMs', align: 'right', render: (v: number) => fmtLatencyH(v) },
    { title: t('典型场景'), dataIndex: 'scene', render: (v: string) => <Text type="secondary" style={{ fontSize: 12 }}>{t(v)}</Text> },
  ];

  const num = (label: string, value: number, onChange: (v: number) => void, min = 0, max = 1e9, step = 1, unit?: string) => (
    <span>
      <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t(label)}</Text>
      <InputNumber min={min} max={max} step={step} value={value} onChange={(v) => onChange(typeof v === 'number' ? v : 0)} style={{ width: 180 }} addonAfter={unit ? t(unit) : undefined} />
    </span>
  );

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message={t('磁盘 IOPS / RAID 性能估算器')}
        description={t('按磁盘类型、RAID 级别与读写比例，估算随机 IOPS、顺序带宽、写惩罚与阵列重建时间')}
      />

      <Card size="small" title={t('磁盘类型（单盘性能基线）')}>
        <Space wrap size={[ 8, 8 ]}>
          {DISK_TYPES.map((d) => (
            <Button key={d.key} onClick={() => applyDiskType(d)} title={t(d.scene)}>
              {t(d.label)}
            </Button>
          ))}
        </Space>
        <div style={{ marginTop: 8 }}>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {tt('基线参考：随机 {iops} IOPS · 顺序 {seq} MB/s · 平均延迟 {lat}', {
              iops: cfg.diskIops, seq: cfg.diskSeqMbps, lat: fmtLatencyH(cfg.diskLatencyMs),
            })}
          </Text>
        </div>
      </Card>

      <Card size="small" title={t('常用阵列配置')}>
        <Space wrap size={[ 8, 8 ]}>
          {IOPS_PRESETS.map((p) => (
            <Button key={p.key} onClick={() => applyPreset(p.patch)}>{t(p.label)}</Button>
          ))}
        </Space>
      </Card>

      <Card size="small" title={t('阵列参数')}>
        <Space wrap size={[ 16, 12 ]}>
          <span>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('RAID 级别')}</Text>
            <Select<RaidLevel>
              style={{ width: 150 }}
              value={cfg.level}
              onChange={(v) => patch({ level: v })}
              options={RAID_LEVELS.map((lv) => ({ value: lv, label: lv }))}
            />
          </span>
          {num('阵列磁盘数（块）', cfg.disks, (v) => patch({ disks: v }), 0, 512)}
          {meta.groupMin !== undefined && num('每组磁盘数', cfg.groupSize, (v) => patch({ groupSize: v }), 2, 128)}
          <span>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('单盘容量')}</Text>
            <Space>
              <InputNumber min={0} step={0.1} value={capVal} onChange={(v) => setCapVal(typeof v === 'number' ? v : 0)} style={{ width: 120 }} />
              <Select value={capUnit} onChange={(v) => setCapUnit(v)} style={{ width: 80 }} options={[ { value: 'TB', label: 'TB' }, { value: 'GB', label: 'GB' } ]} />
            </Space>
          </span>
          {num('单盘随机 IOPS（4K）', cfg.diskIops, (v) => patch({ diskIops: v }), 0, 1e7)}
          {num('单盘顺序带宽（MB/s）', cfg.diskSeqMbps, (v) => patch({ diskSeqMbps: v }), 0, 1e6)}
          {num('单盘平均延迟（ms）', cfg.diskLatencyMs, (v) => patch({ diskLatencyMs: v }), 0, 1e4, 0.1)}
          {num('重建速度（MB/s）', cfg.rebuildMbps, (v) => patch({ rebuildMbps: v }), 0, 1e6, 10)}
          {num('读比例（%）', cfg.readPct, (v) => patch({ readPct: v }), 0, 100, 5)}
          <Space wrap>
            {[ { p: 100, l: '纯读' }, { p: 70, l: '70% 读' }, { p: 50, l: '50% 读' }, { p: 30, l: '30% 读' }, { p: 0, l: '纯写' } ].map((x) => (
              <Button key={x.p} size="small" type={cfg.readPct === x.p ? 'primary' : 'default'} onClick={() => patch({ readPct: x.p })}>{t(x.l)}</Button>
            ))}
          </Space>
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

      <Card size="small" title={t('估算结果')}>
        <div style={{ marginBottom: 12 }}>
          <Text type="secondary">
            {tt('{lv} 混合负载随机 IOPS（{r}% 读 / {w}% 写）', { lv: cfg.level, r: cfg.readPct, w: 100 - cfg.readPct })}
          </Text>
          <div style={{ fontSize: 30, fontWeight: 700 }}>{fmtNum(r.mixedIops, 1)} <span style={{ fontSize: 14, fontWeight: 400 }}>IOPS</span></div>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {tt('4K 随机吞吐约 {r4} MB/s · 顺序混合吞吐约 {seq} MB/s', {
              r4: r.random4kMbps.toFixed(2), seq: fmtNum(r.mixedSeqMbps, 0),
            })}
          </Text>
        </div>
        <Descriptions size="small" column={2} bordered items={[
          { key: 'mr', label: t('最大随机读 IOPS'), children: fmtNum(r.maxReadIops) },
          { key: 'mw', label: t('最大随机写 IOPS'), children: fmtNum(r.maxWriteIops, 1) },
          { key: 'sr', label: t('顺序读带宽'), children: `${fmtNum(r.seqReadMbps)} MB/s` },
          { key: 'sw', label: t('顺序写带宽'), children: `${fmtNum(r.seqWriteMbps)} MB/s` },
          { key: 'wp', label: t('写惩罚'), children: `${r.layout.writePenalty}×` },
          { key: 'rp', label: t('读并行度'), children: `×${r.layout.readParallel}` },
          { key: 'r4', label: t('4K 随机吞吐'), children: `${r.random4kMbps.toFixed(2)} MB/s` },
          { key: 'rb', label: t('阵列重建时间'), children: fmtHoursH(r.rebuildHours) },
        ]} />
      </Card>

      <Card size="small" title={t('延迟与重建估算')}>
        <Space direction="vertical" size={6} style={{ width: '100%' }}>
          <Text>{tt('随机读约 {rl}，随机写约 {wl}（含读改写惩罚）；单盘重建约 {rb}（{cap} @ {speed} MB/s）。', {
            rl: fmtLatencyH(r.readLatencyMs),
            wl: fmtLatencyH(r.writeLatencyMs),
            rb: fmtHoursH(r.rebuildHours),
            cap: capUnit === 'TB' ? `${capVal} TB` : `${capVal} GB`,
            speed: Math.min(cfg.rebuildMbps, cfg.diskSeqMbps),
          })}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {tt('阵列结构：数据盘 {d} 块 · 校验盘 {p} 块 · 热备/未用盘 {s} 块（不参与性能计算）；可用容量约 {u}；适用于 {scene}。', {
              d: r.layout.dataDisks,
              p: r.layout.parityDisks,
              s: r.layout.spareDisks,
              u: formatCapGb(r.layout.usableGb),
              scene: t(meta.scene),
            })}
          </Text>
        </Space>
      </Card>

      <Card size="small" title={t('磁盘类型基线参考')}>
        <Table<DiskType>
          size="small"
          rowKey="key"
          pagination={false}
          columns={diskColumns}
          dataSource={DISK_TYPES}
          scroll={{ x: 'max-content' }}
        />
        <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 8 }}>
          {t('表中为常见典型参考值，厂商标称与实测会因型号、队列深度、负载模型不同而有较大差异，可在输入区按实际硬盘参数修改。')}
        </Text>
      </Card>

      <Card size="small" title={t('计算说明')}>
        <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12 }}>
          <li>{t('随机 IOPS 按 4 KB 小块随机读写估算：读 IOPS = 单盘随机 IOPS × 读并行度，写 IOPS = 单盘随机 IOPS × 有效写并行度，已计入 RAID 写惩罚（RAID0 1×、RAID1/10 2×、RAID5/50 4×、RAID6/60 6×）。')}</li>
          <li>{t('混合负载 IOPS 按读写占比做调和平均：1 / (读占比 ÷ 读 IOPS + 写占比 ÷ 写 IOPS)，读写比例越接近 1:1，混合 IOPS 通常越低。')}</li>
          <li>{t('顺序带宽按整条带读写估算，RAID5/6 的顺序写按有效数据盘并行计算，不再额外乘随机小写入的 4/6 倍写惩罚。')}</li>
          <li>{t('RAID10 要求偶数块磁盘；RAID50/60 按完整分组计算，不足一组的磁盘不计入性能与容量，可移作热备盘。')}</li>
          <li>{t('重建时间 = 单盘容量 ÷ 有效重建速度，按十进制容量换算（1 TB = 1000 GB），且重建速度不超过单盘顺序带宽；未计入业务负载抢占 IO 导致的降速。')}</li>
          <li>{t('结果受控制器缓存、阵列卡队列深度、文件系统与网络瓶颈影响，仅用于方案选型与容量初筛，上线前建议用 fio 实测验证。')}</li>
        </ul>
      </Card>
    </Space>
  );
};

export default DiskIopsCalc;
