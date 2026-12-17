import { Alert, Button, Card, Checkbox, Input, Space, Table, Tag, Typography, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { copyTextToClipboard } from '../../lib';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import { sortIpList, sortedToText, IP_SORT_SAMPLE } from './lib';
import type { IpSortRow } from './lib';

const { Text } = Typography;
const { TextArea } = Input;

const IpSort: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ text, setText ] = useState(IP_SORT_SAMPLE);
  const [ dedupe, setDedupe ] = useState(true);
  const [ descending, setDescending ] = useState(false);
  const [ keepPrefix, setKeepPrefix ] = useState(false);
  const result = useMemo(
    () => sortIpList(text, { dedupe, descending, keepPrefix }),
    [ text, dedupe, descending, keepPrefix ],
  );

  const columns: ColumnsType<IpSortRow> = [
    { title: t('序号'), dataIndex: 'rank', width: 70 },
    { title: t('IP 地址'), dataIndex: 'ip', render: (v: string) => <Text style={{ fontFamily: 'monospace' }} copyable>{v}</Text> },
    { title: t('数值'), dataIndex: 'value', align: 'right', render: (v: number) => v.toLocaleString() },
    { title: t('二进制'), dataIndex: 'binary', responsive: [ 'lg' ], render: (v: string) => <Text style={{ fontFamily: 'monospace', fontSize: 12 }}>{v}</Text> },
  ];

  const copy = async () => {
    if (!result.rows.length) return;
    await copyTextToClipboard(sortedToText(result.rows));
    message.success(t('已复制结果'));
  };

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message={t('IP 地址排序')}
        description={t('批量按 IPv4 数值顺序排序，方便整理地址清单。')}
      />
      <Card size="small" title={t('输入 IP 地址（每行一个，或空格/逗号分隔）')}>
        <TextArea rows={7} value={text} onChange={(e) => setText(e.target.value)} style={{ fontFamily: 'monospace' }} />
        <Space wrap style={{ marginTop: 12 }}>
          <Checkbox checked={dedupe} onChange={(e) => setDedupe(e.target.checked)}>{t('去重')}</Checkbox>
          <Checkbox checked={descending} onChange={(e) => setDescending(e.target.checked)}>{t('降序')}</Checkbox>
          <Checkbox checked={keepPrefix} onChange={(e) => setKeepPrefix(e.target.checked)}>{t('保留前缀')}</Checkbox>
          <Button size="small" disabled={!result.rows.length} onClick={copy}>{t('复制结果')}</Button>
        </Space>
      </Card>
      {result.invalid.length > 0 && (
        <Alert type="warning" showIcon message={`${t('无效输入')}: ${result.invalid.join(', ')}`} />
      )}
      <Card
        size="small"
        title={<Space>
          <span>{t('排序结果')}</span>
          <Tag color="blue">{tt('共 {total} 条：有效 {valid}，无效 {invalid}，重复 {dup}', { total: result.total, valid: result.rows.length, invalid: result.invalid.length, dup: result.duplicateCount })}</Tag>
        </Space>}
      >
        {result.rows.length ? (
          <Table<IpSortRow>
            size="small"
            rowKey={(r) => `${r.rank}-${r.ip}`}
            columns={columns}
            dataSource={result.rows}
            pagination={result.rows.length > 100 ? { pageSize: 100 } : false}
            scroll={{ x: 720 }}
          />
        ) : <Text type="secondary">{t('无有效 IP')}</Text>}
      </Card>
    </Space>
  );
};

export default IpSort;
