import { Alert, Button, Card, Checkbox, Input, InputNumber, Radio, Select, Space, Table, Tag, Typography, message } from 'antd';
import { useMemo, useState } from 'react';
import { copyTextToClipboard } from '../../lib';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import {
  DEFAULT_FW_CONFIG, FIREWALL_PRESETS, FW_RISK_LABEL, PROTOCOL_LABELS,
  buildFirewallScript, buildPersistenceCommands, checkFirewallRisks, nextRuleId,
  overallFirewallRisk, validateFirewall,
} from './lib';
import type { AllowRule, DefaultPolicy, FirewallBackend, FirewallConfig, RiskLevel, RuleProtocol } from './lib';

const { Text } = Typography;
const { TextArea } = Input;

const RISK_COLOR: Record<RiskLevel, string> = { high: 'red', medium: 'orange', low: 'green' };

const PROTO_OPTIONS: Array<{ value: RuleProtocol; label: string }> = [
  { value: 'tcp', label: 'TCP' },
  { value: 'udp', label: 'UDP' },
  { value: 'both', label: 'TCP + UDP' },
  { value: 'icmp', label: 'ICMP' },
  { value: 'all', label: '全部协议' },
];

const FirewallGen: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ cfg, setCfg ] = useState<FirewallConfig>(DEFAULT_FW_CONFIG);
  const [ notice, contextHolder ] = message.useMessage();

  const patch = (p: Partial<FirewallConfig>) => setCfg((c) => ({ ...c, ...p }));
  const patchRule = (id: string, p: Partial<AllowRule>) =>
    setCfg((c) => ({ ...c, rules: c.rules.map((r) => (r.id === id ? { ...r, ...p } : r)) }));
  const addRule = () =>
    setCfg((c) => ({ ...c, rules: [ ...c.rules, { id: nextRuleId(), port: '', protocol: 'tcp', source: '', note: '' } ] }));
  const removeRule = (id: string) =>
    setCfg((c) => ({ ...c, rules: c.rules.filter((r) => r.id !== id) }));

  const errors = useMemo(() => validateFirewall(cfg), [ cfg ]);
  const risks = useMemo(() => checkFirewallRisks(cfg), [ cfg ]);
  const script = useMemo(() => buildFirewallScript(cfg), [ cfg ]);
  const persistence = useMemo(() => buildPersistenceCommands(cfg.backend), [ cfg.backend ]);
  const level = overallFirewallRisk(risks);

  const copy = (text: string) => {
    copyTextToClipboard(text);
    notice.success(t('已复制'));
  };

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      {contextHolder}
      <Alert
        type="info"
        showIcon
        message={t('防火墙规则生成器（iptables / nftables）')}
        description={t('按默认策略、SSH 限速与放行规则生成可直接执行的防火墙脚本，附风险检查与持久化命令')}
      />

      <Card size="small" title={t('场景预设')}>
        <Space wrap size={[ 8, 8 ]}>
          {FIREWALL_PRESETS.map((p) => (
            <Button key={p.key} onClick={() => setCfg((c) => ({ ...DEFAULT_FW_CONFIG, ...p.patch, backend: c.backend }))} title={t(p.desc)}>
              {t(p.label)}
            </Button>
          ))}
        </Space>
      </Card>

      <Card size="small" title={t('防火墙类型与默认策略')}>
        <Space wrap size={[ 16, 12 ]}>
          <span>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('防火墙后端')}</Text>
            <Radio.Group
              value={cfg.backend}
              onChange={(e) => patch({ backend: e.target.value as FirewallBackend })}
              optionType="button"
              buttonStyle="solid"
              options={[
                { value: 'iptables', label: 'iptables' },
                { value: 'nftables', label: 'nftables' },
              ]}
            />
          </span>
          <span>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('默认入站策略')}</Text>
            <Select<DefaultPolicy>
              style={{ width: 220 }}
              value={cfg.defaultPolicy}
              onChange={(v) => patch({ defaultPolicy: v })}
              options={[
                { value: 'DROP', label: 'DROP（默认拒绝，推荐）' },
                { value: 'ACCEPT', label: 'ACCEPT（默认放行，风险高）' },
              ]}
            />
          </span>
          <span>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('SSH 端口')}</Text>
            <Input value={cfg.sshPort} onChange={(e) => patch({ sshPort: e.target.value })} style={{ width: 100, fontFamily: 'monospace' }} />
          </span>
          <span>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('SSH 防爆破限速（次/分钟/单 IP）')}</Text>
            <Space>
              <Checkbox checked={cfg.sshRateLimit} onChange={(e) => patch({ sshRateLimit: e.target.checked })}>
                {t('开启')}
              </Checkbox>
              <InputNumber min={1} max={600} value={cfg.sshRatePerMinute} disabled={!cfg.sshRateLimit}
                onChange={(v) => patch({ sshRatePerMinute: typeof v === 'number' ? v : 1 })} style={{ width: 90 }} />
            </Space>
          </span>
        </Space>
        <Space wrap size={[ 16, 8 ]} style={{ marginTop: 12 }}>
          <Checkbox checked={cfg.allowIcmp} onChange={(e) => patch({ allowIcmp: e.target.checked })}>{t('允许 ICMP（ping）')}</Checkbox>
          <Checkbox checked={cfg.logDropped} onChange={(e) => patch({ logDropped: e.target.checked })}>{t('记录被丢弃的包（LOG）')}</Checkbox>
          <Checkbox checked={cfg.loopback} onChange={(e) => patch({ loopback: e.target.checked })}>{t('放行回环流量（lo）')}</Checkbox>
          <Checkbox checked={cfg.established} onChange={(e) => patch({ established: e.target.checked })}>{t('放行已建立连接（ESTABLISHED,RELATED）')}</Checkbox>
        </Space>
      </Card>

      <Card
        size="small"
        title={t('放行规则')}
        extra={<Button size="small" type="primary" onClick={addRule}>{t('新增规则')}</Button>}
      >
        <Table<AllowRule>
          size="small"
          rowKey="id"
          pagination={false}
          dataSource={cfg.rules}
          locale={{ emptyText: t('暂无放行规则（仅保留 SSH）') }}
          scroll={{ x: 'max-content' }}
          columns={[
            {
              title: t('端口 / 范围'),
              dataIndex: 'port',
              render: (_: string, r) => (
                <Input
                  size="small"
                  value={r.port}
                  placeholder={t('如 80 或 8000-8100,8080')}
                  disabled={r.protocol === 'icmp' || r.protocol === 'all'}
                  onChange={(e) => patchRule(r.id, { port: e.target.value })}
                  style={{ width: 190, fontFamily: 'monospace' }}
                />
              ),
            },
            {
              title: t('协议'),
              dataIndex: 'protocol',
              render: (_: RuleProtocol, r) => (
                <Select<RuleProtocol>
                  size="small"
                  style={{ width: 130 }}
                  value={r.protocol}
                  options={PROTO_OPTIONS.map((o) => ({ value: o.value, label: t(o.label) }))}
                  onChange={(v) => patchRule(r.id, { protocol: v })}
                />
              ),
            },
            {
              title: t('来源（留空=任意）'),
              dataIndex: 'source',
              render: (_: string, r) => (
                <Input
                  size="small"
                  value={r.source}
                  placeholder="0.0.0.0/0"
                  onChange={(e) => patchRule(r.id, { source: e.target.value })}
                  style={{ width: 160, fontFamily: 'monospace' }}
                />
              ),
            },
            {
              title: t('备注'),
              dataIndex: 'note',
              render: (_: string, r) => (
                <Input
                  size="small"
                  value={r.note}
                  placeholder={t('如 HTTP / 内网数据库')}
                  onChange={(e) => patchRule(r.id, { note: e.target.value })}
                  style={{ width: 200 }}
                />
              ),
            },
            {
              title: t('操作'),
              key: 'op',
              fixed: 'right',
              render: (_: unknown, r) => (
                <Button size="small" danger onClick={() => removeRule(r.id)}>{t('删除')}</Button>
              ),
            },
          ]}
        />
      </Card>

      {errors.length > 0 && (
        <Alert
          type="error"
          showIcon
          message={t('参数有误')}
          description={<ul style={{ margin: 0, paddingLeft: 18 }}>{errors.map((e) => <li key={e}>{t(e)}</li>)}</ul>}
        />
      )}

      <Card
        size="small"
        title={tt('生成的 {b} 脚本', { b: cfg.backend })}
        extra={<Button type="primary" size="small" onClick={() => copy(script)}>{t('复制脚本')}</Button>}
      >
        <Space wrap size={[ 16, 8 ]} style={{ marginBottom: 8 }}>
          <Text type="secondary">{t('默认策略')}: <Tag color={cfg.defaultPolicy === 'DROP' ? 'green' : 'red'}>{cfg.defaultPolicy}</Tag></Text>
          <Text type="secondary">{tt('放行规则 {n} 条 + SSH {p}', { n: cfg.rules.length, p: cfg.sshPort || '22' })}</Text>
          <Text type="secondary">{cfg.sshRateLimit ? tt('SSH 限速 {r} 次/分钟', { r: cfg.sshRatePerMinute }) : t('SSH 未限速')}</Text>
        </Space>
        <TextArea readOnly rows={22} value={script} style={{ fontFamily: 'monospace', fontSize: 12 }} />
      </Card>

      <Card
        size="small"
        title={t('验证与持久化命令')}
        extra={<Button size="small" onClick={() => copy(persistence)}>{t('复制命令')}</Button>}
      >
        <TextArea readOnly rows={10} value={persistence} style={{ fontFamily: 'monospace', fontSize: 12 }} />
      </Card>

      <Card size="small" title={t('规则风险检查')}>
        <Space direction="vertical" size={6} style={{ width: '100%' }}>
          <div>
            <Text strong>{t('风险等级')}：</Text>
            <Tag color={RISK_COLOR[level]}>{t(FW_RISK_LABEL[level])}</Tag>
            {risks.length === 0 && <Text type="secondary">{t('未发现明显风险。')}</Text>}
          </div>
          {risks.map((r) => (
            <div key={r.text}>
              <Tag color={RISK_COLOR[r.level]}>{t(FW_RISK_LABEL[r.level])}</Tag>
              <Text>{t(r.text)}</Text>
            </div>
          ))}
        </Space>
      </Card>

      <Card size="small" title={t('部署与使用提示')}>
        <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12 }}>
          <li>{t('执行前请确认当前会话有控制台 / VNC 兜底，避免规则误阻断 SSH 后无法登录')}</li>
          <li>{t('iptables 脚本需保存为 firewall.sh 并 chmod +x 后以 sudo 执行；nftables 脚本需保存为 ruleset.nft 并用 sudo nft -f 加载')}</li>
          <li>{t('iptables 的 multiport 单条规则最多支持 15 个端口，超过请拆分规则')}</li>
          <li>{t('规则顺序会影响匹配结果：默认策略 DROP 时先放行回环与已建立连接，再放行 SSH 与业务端口，最后丢弃其余流量')}</li>
          <li>{t('SSH 限速基于源地址计数（60 秒窗口），生产环境可配合 fail2ban 做长期封禁')}</li>
          <li>{t('规则未包含 forward 链细节（nftables 默认丢弃转发，iptables 仅设置默认策略 DROP），路由/容器场景请另行评估')}</li>
        </ul>
      </Card>
    </Space>
  );
};

export default FirewallGen;
