import { Alert, Button, Card, Descriptions, InputNumber, Select, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { ClearOutlined, ThunderboltOutlined } from '@ant-design/icons';
import { useMemo, useState } from 'react';
import { useLocale } from '../../hook/locale-context';
import { nv, nvT } from './lang';
import {
  BITRATE_REFERENCE, DISK_SIZES_TB, GB_PER_TB, NVR_PRESETS,
  calcNvr, diskCount, formatCapacity, formatInt,
} from './lib';
import type { BitrateRow, NvrInput } from './lib';

const { Text } = Typography;

const NVRCalc: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => nv(locale, zh);
  const tt = (zh: string, v?: Record<string, string | number>) => nvT(locale, zh, v);

  const [ input, setInput ] = useState<NvrInput>({ cameras: 4, bitrateMbps: 4, hoursPerDay: 24, days: 30, overheadPct: 10 });
  const [ diskTb, setDiskTb ] = useState<number>(4); // 单块硬盘标称容量 (TB)

  const patch = (p: Partial<NvrInput>) => setInput((prev) => ({ ...prev, ...p }));

  // 即时计算: 参数合法时同步出结果
  const result = useMemo(() => calcNvr(input), [ input ]);
  const disks = result ? diskCount(result.gbTotal, diskTb) : 0;
  const diskTotalGb = disks * diskTb * GB_PER_TB;
  const spareGb = diskTotalGb - (result ? result.gbTotal : 0);

  const descItems = result ? [
    { key: 'hour', label: t('单路每小时容量'), value: formatCapacity(result.gbPerCamPerHour) },
    { key: 'day', label: t('单路每天容量'), value: formatCapacity(result.gbPerCamPerDay) },
    { key: 'dayAll', label: t('全部摄像头每天容量'), value: formatCapacity(result.gbPerDayTotal) },
    { key: 'raw', label: t('录像总容量 (不含冗余)'), value: formatCapacity(result.gbRaw) },
    { key: 'total', label: t('录像总容量 (含冗余)'), value: formatCapacity(result.gbTotal) },
    { key: 'tb', label: t('折合容量'), value: `${formatInt(result.gbTotal)} GB / ${result.tbTotal.toFixed(2)} TB` },
    { key: 'disks', label: t('所需硬盘数量'), value: tt('{n} 块 × {cap} TB', { n: disks, cap: diskTb }) },
    { key: 'diskTotal', label: t('硬盘总标称容量'), value: formatCapacity(diskTotalGb) },
  ].map((d) => ({ key: d.key, label: d.label, children: <Text style={{ fontFamily: 'monospace' }}>{d.value}</Text> })) : [];

  const refColumns: ColumnsType<BitrateRow> = [
    { title: t('分辨率'), dataIndex: 'name', render: (v: string) => <Text style={{ fontFamily: 'monospace' }}>{v}</Text> },
    { title: t('像素'), dataIndex: 'pixels' },
    { title: 'H.264 (Mbps)', dataIndex: 'h264', align: 'right', render: (v: number) => <Button type="link" size="small" onClick={() => patch({ bitrateMbps: v })}>{v}</Button> },
    { title: 'H.265 (Mbps)', dataIndex: 'h265', align: 'right', render: (v: number) => <Button type="link" size="small" onClick={() => patch({ bitrateMbps: v })}>{v}</Button> },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message={t('NVR 存储计算器')}
        description={t('按码率口径估算 NVR/DVR 监控录像所需硬盘容量: 输入摄像头数量、每路码率、每天录像小时数与保存天数, 即可得到所需总容量与硬盘数量。移动侦测场景可把「每天录像小时数」按实际有效录像时长填写。')}
      />

      <Card size="small" title={t('参数')}>
        <Space direction="vertical" style={{ width: '100%' }} size={12}>
          <Space wrap align="center">
            <Text style={{ width: 150, display: 'inline-block' }}>{t('摄像头数量')}</Text>
            <InputNumber
              style={{ width: 140 }}
              min={1}
              step={1}
              precision={0}
              value={input.cameras}
              onChange={(v) => patch({ cameras: typeof v === 'number' ? v : 0 })}
            />
            <Text style={{ width: 150, display: 'inline-block' }}>{t('每路码率 (Mbps)')}</Text>
            <InputNumber
              style={{ width: 140 }}
              min={0}
              step={0.5}
              value={input.bitrateMbps}
              onChange={(v) => patch({ bitrateMbps: typeof v === 'number' ? v : 0 })}
              addonAfter="Mbps"
            />
          </Space>
          <Space wrap align="center">
            <Text style={{ width: 150, display: 'inline-block' }}>{t('每天录像小时数')}</Text>
            <InputNumber
              style={{ width: 140 }}
              min={0}
              max={24}
              step={0.5}
              value={input.hoursPerDay}
              onChange={(v) => patch({ hoursPerDay: typeof v === 'number' ? v : 0 })}
              addonAfter={t('小时')}
            />
            <Text style={{ width: 150, display: 'inline-block' }}>{t('录像保存天数')}</Text>
            <InputNumber
              style={{ width: 140 }}
              min={1}
              step={1}
              precision={0}
              value={input.days}
              onChange={(v) => patch({ days: typeof v === 'number' ? v : 0 })}
              addonAfter={t('天')}
            />
          </Space>
          <Space wrap align="center">
            <Text style={{ width: 150, display: 'inline-block' }}>{t('冗余预留')}</Text>
            <InputNumber
              style={{ width: 140 }}
              min={0}
              max={100}
              step={5}
              value={input.overheadPct}
              onChange={(v) => patch({ overheadPct: typeof v === 'number' ? v : 0 })}
              addonAfter="%"
            />
            <Text style={{ width: 150, display: 'inline-block' }}>{t('单块硬盘容量')}</Text>
            <Select
              style={{ width: 140 }}
              value={diskTb}
              onChange={(v) => setDiskTb(v)}
              options={DISK_SIZES_TB.map((tb) => ({ value: tb, label: `${tb} TB` }))}
            />
            <Button icon={<ClearOutlined />} onClick={() => { setInput({ cameras: 0, bitrateMbps: 0, hoursPerDay: 0, days: 0, overheadPct: 0 }); }}>{t('清空')}</Button>
          </Space>
          <Space wrap align="center">
            <Text type="secondary" style={{ fontSize: 12 }}>{t('快速示例:')}</Text>
            {NVR_PRESETS.map((p) => (
              <Button key={p.label} size="small" icon={<ThunderboltOutlined />} onClick={() => { const { label, ...params } = p; setInput(params); }}>
                {t(p.label)}
              </Button>
            ))}
          </Space>
          {!result && <Text type="danger">{t('参数非法: 请填写大于 0 的参数 (每天录像小时数不超过 24, 冗余预留 0~100%)')}</Text>}
        </Space>
      </Card>

      {result && (
        <Card size="small" title={t('计算结果')}>
          <Descriptions
            size="small"
            bordered
            column={{ xs: 1, sm: 1, md: 2, lg: 2 }}
            items={descItems}
          />
          <Space wrap align="center" style={{ marginTop: 12 }}>
            <Text type="secondary" style={{ fontSize: 12 }}>{t('剩余可用余量')}:</Text>
            <Tag color={spareGb > 0 ? 'green' : 'default'}>{formatCapacity(spareGb)}</Tag>
            <Text type="secondary" style={{ fontSize: 12 }}>
              {tt('{n} 块 {cap} TB 共 {total} (含冗余需求 {need})', {
                n: disks,
                cap: diskTb,
                total: formatCapacity(diskTotalGb),
                need: formatCapacity(result.gbTotal),
              })}
            </Text>
          </Space>
          <Text type="secondary" style={{ display: 'block', marginTop: 8, fontSize: 12 }}>
            {t('建议至少预留 10% 余量给文件系统与索引开销; 硬盘厂商按 1 TB = 1000 GB 标称, 操作系统按 1024 显示同一块盘时会显示更小的数值 (1 TB ≈ 0.909 TiB)。')}
          </Text>
        </Card>
      )}

      <Card size="small" title={t('计算公式')}>
        <Alert
          type="success"
          showIcon
          message={<Text strong style={{ fontFamily: 'monospace' }}>存储容量 (GB) = 码率 (Mbps) ÷ 8 × 3600 × 每天小时数 × 保存天数 × 摄像头数量</Text>}
          description={t('码率 ÷ 8 换算为 MB/s, 再乘 3600 得到每小时容量; 乘以路数、小时数与天数即为总容量。结果按硬盘厂商十进制口径 (1 TB = 1000 GB) 计算。')}
        />
      </Card>

      <Card size="small" title={t('典型码率参考值')} extra={<Text type="secondary" style={{ fontSize: 12 }}>{t('(点击码率可直接套用)')}</Text>}>
        <Table<BitrateRow>
          size="small"
          rowKey="name"
          pagination={false}
          columns={refColumns}
          dataSource={BITRATE_REFERENCE}
        />
      </Card>
    </Space>
  );
};

export default NVRCalc;
