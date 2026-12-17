import { Alert, Card, Descriptions, Input, Space, Tag, Typography } from 'antd';
import { useMemo, useState } from 'react';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import { calcSubnet, SUBNET_PRESETS } from './lib';
import { Button } from 'antd';

const { Text } = Typography;

const IpSubnetCalc: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ ip, setIp ] = useState('192.168.1.10');
  const [ mask, setMask ] = useState('24');

  const result = useMemo(() => calcSubnet(ip, mask), [ ip, mask ]);
  const invalid = ip.trim() !== '' && !result;

  const items = result ? [
    { key: 'network', label: t('网络地址'), value: result.network },
    { key: 'broadcast', label: t('广播地址'), value: result.broadcast },
    { key: 'mask', label: t('子网掩码'), value: result.mask },
    { key: 'wildcard', label: t('通配符掩码'), value: result.wildcard },
    { key: 'prefix', label: t('前缀长度'), value: `/${result.prefix}` },
    { key: 'range', label: t('可用主机范围'), value: `${result.first ?? '—'} ~ ${result.last ?? '—'}` },
    { key: 'total', label: t('地址总数'), value: `${result.total.toLocaleString()} ${t('个')}` },
    { key: 'usable', label: t('可用主机数'), value: `${result.usable.toLocaleString()} ${t('个')}` },
    { key: 'class', label: t('地址类别'), value: result.networkClass },
    { key: 'bits', label: t('二进制'), value: `${t('IP')}: ${result.networkBits}` },
  ].map((d) => ({ key: d.key, label: d.label, children: <Text style={{ fontFamily: 'monospace' }}>{d.value}</Text> })) : [];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message={t('IP 子网计算器')}
        description={t('输入 IP 与掩码（或 CIDR），即时计算网络地址、广播地址、子网掩码、通配符掩码与可用主机范围。')}
      />
      <Card size="small">
        <Space wrap align="center" size={12}>
          <span>{t('IP 地址 / CIDR')}</span>
          <Input
            style={{ width: 260, fontFamily: 'monospace' }}
            placeholder={t('例如 192.168.1.10 或 192.168.1.10/24')}
            value={ip}
            onChange={(e) => setIp(e.target.value)}
          />
          <span>{t('子网掩码 / 前缀')}</span>
          <Input
            style={{ width: 200, fontFamily: 'monospace' }}
            placeholder={t('例如 24 或 255.255.255.0')}
            value={mask}
            onChange={(e) => setMask(e.target.value)}
          />
        </Space>
        <Space wrap style={{ marginTop: 12 }} align="center">
          <Text type="secondary" style={{ fontSize: 12 }}>{t('快速示例:')}</Text>
          {SUBNET_PRESETS.map((p) => (
            <Button key={p.label} size="small" onClick={() => { setIp(p.input); setMask(p.mask); }}>{p.label}</Button>
          ))}
        </Space>
        {invalid && <div style={{ marginTop: 12 }}><Text type="danger">{t('无法解析该 IP / 掩码，请输入合法 IPv4 地址与前缀 (0-32) 或点分掩码')}</Text></div>}
      </Card>
      {result && (
        <Card size="small" title={t('计算结果')} extra={<Tag color="blue">{tt('/{p}', { p: result.prefix })}</Tag>}>
          <Descriptions size="small" bordered column={{ xs: 1, sm: 1, md: 2, lg: 2 }} items={items} />
          <div style={{ marginTop: 12 }}>
            <Text type="secondary">{t('掩码位')}: </Text>
            <Text style={{ fontFamily: 'monospace' }}>{result.prefixBits}</Text>
          </div>
        </Card>
      )}
    </Space>
  );
};

export default IpSubnetCalc;
