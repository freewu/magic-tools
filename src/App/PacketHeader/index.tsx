import { Alert, Button, Card, Input, InputNumber, Radio, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import {
  buildIpv4Header, buildTcpHeader, buildUdpHeader, textToBytes, PACKET_SAMPLE,
} from './lib';
import type { HeaderBuildResult, HeaderField } from './lib';

const { Text } = Typography;

type Proto = 'TCP' | 'UDP';

const PacketHeader: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ srcIp, setSrcIp ] = useState(PACKET_SAMPLE.srcIp);
  const [ dstIp, setDstIp ] = useState(PACKET_SAMPLE.dstIp);
  const [ srcPort, setSrcPort ] = useState<number | null>(PACKET_SAMPLE.srcPort);
  const [ dstPort, setDstPort ] = useState<number | null>(PACKET_SAMPLE.dstPort);
  const [ proto, setProto ] = useState<Proto>('TCP');
  const [ payload, setPayload ] = useState(PACKET_SAMPLE.payload);

  const payloadBytes = useMemo(() => textToBytes(payload), [ payload ]);
  const transport = useMemo<HeaderBuildResult>(() => {
    const sp = srcPort ?? -1;
    const dp = dstPort ?? -1;
    return proto === 'TCP'
      ? buildTcpHeader({ srcIp, dstIp, srcPort: sp, dstPort: dp, seq: 1, ack: 0, flags: [ 'ACK', 'PSH' ], payload: payloadBytes })
      : buildUdpHeader({ srcIp, dstIp, srcPort: sp, dstPort: dp, payload: payloadBytes });
  }, [ proto, srcIp, dstIp, srcPort, dstPort, payloadBytes ]);

  const ipv4 = useMemo<HeaderBuildResult>(() => buildIpv4Header({
    src: srcIp,
    dst: dstIp,
    protocol: proto === 'TCP' ? 6 : 17,
    payloadLength: transport.error ? 0 : transport.bytes.length + payloadBytes.length,
  }), [ srcIp, dstIp, proto, transport, payloadBytes ]);

  const errText: Record<string, string> = {
    invalidIp: t('源 IP 或目的 IP 非法'),
    invalidPort: t('端口非法，范围应为 0-65535'),
    tooLong: t('报文过长，超出 IPv4 最大长度 65535'),
  };

  const columns: ColumnsType<HeaderField> = [
    { title: t('字段'), dataIndex: 'name', width: 130, render: (v: string) => <Text strong>{v}</Text> },
    { title: t('位宽'), dataIndex: 'bits', width: 70, align: 'right', render: (v: number) => <Tag>{v}</Tag> },
    { title: t('值'), dataIndex: 'value', width: 180, render: (v: string) => <Text style={{ fontFamily: 'monospace' }}>{v}</Text> },
    { title: t('说明'), dataIndex: 'description', render: (v: string) => <Text type="secondary">{v}</Text> },
  ];

  const showResult = (title: string, result: HeaderBuildResult) => (
    <Card
      size="small"
      title={title}
      extra={<Space wrap size={8}>
        <Tag color="blue">{`${t('总长度')}: ${result.totalLength}`}</Tag>
        <Tag color="green">{`${t('校验和')}: ${result.checksumHex}`}</Tag>
      </Space>}
    >
      <Table<HeaderField>
        size="small"
        rowKey="name"
        columns={columns}
        dataSource={result.fields}
        pagination={false}
        scroll={{ x: 640 }}
      />
      <div style={{ marginTop: 12, fontFamily: 'monospace', fontSize: 12, wordBreak: 'break-all' }}>
        <Text type="secondary">{`${t('十六进制')}: `}</Text>
        <Text style={{ fontFamily: 'monospace' }}>{result.hex}</Text>
      </div>
    </Card>
  );

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message={t('报文头部可视化')}
        description={t('逐字段拆解 IPv4/TCP/UDP 头部并实时计算校验和。')}
      />
      <Card
        size="small"
        extra={<Button size="small" onClick={() => {
          setSrcIp(PACKET_SAMPLE.srcIp);
          setDstIp(PACKET_SAMPLE.dstIp);
          setSrcPort(PACKET_SAMPLE.srcPort);
          setDstPort(PACKET_SAMPLE.dstPort);
          setPayload(PACKET_SAMPLE.payload);
        }}>{t('快速载入示例')}</Button>}
      >
        <Space wrap align="center" size={12}>
          <span>{t('源 IP')}</span>
          <Input style={{ width: 150, fontFamily: 'monospace' }} value={srcIp} onChange={(e) => setSrcIp(e.target.value)} />
          <span>{t('目的 IP')}</span>
          <Input style={{ width: 150, fontFamily: 'monospace' }} value={dstIp} onChange={(e) => setDstIp(e.target.value)} />
          <span>{t('源端口')}</span>
          <InputNumber min={0} max={65535} value={srcPort} onChange={(v) => setSrcPort(v)} style={{ width: 100 }} />
          <span>{t('目的端口')}</span>
          <InputNumber min={0} max={65535} value={dstPort} onChange={(v) => setDstPort(v)} style={{ width: 100 }} />
          <span>{t('协议')}</span>
          <Radio.Group value={proto} onChange={(e) => setProto(e.target.value as Proto)} optionType="button" buttonStyle="solid">
            <Radio.Button value="TCP">TCP</Radio.Button>
            <Radio.Button value="UDP">UDP</Radio.Button>
          </Radio.Group>
        </Space>
        <div style={{ marginTop: 12 }}>
          <div style={{ marginBottom: 4 }}>{t('净荷文本')}</div>
          <Input.TextArea rows={2} value={payload} onChange={(e) => setPayload(e.target.value)} style={{ fontFamily: 'monospace' }} />
          <Text type="secondary" style={{ fontSize: 12 }}>
            {`${t('净荷 (UTF-8)')}: ${payloadBytes.length} B · ${tt('十六进制')}: ${payloadBytes.map((b) => b.toString(16).padStart(2, '0').toUpperCase()).join(' ') || '—'}`}
          </Text>
        </div>
        {ipv4.error && <Alert style={{ marginTop: 12 }} type="error" showIcon message={errText[ipv4.error]} />}
      </Card>
      {!ipv4.error && showResult(t('IPv4 首部'), ipv4)}
      {!transport.error && showResult(proto === 'TCP' ? t('TCP 首部') : t('UDP 首部'), transport)}
    </Space>
  );
};

export default PacketHeader;
