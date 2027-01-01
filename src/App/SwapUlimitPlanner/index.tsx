import { Alert, Button, Card, Checkbox, Input, Select, Space, Tabs, Tag, Typography, message } from 'antd';
import { useMemo, useState } from 'react';
import { copyTextToClipboard } from '../../lib';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import {
  DEFAULT_SWAP_INPUT, SWAP_PRESETS, SWAP_RISK_LABEL, buildDeploySteps, buildLimitsConfig,
  buildSwapScript, buildSysctlConfig, buildSystemdConfig, calcPlan, checkSwapRisks,
  fmtGb, fmtInt, fmtNum, overallSwapRisk, recommendSwappiness, validateSwapInput,
} from './lib';
import type { RiskLevel, SwapKind, SwapScenario, SwapUlimitInput } from './lib';

const { Text } = Typography;

const RISK_COLOR: Record<RiskLevel, string> = { high: 'red', medium: 'orange', low: 'green' };

const SCENARIO_OPTIONS: { value: SwapScenario; label: string }[] = [
  { value: 'general', label: '通用服务器 / 应用服务器' },
  { value: 'database', label: '数据库（MySQL / PostgreSQL / Oracle）' },
  { value: 'redis', label: 'Redis / 内存缓存' },
  { value: 'k8s', label: 'Kubernetes 节点（建议禁用 Swap）' },
  { value: 'desktop', label: '桌面 / 开发机' },
];

const KIND_OPTIONS: { value: SwapKind; label: string }[] = [
  { value: 'swapfile', label: 'swapfile（文件）' },
  { value: 'partition', label: '独立 Swap 分区' },
  { value: 'lvm', label: 'LVM 逻辑卷' },
];

interface FormState {
  ramGb: string;
  scenario: SwapScenario;
  swappiness: string;
  customSwapGb: string;
  currentSwapGb: string;
  swapKind: SwapKind;
  swapPath: string;
  enableSwap: boolean;
  hibernate: boolean;
  concurrency: string;
  fdPerConn: string;
  fdRedundancy: string;
  nprocTarget: string;
  limitsTarget: string;
  memlockUnlimited: boolean;
}

const num = (v: string): number => {
  const s = v.trim();
  return s === '' ? NaN : Number(s);
};

const toForm = (i: SwapUlimitInput): FormState => ({
  ramGb: String(i.ramGb), scenario: i.scenario, swappiness: String(i.swappiness),
  customSwapGb: String(i.customSwapGb), currentSwapGb: String(i.currentSwapGb),
  swapKind: i.swapKind, swapPath: i.swapPath, enableSwap: i.enableSwap, hibernate: i.hibernate,
  concurrency: String(i.concurrency), fdPerConn: String(i.fdPerConn),
  fdRedundancy: String(i.fdRedundancy), nprocTarget: String(i.nprocTarget),
  limitsTarget: i.limitsTarget, memlockUnlimited: i.memlockUnlimited,
});

const fromForm = (f: FormState): SwapUlimitInput => ({
  ramGb: num(f.ramGb), scenario: f.scenario, swappiness: num(f.swappiness),
  customSwapGb: num(f.customSwapGb), currentSwapGb: num(f.currentSwapGb),
  swapKind: f.swapKind, swapPath: f.swapPath, enableSwap: f.enableSwap, hibernate: f.hibernate,
  concurrency: num(f.concurrency), fdPerConn: num(f.fdPerConn), fdRedundancy: num(f.fdRedundancy),
  nprocTarget: num(f.nprocTarget), limitsTarget: f.limitsTarget, memlockUnlimited: f.memlockUnlimited,
});

const preStyle: React.CSSProperties = {
  margin: '8px 0 0', padding: 12, background: 'rgba(127,127,127,0.08)',
  borderRadius: 4, fontSize: 12, overflowX: 'auto',
};

