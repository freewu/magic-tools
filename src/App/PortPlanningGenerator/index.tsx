import { Alert, Button, Card, Input, Select, Space, Table, Tabs, Tag, Typography, message } from 'antd';
import { useMemo, useState } from 'react';
import { copyTextToClipboard } from '../../lib';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import {
  DEFAULT_PORT_ROWS, EXPOSE_LABEL, PORT_PRESETS, PROTOCOL_LABEL, buildCheckCommands,
  buildCsv, buildMarkdownTable, checkPortWarnings, createEmptyRow, rowsFromPreset,
  summarizePortPlan, validatePortPlan,
} from './lib';
import type { PortExpose, PortProtocol, PortRow } from './lib';

const { Text } = Typography;

type ExportTab = 'markdown' | 'csv' | 'commands';

const PortPlanningGenerator: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ rows, setRows ] = useState<PortRow[]>(DEFAULT_PORT_ROWS);
  const [ activeTab, setActiveTab ] = useState<ExportTab>('markdown');
  const [ notice, contextHolder ] = message.useMessage();

  const errors = useMemo(() => validatePortPlan(rows), [ rows ]);
  const warnings = useMemo(() => checkPortWarnings(rows), [ rows ]);
  const summary = useMemo(() => summarizePortPlan(rows), [ rows ]);
  const markdown = useMemo(() => buildMarkdownTable(rows), [ rows ]);
  const csv = useMemo(() => buildCsv(rows), [ rows ]);
  const commands = useMemo(() => buildCheckCommands(rows), [ rows ]);
  const valid = errors.length === 0;

  const patchRow = (id: string, patch: Partial<PortRow>) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };
  const addRow = () => setRows((prev) => [ ...prev, createEmptyRow() ]);
  const removeRow = (id: string) => setRows((prev) => prev.filter((r) => r.id !== id));

  const activeContent = activeTab === 'markdown' ? markdown : activeTab === 'csv' ? csv : commands;
  const copy = (text: string) => {
    copyTextToClipboard(text);
    notice.success(t('已复制'));
  };

  const tableColumns = [
    {
      title: t('服务 / 组件'),
      dataIndex: 'service',
      width: 170,
      render: (_: string, r: PortRow) => (
        <Input size="small" value={r.service} placeholder={t('服务 / 组件')} onChange={(e) => patchRow(r.id, { service: e.target.value })} />
      ),
    },
    {
      title: t('协议'),
      dataIndex: 'protocol',
      width: 115,
      render: (_: string, r: PortRow) => (
        <Select
          size="small"
          value={r.protocol}
          style={{ width: '100%' }}
          onChange={(v: PortProtocol) => patchRow(r.id, { protocol: v })}
          options={(Object.keys(PROTOCOL_LABEL) as PortProtocol[]).map((k) => ({ value: k, label: t(PROTOCOL_LABEL[k]) }))}
        />
      ),
    },
    {
      title: t('端口 / 范围'),
      dataIndex: 'port',
      width: 160,
      render: (_: string, r: PortRow) => (
        <Input size="small" value={r.port} placeholder="8080 或 30000-32767" onChange={(e) => patchRow(r.id, { port: e.target.value })} />
      ),
    },
    {
      title: t('节点 / 主机'),
      dataIndex: 'node',
      width: 140,
      render: (_: string, r: PortRow) => (
        <Input size="small" value={r.node} placeholder="*" onChange={(e) => patchRow(r.id, { node: e.target.value })} />
      ),
    },
    {
      title: t('暴露范围'),
      dataIndex: 'expose',
      width: 115,
      render: (_: string, r: PortRow) => (
        <Select
          size="small"
          value={r.expose}
          style={{ width: '100%' }}
          onChange={(v: PortExpose) => patchRow(r.id, { expose: v })}
          options={(Object.keys(EXPOSE_LABEL) as PortExpose[]).map((k) => ({ value: k, label: t(EXPOSE_LABEL[k]) }))}
        />
      ),
    },
    {
      title: t('用途说明'),
      dataIndex: 'note',
      width: 240,
      render: (_: string, r: PortRow) => (
        <Input size="small" value={r.note} placeholder={t('用途说明')} onChange={(e) => patchRow(r.id, { note: e.target.value })} />
      ),
    },
    {
      title: t('操作'),
      dataIndex: 'op',
      width: 70,
      render: (_: string, r: PortRow) => (
        <Button type="link" danger size="small" onClick={() => removeRow(r.id)}>{t('删除')}</Button>
      ),
    },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      {contextHolder}
      <Alert
        type="info"
        showIcon
        message={t('端口规划表生成器')}
        description={t('按服务、协议、端口范围、节点与暴露范围整理端口规划，自动检测端口冲突与公网高危暴露，导出 Markdown / CSV')}
      />

      <Card size="small" title={t('场景预设')}>
        <Space wrap size={[ 8, 8 ]}>
          {PORT_PRESETS.map((p) => (
            <Button key={p.key} title={t(p.desc)} onClick={() => setRows(rowsFromPreset(p.key))}>
              {t(p.label)}
            </Button>
          ))}
        </Space>
      </Card>

      <Card
        size="small"
        title={t('端口规划明细')}
        extra={(
          <Space size={8}>
            <Tag>{tt('共 {n} 条', { n: rows.length })}</Tag>
            <Button type="primary" size="small" onClick={addRow}>{t('添加端口')}</Button>
          </Space>
        )}
      >
        <Table
          size="small"
          rowKey="id"
          pagination={false}
          scroll={{ x: 'max-content' }}
          dataSource={rows}
          columns={tableColumns}
        />
        <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 8 }}>
          {t('端口支持单端口（如 8080）与范围（如 30000-32767）。节点留空或填 * 表示所有节点（全局）；不同节点/主机可复用同一端口，同一节点内同协议端口重叠会判定为冲突；TCP 与 UDP 使用相同端口不冲突。')}
        </Text>
      </Card>

      {!valid && (
        <Alert
          type="error"
          showIcon
          message={t('参数有误')}
          description={<ul style={{ margin: 0, paddingLeft: 18 }}>{errors.map((e, i) => <li key={`${e.text}-${i}`}>{tt(e.text, e.vars)}</li>)}</ul>}
        />
      )}

      {valid && (
        <>
          <Card size="small" title={t('规划概览与校验')}>
            <Space wrap size={[ 24, 12 ]}>
              <span><Text type="secondary">{t('服务条目')}：</Text><Text strong>{tt('{n} 条', { n: summary.entries })}</Text></span>
              <span><Text type="secondary">{t('规划端口总数')}：</Text><Text strong>{tt('{n} 个', { n: summary.totalPorts })}</Text></span>
              <span><Text type="secondary">{t('公网暴露条目')}：</Text><Text strong>{tt('{n} 条', { n: summary.publicEntries })}</Text></span>
              <span>
                <Text type="secondary">{t('错误 / 警告')}：</Text>
                <Text strong>{summary.errorCount} / {summary.warningCount}</Text>
              </span>
            </Space>
            {warnings.length > 0 ? (
              <Alert
                style={{ marginTop: 12 }}
                type="warning"
                showIcon
                message={tt('有 {n} 条安全或规划提醒', { n: warnings.length })}
                description={(
                  <ul style={{ margin: 0, paddingLeft: 18 }}>
                    {warnings.map((w, i) => <li key={`${w.text}-${i}`}>{tt(w.text, w.vars)}</li>)}
                  </ul>
                )}
              />
            ) : (
              <Text type="secondary" style={{ display: 'block', marginTop: 8 }}>{t('未发现端口冲突或明显风险。')}</Text>
            )}
          </Card>

          <Card
            size="small"
            title={t('导出与核对')}
            extra={<Button type="primary" size="small" onClick={() => copy(activeContent)}>{t('复制')}</Button>}
          >
            <Tabs
              activeKey={activeTab}
              onChange={(k) => setActiveTab(k as ExportTab)}
              items={[
                { key: 'markdown', label: t('Markdown 表格') },
                { key: 'csv', label: t('CSV') },
                { key: 'commands', label: t('核对命令') },
              ]}
            />
            <pre style={{ margin: '4px 0 8px', padding: 12, background: 'rgba(127,127,127,0.08)', borderRadius: 4, fontSize: 12, overflowX: 'auto' }}>
              {activeContent}
            </pre>
            <Text type="secondary" style={{ fontSize: 12 }}>
              {t('Markdown 可直接粘贴到 Wiki / 工单 / 设计文档；CSV 可导入 Excel（含逗号字段已加引号转义）；核对命令需在目标主机和目标网络环境中按最小权限执行。')}
            </Text>
          </Card>
        </>
      )}

      <Card size="small" title={t('规划说明')}>
        <ul style={{ margin: 0, paddingLeft: 18 }}>
          <li>{t('端口范围必须在 1–65535 之间；1–1023 为特权端口，非 root 进程需要 CAP_NET_BIND_SERVICE 才能监听。')}</li>
          <li>{t('Linux 默认临时端口范围通常为 32768–60999，服务监听端口尽量避开该区间，避免与客户端出站连接随机端口冲突；如确实需要可调整 net.ipv4.ip_local_port_range。')}</li>
          <li>{t('冲突判定按「节点 + 协议 + 端口区间」进行：同一节点内同协议端口重叠为错误，TCP 与 UDP 同端口互不冲突，不同节点/主机可复用同一端口；节点留空或 * 表示所有节点（与指定节点重叠也会视为冲突）。')}</li>
          <li>{t('公网暴露的高危端口（如 MySQL 3306、Redis 6379、Elasticsearch 9200、Docker 2375、etcd 2379、Kubelet 10250 等）以及公网 SSH 会被重点提示；生产建议仅暴露必要的 80/443 等入口，数据面与管理端口收敛到内网或通过 VPN/跳板机访问。')}</li>
          <li>{t('防火墙与服务实际监听需以目标主机为准：可用 ss -tulnp 查看实际监听，firewall-cmd --list-all、ufw status、nft list ruleset 核对防火墙放行范围。')}</li>
          <li>{t('云服务器还需同时核对安全组 / 网络 ACL 规则，Kubernetes 环境需同步核对 Service、NodePort、NetworkPolicy 与云负载均衡监听配置。')}</li>
        </ul>
      </Card>
    </Space>
  );
};

export default PortPlanningGenerator;
