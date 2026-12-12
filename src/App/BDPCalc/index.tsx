import { Alert, Button, Card, Descriptions, InputNumber, Select, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { ClearOutlined, ThunderboltOutlined } from '@ant-design/icons';
import { useMemo, useState } from 'react';
import { useLocale } from '../../hook/locale-context';
import { bd, bdT } from './lang';
import {
  BANDWIDTH_REFERENCE, BANDWIDTH_UNITS, BDP_PRESETS, MSS_BYTES, RTT_REFERENCE,
  calcBdp, formatBandwidth, formatBits, formatBytesIec, formatInt, formatValue,
} from './lib';
import type { BandwidthUnit, BdpReferenceRow } from './lib';

const { Text } = Typography;

const BDPCalc: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => bd(locale, zh);
  const tt = (zh: string, v?: Record<string, string | number>) => bdT(locale, zh, v);

  const [ bandwidth, setBandwidth ] = useState<number | null>(100); // 带宽数值
  const [ unit, setUnit ] = useState<BandwidthUnit>('Mbit/s');      // 带宽单位
  const [ rttMs, setRttMs ] = useState<number | null>(40);          // 往返时延 (ms)

  // 即时计算: 输入合法时同步出结果 (非法输入给出提示, 不渲染结果卡)
  const result = useMemo(
    () => (bandwidth === null || rttMs === null ? null : calcBdp(bandwidth, unit, rttMs)),
    [ bandwidth, unit, rttMs ]
  );
  const invalid = !result && (bandwidth !== null || rttMs !== null);

  const clear = () => {
    setBandwidth(null);
    setRttMs(null);
  };

  const usePreset = (p: typeof BDP_PRESETS[number]) => {
    setBandwidth(p.bandwidth);
    setUnit(p.unit);
    setRttMs(p.rttMs);
  };

  const descItems = result ? [
    { key: 'bw', label: t('带宽 (bit/s)'), value: `${formatInt(result.bandwidthBps)}  (${formatBandwidth(result.bandwidthBps)})` },
    { key: 'rtt', label: t('往返时延 (RTT)'), value: `${formatValue(result.rttMs)} ms` },
    { key: 'bits', label: t('BDP (比特)'), value: `${formatValue(result.bdpBits)}  (${formatBits(result.bdpBits)})` },
    { key: 'bytes', label: t('BDP (字节)'), value: `${formatValue(result.bdpBytes)}  (${formatBytesIec(result.bdpBytes)})` },
    { key: 'pkts', label: t('在途数据包数 (MSS 1460 B)'), value: `${formatInt(result.inFlightPackets)} ${t('个')}` },
    { key: 'win', label: t('建议 TCP 窗口 (2 × BDP)'), value: `${formatInt(result.recommendWindowBytes)}  (${formatBytesIec(result.recommendWindowBytes)})` },
    { key: 'rmem', label: t('建议 net.ipv4.tcp_rmem 最大值'), value: `4096 87380 ${result.recommendWindowBytes}` },
  ].map((d) => ({ key: d.key, label: d.label, children: <Text style={{ fontFamily: 'monospace' }}>{d.value}</Text> })) : [];

  const refColumns: ColumnsType<BdpReferenceRow> = [
    { title: t('场景'), dataIndex: 'scene', render: (v: string) => t(v) },
    { title: t('说明'), dataIndex: 'desc', render: (v: string) => t(v) },
    { title: t('参考值'), dataIndex: 'value', align: 'right', render: (v: string) => <Text style={{ fontFamily: 'monospace' }}>{v}</Text> },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message={t('带宽时延积 (BDP) 计算器')}
        description={t('BDP (Bandwidth-Delay Product) = 带宽 × 往返时延, 表示链路上「已发出但尚未确认」的数据量。输入带宽与 RTT 即可得到 BDP 字节数、在途数据包数与建议的 TCP 窗口 (2 × BDP), 用于高带宽长延迟链路的 TCP 调优。')}
      />

      <Card size="small" title={t('计算')}>
        <Space direction="vertical" style={{ width: '100%' }} size={12}>
          <Space wrap align="center">
            <Text style={{ width: 130, display: 'inline-block' }}>{t('带宽')}</Text>
            <InputNumber
              style={{ width: 180 }}
              min={0}
              value={bandwidth}
              onChange={(v) => setBandwidth(typeof v === 'number' ? v : null)}
              placeholder="100"
            />
            <Select
              style={{ width: 120 }}
              value={unit}
              onChange={(v) => setUnit(v as BandwidthUnit)}
              options={BANDWIDTH_UNITS.map((u) => ({ value: u, label: u }))}
            />
            <Text type="secondary" style={{ fontSize: 12 }}>{t('单位')}</Text>
          </Space>
          <Space wrap align="center">
            <Text style={{ width: 130, display: 'inline-block' }}>{t('往返时延 (RTT)')}</Text>
            <InputNumber
              style={{ width: 180 }}
              min={0}
              value={rttMs}
              onChange={(v) => setRttMs(typeof v === 'number' ? v : null)}
              placeholder="40"
              addonAfter={t('毫秒 (ms)')}
            />
            <Button icon={<ClearOutlined />} onClick={clear}>{t('清空')}</Button>
          </Space>
          <Space wrap align="center">
            <Text type="secondary" style={{ fontSize: 12 }}>{t('快速示例:')}</Text>
            {BDP_PRESETS.map((p) => (
              <Button key={p.label} size="small" icon={<ThunderboltOutlined />} onClick={() => usePreset(p)}>
                {t(p.label)}
              </Button>
            ))}
          </Space>
          {invalid && <Text type="danger">{t('请输入大于 0 的带宽与往返时延')}</Text>}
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
            <Text type="secondary" style={{ fontSize: 12 }}>{t('窗口缩放 (Window Scale)')}:</Text>
            {result.needWindowScale
              ? <Tag color="orange">{tt('需要 (系数 {n})', { n: result.windowScale })}</Tag>
              : <Tag color="green">{t('不需要')}</Tag>}
          </Space>
          <Text type="secondary" style={{ display: 'block', marginTop: 8, fontSize: 12 }}>
            {tt('TCP 窗口字段只有 16 位 (最大 65535 字节), BDP 超过这个值时必须启用窗口缩放 (RFC 7323), 否则单连接吞吐会被窗口上限卡住。')}
          </Text>
        </Card>
      )}

      <Card size="small" title={t('计算公式')}>
        <Alert
          type="success"
          showIcon
          message={<Text strong style={{ fontFamily: 'monospace' }}>BDP (bytes) = 带宽 (bit/s) × RTT (ms) ÷ 1000 ÷ 8</Text>}
          description={(
            <Space direction="vertical" size={4}>
              <Text>{t('BDP 是 TCP 调优的核心概念: 对高速率、高延迟链路, 接收窗口小于 BDP 时实际吞吐量会被限制在 窗口 ÷ RTT 以内, 与链路带宽无关。')}</Text>
              <Text type="secondary">{t('例: 1 Gbit/s × 150 ms 的跨洋链路, BDP ≈ 17.5 MiB, 单连接窗口小于该值时跑不满带宽。')}</Text>
            </Space>
          )}
        />
        <Text type="secondary" style={{ display: 'block', marginTop: 8, fontSize: 12 }}>
          {t('在途数据包数 (MSS 1460 B)')}: BDP ÷ {MSS_BYTES}
        </Text>
      </Card>

      <Card size="small" title={t('典型 RTT 参考值')}>
        <Table<BdpReferenceRow>
          size="small"
          rowKey="scene"
          pagination={false}
          columns={refColumns}
          dataSource={RTT_REFERENCE}
        />
      </Card>

      <Card size="small" title={t('典型带宽参考值')}>
        <Table<BdpReferenceRow>
          size="small"
          rowKey="scene"
          pagination={false}
          columns={refColumns}
          dataSource={BANDWIDTH_REFERENCE}
        />
      </Card>
    </Space>
  );
};

export default BDPCalc;
