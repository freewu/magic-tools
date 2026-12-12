import { Alert, Button, Card, Descriptions, InputNumber, Select, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { ClearOutlined, ThunderboltOutlined } from '@ant-design/icons';
import { useMemo, useState } from 'react';
import { useLocale } from '../../hook/locale-context';
import { rd, rdT } from './lang';
import {
  CAP_UNITS, RAID_LEVELS, RAID_LEVEL_INFO, RAID_PRESETS,
  autoGroupSize, calcRaid, formatCapacity, formatInt, formatPercent,
} from './lib';
import type { CapUnit, RaidInput, RaidLevel } from './lib';

const { Text } = Typography;

const RAIDCalc: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => rd(locale, zh);
  const tt = (zh: string, v?: Record<string, string | number>) => rdT(locale, zh, v);

  const [ level, setLevel ] = useState<RaidLevel>('RAID5');
  const [ disks, setDisks ] = useState<number>(4);        // 磁盘总数 (含热备)
  const [ cap, setCap ] = useState<number>(4);            // 单盘容量数值
  const [ capUnit, setCapUnit ] = useState<CapUnit>('TB');
  const [ spare, setSpare ] = useState<number>(0);        // 热备盘数
  const [ groupSize, setGroupSize ] = useState<number>(4); // RAID50/60 每组盘数

  const capGb = capUnit === 'TB' ? cap * 1000 : cap;
  const input: RaidInput = { level, disks, capGb, spare, groupSize };
  const outcome = useMemo(() => calcRaid(input), [ level, disks, capGb, spare, groupSize ]);
  const result = outcome.ok ? outcome.result : null;

  // 同级对比: 同盘数 / 同单盘容量下各级别的可用容量 (RAID50/60 按自动分组)
  const compareRows = useMemo(() => RAID_LEVELS.map((lv) => {
    const info = RAID_LEVEL_INFO[lv];
    const gs = info.groupMin ? autoGroupSize(lv, Math.max(0, disks - spare)) : groupSize;
    const out = calcRaid({ level: lv, disks, capGb, spare, groupSize: gs });
    return {
      level: lv,
      ok: out.ok,
      usable: out.ok ? formatCapacity(out.result.usableGb) : '—',
      util: out.ok ? formatPercent(out.result.utilizationPct) : '—',
      tolerance: out.ok ? out.result.tolerance : 0,
      error: out.ok ? '' : rdT(locale, out.error, out.vars),
    };
  }), [ disks, capGb, spare, groupSize, locale ]);

  const grouped = RAID_LEVEL_INFO[level].groupMin !== undefined;

  const descItems = result ? [
    { key: 'usable', label: t('可用容量'), value: `${formatCapacity(result.usableGb)}  (${formatInt(result.usableGb)} GB)` },
    { key: 'tib', label: t('系统内显示约'), value: `${result.usableTiB.toFixed(2)} TiB` },
    { key: 'raw', label: t('裸容量'), value: formatCapacity(result.rawGb) },
    { key: 'overhead', label: t('冗余 + 热备占用'), value: formatCapacity(result.overheadGb) },
    { key: 'util', label: t('容量利用率'), value: formatPercent(result.utilizationPct) },
    { key: 'parity', label: t('校验 / 镜像盘'), value: tt('{n} 块', { n: result.parityDisks }) },
    { key: 'alloc', label: t('磁盘分配'), value: tt('数据盘 {d} 块 · 校验盘 {p} 块 · 热备 {s} 块', { d: result.dataDisks, p: result.parityDisks, s: result.spare }) },
    { key: 'tolerance', label: t('容错能力'), value: tt('可坏 {n} 块', { n: result.tolerance }) },
  ].map((d) => ({ key: d.key, label: d.label, children: <Text style={{ fontFamily: 'monospace' }}>{d.value}</Text> })) : [];

  type CompareRow = typeof compareRows[number];

  const compareColumns: ColumnsType<CompareRow> = [
    { title: t('级别'), dataIndex: 'level', render: (v: RaidLevel) => <Text strong style={{ fontFamily: 'monospace' }}>{v}</Text> },
    { title: t('可用容量'), dataIndex: 'usable', align: 'right', render: (v: string) => <Text style={{ fontFamily: 'monospace' }}>{v}</Text> },
    { title: t('容量利用率'), dataIndex: 'util', align: 'right' },
    { title: t('容错能力'), dataIndex: 'tolerance', align: 'right', render: (v: number, row) => (row.ok ? tt('可坏 {n} 块', { n: v }) : '—') },
    {
      title: t('状态'), key: 'state',
      render: (_, row) => (row.ok
        ? <Tag color={row.level === level ? 'blue' : 'green'}>{row.level === level ? t('当前方案') : t('可组建')}</Tag>
        : <Tag>{row.error}</Tag>),
    },
  ];

  const infoColumns: ColumnsType<{ level: RaidLevel }> = [
    { title: t('级别'), dataIndex: 'level', render: (v: RaidLevel) => <Text strong style={{ fontFamily: 'monospace' }}>{v}</Text> },
    { title: t('最少盘数'), dataIndex: 'level', key: 'min', align: 'right', render: (v: RaidLevel) => RAID_LEVEL_INFO[v].minDisks },
    { title: t('可用容量公式'), dataIndex: 'level', key: 'formula', render: (v: RaidLevel) => <Text style={{ fontFamily: 'monospace' }}>{RAID_LEVEL_INFO[v].formula}</Text> },
    { title: t('容错'), dataIndex: 'level', key: 'tol', render: (v: RaidLevel) => t(RAID_LEVEL_INFO[v].tolerance) },
    { title: t('适用场景'), dataIndex: 'level', key: 'scene', render: (v: RaidLevel) => t(RAID_LEVEL_INFO[v].scenario) },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message={t('RAID 容量计算器')}
        description={t('按磁盘数量与单盘容量计算各 RAID 级别的可用容量、冗余开销与容错能力。容量按厂商标称的十进制换算 (1 TB = 1000 GB), 同时折算成系统内显示的 TiB。')}
      />

      <Card size="small" title={t('参数')}>
        <Space direction="vertical" style={{ width: '100%' }} size={12}>
          <Space wrap align="center">
            <Text style={{ width: 130, display: 'inline-block' }}>{t('RAID 级别')}</Text>
            <Select
              style={{ width: 140 }}
              value={level}
              onChange={(v) => setLevel(v as RaidLevel)}
              options={RAID_LEVELS.map((lv) => ({ value: lv, label: lv }))}
            />
            <Text style={{ width: 120, display: 'inline-block' }}>{t('磁盘数量')}</Text>
            <InputNumber
              style={{ width: 120 }}
              min={1}
              step={1}
              precision={0}
              value={disks}
              onChange={(v) => setDisks(typeof v === 'number' ? v : 0)}
              addonAfter={t('块')}
            />
            <Text style={{ width: 100, display: 'inline-block' }}>{t('热备盘')}</Text>
            <InputNumber
              style={{ width: 110 }}
              min={0}
              step={1}
              precision={0}
              value={spare}
              onChange={(v) => setSpare(typeof v === 'number' ? v : 0)}
              addonAfter={t('块')}
            />
          </Space>
          <Space wrap align="center">
            <Text style={{ width: 130, display: 'inline-block' }}>{t('单盘容量')}</Text>
            <InputNumber
              style={{ width: 140 }}
              min={0}
              step={0.1}
              value={cap}
              onChange={(v) => setCap(typeof v === 'number' ? v : 0)}
            />
            <Select
              style={{ width: 90 }}
              value={capUnit}
              onChange={(v) => setCapUnit(v as CapUnit)}
              options={CAP_UNITS.map((u) => ({ value: u, label: u }))}
            />
            <Text style={{ width: 110, display: 'inline-block' }}>{t('每组盘数')}</Text>
            <InputNumber
              style={{ width: 110 }}
              min={0}
              step={1}
              precision={0}
              disabled={!grouped}
              value={grouped ? groupSize : 0}
              onChange={(v) => setGroupSize(typeof v === 'number' ? v : 0)}
              addonAfter={t('块')}
            />
            <Button icon={<ClearOutlined />} onClick={() => { setDisks(0); setCap(0); setSpare(0); }}>{t('清空')}</Button>
          </Space>
          <Space wrap align="center">
            <Text type="secondary" style={{ fontSize: 12 }}>{t('快速示例:')}</Text>
            {RAID_PRESETS.map((p) => (
              <Button
                key={p.label}
                size="small"
                icon={<ThunderboltOutlined />}
                onClick={() => {
                  setLevel(p.level);
                  setDisks(p.disks);
                  setCap(p.capGb >= 1000 ? p.capGb / 1000 : p.capGb);
                  setCapUnit(p.capGb >= 1000 ? 'TB' : 'GB');
                  setSpare(p.spare);
                  setGroupSize(p.groupSize);
                }}
              >
                {t(p.label)}
              </Button>
            ))}
          </Space>
          {!outcome.ok && <Text type="danger">{tt(outcome.error, outcome.vars)}</Text>}
        </Space>
      </Card>

      {result && (
        <Card size="small" title={t('计算结果')}>
          <Space wrap align="center" style={{ marginBottom: 12 }}>
            <Tag color="blue" style={{ fontFamily: 'monospace' }}>{level}</Tag>
            <Text type="secondary">
              {tt('{n} 块 × {cap} · 阵列 {a} 块 · 热备 {s} 块', { n: disks, cap: `${cap} ${capUnit}`, a: result.arrayDisks, s: result.spare })}
            </Text>
            {result.leftoverDisks > 0 && (
              <Tag color="orange">{tt('{n} 块盘未能加入阵列 (可作为热备)', { n: result.leftoverDisks })}</Tag>
            )}
          </Space>
          <Descriptions
            size="small"
            bordered
            column={{ xs: 1, sm: 1, md: 2, lg: 2 }}
            items={descItems}
          />
          <Text type="secondary" style={{ display: 'block', marginTop: 8, fontSize: 12 }}>
            {t('1 TB 标称 ≈ 0.909 TiB: 系统按 1024 进制显示, 与厂商标称的十进制不同, 采购时不要按 1 TB = 1024 GiB 估算。')}
          </Text>
        </Card>
      )}

      <Card size="small" title={t('同级对比 (当前盘数与单盘容量)')}>
        <Table<CompareRow>
          size="small"
          rowKey="level"
          pagination={false}
          columns={compareColumns}
          dataSource={compareRows}
        />
      </Card>

      <Card size="small" title={t('RAID 级别对照')}>
        <Table<{ level: RaidLevel }>
          size="small"
          rowKey="level"
          pagination={false}
          columns={infoColumns}
          dataSource={RAID_LEVELS.map((lv) => ({ level: lv }))}
        />
      </Card>

      <Card size="small" title={t('计算说明')}>
        <Space direction="vertical" size={6}>
          <Text>{t('容量按厂商标称的十进制换算 (1 TB = 1000 GB), 系统内按 1024 进制显示, 因此 1 TB 硬盘实际显示约 931 GiB。')}</Text>
          <Text>{t('热备盘不参与阵列容量计算, 仅在故障时顶替, 计算时已从阵列盘中扣除。')}</Text>
          <Text>{t('RAID50 / RAID60 按完整分组计算, 不足一组的磁盘不会计入容量, 可考虑作为热备。')}</Text>
          <Text>{t('RAID 只解决磁盘故障导致的可用性问题, 不是备份; 仍需要独立的数据备份与快照策略。')}</Text>
          <Text>{t('大容量盘重建 RAID5 耗时长、期间再坏一块盘即丢数据, 生产环境建议 RAID6 或 RAID10。')}</Text>
        </Space>
      </Card>
    </Space>
  );
};

export default RAIDCalc;
