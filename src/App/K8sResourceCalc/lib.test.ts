import {
  DEFAULT_K8S_INPUT, K8S_PRESETS, buildDeploymentYaml, calcK8s, checkK8sRisks,
  cpuQuantity, memQuantity, overallK8sRisk, round, validateK8s,
} from './lib';
import type { K8sInput } from './lib';

const calc = (patch: Partial<K8sInput> = {}) => calcK8s({ ...DEFAULT_K8S_INPUT, ...patch });
const cfg = (patch: Partial<K8sInput> = {}): K8sInput => ({ ...DEFAULT_K8S_INPUT, ...patch });

describe('K8sResourceCalc 计算', () => {
  test('默认 3 节点 16C/64G 结果', () => {
    const r = calc();
    expect(r.usableCpuPerNode).toBeCloseTo(13.9, 6);
    expect(r.usableMemPerNode).toBeCloseTo(50.2, 6);
    expect(r.podsByCpu).toBe(27);
    expect(r.podsByMem).toBe(50);
    expect(r.podsPerNode).toBe(27);
    expect(r.bottleneck).toBe('cpu');
    expect(r.capacity).toBe(81);
    expect(r.minNodes).toBe(2);
    expect(r.recommendedNodes).toBe(3);
    expect(r.totalReqCpu).toBe(15);
    expect(r.totalReqMem).toBe(30);
    expect(r.totalLimCpu).toBe(30);
    expect(r.totalLimMem).toBe(60);
    expect(r.cpuOversell).toBe(2);
    expect(r.memOversell).toBe(2);
    expect(r.qos).toBe('Burstable');
    expect(r.clusterCpu).toBeCloseTo(41.7, 6);
    expect(r.clusterMem).toBeCloseTo(150.6, 6);
    expect(round(r.cpuUtilPct, 1)).toBe(36);
    expect(round(r.memUtilPct, 1)).toBe(19.9);
    expect(round(r.slotUtilPct, 1)).toBe(37);
  });

  test('瓶颈判断: 内存、max-pods 与并列', () => {
    const memBound = calc({ reqMem: 2 });
    expect(memBound.podsByMem).toBe(25);
    expect(memBound.podsPerNode).toBe(25);
    expect(memBound.bottleneck).toBe('mem');

    const maxBound = calc({ maxPods: 10 });
    expect(maxBound.podsPerNode).toBe(10);
    expect(maxBound.bottleneck).toBe('maxPods');
    expect(maxBound.minNodes).toBe(3);
    expect(maxBound.recommendedNodes).toBe(4);

    const tie = calc({ reqCpu: 13.9, reqMem: 50.2 });
    expect(tie.podsByCpu).toBe(1);
    expect(tie.podsByMem).toBe(1);
    expect(tie.podsPerNode).toBe(1);
    expect(tie.bottleneck).toBe('cpu');
  });

  test('Guaranteed QoS 与无 Limits', () => {
    const g = calc({ limCpu: 0.5, limMem: 1 });
    expect(g.qos).toBe('Guaranteed');
    expect(g.cpuOversell).toBe(1);
    expect(g.memOversell).toBe(1);
    const noLim = calc({ limCpu: 0, limMem: 0 });
    expect(noLim.qos).toBe('Burstable');
    expect(noLim.cpuOversell).toBe(0);
    expect(noLim.memOversell).toBe(0);
    const yaml = buildDeploymentYaml(cfg({ limCpu: 0, limMem: 0 }), 'Burstable');
    expect(yaml).toContain('              {}');
  });

  test('Deployment YAML 与 quantity 工具', () => {
    const yaml = buildDeploymentYaml(DEFAULT_K8S_INPUT, calc().qos);
    expect(yaml).toContain('kind: Deployment');
    expect(yaml).toContain('replicas: 30');
    expect(yaml).toContain('cpu: "500m"');
    expect(yaml).toContain('memory: "1Gi"');
    expect(yaml).toContain('cpu: "1"');
    expect(yaml).toContain('memory: "2Gi"');
    expect(yaml).toContain('# QoS: Burstable');
    expect(cpuQuantity(0.5)).toBe('500m');
    expect(cpuQuantity(1)).toBe('1');
    expect(cpuQuantity(1.5)).toBe('1500m');
    expect(cpuQuantity(2)).toBe('2');
    expect(cpuQuantity(0)).toBe('0');
    expect(memQuantity(2)).toBe('2Gi');
    expect(memQuantity(0.5)).toBe('0.5Gi');
  });

  test('校验非法输入', () => {
    expect(validateK8s(DEFAULT_K8S_INPUT)).toEqual([]);
    expect(validateK8s(cfg({ nodes: 0 })).join(' ')).toContain('工作节点数量');
    expect(validateK8s(cfg({ nodeCpu: 0 })).join(' ')).toContain('单节点 CPU');
    expect(validateK8s(cfg({ nodeMem: 0 })).join(' ')).toContain('单节点内存');
    expect(validateK8s(cfg({ maxPods: 0 })).join(' ')).toContain('最大 Pod 数');
    expect(validateK8s(cfg({ cpuReservePct: 100 })).join(' ')).toContain('CPU 预留比例');
    expect(validateK8s(cfg({ memReservePct: 100 })).join(' ')).toContain('内存预留比例');
    expect(validateK8s(cfg({ dsCpu: -1, dsMem: -1 })).join(' ')).toContain('DaemonSet');
    expect(validateK8s(cfg({ reqCpu: 0, reqMem: 0 })).join(' ')).toContain('Requests');
    expect(validateK8s(cfg({ limCpu: 0.1, limMem: 0.5 })).join(' ')).toContain('Limits');
    expect(validateK8s(cfg({ targetPods: 0 })).join(' ')).toContain('目标 Pod 副本数');
    expect(validateK8s(cfg({ redundancy: -1 })).join(' ')).toContain('冗余节点数');
    expect(validateK8s(cfg({ dsCpu: 100 })).join(' ')).toContain('无可用资源');
    expect(validateK8s(cfg({ dsMem: 100 })).join(' ')).toContain('无可用资源');
    expect(validateK8s(cfg({ nodeCpu: 1, cpuReservePct: 0, dsCpu: 0, reqCpu: 2 })).join(' ')).toContain('不足以调度 1 个 Pod');
  });

  test('风险检查', () => {
    const r = calc();
    const risks = checkK8sRisks(DEFAULT_K8S_INPUT, r);
    expect(risks.some((x) => x.level === 'medium' && x.text.includes('内存超卖比'))).toBe(true);
    expect(risks.some((x) => x.text.includes('max-pods'))).toBe(true);
    expect(risks.some((x) => x.text.includes('Burstable'))).toBe(true);
    expect(overallK8sRisk(risks)).toBe('medium');

    const highMem = checkK8sRisks(cfg({ limMem: 3 }), calc({ limMem: 3 }));
    expect(highMem.some((x) => x.level === 'high' && x.text.includes('内存超卖比'))).toBe(true);

    const overflow = checkK8sRisks(cfg({ targetPods: 200 }), calc({ targetPods: 200 }));
    expect(overflow.some((x) => x.level === 'high' && x.text.includes('超过当前节点可承载上限'))).toBe(true);

    const under = checkK8sRisks(cfg({ nodes: 1 }), calc({ nodes: 1 }));
    expect(under.some((x) => x.level === 'high' && x.text.includes('少于满足目标所需'))).toBe(true);

    const loose = checkK8sRisks(cfg({ redundancy: 0, limCpu: 4 }), calc({ redundancy: 0, limCpu: 4 }));
    expect(loose.some((x) => x.text.includes('未设置故障冗余'))).toBe(true);
    expect(loose.some((x) => x.text.includes('CPU 超卖比'))).toBe(true);

    const noLim = checkK8sRisks(cfg({ limCpu: 0, limMem: 0, maxPods: 30 }), calc({ limCpu: 0, limMem: 0, maxPods: 30 }));
    expect(noLim.some((x) => x.text.includes('部分 Limits 未设置'))).toBe(true);
    expect(noLim.some((x) => x.text.includes('max-pods'))).toBe(false);
  });

  test('预设均合法', () => {
    for (const p of K8S_PRESETS) {
      expect(validateK8s(cfg(p.patch))).toEqual([]);
    }
    expect(K8S_PRESETS.length).toBe(4);
    const prod = calc(K8S_PRESETS[1].patch);
    expect(prod.podsPerNode).toBeGreaterThan(0);
  });
});
