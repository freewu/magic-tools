import { Alert, Button, Card, Input, Radio, Space, Table, Tag, Typography, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { copyTextToClipboard } from '../../lib';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import { parseAcl, buildAclConfig, ACL_SAMPLE } from './lib';
import type { AclConflict, AclRule } from './lib';

const { Text } = Typography;
const { TextArea } = Input;

const AclTool: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ text, setText ] = useState(ACL_SAMPLE);
  const [ vendor, setVendor ] = useState<'cisco' | 'huawei'>('cisco');
  const result = useMemo(() => parseAcl(text), [ text ]);
  const config = useMemo(() => buildAclConfig(result.rules, vendor), [ result.rules, vendor ]);

  const columns: ColumnsType<AclRule> = [
    { title: t('行号'), dataIndex: 'line', width: 70 },
    { title: t('动作'), dataIndex: 'action', width: 90, render: (v: string) => <Tag color={v === 'permit' ? 'green' : 'red'}>{v}</Tag> },
    { title: t('协议'), dataIndex: 'protocol', width: 80 },
    { title: t('源地址'), key: 'src', render: (_, r) => <Text style={{ fontFamily: 'monospace' }}>{r.src.cidr ?? r.src.text}</Text> },
    { title: t('目的地址'), key: 'dst', render: (_, r) => <Text style={{ fontFamily: 'monospace' }}>{r.dst.cidr ?? r.dst.text}</Text> },
    { title: t('端口'), key: 'port', width: 100, render: (_, r) => (r.port ? `${r.portOp} ${r.port}` : '—') },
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
        message={t('ACL 规则助手')}
        description={t('转换 ACL 规则、检查冲突，并生成设备配置参考。')}
      />
      <Card size="small" title={t('ACL 规则（每行一条，支持 permit/deny 协议 源 目的 [eq 端口]）')}>
        <TextArea
          rows={6}
          value={text}
          onChange={(e) => setText(e.target.value)}
          style={{ fontFamily: 'monospace' }}
        />
      </Card>
      <Card
        size="small"
        title={t('解析结果')}
        extra={<Space><Tag>{`${t('规则数')}: ${result.rules.length}`}</Tag><Tag>{`${t('错误数')}: ${result.errors.length}`}</Tag><Tag color={result.conflicts.length ? 'red' : 'green'}>{`${t('冲突数')}: ${result.conflicts.length}`}</Tag></Space>}
      >
        <Table<AclRule>
          size="small"
          rowKey="line"
          columns={columns}
          dataSource={result.rules}
          pagination={false}
          scroll={{ x: 760 }}
        />
      </Card>
      {result.conflicts.length > 0 ? (
        <Alert
          type="error"
          showIcon
          message={tt('发现 {n} 处潜在冲突', { n: result.conflicts.length })}
          description={<Space direction="vertical" size={4}>
            {result.conflicts.map((c: AclConflict, i) => (
              <Text key={i}>{tt('第 {a} 行与第 {b} 行: {reason}', { a: c.a, b: c.b, reason: c.reason })}</Text>
            ))}
          </Space>}
        />
      ) : (
        <Alert type="success" showIcon message={t('未发现规则冲突')} />
      )}
      {result.errors.length > 0 && (
        <Alert
          type="error"
          showIcon
          message={t('解析错误')}
          description={<Space direction="vertical" size={4}>
            {result.errors.map((e) => (
              <Text key={e.line}>{tt('第 {line} 行: {message}', { line: e.line, message: e.message })}</Text>
            ))}
          </Space>}
        />
      )}
      <Card
        size="small"
        title={t('设备配置参考')}
        extra={<Space>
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
        {config ? (
          <TextArea readOnly rows={6} value={config} style={{ fontFamily: 'monospace' }} />
        ) : (
          <Text type="secondary">{t('规则中没有可用的地址或配置')}</Text>
        )}
      </Card>
    </Space>
  );
};

export default AclTool;
