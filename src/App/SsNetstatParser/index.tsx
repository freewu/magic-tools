import { Alert, Button, Card, Input, Select, Space, Table, Tag, Typography, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { copyTextToClipboard } from '../../lib';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import {
  DEFAULT_INPUT, PRESETS, RISK_LABEL, analyzeRisks, buildTroubleshootCommands, buildTsv,
  computeStats, filterConnections, overallRiskLevel, parseOutput, validateInput,
} from './lib';
import type { OutputFormat, RiskLevel, SsConnection } from './lib';

const { Text } = Typography;
const { TextArea } = Input;

const RISK_COLOR: Record<RiskLevel, string> = { high: 'red', medium: 'orange', low: 'green' };
const STATE_COLOR: Record<string, string> = {
  LISTEN: 'blue', ESTABLISHED: 'green', 'TIME-WAIT': 'gold', 'CLOSE-WAIT': 'volcano', UNCONN: 'purple',
};
const STATE_FILTERS = [ 'ALL', 'LISTEN', 'ESTABLISHED', 'TIME-WAIT', 'CLOSE-WAIT', 'UDP' ];
const FORMAT_LABEL: Record<OutputFormat, string> = {
  empty: '空输入', ss: 'ss 格式', netstat: 'netstat 格式', windows: 'Windows netstat 格式', unknown: '未识别',
};

const SsNetstatParser: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ input, setInput ] = useState(DEFAULT_INPUT);
  const [ stateFilter, setStateFilter ] = useState('ALL');
  const [ query, setQuery ] = useState('');
  const [ selectedLine, setSelectedLine ] = useState<number | null>(null);
  const [ notice, contextHolder ] = message.useMessage();

  const errors = useMemo(() => validateInput(input), [ input ]);
  const parsed = useMemo(() => parseOutput(input), [ input ]);
  const stats = useMemo(() => computeStats(parsed.connections), [ parsed.connections ]);
  const risks = useMemo(() => analyzeRisks(parsed.connections, stats), [ parsed.connections, stats ]);
  const level = overallRiskLevel(risks);
  const visible = useMemo(
    () => filterConnections(parsed.connections, stateFilter, query),
    [ parsed.connections, stateFilter, query ],
  );
  const current = useMemo(() => {
    if (parsed.connections.length === 0) return null;
    return parsed.connections.find((c) => c.line === selectedLine) ?? parsed.connections[0];
  }, [ parsed.connections, selectedLine ]);
  const commands = useMemo(() => (current ? buildTroubleshootCommands(current) : ''), [ current ]);

  const copy = (text: string) => {
    copyTextToClipboard(text);
    notice.success(t('已复制'));
  };

  const columns: ColumnsType<SsConnection> = [
    { title: t('协议'), dataIndex: 'proto', width: 70 },
    {
      title: t('状态'), dataIndex: 'state', width: 130,
      render: (v: string) => (v ? <Tag color={STATE_COLOR[v] ?? 'default'}>{v}</Tag> : '-'),
      sorter: (a, b) => a.state.localeCompare(b.state),
    },
    {
      title: t('本地地址'), key: 'local',
      render: (_, r) => <Text code>{`${r.localAddress}:${r.localPort ?? '*'}`}</Text>,
      sorter: (a, b) => (a.localPort ?? 0) - (b.localPort ?? 0),
    },
    {
      title: t('远端地址'), key: 'remote',
      render: (_, r) => <Text code>{`${r.remoteAddress}:${r.remotePort ?? '*'}`}</Text>,
    },
    { title: 'Recv-Q', dataIndex: 'recvQ', width: 90, sorter: (a, b) => a.recvQ - b.recvQ },
    { title: 'Send-Q', dataIndex: 'sendQ', width: 90, sorter: (a, b) => a.sendQ - b.sendQ },
    {
      title: t('进程'), dataIndex: 'process',
      render: (v: string) => v || '-',
      sorter: (a, b) => a.process.localeCompare(b.process),
    },
    {
      title: 'PID', key: 'pid', width: 120,
      render: (_, r) => (r.pidList.length > 0 ? r.pidList.join(', ') : '-'),
      sorter: (a, b) => (a.pid ?? 0) - (b.pid ?? 0),
    },
  ];

  const plainRows = [
    '支持 ss：ss -tulnp、ss -antp、ss -tanp、ss -tunlp，以及不带 Netid 的 -t / -u 输出；IPv4、IPv6（[::]、:::）、通配地址 * 都能解析。',
    '支持 netstat：Linux netstat -tunlp / -antup（Proto、Recv-Q、Send-Q、Local、Foreign、State、PID/Program）与 Windows netstat -ano（Proto、Local、Foreign、State、PID）。',
    'ss 的 Recv-Q 在 LISTEN 状态表示 accept 队列中待处理连接数，在已建立连接上表示接收缓冲中待读字节；Send-Q 在 LISTEN 是 backlog 上限，在已建立连接上是待发送字节。',
    '状态含义：LISTEN 监听中、ESTABLISHED 已建立、TIME-WAIT 等待关闭（短连接常见，过多需关注）、CLOSE-WAIT 本端未调用 close()（持续堆积会耗尽 fd）、UNCONN UDP 未连接。',
    '输出进程名与 PID 需要 root 或 CAP_NET_ADMIN 权限；没有 Process 列时请用 sudo ss -tulnp 或 sudo netstat -tunlp 重新采集。',
    '高危端口提醒只针对“监听在 0.0.0.0 / :: / * 且端口属于数据库、缓存、Docker API 等敏感服务”，请结合防火墙、安全组与业务实际判断。',
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      {contextHolder}
      <Alert
        type="info"
        showIcon
        message={t('ss / netstat 输出解析')}
        description={t('粘贴 ss 或 netstat 输出，解析监听端口、连接状态与进程归属，标出暴露风险与异常连接')}
      />

      <Card
        size="small"
        title={t('粘贴 ss / netstat 输出')}
        extra={(
          <Space wrap>
            {PRESETS.map((p) => (
              <Button key={p.key} size="small" onClick={() => { setInput(p.input); setSelectedLine(null); }}>
                {t(p.label)}
              </Button>
            ))}
            <Button size="small" onClick={() => { setInput(''); setSelectedLine(null); }}>{t('清空')}</Button>
          </Space>
        )}
      >
        <TextArea
          rows={10}
          value={input}
          spellCheck={false}
          style={{ fontFamily: 'monospace' }}
          placeholder={'Netid State Recv-Q Send-Q Local Address:Port Peer Address:Port Process'}
          onChange={(e) => setInput(e.target.value)}
        />
        <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 6 }}>
          {t('支持 ss -tulnp、ss -antp、netstat -tunlp、netstat -antup 与 Windows netstat -ano；采集时加 -n 保留数字地址与端口。')}
        </Text>
      </Card>

      {errors.length > 0 && (
        <Alert
          type="error"
          showIcon
          message={t('输入有误')}
          description={<ul style={{ margin: 0, paddingLeft: 18 }}>{errors.map((e) => <li key={e}>{t(e)}</li>)}</ul>}
        />
      )}

      {errors.length === 0 && (
        <>
          <Card
            size="small"
            title={t('解析概览')}
            extra={<Tag color="blue">{t(FORMAT_LABEL[parsed.format])}</Tag>}
          >
            <Space wrap size={[ 24, 8 ]}>
              <span><Text type="secondary">{t('总连接数')}: </Text><Text strong>{stats.total}</Text></span>
              <span><Text type="secondary">{t('监听端口数')}: </Text><Text strong>{stats.listenPorts}</Text></span>
              <span><Text type="secondary">{t('已建立连接数')}: </Text><Text strong>{stats.established}</Text></span>
              <span><Text type="secondary">{t('独立进程数')}: </Text><Text strong>{stats.uniqueProcesses}</Text></span>
              <span><Text type="secondary">{t('风险等级')}: </Text><Tag color={RISK_COLOR[level]}>{t(RISK_LABEL[level])}</Tag></span>
            </Space>
            <div style={{ marginTop: 10 }}>
              <Text type="secondary" style={{ marginRight: 8 }}>{t('状态分布')}:</Text>
              <Space wrap size={[ 6, 6 ]}>
                {Object.keys(stats.stateCounts).length === 0 && <Text>-</Text>}
                {Object.entries(stats.stateCounts).map(([ st, n ]) => (
                  <Tag key={st} color={STATE_COLOR[st] ?? 'default'}>{st} {n}</Tag>
                ))}
              </Space>
            </div>
            <div style={{ marginTop: 14 }}>
              <Text strong>{t('风险与问题')}</Text>
              <Space direction="vertical" size={6} style={{ width: '100%', marginTop: 8 }}>
                {risks.length === 0 ? (
                  <Text type="secondary">{t('未发现明显风险。仍建议结合防火墙、安全组与业务实际判断监听暴露面。')}</Text>
                ) : risks.map((r, i) => (
                  <div key={`${r.level}-${i}`}>
                    <Tag color={RISK_COLOR[r.level]}>{t(RISK_LABEL[r.level])}</Tag>
                    <Text>{tt(r.text, r.vars)}</Text>
                  </div>
                ))}
              </Space>
            </div>
          </Card>

          <Card
            size="small"
            title={t('连接明细')}
            extra={<Button type="primary" size="small" onClick={() => copy(buildTsv(visible))}>{t('复制 TSV')}</Button>}
          >
            <Space wrap size={[ 12, 8 ]} style={{ marginBottom: 10 }}>
              <Select
                value={stateFilter}
                style={{ width: 170 }}
                onChange={(v: string) => setStateFilter(v)}
                options={STATE_FILTERS.map((s) => ({
                  value: s,
                  label: s === 'ALL' ? t('全部状态') : s === 'UDP' ? t('UDP（UNCONN）') : s,
                }))}
              />
              <Input
                allowClear
                style={{ width: 260 }}
                value={query}
                placeholder={t('按端口、IP、进程名、PID 搜索')}
                onChange={(e) => setQuery(e.target.value)}
              />
              <Text type="secondary">{tt('共 {n} 条连接', { n: visible.length })}</Text>
              {parsed.skippedLines > 0 && (
                <Text type="warning">{tt('跳过 {n} 行无法识别的输出', { n: parsed.skippedLines })}</Text>
              )}
            </Space>
            <Table
              size="small"
              rowKey="line"
              pagination={false}
              scroll={{ x: 'max-content' }}
              dataSource={visible}
              columns={columns}
              onRow={(record) => ({
                onClick: () => setSelectedLine(record.line),
                style: {
                  cursor: 'pointer',
                  background: current && record.line === current.line ? 'rgba(22,119,255,0.08)' : undefined,
                },
              })}
            />
          </Card>

          <Card
            size="small"
            title={t('针对性排查命令')}
            extra={<Button size="small" onClick={() => copy(commands)}>{t('复制命令')}</Button>}
          >
            {current ? (
              <>
                <Space wrap size={[ 16, 6 ]} style={{ marginBottom: 8 }}>
                  <Text type="secondary">
                    {t('当前连接')}: <Text code>{`${current.proto} ${current.state} ${current.localAddress}:${current.localPort ?? '*'}`}</Text>
                  </Text>
                  <Text type="secondary">{t('进程')}: <Text strong>{current.process || '-'}</Text></Text>
                  <Text type="secondary">PID: <Text strong>{current.pidList.length > 0 ? current.pidList.join(', ') : '-'}</Text></Text>
                </Space>
                <pre style={{ margin: 0, padding: 12, background: 'rgba(127,127,127,0.08)', borderRadius: 4, fontSize: 12, overflowX: 'auto' }}>
                  {commands}
                </pre>
                <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 6 }}>
                  {t('点击上方任意连接行可切换到对应排查命令；停止进程前请先确认业务影响。')}
                </Text>
              </>
            ) : (
              <Text type="secondary">{t('暂无连接记录')}</Text>
            )}
          </Card>
        </>
      )}

      <Card size="small" title={t('解析说明与安全建议')}>
        <ul style={{ margin: 0, paddingLeft: 18 }}>
          {plainRows.map((line) => <li key={line}>{t(line)}</li>)}
        </ul>
      </Card>
    </Space>
  );
};

export default SsNetstatParser;
