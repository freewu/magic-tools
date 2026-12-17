// VLAN 隔离可视化: 编排端口 VLAN 与 Trunk, 画出广播域隔离

export type VlanPortMode = 'access' | 'trunk';

export interface VlanPortConfig {
  port: string;
  mode: VlanPortMode;
  vlan: number | null;
  allowed: number[];
}

export interface BroadcastDomain {
  vlan: number;
  accessPorts: string[];
  trunkPorts: string[];
}

export interface VlanVisualizeResult {
  ports: VlanPortConfig[];
  domains: BroadcastDomain[];
  trunkPorts: string[];
  trunkVlans: number[];
  broadcastDomainCount: number;
  invalid: string[];
  errors: string[];
}

export const VLAN_VIS_SAMPLE = [
  'Gi0/1 access 10',
  'Gi0/2 access 10',
  'Gi0/3 access 20',
  'Gi0/4 access 20',
  'Gi0/5 access 30',
  'Gi0/24 trunk 10,20,30',
].join('\n');

/** 解析单行 "端口 access <vlan>" 或 "端口 trunk <vlan,列表>" */
export function parseVlanPortLine(line: string): VlanPortConfig | null {
  const parts = line.trim().split(/\s+/).filter(Boolean);
  if (parts.length < 3) return null;
  const [ port, modeRaw, vlanRaw ] = parts;
  const mode = modeRaw.toLowerCase();
  if (mode !== 'access' && mode !== 'trunk') return null;
  if (mode === 'access') {
    if (!/^\d+$/.test(vlanRaw)) return null;
    const vlan = Number(vlanRaw);
    if (vlan < 1 || vlan > 4094) return null;
    return { port, mode: 'access', vlan, allowed: [ vlan ] };
  }
  const list = vlanRaw.split(',').map((s) => s.trim()).filter(Boolean);
  if (!list.length) return null;
  const allowed: number[] = [];
  for (const item of list) {
    if (!/^\d+$/.test(item)) return null;
    const v = Number(item);
    if (v < 1 || v > 4094) return null;
    if (!allowed.includes(v)) allowed.push(v);
  }
  return { port, mode: 'trunk', vlan: null, allowed: allowed.sort((a, b) => a - b) };
}

/** 解析端口编排并计算广播域 */
export function visualizeVlans(text: string): VlanVisualizeResult {
  const ports: VlanPortConfig[] = [];
  const invalid: string[] = [];
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const p = parseVlanPortLine(line);
    if (!p) {
      invalid.push(line);
      continue;
    }
    if (seen.has(p.port)) {
      errors.push(p.port);
      continue;
    }
    seen.add(p.port);
    ports.push(p);
  }
  const vlanSet = new Set<number>();
  ports.forEach((p) => {
    if (p.mode === 'access' && p.vlan !== null) vlanSet.add(p.vlan);
    else p.allowed.forEach((v) => vlanSet.add(v));
  });
  const domains: BroadcastDomain[] = Array.from(vlanSet).sort((a, b) => a - b).map((vlan) => ({
    vlan,
    accessPorts: ports.filter((p) => p.mode === 'access' && p.vlan === vlan).map((p) => p.port),
    trunkPorts: ports.filter((p) => p.mode === 'trunk' && p.allowed.includes(vlan)).map((p) => p.port),
  }));
  const trunkPorts = ports.filter((p) => p.mode === 'trunk').map((p) => p.port);
  const trunkSet = new Set<number>();
  ports.filter((p) => p.mode === 'trunk').forEach((p) => p.allowed.forEach((v) => trunkSet.add(v)));
  return {
    ports,
    domains,
    trunkPorts,
    trunkVlans: Array.from(trunkSet).sort((a, b) => a - b),
    broadcastDomainCount: domains.filter((d) => d.accessPorts.length > 0).length,
    invalid,
    errors,
  };
}

export const VLAN_DOMAIN_COLORS = [ '#1677ff', '#13c2c2', '#52c41a', '#faad14', '#eb2f96', '#722ed1', '#fa541c', '#2f54eb' ];
