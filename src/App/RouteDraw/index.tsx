import { Alert, Card, Input, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { useLocale } from '../../hook/locale-context';
import { u } from './lang';
import { parseRouteLines, lookupRoute, routePathSteps, ROUTE_DRAW_SAMPLE } from './lib';
import type { RouteCandidate } from './lib';

const { Text } = Typography;
const { TextArea } = Input;

const RouteDraw: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const [ dest, setDest ] = useState('10.1.2.55');
  const [ table, setTable ] = useState(ROUTE_DRAW_SAMPLE);
  const parsed = useMemo(() => parseRouteLines(table), [ table ]);
  const lookup = useMemo(() => lookupRoute(dest, parsed.routes), [ dest, parsed ]);
  const steps = useMemo(() => routePathSteps(lookup.destination, lookup.matched), [ lookup ]);

  const columns: ColumnsType<RouteCandidate> = [
    {
      title: t('网段'), key: 'cidr',
      render: (_, c) => <Text style={{ fontFamily: 'monospace' }} strong={c.longest}>{c.route.cidr}</Text>,
    },
    { title: t('下一跳'), dataIndex: [ 'route', 'nextHop' ], render: (v: string) => <Text style={{ fontFamily: 'monospace' }}>{v}</Text> },
    { title: t('度量值'), dataIndex: [ 'route', 'metric' ], width: 80, align: 'right' },
    { title: t('接口'), dataIndex: [ 'route', 'iface' ], width: 80 },
    {
      title: t('结果'), key: 'result', width: 140,
      render: (_, c) => {
        if (c.longest) return <Tag color="green">{t('最长前缀')}</Tag>;
        if (c.matched) return <Tag color="blue">{t('命中')}</Tag>;
        return <Tag>{t('未命中')}</Tag>;
      },
    },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message={t('路由路径绘图器')}
        description={t('按路由表画出转发路径，演示最长前缀匹配。')}
      />
      <Card size="small">
        <Space wrap align="center">
          <span>{t('目的地址')}</span>
          <Input style={{ width: 200, fontFamily: 'monospace' }} value={dest} onChange={(e) => setDest(e.target.value)} />
          {lookup.matched && <Tag color="green">{`${t('最佳匹配')}: ${lookup.matched.cidr}`}</Tag>}
          {!lookup.matched && !lookup.error && <Tag color="red">{t('无匹配路由 (丢包)')}</Tag>}
        </Space>
        {lookup.error && <div style={{ marginTop: 8 }}><Text type="danger">{t('目的地址非法，请输入合法 IPv4 地址')}</Text></div>}
      </Card>
      <Card size="small" title={t('转发路径')}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          {steps.map((s, i) => (
            <Space key={`${s}-${i}`} size={8} align="center">
              <div style={{
                border: `2px solid ${i === 1 && lookup.matched ? '#52c41a' : '#1677ff'}`,
                background: i === 1 && lookup.matched ? '#f6ffed' : '#e6f4ff',
                borderRadius: 6,
                padding: '8px 12px',
                fontFamily: 'monospace',
                fontSize: 12,
              }}
              >
                {s}
              </div>
              {i < steps.length - 1 && <span style={{ color: '#8c8c8c' }}>→</span>}
            </Space>
          ))}
        </div>
        {parsed.invalid.length > 0 && (
          <Alert style={{ marginTop: 12 }} type="warning" showIcon message={`${t('无效行')}: ${parsed.invalid.join(', ')}`} />
        )}
        {parsed.duplicateCidrs.length > 0 && (
          <Alert style={{ marginTop: 12 }} type="warning" showIcon message={`${t('重复网段')}: ${parsed.duplicateCidrs.join(', ')}`} />
        )}
      </Card>
      <Card size="small" title={t('路由表候选')}>
        <Table<RouteCandidate>
          size="small"
          rowKey={(c, i) => `${c.route.cidr}-${c.route.nextHop}-${i}`}
          columns={columns}
          dataSource={lookup.candidates}
          pagination={false}
          scroll={{ x: 640 }}
        />
      </Card>
      <Card size="small" title={t('路由表（每行: CIDR 下一跳 [度量值] [接口]）')}>
        <TextArea rows={7} value={table} onChange={(e) => setTable(e.target.value)} style={{ fontFamily: 'monospace' }} />
      </Card>
    </Space>
  );
};

export default RouteDraw;
