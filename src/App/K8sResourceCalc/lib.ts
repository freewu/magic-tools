// K8s 节点与 Pod 资源规划: 按节点规格、预留与 Pod Requests/Limits 估算可调度 Pod、所需节点与利用率
export type K8sQos = 'Guaranteed' | 'Burstable' | 'BestEffort';
export type RiskLevel = 'high' | 'medium' | 'low';

export interface K8sInput {
  nodes: number;
  nodeCpu: number;
  nodeMem: number;
  maxPods: number;
  cpuReservePct: number;
  memReservePct: number;
  dsCpu: number;
  dsMem: number;
  reqCpu: number;
  reqMem: number;
  limCpu: number;
  limMem: number;
  targetPods: number;
  redundancy: number;
}

export interface K8sResult {
  usableCpuPerNode: number;
  usableMemPerNode: number;
  podsByCpu: number;
  podsByMem: number;
  podsPerNode: number;
  bottleneck: 'cpu' | 'mem' | 'maxPods';
  capacity: number;
  minNodes: number;
  recommendedNodes: number;
  totalReqCpu: number;
  totalReqMem: number;
  totalLimCpu: number;
  totalLimMem: number;
  cpuOversell: number;
  memOversell: number;
  qos: K8sQos;
  clusterCpu: number;
  clusterMem: number;
  cpuUtilPct: number;
  memUtilPct: number;
  slotUtilPct: number;
}

export interface K8sRisk {
  level: RiskLevel;
  text: string;
}

export const DEFAULT_K8S_INPUT: K8sInput = {
  nodes: 3,
  nodeCpu: 16,
  nodeMem: 64,
  maxPods: 110,
  cpuReservePct: 10,
  memReservePct: 20,
  dsCpu: 0.5,
  dsMem: 1,
  reqCpu: 0.5,
  reqMem: 1,
  limCpu: 1,
  limMem: 2,
  targetPods: 30,
  redundancy: 1,
};

export interface K8sPreset {
  key: string;
  label: string;
  desc: string;
  patch: Partial<K8sInput>;
}

export const K8S_PRESETS: K8sPreset[] = [
  {
    key: 'general',
    label: '3 节点 16C/64G 通用应用',
    desc: '3 台 16 核 64 GiB，Pod 0.5C/1Gi，目标 30 副本 +1 冗余',
    patch: {},
  },
  {
    key: 'prod',
    label: '6 节点 32C/128G 生产集群',
    desc: '6 台 32 核 128 GiB，Pod 1C/2Gi，目标 60 副本 +2 冗余',
    patch: { nodes: 6, nodeCpu: 32, nodeMem: 128, reqCpu: 1, reqMem: 2, limCpu: 2, limMem: 4, targetPods: 60, redundancy: 2 },
  },
  {
    key: 'compute',
    label: '8 节点 64C/256G 计算密集',
    desc: '8 台 64 核 256 GiB，Pod 2C/4Gi，目标 48 副本 +2 冗余',
    patch: { nodes: 8, nodeCpu: 64, nodeMem: 256, reqCpu: 2, reqMem: 4, limCpu: 4, limMem: 8, targetPods: 48, redundancy: 2 },
  },
  {
    key: 'micro',
    label: '3 节点 8C/32G 微服务',
    desc: '3 台 8 核 32 GiB，Pod 0.25C/0.5Gi，目标 50 副本 +1 冗余',
    patch: { nodes: 3, nodeCpu: 8, nodeMem: 32, reqCpu: 0.25, reqMem: 0.5, limCpu: 0.5, limMem: 1, targetPods: 50, redundancy: 1 },
  },
];

export function round(value: number, digits = 2): number {
  const f = 10 ** digits;
  return Math.round(value * f) / f;
}

