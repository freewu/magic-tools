import { Alert, Button, Card, Descriptions, InputNumber, Space, Table, Tag, Typography, message } from 'antd';
import { useMemo, useState } from 'react';
import { copyTextToClipboard } from '../../lib';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import {
  DEFAULT_K8S_INPUT, K8S_PRESETS, K8S_RISK_LABEL,
  buildDeploymentYaml, calcK8s, checkK8sRisks, overallK8sRisk, round, validateK8s,
} from './lib';
import type { K8sInput, RiskLevel } from './lib';

const { Text } = Typography;

const RISK_COLOR: Record<RiskLevel, string> = { high: 'red', medium: 'orange', low: 'green' };

const trim = (n: number, digits = 2): string => {
  if (!Number.isFinite(n)) return '—';
  const s = n.toFixed(digits);
  return s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s;
};

const BOTTLENECK_LABEL: Record<string, string> = { cpu: 'CPU', mem: '内存', maxPods: 'max-pods' };

const K8sResourceCalc: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ inp, setInp ] = useState<K8sInput>(DEFAULT_K8S_INPUT);
  const [ notice, contextHolder ] = message.useMessage();

  const patch = (p: Partial<K8sInput>) => setInp((c) => ({ ...c, ...p }));
  const errors = useMemo(() => validateK8s(inp), [ inp ]);
  const r = useMemo(() => calcK8s(inp), [ inp ]);
  const risks = useMemo(() => checkK8sRisks(inp, r), [ inp, r ]);
  const level = overallK8sRisk(risks);
  const yaml = useMemo(() => buildDeploymentYaml(inp, r.qos), [ inp, r.qos ]);

  const copy = (text: string) => {
    copyTextToClipboard(text);
    notice.success(t('已复制'));
  };

  const num = (label: string, value: number, onChange: (v: number) => void, min = 0, max = 1e6, step = 1, unit?: string) => (
    <span>
      <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t(label)}</Text>
      <InputNumber min={min} max={max} step={step} value={value} onChange={(v) => onChange(typeof v === 'number' ? v : 0)} style={{ width: 150 }} addonAfter={unit ? t(unit) : undefined} />
    </span>
  );

  const referenceRows = useMemo(() => [
    { key: 'reserve', item: '单节点预留', advice: 'CPU 10% 左右；内存 15%–20%', note: '覆盖 OS、容器运行时、kubelet system-reserved / kube-reserved 与驱逐阈值，DaemonSet 单独扣除' },
    { key: 'reqLim', item: 'Requests / Limits', advice: 'Requests ≈ 日常峰值；Limits = 1.5–2×', note: 'Requests 决定调度，Limits 决定突发上限；Requests 过小会导致节点超卖与 OOM/节流' },
    { key: 'memOver', item: '内存超卖', advice: '≤ 1.2×，核心业务 1×', note: '内存是不可压缩资源，超卖过高时节点内存压力会触发 OOMKill' },
    { key: 'cpuOver', item: 'CPU 超卖', advice: '2–4×（视峰谷特征）', note: 'CPU 可压缩（CFS 节流），但超卖过高会导致延迟升高与吞吐下降' },
    { key: 'maxPods', item: 'max-pods', advice: '≤ 64（Calico 默认 /26）', note: '受 CNI IP 池、conntrack 表与 kubelet 上限（默认 110）共同限制' },
    { key: 'qos', item: 'Pod QoS', advice: '核心业务 Guaranteed', note: 'Requests = Limits 的 Pod 为 Guaranteed，节点压力时最后被驱逐' },
    { key: 'redundancy', item: '节点冗余', advice: '至少 N+1（生产建议 N+2）', note: '预留故障冗余，避免单节点故障时目标副本无法全部调度' },
  ], []);

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      {contextHolder}
      <Alert
        type="info"
        showIcon
        message={t('K8s 节点与 Pod 资源规划计算器')}
        description={t('按节点规格、预留与 Pod Requests/Limits，估算单节点可调度 Pod、所需节点数与资源利用率')}
      />

      <Card size="small" title={t('场景预设')}>
        <Space wrap size={[ 8, 8 ]}>
          {K8S_PRESETS.map((p) => (
            <Button key={p.key} onClick={() => setInp({ ...DEFAULT_K8S_INPUT, ...p.patch })} title={t(p.desc)}>
              {t(p.label)}
            </Button>
          ))}
        </Space>
      </Card>

      <Card size="small" title={t('节点规格与预留')}>
        <Space wrap size={[ 16, 12 ]}>
          {num('工作节点数量（台）', inp.nodes, (v) => patch({ nodes: v }), 1, 1000)}
          {num('单节点 CPU（核）', inp.nodeCpu, (v) => patch({ nodeCpu: v }), 1, 4096, 1)}
          {num('单节点内存（GiB）', inp.nodeMem, (v) => patch({ nodeMem: v }), 1, 65536, 1)}
          {num('每节点最大 Pod 数（max-pods）', inp.maxPods, (v) => patch({ maxPods: v }), 1, 110, 1)}
          {num('CPU 预留比例（%，含系统/Kube/驱逐）', inp.cpuReservePct, (v) => patch({ cpuReservePct: v }), 0, 99, 1, '%')}
          {num('内存预留比例（%，含系统/Kube/驱逐）', inp.memReservePct, (v) => patch({ memReservePct: v }), 0, 99, 1, '%')}
          {num('每节点 DaemonSet 预留 CPU（核）', inp.dsCpu, (v) => patch({ dsCpu: v }), 0, 1024, 0.1, '核')}
          {num('每节点 DaemonSet 预留内存（GiB）', inp.dsMem, (v) => patch({ dsMem: v }), 0, 4096, 0.1, 'GiB')}
        </Space>
      </Card>

      <Card size="small" title={t('单个 Pod 资源规格')}>
        <Space wrap size={[ 16, 12 ]}>
          {num('Requests CPU（核）', inp.reqCpu, (v) => patch({ reqCpu: v }), 0, 1024, 0.05)}
          {num('Requests 内存（GiB）', inp.reqMem, (v) => patch({ reqMem: v }), 0, 4096, 0.1)}
          {num('Limits CPU（核）', inp.limCpu, (v) => patch({ limCpu: v }), 0, 1024, 0.05)}
          {num('Limits 内存（GiB）', inp.limMem, (v) => patch({ limMem: v }), 0, 4096, 0.1)}
        </Space>
        <div style={{ marginTop: 8 }}>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {tt('单 Pod 资源超卖比：CPU {c}×，内存 {m}×', {
              c: r.cpuOversell > 0 ? trim(r.cpuOversell, 2) : '—',
              m: r.memOversell > 0 ? trim(r.memOversell, 2) : '—',
            })}
          </Text>
        </div>
      </Card>

      <Card size="small" title={t('业务规模与冗余')}>
        <Space wrap size={[ 16, 12 ]}>
          {num('目标 Pod 副本数（个）', inp.targetPods, (v) => patch({ targetPods: v }), 1, 100000, 1)}
          {num('故障冗余节点数（N+X）', inp.redundancy, (v) => patch({ redundancy: v }), 0, 100, 1)}
        </Space>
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
          <Card size="small" title={t('单节点可调度 Pod 数（平均分配口径）')}>
            <Space align="end" wrap size={[ 12, 4 ]}>
              <span style={{ fontSize: 30, fontWeight: 700 }}>{r.podsPerNode} <span style={{ fontSize: 14, fontWeight: 400 }}>{t('个')}</span></span>
              <Tag color="blue">{tt('瓶颈：{b}', { b: t(BOTTLENECK_LABEL[r.bottleneck]) })}</Tag>
            </Space>
            <div style={{ marginTop: 6 }}>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {tt('当前 {n} 个节点共可承载 {cap} 个目标 Pod，目标 {target} 个', { n: inp.nodes, cap: r.capacity, target: inp.targetPods })}
              </Text>
            </div>
          </Card>

          <Card size="small" title={t('估算结果')}>
            <Descriptions
              size="small"
              column={2}
              bordered
              items={[
                { key: 'uc', label: t('单节点可调度 CPU'), children: tt('{v} 核', { v: trim(r.usableCpuPerNode, 1) }) },
                { key: 'um', label: t('单节点可调度内存'), children: tt('{v} GiB', { v: trim(r.usableMemPerNode, 1) }) },
                { key: 'mn', label: t('目标所需最少节点'), children: tt('{v} 个', { v: r.minNodes }) },
                { key: 'rn', label: tt('含 {x} 个冗余建议节点', { x: inp.redundancy }), children: tt('{v} 个', { v: r.recommendedNodes }) },
                { key: 'trc', label: t('目标 Pod 总 Requests'), children: tt('{c} 核 / {m} GiB', { c: trim(r.totalReqCpu, 2), m: trim(r.totalReqMem, 2) }) },
                { key: 'tlc', label: t('目标 Pod 总 Limits'), children: tt('{c} 核 / {m} GiB', { c: trim(r.totalLimCpu, 2), m: trim(r.totalLimMem, 2) }) },
                { key: 'ov', label: t('CPU / 内存超卖比'), children: `${r.cpuOversell > 0 ? trim(r.cpuOversell, 2) : '—'}× / ${r.memOversell > 0 ? trim(r.memOversell, 2) : '—'}×` },
                { key: 'qos', label: t('Pod QoS 类型'), children: <Tag color={r.qos === 'Guaranteed' ? 'green' : r.qos === 'Burstable' ? 'blue' : 'orange'}>{r.qos}</Tag> },
              ]}
            />
          </Card>

          <Card size="small" title={t('单节点容量拆解')}>
            <Text>
              {tt('CPU：{cpu} 核 − 预留 {cp}% − DaemonSet {dsc} 核 → 可用 {uc} 核，可放 {pc} 个 Pod； 内存：{mem} GiB − 预留 {mp}% − DaemonSet {dsm} GiB → 可用 {um} GiB，可放 {pm} 个 Pod； max-pods 上限 {mx} → 最终单节点 {final} 个（{b} 瓶颈）。', {
                cpu: trim(inp.nodeCpu, 2), cp: trim(inp.cpuReservePct, 2), dsc: trim(inp.dsCpu, 2),
                uc: trim(r.usableCpuPerNode, 1), pc: r.podsByCpu,
                mem: trim(inp.nodeMem, 2), mp: trim(inp.memReservePct, 2), dsm: trim(inp.dsMem, 2),
                um: trim(r.usableMemPerNode, 1), pm: r.podsByMem,
                mx: inp.maxPods, final: r.podsPerNode, b: t(BOTTLENECK_LABEL[r.bottleneck]),
              })}
            </Text>
          </Card>

          <Card size="small" title={t('集群容量与利用率')}>
            <Text>
              {tt('当前 {n} 节点可用 CPU {c} 核、内存 {m} GiB。 目标 {target} 个 Pod 的 Requests 占用 CPU {rc} 核（{cp}%）、内存 {rm} GiB（{mp}%），Pod 槽位占用 {sp}%。 满足目标最少需 {min} 个节点，含 {red} 个故障冗余建议 {rec} 个节点。', {
                n: inp.nodes, c: trim(r.clusterCpu, 1), m: trim(r.clusterMem, 1),
                target: inp.targetPods, rc: trim(r.totalReqCpu, 2), cp: trim(round(r.cpuUtilPct, 1), 1),
                rm: trim(r.totalReqMem, 2), mp: trim(round(r.memUtilPct, 1), 1),
                sp: trim(round(r.slotUtilPct, 1), 1), min: r.minNodes, red: inp.redundancy, rec: r.recommendedNodes,
              })}
            </Text>
          </Card>

          <Card size="small" title={t('风险与优化建议')}>
            <Space direction="vertical" size={6} style={{ width: '100%' }}>
              <div>
                <Text strong>{t('风险等级')}：</Text>
                <Tag color={RISK_COLOR[level]}>{t(K8S_RISK_LABEL[level])}</Tag>
                {risks.length === 0 && <Text type="secondary">{t('未发现明显风险。')}</Text>}
              </div>
              {risks.map((x) => (
                <div key={x.text}>
                  <Tag color={RISK_COLOR[x.level]}>{t(K8S_RISK_LABEL[x.level])}</Tag>
                  <Text>{t(x.text)}</Text>
                </div>
              ))}
            </Space>
          </Card>

          <Card
            size="small"
            title={t('Pod 资源声明示例')}
            extra={<Button type="primary" size="small" onClick={() => copy(yaml)}>{t('复制 YAML')}</Button>}
          >
            <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 8 }}>
              {t('按当前 Requests / Limits / 副本数生成 Deployment 资源片段，镜像与端口请按实际业务调整')}
            </Text>
            <textarea readOnly rows={26} value={yaml} style={{ width: '100%', fontFamily: 'monospace', fontSize: 12 }} />
          </Card>
        </>
      )}

      <Card size="small" title={t('K8s 资源规划参考')}>
        <Table
          size="small"
          rowKey="key"
          pagination={false}
          scroll={{ x: 'max-content' }}
          dataSource={referenceRows}
          columns={[
            { title: t('项目'), dataIndex: 'item', render: (v: string) => <Text strong>{t(v)}</Text> },
            { title: t('建议值'), dataIndex: 'advice', render: (v: string) => t(v) },
            { title: t('说明'), dataIndex: 'note', render: (v: string) => <Text type="secondary" style={{ fontSize: 12 }}>{t(v)}</Text> },
          ]}
        />
      </Card>

      <Card size="small" title={t('计算说明')}>
        <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12 }}>
          <li>{t('单节点可调度 CPU = CPU 核数 × (1 − CPU 预留比例) − DaemonSet 预留 CPU；内存同理')}</li>
          <li>{t('单节点 Pod 数 = min(floor(可调度 CPU ÷ Requests CPU), floor(可调度内存 ÷ Requests 内存), max-pods)，并列时按 CPU、内存优先展示瓶颈')}</li>
          <li>{t('最少节点数 = ceil(目标 Pod 数 ÷ 单节点可调度 Pod 数)，建议节点数 = 最少节点数 + 冗余节点数')}</li>
          <li>{t('超卖比 = Limits ÷ Requests；Requests = Limits（且四者均设置）时 QoS 为 Guaranteed，否则为 Burstable')}</li>
          <li>{t('利用率按当前工作节点数的可用资源计算，未计入节点故障后的重调度余量与其他系统组件开销')}</li>
        </ul>
      </Card>
    </Space>
  );
};

export default K8sResourceCalc;
