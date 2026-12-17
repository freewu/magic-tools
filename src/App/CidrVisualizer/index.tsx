import { Alert, Card, Input, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { intToIpv4 } from '../../lib/netaddr';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import { visualizeCidrs, CIDR_VIS_SAMPLE } from './lib';
import type { CidrBar, OverlapPair } from './lib';

const { Text } = Typography;
const { TextArea } = Input;

const CidrVisualizer: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ text, setText ] = useState(CIDR_VIS_SAMPLE);
  const result = useMemo(() => visualizeCidrs(text), [ text ]);

  const barCols: ColumnsType<CidrBar> = [
    {
      title: t('地址空间'), dataIndex: 'cidr',
      render: (v: string, r) => (
        <Space size={6}>
          <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 2, background: r.color }} />
          <Text style={{ fontFamily: 'monospace' }}>{v}</Text>
        </Space>
      ),
    },
    { title: t('范围'), key: 'range', render: (_, r) => <Text style={{ fontFamily: 'monospace' }}>{`${intToIpv4(r.start)} ~ ${intToIpv4(r.end)}`}</Text> },
    { title: t('地址数'), dataIndex: 'size', align: 'right', render: (v: number) => v.toLocaleString() },
    { title: t('重叠对象'), key: 'overlaps', render: (_, r) => (r.overlapWith.length ? r.overlapWith.map((i) => result.bars[i]?.cidr).join(', ') : <Tag color="green">{t('无重叠')}</Tag>) },
  ];

  const pairCols: ColumnsType<OverlapPair> = [
    { title: t('网段 A'), dataIndex: 'a', render: (v: string) => <Text style={{ fontFamily: 'monospace' }}>{v}</Text> },
    { title: t('网段 B'), dataIndex: 'b', render: (v: string) => <Text style={{ fontFamily: 'monospace' }}>{v}</Text> },
    { title: t('重叠范围'), key: 'range', render: (_, p) => <Text style={{ fontFamily: 'monospace' }}>{`${p.overlapStart} ~ ${p.overlapEnd}`}</Text> },
    { title: t('重叠地址数'), dataIndex: 'overlapSize', align: 'right', render: (v: number) => v.toLocaleString() },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message={t('CIDR 地址空间可视化')}
        description={t('把网段画成地址空间色块，看出重叠与浪费。')}
      />
      <Card size="small" title={t('输入网段（每行一个 CIDR）')}>
        <TextArea rows={6} value={text} onChange={(e) => setText(e.target.value)} style={{ fontFamily: 'monospace' }} />
        {result.invalid.length > 0 && (
          <Alert style={{ marginTop: 12 }} type="warning" showIcon message={`${t('无效输入')}: ${result.invalid.join(', ')}`} />
        )}
      </Card>
      {result.bars.length > 0 && (
        <>
          <Card
            size="small"
            title={tt('共 {n} 个网段，跨度 {span} 个地址', { n: result.bars.length, span: result.spanSize.toLocaleString() })}
            extra={<Space wrap>
              <Tag color="blue">{`${t('分配总数')}: ${result.totalAssigned.toLocaleString()}`}</Tag>
              <Tag color="green">{`${t('去重覆盖')}: ${result.unionSize.toLocaleString()}`}</Tag>
              <Tag color={result.overlapSize ? 'red' : 'default'}>{`${t('重叠地址')}: ${result.overlapSize.toLocaleString()}`}</Tag>
              <Tag color="purple">{tt('地址空间占比 {p}%', { p: result.utilizationPercent.toFixed(1) })}</Tag>
            </Space>}
          >
            <Text type="secondary" style={{ fontFamily: 'monospace', fontSize: 12 }}>{result.spanStart} ~ {result.spanEnd}</Text>
            <div style={{ position: 'relative', height: 110, marginTop: 8, background: '#fafafa', border: '1px solid #f0f0f0', borderRadius: 4 }}>
              {result.bars.map((b, i) => (
                <div
                  key={`${b.cidr}-${i}`}
                  title={`${b.cidr}: ${b.size.toLocaleString()} addresses`}
                  style={{
                    position: 'absolute',
                    left: `${b.leftPercent}%`,
                    width: `max(${b.widthPercent}%, 2px)`,
                    top: 6 + (i % 5) * 20,
                    height: 18,
                    background: b.color,
                    opacity: 0.82,
                    borderRadius: 3,
                    color: '#fff',
                    fontSize: 11,
                    lineHeight: '18px',
                    padding: '0 4px',
                    overflow: 'hidden',
                    whiteSpace: 'nowrap',
                    boxSizing: 'border-box',
                  }}
                >
                  {b.cidr}
                </div>
              ))}
            </div>
            <Table<CidrBar>
              style={{ marginTop: 12 }}
              size="small"
              rowKey={(r) => `${r.cidr}-${r.index}`}
              columns={barCols}
              dataSource={result.bars}
              pagination={false}
              scroll={{ x: 760 }}
            />
          </Card>
          <Card size="small" title={t('重叠明细')}>
            {result.overlapPairs.length ? (
              <Table<OverlapPair>
                size="small"
                rowKey={(p, i) => `${p.a}-${p.b}-${i}`}
                columns={pairCols}
                dataSource={result.overlapPairs}
                pagination={false}
                scroll={{ x: 720 }}
              />
            ) : <Text type="secondary">{t('未发现重叠')}</Text>}
          </Card>
        </>
      )}
    </Space>
  );
};

export default CidrVisualizer;
