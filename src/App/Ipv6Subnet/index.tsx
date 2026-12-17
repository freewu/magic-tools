import { Alert, Button, Card, Descriptions, Input, InputNumber, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import { calcIpv6Subnet, IPV6_SAMPLE, IPV6_SUBNET_LIMIT } from './lib';
import type { Ipv6SubnetRow } from './lib';

const { Text } = Typography;

const Ipv6Subnet: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ input, setInput ] = useState('2001:db8::/32');
  const [ target, setTarget ] = useState<number | null>(48);
  const outcome = useMemo(() => calcIpv6Subnet(input, target), [ input, target ]);
  const ok = !('error' in outcome);

  const errMsg = (code: string): string => {
    if (code === 'invalidInput') return t('无法解析 IPv6 前缀');
    if (code === 'targetTooSmall') return t('目标前缀不能小于原前缀');
    return t('目标前缀必须在 0-128 之间');
  };

  const columns: ColumnsType<Ipv6SubnetRow> = [
    { title: t('序号'), dataIndex: 'index', width: 70 },
    { title: t('网段 (CIDR)'), dataIndex: 'cidr', render: (v: string) => <Text style={{ fontFamily: 'monospace' }} copyable>{v}</Text> },
    { title: t('压缩'), dataIndex: 'compressed', render: (v: string) => <Text style={{ fontFamily: 'monospace' }}>{v}</Text> },
    { title: t('展开'), dataIndex: 'full', render: (v: string) => <Text style={{ fontFamily: 'monospace', fontSize: 12 }}>{v}</Text> },
  ];

  const items = ok ? [
    { key: 'compressed', label: t('压缩形式'), value: `${outcome.compressed}/${outcome.prefix}` },
    { key: 'full', label: t('完整展开'), value: outcome.full },
    { key: 'network', label: t('网络地址'), value: outcome.networkCidr },
    { key: 'prefix', label: t('前缀长度'), value: `/${outcome.prefix}` },
    { key: 'count', label: t('子网数量'), value: outcome.subnetCount },
    { key: 'total', label: t('地址总数'), value: outcome.totalAddresses },
    { key: 'range', label: t('地址范围'), value: `${outcome.rangeStart} ~ ${outcome.rangeEnd}` },
  ].map((d) => ({
    key: d.key,
    label: d.label,
    children: <Text style={{ fontFamily: 'monospace', wordBreak: 'break-all' }}>{d.value}</Text>,
  })) : [];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message={t('IPv6 子网计算器')}
        description={t('输入 IPv6 前缀，算子网并做压缩、展开。')}
      />
      <Card size="small">
        <Space wrap align="center" size={12}>
          <span>{t('IPv6 地址 / 前缀')}</span>
          <Input
            style={{ width: 260, fontFamily: 'monospace' }}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="2001:db8::/32"
          />
          <span>{t('目标子网前缀')}</span>
          <InputNumber min={0} max={128} value={target} onChange={(v) => setTarget(typeof v === 'number' ? v : null)} />
        </Space>
        <Space wrap style={{ marginTop: 12 }} align="center">
          <Text type="secondary" style={{ fontSize: 12 }}>{t('快速示例:')}</Text>
          {IPV6_SAMPLE.map((s) => (
            <Button key={s} size="small" onClick={() => setInput(s)}>{s}</Button>
          ))}
        </Space>
        {!ok && <div style={{ marginTop: 12 }}><Text type="danger">{errMsg(outcome.error)}</Text></div>}
      </Card>
      {ok && (
        <>
          <Card size="small" title={<Tag color="blue">{outcome.networkCidr}</Tag>}>
            <Descriptions size="small" bordered column={1} items={items} />
          </Card>
          <Card
            size="small"
            title={tt('子网列表（前 {n} 个）', { n: IPV6_SUBNET_LIMIT })}
            extra={outcome.truncated ? <Tag color="orange">{tt('共 {n} 个，仅展示前 {shown} 个', { n: outcome.subnetCount, shown: outcome.subnets.length })}</Tag> : null}
          >
            <Table<Ipv6SubnetRow>
              size="small"
              rowKey="index"
              columns={columns}
              dataSource={outcome.subnets}
              pagination={false}
              scroll={{ x: 960 }}
            />
          </Card>
        </>
      )}
    </Space>
  );
};

export default Ipv6Subnet;
