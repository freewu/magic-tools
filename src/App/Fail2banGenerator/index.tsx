import { Alert, Button, Card, Checkbox, Descriptions, Input, InputNumber, Select, Space, Table, Tag, Typography, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { copyTextToClipboard } from '../../lib';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import {
  BAN_ACTIONS, DEFAULT_F2B_CONFIG, F2B_PRESETS, JAILS, RISK_LABEL, SSH_LOG_PRESETS,
  buildF2bCommands, buildJailLocal, checkF2bRisks, enabledJailNames, formatDuration,
  overallRisk, toSeconds, validateF2b,
} from './lib';
import type { BanAction, BreakTimeUnit, Fail2banConfig, JailDef, RiskLevel, SshLogPreset } from './lib';

const { Text } = Typography;
const { TextArea } = Input;

const UNITS: Array<{ value: BreakTimeUnit; label: string }> = [
  { value: 's', label: '秒' },
  { value: 'm', label: '分钟' },
  { value: 'h', label: '小时' },
  { value: 'd', label: '天' },
  { value: 'w', label: '周' },
];

const RISK_COLOR: Record<RiskLevel, string> = { high: 'red', medium: 'orange', low: 'green' };

const Fail2banGenerator: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ cfg, setCfg ] = useState<Fail2banConfig>(DEFAULT_F2B_CONFIG);
  const [ notice, contextHolder ] = message.useMessage();

  const patch = (p: Partial<Fail2banConfig>) => setCfg((c) => ({ ...c, ...p }));
  const patchJail = (key: keyof Fail2banConfig['jails'], v: boolean) =>
    setCfg((c) => ({ ...c, jails: { ...c.jails, [key]: v } }));

  const configText = useMemo(() => buildJailLocal(cfg), [ cfg ]);
  const commandText = useMemo(() => buildF2bCommands(cfg), [ cfg ]);
  const errors = useMemo(() => validateF2b(cfg), [ cfg ]);
  const risks = useMemo(() => checkF2bRisks(cfg), [ cfg ]);
  const jailNames = enabledJailNames(cfg);
  const level = overallRisk(risks);

  const copy = (text: string) => {
    copyTextToClipboard(text);
    notice.success(t('已复制'));
  };

  const jailColumns: ColumnsType<JailDef> = [
    { title: t('Jail'), dataIndex: 'configSection', render: (v: string) => <Text strong style={{ fontFamily: 'monospace' }}>{v}</Text> },
    { title: t('日志文件'), dataIndex: 'logPath', render: (v: string) => <Text style={{ fontFamily: 'monospace', fontSize: 12 }}>{v}</Text> },
    { title: t('监测行为'), dataIndex: 'behavior', render: (v: string) => t(v) },
    { title: t('注意事项'), dataIndex: 'note', render: (v: string) => <Text type="secondary" style={{ fontSize: 12 }}>{t(v)}</Text> },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      {contextHolder}
      <Alert
        type="info"
        showIcon
        message={t('fail2ban 配置生成器')}
        description={t('按 sshd / Nginx 等 Jail 与封禁策略生成 jail.local，附风险检查、验证与解封命令')}
      />

      <Card size="small" title={t('场景预设')}>
        <Space wrap size={[ 8, 8 ]}>
          {F2B_PRESETS.map((p) => (
            <Button key={p.key} onClick={() => setCfg({ ...DEFAULT_F2B_CONFIG, ...p.patch })} title={t(p.desc)}>
              {t(p.label)}
            </Button>
          ))}
        </Space>
      </Card>

      <Card size="small" title={t('全局封禁策略')}>
        <Space wrap size={[ 16, 12 ]}>
          <span style={{ width: 360 }}>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('白名单 ignoreip（多个用空格或逗号分隔，支持 IP / CIDR）')}</Text>
            <Input value={cfg.ignoreip} onChange={(e) => patch({ ignoreip: e.target.value })} style={{ width: 340, fontFamily: 'monospace' }} />
          </span>
          <span>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('封禁时长 bantime')}</Text>
            <Space>
              <InputNumber min={0} value={cfg.bantimeValue} onChange={(v) => patch({ bantimeValue: typeof v === 'number' ? v : 0 })} style={{ width: 100 }} />
              <Select<BreakTimeUnit> value={cfg.bantimeUnit} onChange={(v) => patch({ bantimeUnit: v })} options={UNITS.map((x) => ({ value: x.value, label: t(x.label) }))} style={{ width: 100 }} />
            </Space>
          </span>
          <span>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('检测窗口 findtime')}</Text>
            <Space>
              <InputNumber min={0} value={cfg.findtimeValue} onChange={(v) => patch({ findtimeValue: typeof v === 'number' ? v : 0 })} style={{ width: 100 }} />
              <Select<BreakTimeUnit> value={cfg.findtimeUnit} onChange={(v) => patch({ findtimeUnit: v })} options={UNITS.map((x) => ({ value: x.value, label: t(x.label) }))} style={{ width: 100 }} />
            </Space>
          </span>
          <span>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('最大失败次数 maxretry')}</Text>
            <InputNumber min={1} value={cfg.maxretry} onChange={(v) => patch({ maxretry: typeof v === 'number' ? v : 1 })} style={{ width: 100 }} />
          </span>
          <span>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('封禁动作 banaction')}</Text>
            <Select<BanAction>
              style={{ width: 300 }}
              value={cfg.banaction}
              onChange={(v) => patch({ banaction: v })}
              options={BAN_ACTIONS.map((x) => ({ value: x.value, label: `${x.value}（${t(x.desc)}）` }))}
            />
          </span>
          <span>
            <Checkbox checked={cfg.increment} onChange={(e) => patch({ increment: e.target.checked })}>
              {t('累进封禁（bantime.increment）')}
            </Checkbox>
            <div>
              <Text type="secondary" style={{ fontSize: 12 }}>{t('同一 IP 反复触发时自动递增封禁时长，需要 fail2ban ≥ 0.10')}</Text>
            </div>
          </span>
        </Space>
      </Card>

      <Card size="small" title={t('系统与端口')}>
        <Space wrap size={[ 16, 12 ]}>
          <span>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('SSH 日志路径（按发行版）')}</Text>
            <Select<SshLogPreset>
              style={{ width: 360 }}
              value={cfg.sshLogPreset}
              onChange={(v) => patch({ sshLogPreset: v })}
              options={SSH_LOG_PRESETS.map((x) => ({ value: x.value, label: t(x.label) }))}
            />
          </span>
          <span>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('SSH 端口（ssh 或 22，自定义端口请填写实际端口）')}</Text>
            <Input value={cfg.sshPort} onChange={(e) => patch({ sshPort: e.target.value })} style={{ width: 220, fontFamily: 'monospace' }} />
          </span>
          <span>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('Web 端口（Nginx Jail 使用）')}</Text>
            <Input value={cfg.webPort} onChange={(e) => patch({ webPort: e.target.value })} style={{ width: 180, fontFamily: 'monospace' }} />
          </span>
        </Space>
      </Card>

      <Card size="small" title={t('启用 Jail')}>
        <Space direction="vertical" size={8} style={{ width: '100%' }}>
          {JAILS.map((j) => (
            <div key={j.key}>
              <Checkbox
                checked={cfg.jails[j.key as keyof Fail2banConfig['jails']]}
                onChange={(e) => patchJail(j.key as keyof Fail2banConfig['jails'], e.target.checked)}
              >
                <Text strong>{t(j.label)}</Text> <Text code style={{ fontSize: 12 }}>[{j.configSection}]</Text>
              </Checkbox>
              <div style={{ marginLeft: 24 }}>
                <Text type="secondary" style={{ fontSize: 12 }}>{t(j.desc)}</Text>
              </div>
            </div>
          ))}
          <div>
            <Text strong>{t('自定义 Jail')}</Text>
            <div><Text type="secondary" style={{ fontSize: 12 }}>{t('需提前在 /etc/fail2ban/filter.d/ 下创建对应 filter，并确保日志文件存在')}</Text></div>
            <TextArea
              rows={2}
              style={{ fontFamily: 'monospace', marginTop: 4 }}
              placeholder={t('每行一个 Jail 名称（可用 # 注释）')}
              value={cfg.customJails}
              onChange={(e) => patch({ customJails: e.target.value })}
            />
          </div>
        </Space>
      </Card>

      {errors.length > 0 && (
        <Alert
          type="error"
          showIcon
          message={t('配置有误')}
          description={<ul style={{ margin: 0, paddingLeft: 18 }}>{errors.map((e) => <li key={e}>{t(e)}</li>)}</ul>}
        />
      )}

      <Card
        size="small"
        title={t('生成的 fail2ban 配置')}
        extra={<Button type="primary" size="small" onClick={() => copy(configText)}>{t('复制配置')}</Button>}
      >
        <Space wrap size={[ 16, 8 ]} style={{ marginBottom: 8 }}>
          <Text type="secondary">{t('目标文件')}: <Text code>/etc/fail2ban/jail.local</Text></Text>
          <Text type="secondary">{tt('启用 Jail {n} 个', { n: jailNames.length })}</Text>
          <Text type="secondary">{tt('封禁时长 {v}', { v: formatDuration(toSeconds(cfg.bantimeValue, cfg.bantimeUnit)) })}</Text>
          <Text type="secondary">{tt('检测窗口 / 失败次数 {f} / {r} 次', { f: formatDuration(toSeconds(cfg.findtimeValue, cfg.findtimeUnit)), r: cfg.maxretry })}</Text>
          <Text type="secondary">{tt('封禁动作 {a}', { a: cfg.banaction })}</Text>
        </Space>
        <TextArea readOnly rows={18} value={configText} style={{ fontFamily: 'monospace', fontSize: 12 }} />
      </Card>

      <Card size="small" title={t('配置风险检查')}>
        <Space direction="vertical" size={6} style={{ width: '100%' }}>
          <div>
            <Text strong>{t('风险等级')}：</Text>
            <Tag color={RISK_COLOR[level]}>{t(RISK_LABEL[level])}</Tag>
            {risks.length === 0 && (
              <Text type="secondary">{t('未发现明显风险。仍建议结合业务日志量观察误封情况，定期检查封禁列表，并保留可信管理网段白名单。')}</Text>
            )}
          </div>
          {risks.map((r) => (
            <div key={r.text}>
              <Tag color={RISK_COLOR[r.level]}>{t(RISK_LABEL[r.level])}</Tag>
              <Text>{t(r.text)}</Text>
            </div>
          ))}
        </Space>
      </Card>

      <Card
        size="small"
        title={t('部署、验证与解封命令')}
        extra={<Button size="small" onClick={() => copy(commandText)}>{t('复制命令')}</Button>}
      >
        <TextArea readOnly rows={18} value={commandText} style={{ fontFamily: 'monospace', fontSize: 12 }} />
      </Card>

      <Card size="small" title={t('内置 Jail 参考')}>
        <Table<JailDef>
          size="small"
          rowKey="key"
          pagination={false}
          columns={jailColumns}
          dataSource={JAILS}
          scroll={{ x: 'max-content' }}
        />
      </Card>

      <Card size="small" title={t('部署与使用提示')}>
        <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12 }}>
          <li>{t('banaction 需与系统实际防火墙一致：iptables 用 iptables -L -n 验证，nftables 用 nft list ruleset，firewalld 用 firewall-cmd --list-all，ufw 用 ufw status')}</li>
          <li>{t('若系统只有 systemd journal 而没有 /var/log/auth.log 或 /var/log/secure，可将 sshd 段改为 backend = systemd 并移除 logpath（需要 fail2ban 支持 systemd backend）')}</li>
          <li>{t('Nginx 相关 Jail 需要 Nginx 日志位于 /var/log/nginx/error.log 与 /var/log/nginx/access.log，若自定义过路径请同步修改 logpath')}</li>
          <li>{t('filter 能否匹配取决于日志格式，建议先用 fail2ban-regex 测试，再重启 fail2ban，避免规则写了却不生效')}</li>
          <li>{t('部署前先校验语法再重启，使用测试 IP 验证封禁动作，避免误封自己')}</li>
        </ul>
      </Card>
    </Space>
  );
};

export default Fail2banGenerator;
