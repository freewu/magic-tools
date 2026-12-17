import { Alert, Button, Card, Input, Space, Table, Tag, Typography, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { copyTextToClipboard } from '../../lib';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import { allocateVlsm, parseVlsmLines, vlsmToText, VLSM_SAMPLE } from './lib';
import type { VlsmAllocation } from './lib';

const { Text } = Typography;
const { TextArea } = Input;

const VlsmCalc: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ base, setBase ] = useState('192.168.1.0/24');
  const [ text, setText ] = useState(VLSM_SAMPLE);

  const parsed = useMemo(() => parseVlsmLines(text), [ text ]);
  const outcome = useMemo(() => allocateVlsm(base, parsed.requests), [ base, parsed.requests ]);
  const ok = !('error' in outcome);

  const errMsg = (code: string, detail?: string): string => {
    switch (code) {
      case 'invalidCidr': return t('无法解析基础网段');
      case 'empty': return t('请输入至少一个子网需求');
      case 'tooLarge': return tt('子网 {name} 所需容量超出基础网段', { name: detail ?? '' });
      case 'noSpace': return tt('基础网段剩余空间不足，无法分配子网 {name}', { name: detail ?? '' });
      default: return t('无法解析基础网段');
    }
  };

  const columns: ColumnsType<VlsmAllocation> = [
    { title: t('子网名称'), dataIndex: 'name' },
    { title: t('需求主机数'), dataIndex: 'requestedHosts', align: 'right', width: 110 },
    { title: t('网段'), dataIndex: 'cidr', render: (v: string) => <Text style={{ fontFamily: 'monospace' }} copyable>{v}</Text> },
    { title: t('掩码'), dataIndex: 'mask', render: (v: string) => <Text style={{ fontFamily: 'monospace' }}>{v}</Text> },
    { title: t('可用范围'), key: 'range', render: (_, r) => <Text style={{ fontFamily: 'monospace' }}>{`${r.first} ~ ${r.last}`}</Text> },
    { title: t('可用主机数'), dataIndex: 'usable', align: 'right', width: 110 },
  ];

  const copy = async () => {
    if (!ok) return;
    await copyTextToClipboard(vlsmToText(outcome));
    message.success(t('已复制结果'));
  };

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message={t('VLSM 规划计算器')}
        description={t('按各子网主机数自动 VLSM 切分并校验容量。')}
      />
      <Card size="small">
        <Space wrap align="center" style={{ marginBottom: 12 }}>
          <span>{t('基础网段 (CIDR)')}</span>
          <Input style={{ width: 200, fontFamily: 'monospace' }} value={base} onChange={(e) => setBase(e.target.value)} />
        </Space>
        <div style={{ marginBottom: 8 }}>{t('子网需求（每行：名称 主机数）')}</div>
        <TextArea rows={6} value={text} onChange={(e) => setText(e.target.value)} style={{ fontFamily: 'monospace' }} />
        {parsed.invalid.length > 0 && (
          <Alert style={{ marginTop: 12 }} type="warning" showIcon message={`${t('无效输入')}: ${parsed.invalid.join(' | ')}`} />
        )}
      </Card>
      {!ok && <Alert type="error" showIcon message={errMsg(outcome.error, outcome.detail)} />}
      {ok && (
        <Card
          size="small"
          title={<Space><span>{t('规划结果')}</span><Tag color="blue">{outcome.rows.length}</Tag></Space>}
          extra={<Button size="small" onClick={copy}>{t('复制结果')}</Button>}
        >
          <Table<VlsmAllocation>
            size="small"
            rowKey="name"
            columns={columns}
            dataSource={outcome.rows}
            pagination={false}
            scroll={{ x: 860 }}
          />
          <div style={{ marginTop: 12 }}>
            <Text type="secondary">{t('剩余可用网段')}: </Text>
            {outcome.freeCidrs.length ? (
              <Space wrap size={4} style={{ marginTop: 6 }}>
                {outcome.freeCidrs.map((f) => <Tag key={f.cidr} color="green" style={{ fontFamily: 'monospace' }}>{f.cidr}</Tag>)}
              </Space>
            ) : <Text type="secondary">{t('无剩余空间')}</Text>}
          </div>
        </Card>
      )}
    </Space>
  );
};

export default VlsmCalc;
