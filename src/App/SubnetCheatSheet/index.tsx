import { Alert, Button, Card, Input, Space, Table, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { useLocale } from '../../hook/locale-context';
import { u } from './lang';
import { buildCheatSheet, cheatToCsv } from './lib';
import type { CheatRow } from './lib';

const { Text } = Typography;

const SubnetCheatSheet: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const [ keyword, setKeyword ] = useState('');

  const rows = useMemo(() => {
    const all = buildCheatSheet();
    const k = keyword.trim().replace(/^\//, '');
    if (!k) return all;
    return all.filter((r) => String(r.prefix).includes(k));
  }, [ keyword ]);

  const columns: ColumnsType<CheatRow> = [
    {
      title: t('前缀'), dataIndex: 'prefix', width: 100,
      render: (v: number) => <Text strong style={{ fontFamily: 'monospace' }}>{`/${v}`}</Text>,
    },
    { title: t('子网掩码'), dataIndex: 'mask', render: (v: string) => <Text style={{ fontFamily: 'monospace' }} copyable>{v}</Text> },
    { title: t('通配符掩码'), dataIndex: 'wildcard', render: (v: string) => <Text style={{ fontFamily: 'monospace' }}>{v}</Text> },
    { title: t('地址总数'), dataIndex: 'total', align: 'right', render: (v: number) => v.toLocaleString() },
    { title: t('可用主机数'), dataIndex: 'usable', align: 'right', render: (v: number) => v.toLocaleString() },
    { title: t('二进制掩码'), dataIndex: 'binary', responsive: [ 'md' ], render: (v: string) => <Text style={{ fontFamily: 'monospace', fontSize: 12 }}>{v}</Text> },
  ];

  const exportCsv = () => {
    try {
      const blob = new Blob([ cheatToCsv(rows) ], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'subnet-cheat-sheet.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch { /* ignore */ }
  };

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message={t('子网速查表')}
        description={t('按前缀速查掩码、通配符与地址数，可导出 CSV。')}
      />
      <Card
        size="small"
        title={<Input
          style={{ width: 220 }}
          allowClear
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder={t('筛选前缀 (如 24)')}
        />}
        extra={<Button size="small" onClick={exportCsv}>{t('导出 CSV')}</Button>}
      >
        <Table<CheatRow>
          size="small"
          rowKey="prefix"
          columns={columns}
          dataSource={rows}
          pagination={false}
          scroll={{ x: 760 }}
        />
      </Card>
    </Space>
  );
};

export default SubnetCheatSheet;
