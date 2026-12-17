import { Alert, Button, Card, Input, Radio, Space, Table, Tag, Typography, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { copyTextToClipboard } from '../../lib';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import { checkAsBatch, buildBgpConfig, AS_SAMPLE } from './lib';
import type { AsRow } from './lib';

const { Text } = Typography;
const { TextArea } = Input;

const AsCheck: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ text, setText ] = useState(AS_SAMPLE);
  const [ peer, setPeer ] = useState('203.0.113.2');
  const [ vendor, setVendor ] = useState<'cisco' | 'huawei'>('cisco');
  const summary = useMemo(() => checkAsBatch(text), [ text ]);
  const firstValid = summary.rows.find((r) => r.valid && r.asn !== null);
  const config = firstValid && firstValid.asn !== null ? buildBgpConfig(firstValid.asn, peer.trim() || '203.0.113.2', vendor) : '';

  const kindLabel = (k: AsRow['kind']): string => {
    if (k === 'public') return t('公有');
    if (k === 'private') return t('私有');
    if (k === 'documentation') return t('文档');
    if (k === 'reserved') return t('保留');
    return t('无效');
  };
  const kindColor = (k: AsRow['kind']): string => {
    if (k === 'public') return 'green';
    if (k === 'private') return 'blue';
    if (k === 'documentation') return 'gold';
    if (k === 'reserved') return 'orange';
    return 'red';
  };

  const columns: ColumnsType<AsRow> = [
    { title: t('原始输入'), dataIndex: 'raw', render: (v: string) => <Text style={{ fontFamily: 'monospace' }}>{v}</Text> },
    { title: t('状态'), key: 'status', width: 80, render: (_, r) => (r.valid ? <Tag color="green">{t('有效')}</Tag> : <Tag color="red">{t('无效')}</Tag>) },
    { title: t('ASN'), dataIndex: 'asplain', render: (v: string) => (v ? <Text style={{ fontFamily: 'monospace' }} copyable>{v}</Text> : '—') },
    { title: t('ASDOT'), dataIndex: 'asdot', render: (v: string) => (v ? <Text style={{ fontFamily: 'monospace' }}>{v}</Text> : '—') },
    { title: t('类型'), key: 'kind', width: 90, render: (_, r) => <Tag color={kindColor(r.kind)}>{kindLabel(r.kind)}</Tag> },
    { title: t('说明'), dataIndex: 'note' },
  ];

  const copy = async () => {
    if (!config) return;
    await copyTextToClipboard(config);
    message.success(t('已复制配置'));
  };

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message={t('AS 号校验')}
        description={t('校验 AS 号范围，区分公有/私有，附 BGP 配置。')}
      />
      <Card size="small" title={t('输入 AS 号（每行一个，支持 65001 / AS65001 / 1.10）')}>
        <TextArea rows={6} value={text} onChange={(e) => setText(e.target.value)} style={{ fontFamily: 'monospace' }} />
      </Card>
      <Card size="small" title={<Tag color="blue">{tt('共 {total} 个：有效 {valid}，无效/保留 {invalid}，私有 {priv}', { total: summary.rows.length, valid: summary.valid, invalid: summary.invalid, priv: summary.privateCount })}</Tag>}>
        <Table<AsRow>
          size="small"
          rowKey={(r, i) => `${r.raw}-${i}`}
          columns={columns}
          dataSource={summary.rows}
          pagination={false}
          scroll={{ x: 780 }}
        />
      </Card>
      <Card
        size="small"
        title={t('BGP 配置参考（作用于首个有效 AS）')}
        extra={<Space>
          <span>{t('对端 IP')}</span>
          <Input size="small" style={{ width: 150, fontFamily: 'monospace' }} value={peer} onChange={(e) => setPeer(e.target.value)} />
          <Radio.Group
            size="small"
            value={vendor}
            onChange={(e) => setVendor(e.target.value)}
            options={[ { label: t('Cisco'), value: 'cisco' }, { label: t('华为'), value: 'huawei' } ]}
            optionType="button"
          />
          <Button size="small" disabled={!config} onClick={copy}>{t('复制配置')}</Button>
        </Space>}
      >
        <TextArea readOnly rows={5} value={config} style={{ fontFamily: 'monospace' }} />
      </Card>
    </Space>
  );
};

export default AsCheck;