const SwapUlimitPlanner: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ form, setForm ] = useState<FormState>(toForm(DEFAULT_SWAP_INPUT));
  const [ tab, setTab ] = useState('swap');
  const [ notice, contextHolder ] = message.useMessage();

  const patch = (p: Partial<FormState>) => setForm((c) => ({ ...c, ...p }));
  const inp = useMemo(() => fromForm(form), [ form ]);
  const errors = useMemo(() => validateSwapInput(inp), [ inp ]);
  const plan = useMemo(() => calcPlan(inp), [ inp ]);
  const risks = useMemo(() => checkSwapRisks(inp, plan), [ inp, plan ]);
  const level = overallSwapRisk(risks);

  const swapScript = useMemo(() => buildSwapScript(inp, plan), [ inp, plan ]);
  const sysctlConf = useMemo(() => buildSysctlConfig(inp, plan), [ inp, plan ]);
  const limitsConf = useMemo(() => buildLimitsConfig(inp, plan), [ inp, plan ]);
  const systemdConf = useMemo(() => buildSystemdConfig(inp, plan), [ inp, plan ]);
  const deploySteps = useMemo(() => buildDeploySteps(inp, plan), [ inp, plan ]);

  const copy = (text: string) => {
    copyTextToClipboard(text);
    notice.success(t('已复制'));
  };

  const pathLabel = form.swapKind === 'swapfile' ? t('swapfile 路径')
    : form.swapKind === 'partition' ? t('Swap 分区设备路径') : t('LVM 逻辑卷设备路径');

  const tabs = [
    { key: 'swap', label: t('Swap 操作'), content: swapScript },
    { key: 'sysctl', label: t('sysctl 配置'), content: sysctlConf },
    { key: 'limits', label: t('limits.conf'), content: limitsConf },
    { key: 'systemd', label: t('systemd 限制'), content: systemdConf },
    { key: 'deploy', label: t('部署与验证'), content: deploySteps },
  ];

  const swapSummary = plan.plannedSwapGb > 0
    ? tt('按当前规划创建 {n} Swap，swappiness 设为 {s}；磁盘分区/文件路径与 fstab 持久化命令见「Swap 操作」标签页。',
      { n: fmtGb(plan.plannedSwapGb), s: form.swappiness })
    : tt('当前场景规划为禁用 Swap，swappiness 设为 {s}；执行「Swap 操作」标签页中的 swapoff -a 并清理 /etc/fstab 中的 Swap 条目。',
      { s: form.swappiness });
  const ulimitSummary = tt('nofile 建议 soft/hard 为 {soft} / {hard}，nproc 建议 {ns} / {nh}；配置后请重新登录验证 PAM 限制，并对 systemd 服务使用 drop-in 或重启服务。',
    { soft: fmtInt(plan.nofileSoft), hard: fmtInt(plan.nofileHard), ns: fmtInt(plan.nprocSoft), nh: fmtInt(plan.nprocHard) });

  const notes = [
    'swapfile 与所在分区共享磁盘空间，请确认 swapfile 所在分区剩余空间大于规划 Swap 大小并留有余量。',
    'vm.swappiness 控制内核换出匿名页的倾向（0–100）；0 不代表关闭 Swap，关闭 Swap 需要 swapoff -a 并清理持久化配置。',
    'swapfile 建议按发行版文档创建：ext4 / xfs 通常可用 fallocate；btrfs 需关闭 COW（chattr +C）且不能启用压缩或位于快照子卷。',
    '休眠（Hibernate）要求 Swap 容量不小于物理内存（本工具按 1.1× 估算），还需配置 resume=UUID=... 或 resume_offset=... 并更新 initramfs。',
    'nofile 估算基于并发连接数、每连接 FD 系数与冗余比例，并加 1024 基线；可用 ls /proc/<pid>/fd | wc -l 与 cat /proc/<pid>/limits 观测校准。',
    '/etc/security/limits.d/*.conf 通过 pam_limits 作用于登录会话，不影响已运行进程；systemd 服务应使用 DefaultLimit* 或 drop-in 的 LimitNOFILE / LimitNPROC / TasksMax。',
    '系统级 fs.file-max 与 fs.nr_open 必须高于单进程 nofile 上限；修改 systemd 全局配置后用 systemctl daemon-reexec，服务级 drop-in 用 daemon-reload 并重启服务。',
    '生产变更前请备份 fstab、sysctl.d、limits.d 与 systemd 配置，并确认有 IPMI / 控制台等回滚入口。',
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      {contextHolder}
      <Alert
        type="info"
        showIcon
        message={t('Swap / ulimit 规划器')}
        description={t('按内存与业务场景规划 Swap 大小、swappiness，按并发连接推算 nofile/nproc 并生成 sysctl、limits.conf 与 systemd 配置')}
      />

      <Card size="small" title={t('场景预设')}>
        <Space wrap size={[ 8, 8 ]}>
          {SWAP_PRESETS.map((p) => (
            <Button key={p.key} title={t(p.desc)} onClick={() => setForm(toForm({ ...DEFAULT_SWAP_INPUT, ...p.patch }))}>
              {t(p.label)}
            </Button>
          ))}
        </Space>
      </Card>

      <Card size="small" title={t('内存与 Swap 规划')}>
        <Space wrap size={[ 16, 12 ]}>
          <span>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('物理内存 RAM（GB）')}</Text>
            <Input value={form.ramGb} style={{ width: 130 }} onChange={(e) => patch({ ramGb: e.target.value })} />
          </span>
          <span>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('使用场景')}</Text>
            <Select
              value={form.scenario}
              style={{ width: 280 }}
              onChange={(v: SwapScenario) => patch({ scenario: v, swappiness: String(recommendSwappiness(v)) })}
              options={SCENARIO_OPTIONS.map((o) => ({ value: o.value, label: t(o.label) }))}
            />
          </span>
          <span>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('vm.swappiness（0–100）')}</Text>
            <Input value={form.swappiness} style={{ width: 130 }} onChange={(e) => patch({ swappiness: e.target.value })} />
          </span>
          <span>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('自定义 Swap 大小（GB，0=按推荐）')}</Text>
            <Input value={form.customSwapGb} style={{ width: 180 }} onChange={(e) => patch({ customSwapGb: e.target.value })} />
          </span>
          <span>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('当前已配置 Swap（GB，0=未填写）')}</Text>
            <Input value={form.currentSwapGb} style={{ width: 180 }} onChange={(e) => patch({ currentSwapGb: e.target.value })} />
          </span>
        </Space>
        <Space wrap size={[ 16, 12 ]} style={{ marginTop: 12, width: '100%' }}>
          <span>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('Swap 类型')}</Text>
            <Select
              value={form.swapKind}
              style={{ width: 180 }}
              onChange={(v: SwapKind) => patch({ swapKind: v, swapPath: v === 'swapfile' ? '/swapfile' : v === 'partition' ? '/dev/sdb1' : '/dev/vg0/swap_lv' })}
              options={KIND_OPTIONS.map((o) => ({ value: o.value, label: t(o.label) }))}
            />
          </span>
          <span>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{pathLabel}</Text>
            <Input value={form.swapPath} style={{ width: 220 }} onChange={(e) => patch({ swapPath: e.target.value })} />
          </span>
          <span>
            <Checkbox checked={form.enableSwap} onChange={(e) => patch({ enableSwap: e.target.checked })}>{t('启用 Swap')}</Checkbox>
          </span>
          <span>
            <Checkbox checked={form.hibernate} onChange={(e) => patch({ hibernate: e.target.checked })}>{t('支持休眠（Hibernate，Swap ≥ RAM）')}</Checkbox>
          </span>
        </Space>
        <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 10 }}>
          {t('按内存分档：≤2GB 为 2×，2–8GB 为 1×，8–64GB 为 0.5×，>64GB 按 0.25×（最多 32GB）。推荐值仅供参考，你可以填写自定义 Swap 大小覆盖；Kubernetes 节点通常禁用 Swap。')}
        </Text>
        <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 4 }}>
          {t('vm.swappiness=0 并不禁用 Swap，只是尽量避免换出。')}
        </Text>
      </Card>

      <Card size="small" title={t('文件句柄与进程数（ulimit）规划')}>
        <Space wrap size={[ 16, 12 ]}>
          <span>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('最大并发连接数')}</Text>
            <Input value={form.concurrency} style={{ width: 150 }} onChange={(e) => patch({ concurrency: e.target.value })} />
          </span>
          <span>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('每连接占用 FD 数（反向代理约 2）')}</Text>
            <Input value={form.fdPerConn} style={{ width: 180 }} onChange={(e) => patch({ fdPerConn: e.target.value })} />
          </span>
          <span>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('FD 预留冗余（%）')}</Text>
            <Input value={form.fdRedundancy} style={{ width: 130 }} onChange={(e) => patch({ fdRedundancy: e.target.value })} />
          </span>
          <span>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('进程 / 线程数目标（nproc）')}</Text>
            <Input value={form.nprocTarget} style={{ width: 180 }} onChange={(e) => patch({ nprocTarget: e.target.value })} />
          </span>
          <span>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('limits.conf 生效对象（* / 用户 / @组）')}</Text>
            <Input value={form.limitsTarget} style={{ width: 160 }} onChange={(e) => patch({ limitsTarget: e.target.value })} />
          </span>
          <span>
            <Checkbox checked={form.memlockUnlimited} onChange={(e) => patch({ memlockUnlimited: e.target.checked })}>
              {t('memlock unlimited（Elasticsearch / Vault 等需要 mlock 的服务）')}
            </Checkbox>
          </span>
        </Space>
        <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 10 }}>
          {t('nofile 估算：并发连接数 × 每连接 FD × (1 + 冗余比例) + 1024（日志/管道/套接字基线），向上取整到常见档位；nproc 建议按每用户进程/线程峰值设置。limits.conf 只影响 PAM 登录会话，systemd 服务需使用 systemd 限制。')}
        </Text>
      </Card>

      {errors.length > 0 && (
        <Alert
          type="error"
          showIcon
          message={t('参数有误')}
          description={<ul style={{ margin: 0, paddingLeft: 18 }}>{errors.map((e) => <li key={e}>{t(e)}</li>)}</ul>}
        />
      )}

      {errors.length === 0 && (
        <>
          <Card size="small" title={t('规划结果')}>
            <Space wrap size={[ 32, 12 ]}>
              <span>
                <Text type="secondary" style={{ display: 'block', fontSize: 12 }}>{t('推荐 Swap（场景）')}</Text>
                <Text strong style={{ fontSize: 18 }}>{fmtGb(plan.recommendedSwapGb)}</Text>
              </span>
              <span>
                <Text type="secondary" style={{ display: 'block', fontSize: 12 }}>{t('规划 Swap（启用/自定义）')}</Text>
                <Text strong style={{ fontSize: 18 }}>{fmtGb(plan.plannedSwapGb)}</Text>
              </span>
              <span>
                <Text type="secondary" style={{ display: 'block', fontSize: 12 }}>{t('nofile soft / hard')}</Text>
                <Text strong style={{ fontSize: 18 }}>{fmtInt(plan.nofileSoft)} / {fmtInt(plan.nofileHard)}</Text>
              </span>
              <span>
                <Text type="secondary" style={{ display: 'block', fontSize: 12 }}>{t('nproc soft / hard')}</Text>
                <Text strong style={{ fontSize: 18 }}>{fmtInt(plan.nprocSoft)} / {fmtInt(plan.nprocHard)}</Text>
              </span>
            </Space>

            <Text strong style={{ display: 'block', marginTop: 16, marginBottom: 6 }}>{t('FD 与内核参数明细')}</Text>
            <Space wrap size={[ 8, 8 ]}>
              <Text type="secondary">{t('FD 原始估算')}</Text>
              <Text strong>{fmtInt(plan.fdRaw)}</Text>
              <Text type="secondary">×</Text>
              <Text strong>{fmtNum(inp.fdPerConn)}</Text>
              <Text type="secondary">=</Text>
              <Text strong>{fmtInt(plan.fdWithRedundancy)}</Text>
              <Text type="secondary">{t('含')}</Text>
              <Text strong>{fmtNum(inp.fdRedundancy)}</Text>
              <Text type="secondary">{t('% 冗余 + 1024 基线')}</Text>
              <Text strong>{fmtInt(plan.fdTotal)}</Text>
            </Space>
            <Space wrap size={[ 24, 8 ]} style={{ marginTop: 8 }}>
              <span><Text type="secondary">{t('vm.swappiness')}: </Text><Text strong>{form.swappiness}</Text></span>
              <span>
                <Text type="secondary">{t('fs.nr_open / fs.file-max')}: </Text>
                <Text strong>{fmtInt(plan.fsNrOpen)}</Text>
                <Text type="secondary"> / </Text>
                <Text strong>{fmtInt(plan.fsFileMax)}</Text>
              </span>
              <span>
                <Text type="secondary">{t('当前 Swap / 休眠')}: </Text>
                <Text strong>{plan.currentSwapConfigured ? fmtGb(inp.currentSwapGb) : t('未填写')}</Text><Text type='secondary'> / </Text><Text strong>{inp.hibernate ? tt('需要（≥{n}）', { n: fmtGb(plan.hibernateNeedGb) }) : t('不需要')}</Text>
              </span>
            </Space>

            <Text strong style={{ display: 'block', marginTop: 16, marginBottom: 6 }}>{t('规划建议')}</Text>
            <Space direction="vertical" size={6} style={{ width: '100%' }}>
              <Text>{swapSummary}</Text>
              <Text>{ulimitSummary}</Text>
            </Space>
          </Card>

          <Card
            size="small"
            title={t('生成结果')}
            extra={<Button type="primary" size="small" onClick={() => copy(tabs.find((x) => x.key === tab)?.content ?? '')}>{t('复制')}</Button>}
          >
            <Tabs
              activeKey={tab}
              onChange={setTab}
              items={tabs.map((x) => ({
                key: x.key,
                label: x.label,
                children: (
                  <div>
                    <Text type="secondary" style={{ fontSize: 12 }}>{t('请按部署顺序应用配置：Swap 操作 → sysctl → limits.conf → systemd；远程操作前备份 /etc/fstab 并确认可接受重启或重新登录带来的影响。')}</Text>
                    <pre style={preStyle}>{x.content}</pre>
                  </div>
                ),
              }))}
            />
          </Card>

          <Card size="small" title={t('注意事项与优化建议')}>
            <Space direction="vertical" size={6} style={{ width: '100%' }}>
              <div>
                <Text strong>{t('风险等级')}：</Text>
                <Tag color={RISK_COLOR[level]}>{t(SWAP_RISK_LABEL[level])}</Tag>
              </div>
              {risks.length === 0 ? (
                <Text type="secondary">{t('未发现明显风险。仍建议结合业务内存峰值、延迟要求与磁盘容量复核规划值。')}</Text>
              ) : (
                risks.map((x, i) => (
                  <div key={`${x.level}-${i}`}>
                    <Tag color={RISK_COLOR[x.level]}>{t(SWAP_RISK_LABEL[x.level])}</Tag>
                    <Text>{tt(x.text, x.vars)}</Text>
                  </div>
                ))
              )}
            </Space>
          </Card>
        </>
      )}

      <Card size="small" title={t('规划说明')}>
        <ul style={{ margin: 0, paddingLeft: 18 }}>
          {notes.map((n) => <li key={n}>{t(n)}</li>)}
        </ul>
      </Card>
    </Space>
  );
};

export default SwapUlimitPlanner;