export function validateK8s(inp: K8sInput): string[] {
  const errors: string[] = [];
  if (!(inp.nodes >= 1)) errors.push('工作节点数量必须 ≥ 1');
  if (!(inp.nodeCpu > 0)) errors.push('单节点 CPU 必须大于 0');
  if (!(inp.nodeMem > 0)) errors.push('单节点内存必须大于 0');
  if (!(inp.maxPods >= 1)) errors.push('每节点最大 Pod 数必须 ≥ 1');
  if (inp.cpuReservePct < 0 || inp.cpuReservePct >= 100) errors.push('CPU 预留比例需在 0-99% 之间');
  if (inp.memReservePct < 0 || inp.memReservePct >= 100) errors.push('内存预留比例需在 0-99% 之间');
  if (inp.dsCpu < 0) errors.push('DaemonSet 预留 CPU 不能为负数');
  if (inp.dsMem < 0) errors.push('DaemonSet 预留内存不能为负数');
  if (!(inp.reqCpu > 0)) errors.push('Pod Requests CPU 必须大于 0');
  if (!(inp.reqMem > 0)) errors.push('Pod Requests 内存必须大于 0');
  if (inp.limCpu < 0) errors.push('Pod Limits CPU 不能为负数');
  if (inp.limMem < 0) errors.push('Pod Limits 内存不能为负数');
  if (inp.limCpu > 0 && inp.limCpu < inp.reqCpu) errors.push('Limits CPU 不能小于 Requests CPU');
  if (inp.limMem > 0 && inp.limMem < inp.reqMem) errors.push('Limits 内存不能小于 Requests 内存');
  if (!(inp.targetPods >= 1)) errors.push('目标 Pod 副本数必须 ≥ 1');
  if (inp.redundancy < 0) errors.push('故障冗余节点数不能为负数');
  const usableCpu = inp.nodeCpu - inp.nodeCpu * inp.cpuReservePct / 100 - inp.dsCpu;
  const usableMem = inp.nodeMem - inp.nodeMem * inp.memReservePct / 100 - inp.dsMem;
  if (inp.nodeCpu > 0 && inp.nodeMem > 0) {
    if (usableCpu <= 0) errors.push('CPU 预留与 DaemonSet 预留已占满单节点 CPU，无可用资源');
    if (usableMem <= 0) errors.push('内存预留与 DaemonSet 预留已占满单节点内存，无可用资源');
    if (usableCpu > 0 && usableMem > 0 && inp.reqCpu > 0 && inp.reqMem > 0) {
      if (Math.floor(usableCpu / inp.reqCpu) < 1 || Math.floor(usableMem / inp.reqMem) < 1) {
        errors.push('单节点可用资源不足以调度 1 个 Pod');
      }
    }
  }
  return errors;
}

export function calcK8s(inp: K8sInput): K8sResult {
  const usableCpuPerNode = Math.max(0, inp.nodeCpu * (1 - inp.cpuReservePct / 100) - inp.dsCpu);
  const usableMemPerNode = Math.max(0, inp.nodeMem * (1 - inp.memReservePct / 100) - inp.dsMem);
  const podsByCpu = inp.reqCpu > 0 ? Math.floor(usableCpuPerNode / inp.reqCpu) : 0;
  const podsByMem = inp.reqMem > 0 ? Math.floor(usableMemPerNode / inp.reqMem) : 0;
  const maxPods = Math.floor(inp.maxPods);
  const rawMin = Math.min(podsByCpu, podsByMem);
  const podsPerNode = Math.max(0, Math.min(rawMin, maxPods));
  let bottleneck: 'cpu' | 'mem' | 'maxPods' = 'maxPods';
  if (podsPerNode === rawMin && rawMin < maxPods) {
    bottleneck = podsByCpu <= podsByMem ? 'cpu' : 'mem';
  } else if (rawMin === maxPods) {
    // 并列时优先级: CPU >= 内存 >= maxPods 并列按 cpu/mem 判断
    bottleneck = podsByCpu <= podsByMem ? 'cpu' : 'mem';
  }
  const capacity = podsPerNode * inp.nodes;
  const minNodes = podsPerNode > 0 ? Math.ceil(inp.targetPods / podsPerNode) : 0;
  const recommendedNodes = Math.max(minNodes + inp.redundancy, minNodes);
  const totalReqCpu = inp.reqCpu * inp.targetPods;
  const totalReqMem = inp.reqMem * inp.targetPods;
  const totalLimCpu = inp.limCpu * inp.targetPods;
  const totalLimMem = inp.limMem * inp.targetPods;
  const cpuOversell = inp.reqCpu > 0 && inp.limCpu > 0 ? inp.limCpu / inp.reqCpu : 0;
  const memOversell = inp.reqMem > 0 && inp.limMem > 0 ? inp.limMem / inp.reqMem : 0;
  let qos: K8sQos = 'Burstable';
  if (inp.reqCpu > 0 && inp.reqMem > 0 && inp.limCpu > 0 && inp.limMem > 0 && inp.reqCpu === inp.limCpu && inp.reqMem === inp.limMem) {
    qos = 'Guaranteed';
  } else if (inp.reqCpu === 0 && inp.reqMem === 0 && inp.limCpu === 0 && inp.limMem === 0) {
    qos = 'BestEffort';
  }
  const clusterCpu = usableCpuPerNode * inp.nodes;
  const clusterMem = usableMemPerNode * inp.nodes;
  const cpuUtilPct = clusterCpu > 0 ? totalReqCpu / clusterCpu * 100 : 0;
  const memUtilPct = clusterMem > 0 ? totalReqMem / clusterMem * 100 : 0;
  const slotUtilPct = capacity > 0 ? inp.targetPods / capacity * 100 : 0;
  return {
    usableCpuPerNode,
    usableMemPerNode,
    podsByCpu,
    podsByMem,
    podsPerNode,
    bottleneck,
    capacity,
    minNodes,
    recommendedNodes,
    totalReqCpu,
    totalReqMem,
    totalLimCpu,
    totalLimMem,
    cpuOversell,
    memOversell,
    qos,
    clusterCpu,
    clusterMem,
    cpuUtilPct,
    memUtilPct,
    slotUtilPct,
  };
}

