import { Alert, Card, Input, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import { visualizeVlans, VLAN_VIS_SAMPLE, VLAN_DOMAIN_COLORS } from './lib';
import type { VlanPortConfig } from './lib';

const { Text } = Typography;
const { TextArea } = Input;

const VlanVisualizer: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ text, setText ] = useState(VLAN_VIS_SAMPLE);
  const result = useMemo(() => visualizeVlans(text), [ text ]);

  const columns: ColumnsType<VlanPortConfig> = [
    { title: t('端口'), dataIndex: 'port', render: (v: string) => <Text strong style={{ fontFamily: 'monospace' }}>{v}</Text> },
    { title: t('模式'), dataIndex: 'mode', width: 100, render: (v: string) => <Tag color={v === 'trunk' ? 'purple' : 'blue'}>{v}</Tag> },
    { title: t('VLAN'), key: 'vlan', width: 90, render: (_, p) => (p.mode === 'access' ? p.vlan : '—') },
    { title: t('允许 VLAN'), key: 'allowed', render: (_, p) => <Space wrap size={4}>{p.allowed.map((v) => <Tag key={v}>{v}</Tag>)}</Space> },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message={t('VLAN 隔离可视化')}
        description={t('编排端口 VLAN 与 Trunk，画出广播域隔离。')}
      />
      <Card size="small" title={t('端口编排（每行: 端口 access/trunk VLAN）')}>
        <TextArea rows={8} value={text} onChange={(e) => setText(e.target.value)} style={{ fontFamily: 'monospace' }} placeholder={t('格式示例: Gi0/1 access 10 / Gi0/24 trunk 10,20,30')} />
        {result.invalid.length > 0 && (
          <Alert style={{ marginTop: 12 }} type="warning" showIcon message={`${t('无效行')}: ${result.invalid.join(', ')}`} />
        )}
        {result.errors.length > 0 && (
          <Alert style={{ marginTop: 12 }} type="warning" showIcon message={`${t('重复端口已忽略')}: ${result.errors.join(', ')}`} />
        )}
      </Card>
      <Card size="small">
        <Space wrap size={8}>
          <Tag color="blue">{`${t('广播域数量')}: ${result.broadcastDomainCount}`}</Tag>
          <Tag>{`${t('端口总数')}: ${result.ports.length}`}</Tag>
          <Tag color="purple">{`${t('Trunk 端口')}: ${result.trunkPorts.join(', ') || '—'}`}</Tag>
          <Tag color="cyan">{`${t('Trunk 承载 VLAN')}: ${result.trunkVlans.join(', ') || '—'}`}</Tag>
        </Space>
        <div style={{ marginTop: 12 }}>
          <Text type="secondary" style={{ fontSize: 12 }}>{t('不同 VLAN 的 Access 端口互相隔离，Trunk 端口同时承载多个 VLAN。')}</Text>
        </div>
      </Card>
      <Card size="small" title={t('广播域隔离视图')}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 12 }}>
          {result.domains.map((d, i) => {
            const color = VLAN_DOMAIN_COLORS[i % VLAN_DOMAIN_COLORS.length];
            return (
              <div key={d.vlan} style={{ border: `2px solid ${color}`, borderRadius: 6, padding: 10, background: '#fff' }}>
                <div style={{ fontWeight: 600, color, marginBottom: 8 }}>{tt('广播域 {v}', { v: d.vlan })}</div>
                <div style={{ fontSize: 12, marginBottom: 6 }}>
                  <Text type="secondary">{`${t('Access 端口')}: `}</Text>
                  <Space wrap size={4}>
                    {d.accessPorts.length ? d.accessPorts.map((p) => <Tag key={p} color={color} style={{ fontFamily: 'monospace' }}>{p}</Tag>) : <Text type="secondary">—</Text>}
                  </Space>
                </div>
                <div style={{ fontSize: 12 }}>
                  <Text type="secondary">{`${t('Trunk 端口')}: `}</Text>
                  <Space wrap size={4}>
                    {d.trunkPorts.length ? d.trunkPorts.map((p) => <Tag key={p} color="purple" style={{ fontFamily: 'monospace' }}>{p}</Tag>) : <Text type="secondary">—</Text>}
                  </Space>
                </div>
              </div>
            );
          })}
        </div>
        <div style={{ marginTop: 8 }}>
          <Text type="secondary" style={{ fontSize: 12 }}>{t('无 Access 端口的 VLAN 不计入广播域数量')}</Text>
        </div>
      </Card>
      <Card size="small" title={t('端口清单')}>
        <Table<VlanPortConfig>
          size="small"
          rowKey="port"
          columns={columns}
          dataSource={result.ports}
          pagination={false}
          scroll={{ x: 560 }}
        />
      </Card>
    </Space>
  );
};

export default VlanVisualizer;
