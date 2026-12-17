import { Alert, Card, Input, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import { classifyIpv4Batch, IP_CHECK_SAMPLE } from './lib';
import type { IpCategory, IpClassification } from './lib';

const { Text } = Typography;
const { TextArea } = Input;

const CATEGORY_COLOR: Record<IpCategory, string> = {
  public: 'green',
  private: 'blue',
  cgnat: 'purple',
  loopback: 'cyan',
  'link-local': 'orange',
  multicast: 'magenta',
  broadcast: 'red',
  documentation: 'gold',
  benchmark: 'lime',
  reserved: 'default',
  invalid: 'red',
};

const CATEGORY_LABEL: Record<IpCategory, string> = {
  public: '公网',
  private: '私网 (RFC 1918)',
  cgnat: 'CGNAT (运营商级 NAT)',
  loopback: '环回地址',
  'link-local': '链路本地',
  multicast: '组播地址',
  broadcast: '受限广播',
  documentation: '文档示例段',
  benchmark: '基准测试段',
  reserved: '保留地址',
  invalid: '非法地址',
};

const IpCheck: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ text, setText ] = useState(IP_CHECK_SAMPLE);
  const result = useMemo(() => classifyIpv4Batch(text), [ text ]);

  const columns: ColumnsType<IpClassification> = [
    { title: t('IP 地址'), dataIndex: 'ip', render: (v: string) => <Text style={{ fontFamily: 'monospace' }} strong>{v}</Text> },
    {
      title: t('类别'), dataIndex: 'category',
      render: (v: IpCategory) => <Tag color={CATEGORY_COLOR[v]}>{t(CATEGORY_LABEL[v])}</Tag>,
    },
    { title: t('所属网段'), dataIndex: 'range', render: (v: string) => <Text style={{ fontFamily: 'monospace' }}>{v || '—'}</Text> },
    { title: t('RFC'), dataIndex: 'rfc', width: 110 },
  ];

  const summaryItems = Object.entries(result.summary).filter(([, n]) => (n ?? 0) > 0) as Array<[IpCategory, number]>;

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message={t('公网/私网 IP 判断')}
        description={t('判断 IPv4 是公网、私网还是 CGNAT 等特殊段。')}
      />
      <Card size="small" title={t('IP 列表（每行一个，支持批量）')}>
        <TextArea rows={8} value={text} onChange={(e) => setText(e.target.value)} style={{ fontFamily: 'monospace' }} />
        {result.invalid.length > 0 && (
          <Alert style={{ marginTop: 12 }} type="warning" showIcon message={`${t('非法输入')}: ${result.invalid.join(', ')}`} />
        )}
      </Card>
      <Card size="small" title={`${t('汇总')} · ${tt('共 {n} 个地址', { n: result.rows.length })}`}>
        <Space wrap size={8}>
          {summaryItems.map(([cat, n]) => (
            <Tag key={cat} color={CATEGORY_COLOR[cat]}>{`${t(CATEGORY_LABEL[cat])}: ${n}`}</Tag>
          ))}
        </Space>
      </Card>
      <Card size="small">
        <Table<IpClassification>
          size="small"
          rowKey={(r, i) => `${r.input}-${i}`}
          columns={columns}
          dataSource={result.rows}
          pagination={result.rows.length > 50 ? { pageSize: 50 } : false}
          scroll={{ x: 620 }}
        />
      </Card>
    </Space>
  );
};

export default IpCheck;
