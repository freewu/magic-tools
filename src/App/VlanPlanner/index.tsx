import { Alert, Button, Card, Input, InputNumber, Radio, Space, Table, Tag, Typography, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { copyTextToClipboard } from '../../lib';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import { planVlans, buildVlanConfig, planToCsv } from './lib';
import type { VlanPlanRow } from './lib';

const { Text } = Typography;

const VlanPlanner: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ base, setBase ] = useState('192.168.0.0/16');
  const [ start, setStart ] = useState<number | null>(10);
  const [ count, setCount ] = useState<number | null>(4);
  const [ target, setTarget ] = useState<number | null>(null);
  const [ vendor, setVendor ] = useState<'cisco' | 'huawei'>('cisco');

  const result = useMemo(() => {
    if (start === null || count === null) return { error: 'invalidCount' } as { error: string };
    return planVlans(base, start, count, target);
  }, [ base, start, count, target ]);
  const ok = 'rows' in result;
  const config = ok ? buildVlanConfig(result.rows, vendor) : '';

  const errMsg = (code: string): string => {
    switch (code) {
      case 'invalidCidr': return t('无法解析基础网段');
      case 'invalidCount': return t('VLAN 数量需为 1-256');
      case 'invalidVlan': return t('起始 VLAN ID 需为 1-4094');
      case 'vlanOverflow': return t('VLAN ID 超出 4094 上限');
      case 'invalidPrefix':
      case 'prefixTooSmall': return t('目标前缀不能小于基础前缀或超出 32');
      case 'notEnoughSubnets': return t('目标前缀不足以容纳指定数量');
      default: return t('无法解析基础网段');
    }
  };

  const columns: ColumnsType<VlanPlanRow> = [
    { title: t('VLAN ID'), dataIndex: 'vlanId', width: 90, render: (v: number) => <Tag color="blue">{v}</Tag> },
    { title: t('名称'), dataIndex: 'name', width: 110 },
    { title: t('网段'), dataIndex: 'cidr', render: (v: string) => <Text style={{ fontFamily: 'monospace' }} copyable>{v}</Text> },
    { title: t('掩码'), dataIndex: 'mask', render: (v: string) => <Text style={{ fontFamily: 'monospace' }}>{v}</Text> },
    { title: t('网关'), dataIndex: 'first', render: (v: string) => <Text style={{ fontFamily: 'monospace' }}>{v}</Text> },
    { title: t('可用范围'), key: 'range', render: (_, r) => <Text style={{ fontFamily: 'monospace' }}>{`${r.first} ~ ${r.last}`}</Text> },
  ];

  const exportCsv = () => {
    if (!ok) return;
    try {
      const blob = new Blob([ planToCsv(result.rows) ], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'vlan-plan.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch { /* ignore */ }
  };
  const copyConfig = async () => {
    if (!config) return;
    await copyTextToClipboard(config);
    message.success(t('已复制配置'));
  };

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message={t('VLAN 规划工具')}
        description={t('按基础网段批量切分 VLAN 网段，生成规划表与设备配置骨架。')}
      />
      <Card size="small">
        <Space wrap align="center" size={12}>
          <span>{t('基础网段 (CIDR)')}</span>
          <Input style={{ width: 190, fontFamily: 'monospace' }} value={base} onChange={(e) => setBase(e.target.value)} />
          <span>{t('起始 VLAN ID')}</span>
          <InputNumber min={1} max={4094} value={start} onChange={(v) => setStart(typeof v === 'number' ? v : null)} />
          <span>{t('数量')}</span>
          <InputNumber min={1} max={256} value={count} onChange={(v) => setCount(typeof v === 'number' ? v : null)} />
          <span>{t('目标前缀 (留空自动)')}</span>
          <InputNumber min={0} max={32} value={target} onChange={(v) => setTarget(typeof v === 'number' ? v : null)} style={{ width: 90 }} />
        </Space>
      </Card>
      {!ok && <Alert type="error" showIcon message={errMsg(result.error)} />}
      {ok && (
        <>
          <Card
            size="small"
            title={<Space><span>{t('规划结果')}</span><Tag color="blue">{tt('自动前缀 /{p}', { p: result.newPrefix })}</Tag></Space>}
            extra={<Button size="small" onClick={exportCsv}>{t('导出 CSV')}</Button>}
          >
            <Table<VlanPlanRow>
              size="small"
              rowKey="vlanId"
              columns={columns}
              dataSource={result.rows}
              pagination={result.rows.length > 20 ? { pageSize: 20 } : false}
              scroll={{ x: 820 }}
            />
          </Card>
          <Card
            size="small"
            title={t('设备配置骨架')}
            extra={<Space>
              <Radio.Group
                size="small"
                value={vendor}
                onChange={(e) => setVendor(e.target.value)}
                options={[ { label: t('Cisco'), value: 'cisco' }, { label: t('华为'), value: 'huawei' } ]}
                optionType="button"
              />
              <Button size="small" disabled={!config} onClick={copyConfig}>{t('复制配置')}</Button>
            </Space>}
          >
            <Input.TextArea readOnly rows={8} value={config} style={{ fontFamily: 'monospace' }} />
          </Card>
        </>
      )}
    </Space>
  );
};

export default VlanPlanner;
