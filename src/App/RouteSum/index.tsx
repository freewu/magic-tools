import { Alert, Card, Input, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import { summarizeRoutes, ROUTE_SAMPLE } from './lib';
import type { RouteSumSummaryRow, RouteSummaryRow } from './lib';

const { Text } = Typography;
const { TextArea } = Input;

const RouteSum: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ text, setText ] = useState(ROUTE_SAMPLE);
  const result = useMemo(() => summarizeRoutes(text), [ text ]);

  const inputCols: ColumnsType<RouteSummaryRow> = [
    { title: t('原始网段'), dataIndex: 'input', render: (v: string) => <Text style={{ fontFamily: 'monospace' }}>{v}</Text> },
    { title: t('网段'), dataIndex: 'cidr', render: (v: string) => <Text style={{ fontFamily: 'monospace' }}>{v}</Text> },
    { title: t('起始地址'), dataIndex: 'start', render: (v: string) => <Text style={{ fontFamily: 'monospace' }}>{v}</Text> },
    { title: t('结束地址'), dataIndex: 'end', render: (v: string) => <Text style={{ fontFamily: 'monospace' }}>{v}</Text> },
    { title: t('地址数'), dataIndex: 'total', align: 'right', render: (v: number) => v.toLocaleString() },
  ];

  const summaryCols: ColumnsType<RouteSumSummaryRow> = [
    { title: t('网段'), dataIndex: 'cidr', render: (v: string) => <Text strong style={{ fontFamily: 'monospace' }} copyable>{v}</Text> },
    { title: t('起始地址'), dataIndex: 'start', render: (v: string) => <Text style={{ fontFamily: 'monospace' }}>{v}</Text> },
    { title: t('结束地址'), dataIndex: 'end', render: (v: string) => <Text style={{ fontFamily: 'monospace' }}>{v}</Text> },
    { title: t('地址数'), dataIndex: 'total', align: 'right', render: (v: number) => v.toLocaleString() },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message={t('路由汇总计算器')}
        description={t('输入多个网段，计算可汇总的最小 CIDR 路由。')}
      />
      <Card size="small" title={t('输入网段（每行一个，或空格/逗号分隔）')}>
        <TextArea rows={6} value={text} onChange={(e) => setText(e.target.value)} style={{ fontFamily: 'monospace' }} />
      </Card>
      {result.invalid.length > 0 && (
        <Alert type="warning" showIcon message={`${t('无效输入')}: ${result.invalid.join(', ')}`} />
      )}
      <Card size="small" title={<Space><span>{t('汇总路由')}</span><Tag color="blue">{tt('汇总后 {n} 条路由，覆盖 {total} 个地址', { n: result.summary.length, total: result.summaryAddresses.toLocaleString() })}</Tag></Space>}>
        {result.summary.length ? (
          <Table<RouteSumSummaryRow>
            size="small"
            rowKey="cidr"
            columns={summaryCols}
            dataSource={result.summary}
            pagination={false}
            scroll={{ x: 700 }}
          />
        ) : <Text type="secondary">{t('无有效网段')}</Text>}
      </Card>
      <Card size="small" title={t('原始网段')}>
        <Table<RouteSummaryRow>
          size="small"
          rowKey={(r, i) => `${r.input}-${i}`}
          columns={inputCols}
          dataSource={result.inputRows}
          pagination={false}
          scroll={{ x: 700 }}
        />
      </Card>
    </Space>
  );
};

export default RouteSum;
