import { Alert, Button, Card, Checkbox, InputNumber, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import { fragmentPacket, MTU_PRESETS } from './lib';
import type { FragmentRow, MtuError } from './lib';

const { Text } = Typography;

const MtuFragment: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ packetSize, setPacketSize ] = useState<number | null>(1500);
  const [ mtu, setMtu ] = useState<number | null>(576);
  const [ df, setDf ] = useState(false);
  const result = useMemo(() => fragmentPacket(packetSize ?? 0, mtu ?? 0, df), [ packetSize, mtu, df ]);

  const errors: Record<MtuError, string> = {
    invalidPacket: t('报文非法：长度需大于 20 且不超过 65535'),
    invalidMtu: t('MTU 非法：需大于 20 且不超过 65535'),
    tooLarge: '',
  };

  const columns: ColumnsType<FragmentRow> = [
    { title: t('分片'), dataIndex: 'index', width: 60, render: (v: number) => <Tag color="blue">#{v + 1}</Tag> },
    { title: t('净荷 (字节)'), dataIndex: 'payloadSize', align: 'right' },
    { title: t('总长度'), dataIndex: 'totalLength', align: 'right' },
    { title: t('偏移 (8字节为单位)'), dataIndex: 'offsetUnits', align: 'right' },
    { title: t('净荷字节范围'), key: 'range', render: (_, r) => <Text style={{ fontFamily: 'monospace' }}>{`${r.rangeStart} ~ ${r.rangeEnd}`}</Text> },
    { title: t('MF'), dataIndex: 'mf', width: 70, render: (v: boolean) => <Tag color={v ? 'orange' : 'default'}>{v ? t('是') : t('否')}</Tag> },
    { title: t('DF'), dataIndex: 'df', width: 70, render: (v: boolean) => <Tag color={v ? 'red' : 'default'}>{v ? t('是') : t('否')}</Tag> },
  ];

  const barColors = [ '#1677ff', '#13c2c2', '#52c41a', '#faad14', '#eb2f96', '#722ed1' ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message={t('MTU 分片可视化')}
        description={t('设定 MTU 与报文大小，演示 IPv4 分片与 DF 置位。')}
      />
      <Card size="small">
        <Space wrap align="center" size={16}>
          <span>{t('报文总长度 (字节)')}</span>
          <InputNumber min={21} max={65535} value={packetSize} onChange={(v) => setPacketSize(v)} />
          <span>{t('MTU (字节)')}</span>
          <InputNumber min={21} max={65535} value={mtu} onChange={(v) => setMtu(v)} />
          <Checkbox checked={df} onChange={(e) => setDf(e.target.checked)}>{t('禁止分片 DF')}</Checkbox>
        </Space>
        <Space wrap style={{ marginTop: 12 }} align="center">
          <Text type="secondary" style={{ fontSize: 12 }}>{t('快速 MTU:')}</Text>
          {MTU_PRESETS.map((m) => (
            <Button key={m} size="small" onClick={() => setMtu(m)}>{m}</Button>
          ))}
        </Space>
        {result.error && result.error !== 'tooLarge' && (
          <div style={{ marginTop: 12 }}><Text type="danger">{errors[result.error]}</Text></div>
        )}
      </Card>
      {!result.error && (
        <>
          <Card size="small">
            <Space wrap size={8}>
              {!result.fragmented && !result.dropped && <Tag color="green">{t('无需分片')}</Tag>}
              {result.fragmented && <Tag color="orange">{t('需要分片')}</Tag>}
              {result.dropped && <Tag color="red">{t('已被丢弃')}</Tag>}
              <Tag>{`${t('分片数')}: ${result.fragments.length}`}</Tag>
              {!result.dropped && <Tag>{`${t('净荷长度')}: ${result.payloadSize}`}</Tag>}
              {result.fragmented && <Tag>{`${t('每片最大净荷')}: ${result.maxPayloadPerFragment}`}</Tag>}
            </Space>
            {result.dropped && (
              <Alert
                style={{ marginTop: 12 }}
                type="error"
                showIcon
                message={`${t('ICMP 差错报文')}: ${result.icmpMessage}`}
              />
            )}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 12 }}>
              {result.dropped ? (
                <div style={{ flex: '1 1 100%', padding: 12, background: '#fff1f0', borderRadius: 4, border: '1px solid #ffccc7' }}>
                  <Text type="danger">{`${t('报文头部')} + payload (${result.payloadSize}) — ${t('已被丢弃')}`}</Text>
                </div>
              ) : result.fragments.map((f, i) => (
                <div
                  key={f.index}
                  style={{
                    flex: `${f.totalLength} 1 0`,
                    minWidth: 140,
                    border: `1px solid ${barColors[i % barColors.length]}`,
                    borderRadius: 4,
                    overflow: 'hidden',
                    fontSize: 12,
                  }}
                >
                  <div style={{ background: '#f5f5f5', padding: '4px 8px', fontFamily: 'monospace' }}>
                    {`${t('报文头部')} (20) + ${f.payloadSize} = ${f.totalLength}`}
                  </div>
                  <div style={{ background: barColors[i % barColors.length], color: '#fff', padding: '6px 8px' }}>
                    <div>{`#${f.index + 1} ${t('片偏移')}: ${f.offsetUnits}`}</div>
                    <div>{`MF=${f.mf ? 1 : 0} · ${tt('净荷字节范围')}: ${f.rangeStart}~${f.rangeEnd}`}</div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
          {result.fragments.length > 0 && (
            <Card size="small">
              <Table<FragmentRow>
                size="small"
                rowKey="index"
                columns={columns}
                dataSource={result.fragments}
                pagination={false}
                scroll={{ x: 760 }}
              />
            </Card>
          )}
        </>
      )}
    </Space>
  );
};

export default MtuFragment;
