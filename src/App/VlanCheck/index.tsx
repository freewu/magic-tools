import { Alert, Card, Input, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import { checkVlanBatch, VLAN_SAMPLE } from './lib';
import type { VlanRow } from './lib';

const { Text } = Typography;
const { TextArea } = Input;

const VlanCheck: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ text, setText ] = useState(VLAN_SAMPLE);
  const summary = useMemo(() => checkVlanBatch(text), [ text ]);

  const levelLabel = (level: VlanRow['level']): string => {
    if (level === 'standard') return t('标准范围');
    if (level === 'reserved') return t('保留范围');
    if (level === 'extended') return t('扩展范围');
    return t('无效');
  };
  const levelColor = (level: VlanRow['level']): string => {
    if (level === 'standard') return 'blue';
    if (level === 'reserved') return 'orange';
    if (level === 'extended') return 'purple';
    return 'red';
  };

  const columns: ColumnsType<VlanRow> = [
    { title: t('VLAN ID'), dataIndex: 'raw', width: 110, render: (v: string) => <Text style={{ fontFamily: 'monospace' }}>{v}</Text> },
    { title: t('状态'), key: 'status', width: 90, render: (_, r) => (r.valid ? <Tag color="green">{t('有效')}</Tag> : <Tag color="red">{t('无效')}</Tag>) },
    { title: t('类型'), key: 'level', width: 120, render: (_, r) => <Tag color={levelColor(r.level)}>{levelLabel(r.level)}</Tag> },
    { title: t('说明'), dataIndex: 'note' },
    { title: t('重复'), key: 'dup', width: 90, render: (_, r) => (r.duplicate ? <Tag color="volcano">{t('重复')}</Tag> : '—') },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message={t('VLAN ID 校验')}
        description={t('检查 VLAN ID 是否有效，并识别常见保留范围。')}
      />
      <Card size="small" title={t('输入 VLAN ID（每行一个或逗号分隔）')}>
        <TextArea rows={6} value={text} onChange={(e) => setText(e.target.value)} style={{ fontFamily: 'monospace' }} />
      </Card>
      <Card size="small" title={<Tag color="blue">{tt('共 {total} 个：有效 {valid}，无效 {invalid}，保留/扩展 {reserved}，重复 {dups}', { total: summary.total, valid: summary.valid, invalid: summary.invalid, reserved: summary.reserved, dups: summary.duplicates })}</Tag>}>
        <Table<VlanRow>
          size="small"
          rowKey={(r, i) => `${r.raw}-${i}`}
          columns={columns}
          dataSource={summary.rows}
          pagination={false}
          scroll={{ x: 700 }}
        />
      </Card>
    </Space>
  );
};

export default VlanCheck;
