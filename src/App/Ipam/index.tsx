import { Alert, Button, Card, Input, InputNumber, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import { planIpam, IPAM_SAMPLE, IPAM_PREFIXES } from './lib';
import type { IpamAllocationRow, IpamFreeRange } from './lib';

const { Text } = Typography;
const { TextArea } = Input;

const Ipam: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ base, setBase ] = useState(IPAM_SAMPLE.base);
  const [ alloc, setAlloc ] = useState(IPAM_SAMPLE.allocations);
  const [ nextPrefix, setNextPrefix ] = useState<number | null>(IPAM_SAMPLE.nextPrefix);
  const result = useMemo(() => planIpam(base, alloc, nextPrefix ?? 24), [ base, alloc, nextPrefix ]);

  const allocCols: ColumnsType<IpamAllocationRow> = [
    { title: t('名称'), dataIndex: 'name', render: (v: string) => <Text strong>{v}</Text> },
    { title: t('网段'), dataIndex: 'cidr', render: (v: string, r) => <Text style={{ fontFamily: 'monospace' }}>{r.valid ? v : r.input}</Text> },
    { title: t('地址数'), dataIndex: 'size', align: 'right', render: (v: number, r) => (r.valid ? v.toLocaleString() : '—') },
    {
      title: t('状态'), key: 'status',
      render: (_, r) => {
        if (!r.valid) return <Tag color="red">{t('无效行')}</Tag>;
        if (!r.insideBase) return <Tag color="orange">{t('超出基础网段')}</Tag>;
        if (r.overlap) return <Tag color="red">{t('重叠')}</Tag>;
        return <Tag color="green">{t('正常')}</Tag>;
      },
    },
  ];

  const freeCols: ColumnsType<IpamFreeRange> = [
    { title: t('范围'), key: 'range', render: (_, r) => <Text style={{ fontFamily: 'monospace' }}>{`${r.start} ~ ${r.end}`}</Text> },
    { title: t('大小'), dataIndex: 'size', align: 'right', render: (v: number) => v.toLocaleString() },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message={t('IPAM 地址规划器')}
        description={t('管理基础网段内的子网分配，检测重叠并寻找下一个可用子网。')}
      />
      <Card size="small">
        <Space wrap align="center" size={12}>
          <span>{t('基础网段 CIDR')}</span>
          <Input style={{ width: 200, fontFamily: 'monospace' }} value={base} onChange={(e) => setBase(e.target.value)} />
          <span>{t('期望下一个子网前缀')}</span>
          <InputNumber min={0} max={32} value={nextPrefix} onChange={(v) => setNextPrefix(v)} />
          {IPAM_PREFIXES.map((p) => (
            <Button key={p} size="small" onClick={() => setNextPrefix(p)}>{`/${p}`}</Button>
          ))}
        </Space>
        <div style={{ marginTop: 12 }}>
          <div style={{ marginBottom: 4 }}>{t('子网分配（每行: 名称 CIDR）')}</div>
          <TextArea rows={7} value={alloc} onChange={(e) => setAlloc(e.target.value)} style={{ fontFamily: 'monospace' }} />
        </div>
        {result.error && <Alert style={{ marginTop: 12 }} type="error" showIcon message={t('基础网段非法')} />}
        {result.invalidLines.length > 0 && (
          <Alert style={{ marginTop: 12 }} type="warning" showIcon message={`${t('无效行')}: ${result.invalidLines.join(', ')}`} />
        )}
        {result.overlaps.length > 0 && (
          <Alert style={{ marginTop: 12 }} type="warning" showIcon message={`${t('重叠')}: ${result.overlaps.map((o) => `${o.a} ↔ ${o.b}`).join('; ')}`} />
        )}
      </Card>
      {result.base && (
        <>
          <Card size="small">
            <Space wrap size={8}>
              <Tag color="blue">{`${result.base.cidr}`}</Tag>
              <Tag>{`${t('地址总数')}: ${result.base.size.toLocaleString()}`}</Tag>
              <Tag color="orange">{`${t('已分配')}: ${result.allocatedSize.toLocaleString()}`}</Tag>
              <Tag color="green">{`${t('空闲')}: ${result.freeSize.toLocaleString()}`}</Tag>
              <Tag color="purple">{`${t('利用率')}: ${result.utilizationPercent.toFixed(2)}%`}</Tag>
            </Space>
            <div style={{ marginTop: 12 }}>
              <Space wrap>
                <Text strong>{`${t('下一个可用子网')}: `}</Text>
                {result.nextFree
                  ? <Tag color="green" style={{ fontFamily: 'monospace' }}>{result.nextFree}</Tag>
                  : <Tag color="red">{t('无可用子网')}</Tag>}
              </Space>
            </div>
          </Card>
          <Card size="small" title={t('分配清单')}>
            <Table<IpamAllocationRow>
              size="small"
              rowKey={(r, i) => `${r.input}-${i}`}
              columns={allocCols}
              dataSource={result.allocations}
              pagination={false}
              scroll={{ x: 640 }}
            />
          </Card>
          <Card size="small" title={t('空闲范围')}>
            <Table<IpamFreeRange>
              size="small"
              rowKey={(r, i) => `${r.start}-${i}`}
              columns={freeCols}
              dataSource={result.freeRanges}
              pagination={result.freeRanges.length > 50 ? { pageSize: 50 } : false}
              scroll={{ x: 480 }}
            />
          </Card>
        </>
      )}
    </Space>
  );
};

export default Ipam;