/** CPU 核数转 Kubernetes quantity (500m / 1 / 1500m) */
export function cpuQuantity(cores: number): string {
  if (!Number.isFinite(cores) || cores <= 0) return '0';
  if (Number.isInteger(cores)) return String(cores);
  const milli = Math.round(cores * 1000);
  if (Math.abs(milli / 1000 - cores) < 1e-9) return `${milli}m`;
  return `${milli}m`;
}

/** 内存 GiB 转 quantity */
export function memQuantity(gib: number): string {
  if (!Number.isFinite(gib) || gib <= 0) return '0Gi';
  const rounded = round(gib, 3);
  return `${rounded}Gi`;
}

export function buildDeploymentYaml(inp: K8sInput, qos: K8sQos): string {
  const lines: string[] = [];
  lines.push('apiVersion: apps/v1');
  lines.push('kind: Deployment');
  lines.push('metadata:');
  lines.push('  name: app');
  lines.push('spec:');
  lines.push(`  replicas: ${inp.targetPods}`);
  lines.push('  selector:');
  lines.push('    matchLabels:');
  lines.push('      app: app');
  lines.push('  template:');
  lines.push('    metadata:');
  lines.push('      labels:');
  lines.push('        app: app');
  lines.push('    spec:');
  lines.push('      containers:');
  lines.push('        - name: app');
  lines.push('          image: your-image:latest');
  lines.push('          resources:');
  lines.push('            requests:');
  lines.push(`              cpu: "${cpuQuantity(inp.reqCpu)}"`);
  lines.push(`              memory: "${memQuantity(inp.reqMem)}"`);
  lines.push('            limits:');
  if (inp.limCpu > 0) lines.push(`              cpu: "${cpuQuantity(inp.limCpu)}"`);
  if (inp.limMem > 0) lines.push(`              memory: "${memQuantity(inp.limMem)}"`);
  if (inp.limCpu <= 0 && inp.limMem <= 0) lines.push('              {}');
  lines.push(`          # QoS: ${qos}`);
  return lines.join('\n');
}

export function checkK8sRisks(inp: K8sInput, r: K8sResult): K8sRisk[] {
  const risks: K8sRisk[] = [];
  if (r.memOversell > 1.2) {
    risks.push({
      level: r.memOversell > 2 ? 'high' : 'medium',
      text: '内存超卖比高于 1.2，内存不可压缩，多个 Pod 同时达到峰值时可能触发 OOMKill，建议内存 Requests 接近或等于 Limits',
    });
  }
  if (r.cpuOversell > 4) {
    risks.push({ level: 'medium', text: 'CPU 超卖比高于 4，可能导致 CPU 节流与调度延迟，请确认业务峰谷特征' });
  }
  if (inp.maxPods > 64) {
    risks.push({
      level: 'medium',
      text: 'max-pods 超过 64，需确认 CNI Pod IP 池（如 Calico 默认每个节点 /26 仅 64 个 IP）与 conntrack/内核参数已同步调优；kubelet 默认上限为 110',
    });
  }
  if (inp.targetPods > r.capacity) {
    risks.push({ level: 'high', text: '目标 Pod 数超过当前节点可承载上限，需要增加节点或调整 Pod 资源规格' });
  }
  if (inp.nodes < r.minNodes) {
    risks.push({ level: 'high', text: '当前节点数少于满足目标所需的最少节点数，目标副本无法全部调度' });
  }
  if (inp.redundancy === 0) {
    risks.push({ level: 'low', text: '未设置故障冗余节点数，单节点故障时可能没有足够资源承接驱逐的 Pod' });
  }
  if (r.qos === 'Burstable') {
    risks.push({ level: 'low', text: 'Pod QoS 为 Burstable：节点内存压力大时优先级低于 Guaranteed，核心业务建议 Requests = Limits' });
  }
  if (inp.limCpu <= 0 || inp.limMem <= 0) {
    risks.push({ level: 'medium', text: '部分 Limits 未设置，Pod 可无上限使用节点资源，可能影响同节点其他工作负载' });
  }
  return risks;
}

export function overallK8sRisk(risks: K8sRisk[]): RiskLevel {
  if (risks.some((x) => x.level === 'high')) return 'high';
  if (risks.some((x) => x.level === 'medium')) return 'medium';
  return 'low';
}

export const K8S_RISK_LABEL: Record<RiskLevel, string> = { high: '高', medium: '中', low: '低' };
