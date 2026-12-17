import { Alert, Button, Card, Descriptions, Input, Space, Tag, Typography } from 'antd';
import { useMemo, useState } from 'react';
import { useLocale } from '../../hook/locale-context';
import { u } from './lang';
import { convertMaskInput, MASK_PRESETS } from './lib';

const { Text } = Typography;

const WildcardMask: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const [ value, setValue ] = useState('/24');
  const result = useMemo(() => convertMaskInput(value), [ value ]);
  const invalid = value.trim() !== '' && !result;

  const kindLabel = (kind: string): string => {
    if (kind === 'prefix') return t('前缀 (CIDR)');
    if (kind === 'mask') return t('子网掩码 (mask)');
    return t('通配符 (wildcard)');
  };

  const items = result ? [
    { key: 'kind', label: t('识别类型'), value: kindLabel(result.kind) },
    { key: 'prefix', label: t('前缀长度'), value: `/${result.prefix}` },
    { key: 'mask', label: t('子网掩码'), value: result.subnetMask },
    { key: 'wild', label: t('通配符掩码'), value: result.wildcard },
    { key: 'bin', label: t('掩码二进制'), value: result.binary },
    { key: 'wbin', label: t('通配符二进制'), value: result.wildcardBinary },
  ].map((d) => ({ key: d.key, label: d.label, children: <Text style={{ fontFamily: 'monospace' }}>{d.value}</Text> })) : [];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message={t('通配符掩码计算器')}
        description={t('掩码、通配符、CIDR 三种写法互转并校验连续性。')}
      />
      <Card size="small">
        <Space wrap align="center">
          <span>{t('输入掩码 / 通配符 / 前缀')}</span>
          <Input
            style={{ width: 260, fontFamily: 'monospace' }}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={t('例如 24、255.255.255.0 或 0.0.0.255')}
          />
        </Space>
        <Space wrap style={{ marginTop: 12 }} align="center">
          <Text type="secondary" style={{ fontSize: 12 }}>{t('快速示例:')}</Text>
          {MASK_PRESETS.map((p) => (
            <Button key={p.label} size="small" onClick={() => setValue(p.value)}>{p.label}</Button>
          ))}
        </Space>
        {invalid && <div style={{ marginTop: 12 }}><Text type="danger">{t('无法识别该掩码（非连续 1/0），请输入合法的 CIDR 前缀或点分掩码')}</Text></div>}
      </Card>
      {result && (
        <Card size="small" title={<Tag color="blue">{`/${result.prefix}`}</Tag>}>
          <Descriptions size="small" bordered column={1} items={items} />
        </Card>
      )}
    </Space>
  );
};

export default WildcardMask;
