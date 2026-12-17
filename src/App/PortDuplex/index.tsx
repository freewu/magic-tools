import { Alert, Button, Card, Input, InputNumber, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import { parsePortLines, formatSpeed, PORT_SAMPLE, SPEED_PRESETS } from './lib';
import type { PortRow } from './lib';

const { Text } = Typography;
const { TextArea } = Input;

const PortDuplex: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ text, setText ] = useState(PORT_SAMPLE);
  const [ expectedSpeed, setExpectedSpeed ] = useState<number | null>(1000);
  const result = useMemo(() => parsePortLines(text, expectedSpeed ?? 1000), [ text, expectedSpeed ]);

  const columns: ColumnsType<PortRow> = [
    { title: t('端口'), dataIndex: 'port', render: (v: string) => <Text strong style={{ fontFamily: 'monospace' }}>{v}</Text> },
    { title: t('速率'), dataIndex: 'speed', render: (v: number) => <Tag color={v === result.expectedSpeed ? 'blue' : 'red'}>{`${formatSpeed(v)} (${v})`}</Tag> },
    { title: t('双工'), dataIndex: 'duplex', render: (v: string, r) => v === 'full'
      ? <Tag color="green">{t('全双工')}</Tag>
      : <Tag color="orange">{`${t('半双工')} (${t('半双工告警')})`}</Tag> },
    {
      title: t('状态'), key: 'status',
      render: (_, r) => (
        <Space wrap size={4}>
          {r.status === 'ok' && <Tag color="green">{t('正常')}</Tag>}
          {r.speedMismatch && <Tag color="red">{t('速率不匹配')}</Tag>}
          {r.halfDuplex && <Tag color="orange">{t('半双工告警')}</Tag>}
        </Space>
      ),
    },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message={t('端口速率双工看板')}
        description={t('录入端口速率与双工，标出半双工与速率不匹配。')}
      />
      <Card
        size="small"
        title={t('端口列表（每行: 端口 速率 双工）')}
        extra={<Space wrap align="center" size={8}>
          <span>{t('期望速率')}</span>
          <InputNumber min={1} value={expectedSpeed} onChange={(v) => setExpectedSpeed(v)} style={{ width: 100 }} />
          {SPEED_PRESETS.map((s) => (
            <Button key={s} size="small" onClick={() => setExpectedSpeed(s)}>{formatSpeed(s)}</Button>
          ))}
        </Space>}
      >
        <TextArea rows={7} value={text} onChange={(e) => setText(e.target.value)} style={{ fontFamily: 'monospace' }} placeholder={t('示例: Gi0/1 1000 full')} />
        {result.invalid.length > 0 && (
          <Alert style={{ marginTop: 12 }} type="warning" showIcon message={`${t('无效行')}: ${result.invalid.join(', ')}`} />
        )}
      </Card>
      <Alert
        type={result.summary.speedMismatch ? 'error' : result.summary.halfDuplex ? 'warning' : 'success'}
        showIcon
        message={tt('共 {n} 个端口，正常 {ok}，半双工 {half}，速率不匹配 {mismatch}', {
          n: result.summary.total,
          ok: result.summary.ok,
          half: result.summary.halfDuplex,
          mismatch: result.summary.speedMismatch,
        })}
      />
      <Card size="small">
        <Table<PortRow>
          size="small"
          rowKey="port"
          columns={columns}
          dataSource={result.rows}
          pagination={false}
          scroll={{ x: 640 }}
        />
      </Card>
    </Space>
  );
};

export default PortDuplex;
