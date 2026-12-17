import { Alert, Button, Card, Input, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import { lookupProtocol, PROTOCOL_QUICK } from './lib';
import type { IpProtocolEntry } from './lib';

const { Text } = Typography;

const IpProtocol: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ query, setQuery ] = useState('');
  const result = useMemo(() => lookupProtocol(query), [ query ]);

  const columns: ColumnsType<IpProtocolEntry> = [
    { title: t('协议号'), dataIndex: 'number', width: 90, render: (v: number) => <Tag color="blue">{v}</Tag> },
    { title: t('关键字'), dataIndex: 'keyword', width: 140, render: (v: string) => <Text style={{ fontFamily: 'monospace' }}>{v}</Text> },
    { title: t('名称'), dataIndex: 'name' },
    { title: t('RFC'), dataIndex: 'rfc', width: 120 },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message={t('IP 协议号查询')}
        description={t('按协议号或名称双向查 IANA 协议表与 RFC。')}
      />
      <Card size="small">
        <Space wrap align="center">
          <Input
            style={{ width: 300 }}
            allowClear
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('搜索协议号或名称（如 6、TCP、icmp）')}
          />
          <Tag color="blue">{tt('匹配 {n} 条', { n: result.matches.length })}</Tag>
        </Space>
        <Space wrap style={{ marginTop: 12 }} align="center">
          <Text type="secondary" style={{ fontSize: 12 }}>{t('快速查询:')}</Text>
          {PROTOCOL_QUICK.map((q) => (
            <Button key={q} size="small" onClick={() => setQuery(q)}>{q}</Button>
          ))}
        </Space>
      </Card>
      <Card size="small">
        {result.matches.length ? (
          <Table<IpProtocolEntry>
            size="small"
            rowKey="number"
            columns={columns}
            dataSource={result.matches}
            pagination={false}
            scroll={{ x: 620 }}
          />
        ) : <Text type="secondary">{t('未找到匹配的协议')}</Text>}
      </Card>
    </Space>
  );
};

export default IpProtocol;
