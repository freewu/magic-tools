import { Alert, Card, Input, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import { checkDnsRecords, DNS_SAMPLE, DNS_ISSUE_TEXT } from './lib';
import type { DnsIssue, DnsRecordRow } from './lib';

const { Text } = Typography;
const { TextArea } = Input;

const DnsRecordCheck: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ text, setText ] = useState(DNS_SAMPLE);
  const result = useMemo(() => checkDnsRecords(text), [ text ]);

  const issueText = (issue: DnsIssue) => t(DNS_ISSUE_TEXT[issue.code] ?? issue.code);

  const columns: ColumnsType<DnsRecordRow> = [
    { title: t('行号'), dataIndex: 'line', width: 70, align: 'right' },
    { title: t('名称'), dataIndex: 'name', render: (v: string) => <Text strong style={{ fontFamily: 'monospace' }}>{v}</Text> },
    { title: t('TTL'), dataIndex: 'ttl', width: 90, render: (v: number | null) => (v === null ? '—' : v) },
    { title: t('类型'), dataIndex: 'type', width: 90, render: (v: string | null) => (v ? <Tag color="blue">{v}</Tag> : <Tag color="red">?</Tag>) },
    { title: t('值'), dataIndex: 'value', render: (v: string, r) => <Text style={{ fontFamily: 'monospace' }}>{r.type === 'MX' && r.priority !== null ? `${r.priority} ${v.split(/\s+/).slice(1).join(' ')}` : v || '—'}</Text> },
    {
      title: t('状态'), key: 'status', width: 100,
      render: (_, r) => {
        if (r.status === 'error') return <Tag color="red">{t('错误')}</Tag>;
        if (r.status === 'warning') return <Tag color="orange">{t('告警')}</Tag>;
        return <Tag color="green">{t('正常')}</Tag>;
      },
    },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message={t('DNS 记录校验器')}
        description={t('校验 zone 记录格式，发现 CNAME 冲突与重复记录。')}
      />
      <Card size="small" title={t('zone 记录（每行: 名称 [TTL] 类型 值）')}>
        <TextArea rows={10} value={text} onChange={(e) => setText(e.target.value)} style={{ fontFamily: 'monospace' }} />
      </Card>
      <Card size="small">
        <Space wrap size={8}>
          <Tag color="blue">{tt('共 {n} 条记录，正常 {ok}，告警 {warn}，错误 {err}', {
            n: result.summary.total, ok: result.summary.ok, warn: result.summary.warning, err: result.summary.error,
          })}
          </Tag>
        </Space>
      </Card>
      {result.issues.length > 0 && (
        <Card size="small" title={t('问题清单')}>
          <Space direction="vertical" size={6} style={{ width: '100%' }}>
            {result.issues.map((issue, i) => (
              <div key={`${issue.line}-${issue.code}-${i}`}>
                <Tag color={issue.level === 'error' ? 'red' : 'orange'}>{tt('第 {line} 行', { line: issue.line })}</Tag>
                <Text>{issueText(issue)}</Text>
                {issue.detail ? <Text type="secondary" style={{ fontFamily: 'monospace' }}>{` · ${issue.detail}`}</Text> : null}
              </div>
            ))}
          </Space>
        </Card>
      )}
      <Card size="small" title={t('记录列表')}>
        <Table<DnsRecordRow>
          size="small"
          rowKey="line"
          columns={columns}
          dataSource={result.rows}
          pagination={result.rows.length > 50 ? { pageSize: 50 } : false}
          scroll={{ x: 720 }}
        />
      </Card>
    </Space>
  );
};

export default DnsRecordCheck;
