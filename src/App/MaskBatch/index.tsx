import { Alert, Card, Input, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import { convertMaskBatch, MASK_BATCH_SAMPLE } from './lib';
import type { MaskBatchRow } from './lib';

const { Text } = Typography;
const { TextArea } = Input;

const MaskBatch: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ text, setText ] = useState(MASK_BATCH_SAMPLE);
  const result = useMemo(() => convertMaskBatch(text), [ text ]);

  const columns: ColumnsType<MaskBatchRow> = [
    { title: t('原始输入'), dataIndex: 'input', render: (v: string) => <Text style={{ fontFamily: 'monospace' }}>{v}</Text> },
    { title: t('状态'), key: 'status', width: 80, render: (_, r) => (r.valid ? <Tag color="green">{t('有效')}</Tag> : <Tag color="red">{t('无效')}</Tag>) },
    { title: t('前缀'), key: 'prefix', width: 90, render: (_, r) => (r.valid ? `/${r.prefix}` : '—') },
    { title: t('子网掩码'), dataIndex: 'subnetMask', render: (v: string) => (v ? <Text style={{ fontFamily: 'monospace' }}>{v}</Text> : '—') },
    { title: t('反掩码'), dataIndex: 'wildcard', render: (v: string) => (v ? <Text style={{ fontFamily: 'monospace' }}>{v}</Text> : '—') },
    { title: t('二进制'), dataIndex: 'binary', responsive: [ 'lg' ], render: (v: string) => (v ? <Text style={{ fontFamily: 'monospace', fontSize: 12 }}>{v}</Text> : '—') },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message={t('掩码批量转换')}
        description={t('多行掩码批量互转子网掩码、反掩码与 CIDR。')}
      />
      <Card size="small" title={t('输入掩码（每行一个，可为前缀 / 点分掩码 / 通配符）')}>
        <TextArea rows={6} value={text} onChange={(e) => setText(e.target.value)} style={{ fontFamily: 'monospace' }} />
      </Card>
      <Card size="small" title={<Tag color="blue">{tt('共 {total} 行：有效 {valid}，无效 {invalid}', { total: result.rows.length, valid: result.valid, invalid: result.invalid })}</Tag>}>
        <Table<MaskBatchRow>
          size="small"
          rowKey={(r, i) => `${r.input}-${i}`}
          columns={columns}
          dataSource={result.rows}
          pagination={false}
          scroll={{ x: 980 }}
        />
      </Card>
    </Space>
  );
};

export default MaskBatch;
