import { Alert, Button, Card, Descriptions, Input, InputNumber, Space, Tag, Typography } from 'antd';
import { useMemo, useState } from 'react';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import { calcNumberline, maskBitStrip, NUMBERLINE_PREFIXES } from './lib';

const { Text } = Typography;

const MaskNumberline: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ ip, setIp ] = useState('192.168.1.130');
  const [ prefix, setPrefix ] = useState<number | null>(25);
  const result = useMemo(() => (prefix === null ? null : calcNumberline(ip, prefix)), [ ip, prefix ]);

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message={t('掩码数轴可视化')}
        description={t('数轴上演示掩码连续 1 位如何切分子网。')}
      />
      <Card size="small">
        <Space wrap align="center" size={12}>
          <span>{t('IP 地址')}</span>
          <Input style={{ width: 200, fontFamily: 'monospace' }} value={ip} onChange={(e) => setIp(e.target.value)} />
          <span>{t('前缀长度')}</span>
          <InputNumber min={0} max={32} value={prefix} onChange={(v) => setPrefix(typeof v === 'number' ? v : null)} />
        </Space>
        <Space wrap style={{ marginTop: 12 }} align="center">
          <Text type="secondary" style={{ fontSize: 12 }}>{t('快速前缀:')}</Text>
          {NUMBERLINE_PREFIXES.map((p) => (
            <Button key={p} size="small" onClick={() => setPrefix(p)}>{`/${p}`}</Button>
          ))}
        </Space>
        {!result && <div style={{ marginTop: 12 }}><Text type="danger">{t('无法解析 IP 地址或前缀')}</Text></div>}
      </Card>
      {result && (
        <>
          <Card
            size="small"
            title={<Space><Tag color="blue">{`/${result.prefix}`}</Tag><span>{t('父网段')} {`/${result.parentPrefix}`}</span></Space>}
            extra={<Text type="secondary">{t('每增加 1 位前缀，父网段被对半切分一次')}</Text>}
          >
            <div style={{ fontFamily: 'monospace', fontSize: 12, marginBottom: 6, color: '#8c8c8c' }}>
              {`${result.parentStart} ~ ${result.parentEnd}`}
            </div>
            <div style={{ position: 'relative', display: 'flex', height: 64, border: '1px solid #d9d9d9', borderRadius: 4, overflow: 'hidden' }}>
              {result.segments.map((seg) => (
                <div
                  key={seg.index}
                  style={{
                    width: `${seg.widthPercent}%`,
                    background: seg.isCurrent ? '#e6f4ff' : '#fafafa',
                    borderRight: seg.index === 0 && result.segments.length > 1 ? '2px dashed #1677ff' : 'none',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    padding: '0 8px',
                    fontFamily: 'monospace',
                    fontSize: 12,
                    boxSizing: 'border-box',
                    overflow: 'hidden',
                  }}
                >
                  <Text strong style={{ color: seg.isCurrent ? '#0958d9' : '#8c8c8c' }}>
                    {seg.isCurrent ? t('当前子网') : `/${result.prefix}`}
                  </Text>
                  <Text style={{ fontSize: 11 }}>{`${seg.start} ~ ${seg.end}`}</Text>
                </div>
              ))}
              <div
                title={`IP ${result.ip}`}
                style={{
                  position: 'absolute',
                  left: `${result.ipPositionPercent}%`,
                  top: 0,
                  bottom: 0,
                  width: 2,
                  background: '#fa541c',
                }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#8c8c8c', marginTop: 4 }}>
              <span>{result.parentStart}</span>
              <span>IP {result.ip} ({tt('当前 IP 位置', {})} {result.ipPositionPercent.toFixed(1)}%)</span>
              <span>{result.parentEnd}</span>
            </div>
            <div style={{ marginTop: 12, fontFamily: 'monospace', letterSpacing: 1 }}>
              {maskBitStrip(result.prefix).split('').map((b, i) => (
                <span
                  key={i}
                  style={{
                    color: b === '1' ? '#0958d9' : '#d46b08',
                    background: i + 1 === result.cutBitPosition ? '#fff1b8' : 'transparent',
                    padding: '2px 1px',
                    borderRadius: 2,
                  }}
                >
                  {b}
                </span>
              ))}
            </div>
          </Card>
          <Card size="small">
            <Descriptions
              size="small"
              bordered
              column={{ xs: 1, sm: 2 }}
              items={[
                { key: 'ip', label: 'IP', children: <Text style={{ fontFamily: 'monospace' }}>{result.ip}</Text> },
                { key: 'prefix', label: t('前缀长度'), children: `/${result.prefix}` },
                { key: 'mask', label: t('掩码'), children: <Text style={{ fontFamily: 'monospace' }}>{result.mask}</Text> },
                { key: 'size', label: t('子网大小'), children: result.blockSize.toLocaleString() },
                { key: 'net', label: t('当前子网'), children: <Text style={{ fontFamily: 'monospace' }}>{`${result.network} ~ ${result.broadcast}`}</Text> },
                { key: 'cut', label: t('新增切分位'), children: result.cutBitPosition === null ? '—' : `${t('位')} ${result.cutBitPosition}` },
                { key: 'ones', label: t('连续 1 位数'), children: result.prefix },
                { key: 'parent', label: t('父网段'), children: <Text style={{ fontFamily: 'monospace' }}>{`${result.parentStart} ~ ${result.parentEnd}`}</Text> },
              ]}
            />
          </Card>
        </>
      )}
    </Space>
  );
};

export default MaskNumberline;
