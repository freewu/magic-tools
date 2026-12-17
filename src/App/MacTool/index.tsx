import { Alert, Card, Input, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import { analyzeMacBatch, MAC_SAMPLE } from './lib';
import type { MacRow } from './lib';

const { Text } = Typography;
const { TextArea } = Input;

const MacTool: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ text, setText ] = useState(MAC_SAMPLE);
  const rows = useMemo(() => analyzeMacBatch(text), [ text ]);
  const validCount = rows.filter((r) => r.valid).length;
  const invalidCount = rows.length - validCount;

  const flags = (r: MacRow) => (
    <Space wrap size={4}>
      {r.isMulticast && <Tag color="purple">{t('组播')}</Tag>}
      {r.isLocal && <Tag color="blue">{t('本地管理')}</Tag>}
      {r.isBroadcast && <Tag color="orange">{t('广播')}</Tag>}
      {r.isZero && <Tag>{t('全零')}</Tag>}
    </Space>
  );

  const columns: ColumnsType<MacRow> = [
    { title: t('原始输入'), dataIndex: 'input', render: (v: string) => <Text style={{ fontFamily: 'monospace' }}>{v}</Text> },
    { title: t('状态'), key: 'status', width: 70, render: (_, r) => (r.valid ? <Tag color="green">{t('有效')}</Tag> : <Tag color="red">{t('无效')}</Tag>) },
    { title: t('冒号格式'), dataIndex: 'colon', render: (v: string) => (v ? <Text style={{ fontFamily: 'monospace' }} copyable>{v}</Text> : '—') },
    { title: t('连字符格式'), dataIndex: 'hyphen', render: (v: string) => (v ? <Text style={{ fontFamily: 'monospace' }}>{v}</Text> : '—') },
    { title: t('Cisco 点分'), dataIndex: 'cisco', render: (v: string) => (v ? <Text style={{ fontFamily: 'monospace' }}>{v}</Text> : '—') },
    { title: t('无分隔'), dataIndex: 'plain', render: (v: string) => (v ? <Text style={{ fontFamily: 'monospace' }}>{v}</Text> : '—') },
    { title: t('厂商 OUI'), dataIndex: 'oui', width: 110, render: (v: string) => v || '—' },
    { title: t('标记'), key: 'flags', render: (_, r) => (r.valid ? flags(r) : '—') },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message={t('MAC 地址处理')}
        description={t('批量转换 MAC 四种写法，校验并识别组播、本地管理位。')}
      />
      <Card size="small" title={t('输入 MAC 地址（每行一个，支持 :、-、. 与无分隔写法）')}>
        <TextArea
          rows={6}
          value={text}
          onChange={(e) => setText(e.target.value)}
          style={{ fontFamily: 'monospace' }}
        />
      </Card>
      <Card size="small" title={<Tag color="blue">{tt('共 {total} 条，有效 {valid} 条，无效 {invalid} 条', { total: rows.length, valid: validCount, invalid: invalidCount })}</Tag>}>
        <Table<MacRow>
          size="small"
          rowKey={(r, i) => `${r.input}-${i}`}
          columns={columns}
          dataSource={rows}
          pagination={rows.length > 50 ? { pageSize: 50 } : false}
          scroll={{ x: 1100 }}
        />
      </Card>
    </Space>
  );
};

export default MacTool;
