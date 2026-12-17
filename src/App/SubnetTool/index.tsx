import { Alert, Button, Card, Input, InputNumber, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import { splitSubnet, splitToCsv } from './lib';
import type { SplitSubnetRow } from './lib';

const { Text } = Typography;

const SubnetTool: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ cidr, setCidr ] = useState('192.168.1.0/24');
  const [ prefix, setPrefix ] = useState<number | null>(26);

  const result = useMemo(
    () => (prefix === null ? { error: 'invalidPrefix' } : splitSubnet(cidr, prefix)),
    [ cidr, prefix ],
  );

  const errMsg = (code: string): string => {
    if (code === 'invalidCidr') return t('无法解析网段，请输入形如 192.168.1.0/24 的 CIDR');
    if (code === 'prefixTooSmall') return t('目标前缀不能小于基础前缀');
    if (code === 'tooMany') return t('子网数量过多（上限 1024），请增大目标前缀');
    return t('无法解析网段，请输入形如 192.168.1.0/24 的 CIDR');
  };

  const ok = 'rows' in result;
  const columns: ColumnsType<SplitSubnetRow> = [
    { title: t('序号'), dataIndex: 'index', width: 70 },
    { title: t('网络地址'), dataIndex: 'network', render: (v: string, r) => <Text style={{ fontFamily: 'monospace' }} copyable>{`${v}/${r.prefix}`}</Text> },
    { title: t('子网掩码'), dataIndex: 'mask', render: (v: string) => <Text style={{ fontFamily: 'monospace' }}>{v}</Text> },
    { title: t('可用范围'), key: 'range', render: (_, r) => <Text style={{ fontFamily: 'monospace' }}>{`${r.first} ~ ${r.last}`}</Text> },
    { title: t('广播地址'), dataIndex: 'broadcast', render: (v: string) => <Text style={{ fontFamily: 'monospace' }}>{v}</Text> },
    { title: t('可用主机数'), dataIndex: 'usable', align: 'right' },
  ];

  const exportCsv = () => {
    if (!ok) return;
    try {
      const blob = new Blob([ splitToCsv(result) ], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'subnets.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch { /* jsdom 无 createObjectURL 时忽略 */ }
  };

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message={t('子网划分工具')}
        description={t('按子网位数等分网段，生成含可用范围的地址分配表。')}
      />
      <Card size="small">
        <Space wrap align="center" size={12}>
          <span>{t('基础网段 (CIDR)')}</span>
          <Input
            style={{ width: 220, fontFamily: 'monospace' }}
            value={cidr}
            onChange={(e) => setCidr(e.target.value)}
            placeholder="192.168.1.0/24"
          />
          <span>{t('目标前缀长度')}</span>
          <InputNumber
            min={0}
            max={32}
            value={prefix}
            onChange={(v) => setPrefix(typeof v === 'number' ? v : null)}
          />
        </Space>
      </Card>
      {!ok && <Alert type="error" showIcon message={errMsg(result.error)} />}
      {ok && (
        <Card
          size="small"
          title={<Space><span>{t('出口')}</span><Tag color="blue">{tt('共 {n} 个子网', { n: result.count })}</Tag></Space>}
          extra={<Button size="small" onClick={exportCsv}>{t('导出 CSV')}</Button>}
        >
          <Table<SplitSubnetRow>
            size="small"
            rowKey="index"
            columns={columns}
            dataSource={result.rows}
            pagination={result.rows.length > 50 ? { pageSize: 50 } : false}
            scroll={{ x: 760 }}
          />
        </Card>
      )}
    </Space>
  );
};

export default SubnetTool;
