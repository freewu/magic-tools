import { Alert, Button, Card, Input, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { useLocale } from '../../hook/locale-context';
import { intToIpv4 } from '../../lib/netaddr';
import { u, uT } from './lang';
import { detectCidrOverlaps, overlapReportCsv, CIDR_OVERLAP_SAMPLE } from './lib';
import type { CidrInputRow, OverlapGroup, OverlapPair } from './lib';

const { Text } = Typography;
const { TextArea } = Input;

const CidrOverlap: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ text, setText ] = useState(CIDR_OVERLAP_SAMPLE);
  const result = useMemo(() => detectCidrOverlaps(text), [ text ]);

  const rowCols: ColumnsType<CidrInputRow> = [
    { title: t('网段'), dataIndex: 'input', render: (v: string, r) => <Text style={{ fontFamily: 'monospace' }}>{r.valid ? r.cidr : v}</Text> },
    { title: t('状态'), key: 'status', width: 80, render: (_, r) => (r.valid ? <Tag color="green">{t('有效')}</Tag> : <Tag color="red">{t('无效')}</Tag>) },
    { title: t('范围'), key: 'range', render: (_, r) => (r.valid ? <Text style={{ fontFamily: 'monospace' }}>{`${intToIpv4(r.start)} ~ ${intToIpv4(r.end)}`}</Text> : '—') },
    { title: t('地址数'), dataIndex: 'size', align: 'right', render: (v: number, r) => (r.valid ? v.toLocaleString() : '—') },
  ];

  const pairCols: ColumnsType<OverlapPair> = [
    { title: t('网段 A'), dataIndex: 'a', render: (v: string) => <Text style={{ fontFamily: 'monospace' }}>{v}</Text> },
    { title: t('网段 B'), dataIndex: 'b', render: (v: string) => <Text style={{ fontFamily: 'monospace' }}>{v}</Text> },
    { title: t('重叠范围'), key: 'range', render: (_, p) => <Text style={{ fontFamily: 'monospace' }}>{`${p.overlapStart} ~ ${p.overlapEnd}`}</Text> },
    { title: t('重叠地址数'), dataIndex: 'overlapSize', align: 'right', render: (v: number) => v.toLocaleString() },
  ];

  const groupCols: ColumnsType<OverlapGroup> = [
    { title: t('冲突组范围'), key: 'range', render: (_, g) => <Text style={{ fontFamily: 'monospace' }}>{`${g.rangeStart} ~ ${g.rangeEnd}`}</Text> },
    { title: t('成员'), dataIndex: 'members', width: 80, align: 'right' },
    { title: t('网段'), key: 'cidrs', render: (_, g) => <Space wrap size={4}>{g.cidrs.map((c) => <Tag key={c} style={{ fontFamily: 'monospace' }}>{c}</Tag>)}</Space> },
  ];

  const exportCsv = () => {
    try {
      const blob = new Blob([ overlapReportCsv(result) ], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'cidr-overlap-report.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch { /* ignore */ }
  };

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message={t('网段重叠批量检测器')}
        description={t('批量检测多个网段之间的重叠并给出重叠范围，可导出报告。')}
      />
      <Card size="small" title={t('输入网段（每行一个 CIDR）')} extra={<Button size="small" onClick={exportCsv}>{t('导出报告 CSV')}</Button>}>
        <TextArea rows={7} value={text} onChange={(e) => setText(e.target.value)} style={{ fontFamily: 'monospace' }} />
        {result.invalid.length > 0 && (
          <Alert style={{ marginTop: 12 }} type="warning" showIcon message={`${t('无效输入')}: ${result.invalid.join(', ')}`} />
        )}
      </Card>
      <Alert
        type={result.hasOverlap ? 'warning' : 'success'}
        showIcon
        message={result.hasOverlap
          ? tt('共 {n} 个有效网段，发现 {pairs} 处重叠，{groups} 个冲突组', { n: result.totalValid, pairs: result.pairs.length, groups: result.groups.length })
          : t('未发现网段重叠')}
      />
      <Card size="small" title={t('有效网段')}>
        <Table<CidrInputRow>
          size="small"
          rowKey={(r, i) => `${r.input}-${i}`}
          columns={rowCols}
          dataSource={result.rows}
          pagination={false}
          scroll={{ x: 700 }}
        />
      </Card>
      {result.pairs.length > 0 && (
        <Card size="small" title={t('重叠明细')}>
          <Table<OverlapPair>
            size="small"
            rowKey={(p, i) => `${p.a}-${p.b}-${i}`}
            columns={pairCols}
            dataSource={result.pairs}
            pagination={result.pairs.length > 50 ? { pageSize: 50 } : false}
            scroll={{ x: 760 }}
          />
        </Card>
      )}
      {result.groups.length > 0 && (
        <Card size="small" title={t('冲突组')}>
          <Table<OverlapGroup>
            size="small"
            rowKey={(g, i) => `${g.rangeStart}-${i}`}
            columns={groupCols}
            dataSource={result.groups}
            pagination={false}
            scroll={{ x: 760 }}
          />
        </Card>
      )}
    </Space>
  );
};

export default CidrOverlap;
