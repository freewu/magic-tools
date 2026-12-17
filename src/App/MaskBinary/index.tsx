import { Alert, Card, Descriptions, Input, Space, Tag, Typography } from 'antd';
import { useMemo, useState } from 'react';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import { buildMaskBinary, prefixForBit } from './lib';

const { Text } = Typography;

const MaskBinary: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ cidr, setCidr ] = useState('192.168.1.10/24');
  const result = useMemo(() => buildMaskBinary(cidr), [ cidr ]);

  // 仅改前缀, 保留 IP 部分
  const setPrefix = (prefix: number) => {
    const ipPart = cidr.split('/')[0]?.trim() || '0.0.0.0';
    setCidr(`${ipPart}/${prefix}`);
  };

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message={t('掩码二进制可视化')}
        description={t('把 CIDR 展开成 32 位色块，点任意位改前缀。')}
      />
      <Card size="small">
        <Space wrap align="center">
          <span>{t('输入 CIDR')}</span>
          <Input
            style={{ width: 220, fontFamily: 'monospace' }}
            value={cidr}
            onChange={(e) => setCidr(e.target.value)}
            placeholder="192.168.1.10/24"
          />
          <Text type="secondary">{t('点击下方掩码位可切换前缀长度')}</Text>
        </Space>
        {!result && <div style={{ marginTop: 12 }}><Text type="danger">{t('无法解析 CIDR')}</Text></div>}
      </Card>
      {result && (
        <>
          <Card
            size="small"
            title={<Space><Tag color="blue">{`/${result.prefix}`}</Tag><span>{t('掩码二进制可视化')}</span><Tag color="green">{`${t('网络位')}: ${result.prefix}`}</Tag><Tag>{`${t('主机位')}: ${32 - result.prefix}`}</Tag></Space>}
          >
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(16, minmax(28px, 1fr))', gap: 4 }}>
              {result.bits.map((b) => (
                <button
                  key={b.index}
                  type="button"
                  title={tt('点击位 {n} 设置为 /{p}', { n: b.position, p: prefixForBit(b.index) })}
                  onClick={() => setPrefix(prefixForBit(b.index))}
                  style={{
                    fontFamily: 'monospace',
                    fontSize: 12,
                    padding: '6px 0',
                    border: '1px solid #d9d9d9',
                    borderRadius: 4,
                    cursor: 'pointer',
                    background: b.isNetwork ? '#e6f4ff' : '#fff7e6',
                    color: b.isNetwork ? '#0958d9' : '#d46b08',
                  }}
                >
                  {b.maskBit}
                </button>
              ))}
            </div>
            <div style={{ marginTop: 12, fontFamily: 'monospace', fontSize: 12, wordBreak: 'break-all' }}>
              <div>{t('IP 二进制')}: {result.ipBinary}</div>
              <div>{t('网络地址')}: {result.networkBinary}</div>
              <div>{t('子网掩码')}: {result.maskBinary}</div>
            </div>
          </Card>
          <Card size="small">
            <Descriptions
              size="small"
              bordered
              column={{ xs: 1, sm: 2 }}
              items={[
                { key: 'ip', label: 'IP', children: <Text style={{ fontFamily: 'monospace' }}>{result.ip}</Text> },
                { key: 'prefix', label: t('前缀'), children: <Text style={{ fontFamily: 'monospace' }}>{`/${result.prefix}`}</Text> },
                { key: 'net', label: t('网络地址'), children: <Text style={{ fontFamily: 'monospace' }}>{result.network}</Text> },
                { key: 'bcast', label: t('广播地址'), children: <Text style={{ fontFamily: 'monospace' }}>{result.broadcast}</Text> },
                { key: 'mask', label: t('子网掩码'), children: <Text style={{ fontFamily: 'monospace' }}>{result.mask}</Text> },
                { key: 'wild', label: t('通配符掩码'), children: <Text style={{ fontFamily: 'monospace' }}>{result.wildcard}</Text> },
              ]}
            />
          </Card>
        </>
      )}
    </Space>
  );
};

export default MaskBinary;
