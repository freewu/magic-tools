import { Alert, Button, Card, Descriptions, Input, Space, Tag, Typography } from 'antd';
import { useMemo, useState } from 'react';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import { buildSubnetBits, BITS_SAMPLES } from './lib';

const { Text } = Typography;

const SubnetBits: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ input, setInput ] = useState('192.168.1.10/24');
  const result = useMemo(() => buildSubnetBits(input), [ input ]);

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message={t('子网比特可视化')}
        description={t('逐比特展示 IPv4/IPv6 地址，网络位分色。')}
      />
      <Card size="small">
        <Space wrap align="center">
          <span>{t('输入 IPv4/IPv6 地址（可带前缀）')}</span>
          <Input
            style={{ width: 280, fontFamily: 'monospace' }}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="192.168.1.10/24 或 2001:db8::1/64"
          />
        </Space>
        <Space wrap style={{ marginTop: 12 }} align="center">
          <Text type="secondary" style={{ fontSize: 12 }}>{t('快速示例:')}</Text>
          {BITS_SAMPLES.map((s) => (
            <Button key={s} size="small" onClick={() => setInput(s)}>{s}</Button>
          ))}
        </Space>
        {!result && <div style={{ marginTop: 12 }}><Text type="danger">{t('无法解析该地址，请输入合法 IPv4 或 IPv6 地址')}</Text></div>}
      </Card>
      {result && (
        <>
          <Card size="small">
            <Descriptions
              size="small"
              bordered
              column={{ xs: 1, sm: 2 }}
              items={[
                { key: 'family', label: 'Family', children: <Tag color="blue">{result.family}</Tag> },
                { key: 'address', label: t('地址'), children: <Text style={{ fontFamily: 'monospace' }}>{result.address}</Text> },
                { key: 'network', label: t('网络地址'), children: <Text style={{ fontFamily: 'monospace' }}>{result.networkCidr}</Text> },
                { key: 'prefix', label: t('前缀长度'), children: `/${result.prefix}` },
                { key: 'total', label: t('总位数'), children: result.totalBits },
                { key: 'split', label: `${t('网络位')} / ${t('主机位')}`, children: `${result.prefix} / ${result.totalBits - result.prefix}` },
              ]}
            />
          </Card>
          <Card
            size="small"
            title={<Space>
              <Tag color="blue">{t('网络位')}</Tag>
              <Tag color="orange">{t('主机位')}</Tag>
              <Text type="secondary">{tt('第 {p} 位', { p: result.totalBits })}</Text>
            </Space>}
          >
            <div style={{ overflowX: 'auto' }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: `repeat(${result.groupSize}, minmax(20px, 1fr))`,
                  gap: 6,
                  minWidth: result.family === 'IPv6' ? 720 : 360,
                }}
              >
                {Array.from({ length: result.groups }, (_, g) => (
                  <div
                    key={g}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: `repeat(${result.groupSize}, minmax(16px, 1fr))`,
                      gap: 2,
                      padding: 4,
                      border: '1px solid #f0f0f0',
                      borderRadius: 4,
                    }}
                  >
                    {result.bits.filter((b) => b.group === g).map((b) => (
                      <div
                        key={b.index}
                        data-bit={b.index}
                        title={`${t('位')} ${b.position}: ${b.bit}${b.isNetwork ? ` (${t('网络位')})` : ` (${t('主机位')})`}`}
                        style={{
                          fontFamily: 'monospace',
                          fontSize: 12,
                          textAlign: 'center',
                          padding: '4px 0',
                          borderRadius: 3,
                          background: b.isNetwork ? '#e6f4ff' : '#fff7e6',
                          color: b.isNetwork ? '#0958d9' : '#d46b08',
                        }}
                      >
                        {b.bit}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
            <div style={{ marginTop: 12, fontFamily: 'monospace', fontSize: 12, wordBreak: 'break-all' }}>
              <div>{t('地址二进制')}: {result.addressBinary}</div>
              <div>{t('网络二进制')}: {result.networkBinary}</div>
            </div>
          </Card>
        </>
      )}
    </Space>
  );
};

export default SubnetBits;
