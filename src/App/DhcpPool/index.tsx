import { Alert, Card, Descriptions, Input, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { useLocale } from '../../hook/locale-context';
import { u } from './lang';
import { planDhcpPool, reservedToCidrs, DHCP_SAMPLE, DHCP_ERROR_TEXT } from './lib';
import type { DhcpReservedItem } from './lib';

const { Text } = Typography;
const { TextArea } = Input;

const DhcpPool: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const [ cidr, setCidr ] = useState(DHCP_SAMPLE.cidr);
  const [ gateway, setGateway ] = useState(DHCP_SAMPLE.gateway);
  const [ start, setStart ] = useState(DHCP_SAMPLE.start);
  const [ end, setEnd ] = useState(DHCP_SAMPLE.end);
  const [ excluded, setExcluded ] = useState(DHCP_SAMPLE.excludedText);
  const result = useMemo(() => planDhcpPool({ cidr, gateway, start, end, excludedText: excluded }), [ cidr, gateway, start, end, excluded ]);

  const columns: ColumnsType<DhcpReservedItem> = [
    { title: t('保留项'), dataIndex: 'label', render: (v: string) => <Text style={{ fontFamily: 'monospace' }}>{v}</Text> },
    { title: t('数量'), dataIndex: 'count', width: 80, align: 'right' },
    { title: t('位置'), key: 'inPool', width: 110, render: (_, r) => (r.inPool ? <Tag color="orange">{t('在池内')}</Tag> : <Tag>{t('池外')}</Tag>) },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message={t('DHCP 地址池规划器')}
        description={t('校验地址池范围、网关与排除地址，计算可用地址数。')}
      />
      <Card size="small">
        <Space wrap align="center" size={12}>
          <span>{t('子网 CIDR')}</span>
          <Input style={{ width: 160, fontFamily: 'monospace' }} value={cidr} onChange={(e) => setCidr(e.target.value)} />
          <span>{t('网关')}</span>
          <Input style={{ width: 140, fontFamily: 'monospace' }} value={gateway} onChange={(e) => setGateway(e.target.value)} />
          <span>{t('地址池起始')}</span>
          <Input style={{ width: 140, fontFamily: 'monospace' }} value={start} onChange={(e) => setStart(e.target.value)} />
          <span>{t('地址池结束')}</span>
          <Input style={{ width: 140, fontFamily: 'monospace' }} value={end} onChange={(e) => setEnd(e.target.value)} />
        </Space>
        <div style={{ marginTop: 12 }}>
          <div style={{ marginBottom: 4 }}>{t('排除地址 / 网段（每行一个，支持 CIDR）')}</div>
          <TextArea rows={4} value={excluded} onChange={(e) => setExcluded(e.target.value)} style={{ fontFamily: 'monospace' }} />
        </div>
        {result.errors.length > 0 && (
          <Alert
            style={{ marginTop: 12 }}
            type="error"
            showIcon
            message={result.errors.map((e) => t(DHCP_ERROR_TEXT[e] ?? e)).join('；')}
          />
        )}
        {result.warnings.length > 0 && (
          <Alert
            style={{ marginTop: 12 }}
            type="warning"
            showIcon
            message={result.warnings.map((w) => (w === 'smallSubnet'
              ? t('子网只有 /31 或 /32，可用地址极少')
              : `${t('排除地址超出本网段')}: ${w.split(':').slice(1).join(':')}`)).join('；')}
          />
        )}
        {result.invalidExclusions.length > 0 && (
          <Alert style={{ marginTop: 12 }} type="warning" showIcon message={`${t('非法排除项')}: ${result.invalidExclusions.join(', ')}`} />
        )}
      </Card>
      <Card size="small">
        <Descriptions
          size="small"
          bordered
          column={{ xs: 1, sm: 2 }}
          items={[
            { key: 'cidr', label: t('子网 CIDR'), children: <Text style={{ fontFamily: 'monospace' }}>{result.cidr || '—'}</Text> },
            { key: 'net', label: t('网络地址'), children: <Text style={{ fontFamily: 'monospace' }}>{result.network || '—'}</Text> },
            { key: 'bcast', label: t('广播地址'), children: <Text style={{ fontFamily: 'monospace' }}>{result.broadcast || '—'}</Text> },
            { key: 'subnetSize', label: t('子网地址总数'), children: result.subnetSize.toLocaleString() },
            { key: 'pool', label: t('地址池范围'), children: <Text style={{ fontFamily: 'monospace' }}>{`${result.poolStart} ~ ${result.poolEnd}`}</Text> },
            { key: 'poolSize', label: t('地址池总大小'), children: result.poolSize.toLocaleString() },
            { key: 'reserved', label: t('池内保留地址'), children: result.reservedInPool.toLocaleString() },
            { key: 'usable', label: t('可用地址数'), children: <Tag color={result.usable > 0 ? 'green' : 'red'} style={{ fontSize: 14 }}>{result.usable.toLocaleString()}</Tag> },
          ]}
        />
        <div style={{ marginTop: 12 }}>
          <Text type="secondary">{`${t('排除段 CIDR')}: `}</Text>
          <Space wrap size={4}>
            {reservedToCidrs(result).length
              ? reservedToCidrs(result).map((c) => <Tag key={c} style={{ fontFamily: 'monospace' }}>{c}</Tag>)
              : <Text type="secondary">—</Text>}
          </Space>
        </div>
      </Card>
      <Card size="small">
        <Table<DhcpReservedItem>
          size="small"
          rowKey={(r, i) => `${r.label}-${i}`}
          columns={columns}
          dataSource={result.reserved}
          pagination={false}
          scroll={{ x: 480 }}
        />
      </Card>
    </Space>
  );
};

export default DhcpPool;
