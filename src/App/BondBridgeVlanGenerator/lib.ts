// 网卡 Bond / Bridge / VLAN 配置生成：纯逻辑层（类型、预设、校验、配置生成与风险提示）
export type IpMode = 'none' | 'static' | 'dhcp';
export type BondMode = '802.3ad' | 'active-backup' | 'balance-rr' | 'balance-xor' | 'broadcast' | 'balance-tlb' | 'balance-alb';
export type LacpRate = 'fast' | 'slow';
export type RiskLevel = 'high' | 'medium' | 'low';

export interface IpConfig {
  ipMode: IpMode;
  address: string;
  gateway: string;
  dns: string;
}

export interface BondConfig extends IpConfig {
  enabled: boolean;
  name: string;
  mode: BondMode;
  miimon: string;
  lacpRate: LacpRate;
  hashPolicy: string;
  slaves: string[];
}

export interface BridgeConfig extends IpConfig {
  enabled: boolean;
  name: string;
  members: string[];
  stp: boolean;
  priority: string;
  forwardDelay: string;
  helloTime: string;
}

export interface VlanConfig extends IpConfig {
  id: string;
  parent: string;
  note: string;
}

export interface NetInput {
  nics: string;
  bond: BondConfig;
  bridge: BridgeConfig;
  vlans: VlanConfig[];
}

export interface NetRisk {
  level: RiskLevel;
  text: string;
  vars?: Record<string, string>;
}

export interface NetPreset {
  key: string;
  label: string;
  desc: string;
  patch: Partial<NetInput>;
}

const NO_IP: IpConfig = { ipMode: 'none', address: '', gateway: '', dns: '' };

export const DEFAULT_NET_INPUT: NetInput = {
  nics: 'eth0, eth1',
  bond: {
    enabled: true,
    name: 'bond0',
    mode: '802.3ad',
    miimon: '100',
    lacpRate: 'fast',
    hashPolicy: 'layer3+4',
    slaves: [ 'eth0', 'eth1' ],
    ipMode: 'static',
    address: '192.168.10.10/24',
    gateway: '192.168.10.1',
    dns: '223.5.5.5, 119.29.29.29',
  },
  bridge: {
    enabled: false,
    name: 'br0',
    members: [],
    stp: true,
    priority: '32768',
    forwardDelay: '15',
    helloTime: '2',
    ipMode: 'dhcp',
    address: '',
    gateway: '',
    dns: '',
  },
  vlans: [],
};

export const BOND_MODES: BondMode[] = [
  '802.3ad', 'active-backup', 'balance-rr', 'balance-xor', 'broadcast', 'balance-tlb', 'balance-alb',
];

export const NET_PRESETS: NetPreset[] = [
  {
    key: 'lacp',
    label: '双网卡 LACP Bond',
    desc: 'eth0 + eth1 组成 bond0（802.3ad），静态 IP',
    patch: { ...DEFAULT_NET_INPUT, bridge: { ...DEFAULT_NET_INPUT.bridge }, vlans: [] },
  },
  {
    key: 'active-backup',
    label: '主备 Bond 模式',
    desc: 'active-backup 主备链路，DHCP 获取地址',
    patch: {
      nics: 'eth0, eth1',
      bond: {
        enabled: true, name: 'bond0', mode: 'active-backup', miimon: '100', lacpRate: 'fast',
        hashPolicy: 'layer3+4', slaves: [ 'eth0', 'eth1' ], ...NO_IP, ipMode: 'dhcp',
      },
      bridge: { ...DEFAULT_NET_INPUT.bridge },
      vlans: [],
    },
  },
  {
    key: 'bond-vlan',
    label: 'Bond + 多 VLAN',
    desc: 'bond0 承载 VLAN 100 / 200 两个业务网段',
    patch: {
      nics: 'eth0, eth1',
      bond: {
        enabled: true, name: 'bond0', mode: '802.3ad', miimon: '100', lacpRate: 'fast',
        hashPolicy: 'layer3+4', slaves: [ 'eth0', 'eth1' ], ...NO_IP,
      },
      bridge: { ...DEFAULT_NET_INPUT.bridge },
      vlans: [
        { id: '100', parent: 'bond0', ipMode: 'static', address: '192.168.100.10/24', gateway: '192.168.100.1', dns: '223.5.5.5, 119.29.29.29', note: '业务 VLAN 100' },
        { id: '200', parent: 'bond0', ipMode: 'static', address: '192.168.200.10/24', gateway: '', dns: '', note: '业务 VLAN 200' },
      ],
    },
  },
  {
    key: 'bond-bridge',
    label: 'Bond 桥接 KVM',
    desc: 'bond0 作为 br0 成员，br0 承载 IP 供虚拟机桥接',
    patch: {
      nics: 'eth0, eth1',
      bond: {
        enabled: true, name: 'bond0', mode: '802.3ad', miimon: '100', lacpRate: 'fast',
        hashPolicy: 'layer3+4', slaves: [ 'eth0', 'eth1' ], ...NO_IP,
      },
      bridge: {
        enabled: true, name: 'br0', members: [ 'bond0' ], stp: true, priority: '32768',
        forwardDelay: '15', helloTime: '2', ipMode: 'static',
        address: '192.168.10.20/24', gateway: '192.168.10.1', dns: '223.5.5.5, 119.29.29.29',
      },
      vlans: [],
    },
  },
  {
    key: 'single-vlan',
    label: '单网卡多 VLAN',
    desc: 'eth0 作为 trunk，创建 VLAN 10 / 20',
    patch: {
      nics: 'eth0',
      bond: { ...DEFAULT_NET_INPUT.bond, enabled: false, name: 'bond0', slaves: [] },
      bridge: { ...DEFAULT_NET_INPUT.bridge },
      vlans: [
        { id: '10', parent: 'eth0', ipMode: 'static', address: '192.168.10.10/24', gateway: '192.168.10.1', dns: '223.5.5.5', note: 'VLAN 10' },
        { id: '20', parent: 'eth0', ipMode: 'static', address: '192.168.20.10/24', gateway: '', dns: '', note: 'VLAN 20' },
      ],
    },
  },
  {
    key: 'bridge-two',
    label: '双网卡网桥',
    desc: 'eth0 + eth1 桥接到 br0，DHCP 获取地址',
    patch: {
      nics: 'eth0, eth1',
      bond: { ...DEFAULT_NET_INPUT.bond, enabled: false, name: 'bond0', slaves: [] },
      bridge: {
        enabled: true, name: 'br0', members: [ 'eth0', 'eth1' ], stp: true, priority: '32768',
        forwardDelay: '15', helloTime: '2', ipMode: 'dhcp', address: '', gateway: '', dns: '',
      },
      vlans: [],
    },
  },
];

export function parseNics(raw: string): string[] {
  const out: string[] = [];
  for (const s of raw.split(/[\s,]+/).map((x) => x.trim()).filter(Boolean)) {
    if (!out.includes(s)) out.push(s);
  }
  return out;
}

const IFACE_RE = /^[A-Za-z_][A-Za-z0-9_.-]*$/;
const IPV4_RE = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

export function isValidIpv4(s: string): boolean {
  const m = IPV4_RE.exec(s);
  if (!m) return false;
  return m.slice(1).every((x) => Number(x) >= 0 && Number(x) <= 255);
}

export function parseCidr(s: string): { ip: string; prefix: number; value: number } | null {
  const parts = s.trim().split('/');
  if (parts.length !== 2) return null;
  const [ ip, p ] = parts;
  if (!isValidIpv4(ip)) return null;
  if (!/^\d{1,2}$/.test(p)) return null;
  const prefix = Number(p);
  if (prefix < 0 || prefix > 32) return null;
  const oct = ip.split('.').map(Number);
  const value = (((oct[0] << 24) >>> 0) + (oct[1] << 16) + (oct[2] << 8) + oct[3]) >>> 0;
  return { ip, prefix, value };
}

export function ipv4ToInt(ip: string): number | null {
  if (!isValidIpv4(ip)) return null;
  const o = ip.split('.').map(Number);
  return (((o[0] << 24) >>> 0) + (o[1] << 16) + (o[2] << 8) + o[3]) >>> 0;
}

export function sameSubnet(a: string, b: string): boolean {
  const x = parseCidr(a);
  const y = parseCidr(b);
  if (!x || !y) return false;
  const bits = Math.min(x.prefix, y.prefix);
  if (bits === 0) return true;
  const mask = (bits === 32 ? 0xffffffff : (~((1 << (32 - bits)) - 1) >>> 0)) >>> 0;
  return (x.value & mask) === (y.value & mask);
}

export function parseDns(raw: string): string[] {
  return raw.split(/[\s,]+/).map((x) => x.trim()).filter(Boolean);
}

function validateIpFields(ip: IpConfig, errors: string[]): void {
  if (ip.ipMode !== 'static') return;
  if (!ip.address.trim()) {
    errors.push('静态 IP 地址不能为空');
  } else if (!parseCidr(ip.address.trim())) {
    errors.push('静态 IP 地址格式无效（需为 IPv4/CIDR，如 192.168.10.10/24）');
  }
  if (ip.gateway.trim() && !isValidIpv4(ip.gateway.trim())) {
    errors.push('默认网关格式无效（需为 IPv4 地址）');
  }
  for (const d of parseDns(ip.dns)) {
    if (!isValidIpv4(d)) {
      errors.push('DNS 格式无效（多个用逗号或空格分隔的 IPv4 地址）');
      break;
    }
  }
}

/** 计算实际生效的物理网卡、Bond/Bridge 与 VLAN 配置，供校验与生成共用 */
export function effectiveTopology(inp: NetInput) {
  const nics = parseNics(inp.nics);
  const bondActive = inp.bond.enabled;
  const bondName = inp.bond.name.trim();
  const bridgeActive = inp.bridge.enabled;
  const bridgeName = inp.bridge.name.trim();
  const bondInBridge = bondActive && bridgeActive && inp.bridge.members.includes(bondName);
  const bondSlaves = bondActive ? inp.bond.slaves : [];
  return { nics, bondActive, bondName, bridgeActive, bridgeName, bondInBridge, bondSlaves };
}

/** 校验输入，返回中文错误列表（界面通过 t 翻译） */
export function validateNetInput(inp: NetInput): string[] {
  const errors: string[] = [];
  const nics = parseNics(inp.nics);
  if (nics.length === 0) errors.push('物理网卡列表不能为空');
  for (const n of nics) {
    if (n.length > 15) errors.push('物理网卡名称不能超过 15 个字符（Linux 限制）');
    else if (!IFACE_RE.test(n)) errors.push('物理网卡名称格式无效（仅允许字母、数字、点号、下划线和连字符）');
  }

  const bondName = inp.bond.name.trim();
  if (inp.bond.enabled) {
    if (!bondName) errors.push('Bond 接口名不能为空');
    else if (bondName.length > 15) errors.push('Bond 接口名不能超过 15 个字符（Linux 限制）');
    else if (!IFACE_RE.test(bondName)) errors.push('Bond 接口名格式无效');
    else if (nics.includes(bondName)) errors.push('Bond 接口名不能与物理网卡重名');
    const slaves = inp.bond.slaves;
    if (slaves.length < 2) errors.push('Bond 从网卡至少选择 2 块');
    if (slaves.some((s) => !nics.includes(s))) errors.push('Bond 从网卡必须在物理网卡列表中');
    if (new Set(slaves).size !== slaves.length) errors.push('Bond 从网卡存在重复选择');
    if (!/^\d+$/.test(inp.bond.miimon.trim()) || Number(inp.bond.miimon) <= 0) {
      errors.push('miimon 必须为大于 0 的整数（毫秒）');
    }
    validateIpFields(inp.bond, errors);
  }

  const bridgeName = inp.bridge.name.trim();
  const bondInBridge = inp.bond.enabled && inp.bridge.enabled && inp.bridge.members.includes(bondName);
  if (inp.bridge.enabled) {
    if (!bridgeName) errors.push('Bridge 接口名不能为空');
    else if (bridgeName.length > 15) errors.push('Bridge 接口名不能超过 15 个字符（Linux 限制）');
    else if (!IFACE_RE.test(bridgeName)) errors.push('Bridge 接口名格式无效');
    else if (nics.includes(bridgeName)) errors.push('Bridge 接口名不能与物理网卡重名');
    else if (inp.bond.enabled && bridgeName === bondName) errors.push('Bridge 接口名不能与 Bond 接口名相同');
    if (inp.bridge.members.length === 0) errors.push('Bridge 成员端口至少选择 1 个');
    const seen = new Set<string>();
    for (const m of inp.bridge.members) {
      if (seen.has(m)) errors.push('Bridge 成员端口存在重复选择');
      seen.add(m);
      const isBond = inp.bond.enabled && m === bondName;
      if (isBond) continue;
      if (inp.bond.enabled && inp.bond.slaves.includes(m)) {
        errors.push('已被 Bond 占用的物理网卡不能同时作为 Bridge 成员');
      } else if (!nics.includes(m)) {
        errors.push('Bridge 成员端口必须在物理网卡列表或已启用的 Bond 中');
      }
    }
    if (!isInt(inp.bridge.priority, 0, 65535)) errors.push('STP 优先级需为 0-65535 的整数');
    if (!isInt(inp.bridge.forwardDelay, 2, 30)) errors.push('STP forward-delay 需为 2-30 的整数（秒）');
    if (!isInt(inp.bridge.helloTime, 1, 10)) errors.push('STP hello-time 需为 1-10 的整数（秒）');
    validateIpFields(inp.bridge, errors);
  }

  const vlanIds = new Set<string>();
  for (const v of inp.vlans) {
    const id = v.id.trim();
    if (!/^\d+$/.test(id) || Number(id) < 1 || Number(id) > 4094) {
      errors.push('VLAN ID 需为 1-4094 的整数');
    } else if (vlanIds.has(`${v.parent.trim()}:${id}`)) {
      errors.push('同一父接口上存在重复的 VLAN ID');
    } else {
      vlanIds.add(`${v.parent.trim()}:${id}`);
    }
    const parent = v.parent.trim();
    if (!parent) {
      errors.push('VLAN 父接口不能为空');
    } else if (inp.bond.enabled && inp.bond.slaves.includes(parent)) {
      errors.push('VLAN 父接口不能是已被 Bond 占用的物理网卡');
    } else if (bondInBridge && parent === bondName) {
      errors.push('VLAN 父接口不能是作为 Bridge 成员的 Bond');
    } else {
      const ok = nics.includes(parent)
        || (inp.bond.enabled && parent === bondName)
        || (inp.bridge.enabled && parent === bridgeName);
      if (!ok) errors.push('VLAN 父接口无效（需为未被占用的物理网卡、未作网桥成员的 Bond 或已启用的 Bridge）');
    }
    if (parent && id && `${parent}.${id}`.length > 15) {
      errors.push('VLAN 接口名不能超过 15 个字符（Linux 限制）');
    }
    validateIpFields(v, errors);
  }

  // 重复 IP / 同网段 / 多默认网关检查（Bond 作为 Bridge 成员时其 IP 被自动忽略）
  const entries: { name: string; cidr: string; gateway: string }[] = [];
  if (inp.bond.enabled && !bondInBridge && inp.bond.ipMode === 'static' && parseCidr(inp.bond.address.trim())) {
    entries.push({ name: bondName, cidr: inp.bond.address.trim(), gateway: inp.bond.gateway.trim() });
  }
  if (inp.bridge.enabled && inp.bridge.ipMode === 'static' && parseCidr(inp.bridge.address.trim())) {
    entries.push({ name: bridgeName, cidr: inp.bridge.address.trim(), gateway: inp.bridge.gateway.trim() });
  }
  for (const v of inp.vlans) {
    if (v.ipMode === 'static' && parseCidr(v.address.trim())) {
      entries.push({ name: `${v.parent.trim()}.${v.id.trim()}`, cidr: v.address.trim(), gateway: v.gateway.trim() });
    }
  }
  const ips = entries.map((e) => e.cidr.split('/')[0]);
  if (new Set(ips).size !== ips.length) errors.push('存在重复的 IP 地址');
  let subnetClash = false;
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      if (sameSubnet(entries[i].cidr, entries[j].cidr)) subnetClash = true;
    }
  }
  if (subnetClash) errors.push('存在相同网段的多个接口地址，请调整网络规划');
  if (entries.filter((e) => e.gateway).length > 1) errors.push('存在多个默认网关，请只保留一个接口的默认网关');
  return errors;
}

function isInt(s: string, min: number, max: number): boolean {
  const t = s.trim();
  if (!/^\d+$/.test(t)) return false;
  const n = Number(t);
  return n >= min && n <= max;
}

function bondOptionString(b: BondConfig): string {
  const opts: string[] = [ `mode=${b.mode}`, `miimon=${b.miimon.trim()}` ];
  if (b.mode === '802.3ad') opts.push(`lacp_rate=${b.lacpRate}`);
  if ([ '802.3ad', 'balance-xor', 'balance-tlb', 'balance-alb' ].includes(b.mode)) {
    opts.push(`xmit_hash_policy=${b.hashPolicy}`);
  }
  return opts.join(',');
}

function nmcliIpLines(name: string, ip: IpConfig): string[] {
  const lines: string[] = [];
  if (ip.ipMode === 'static') {
    let line = `nmcli connection modify "${name}" ipv4.method manual ipv4.addresses ${ip.address.trim()}`;
    if (ip.gateway.trim()) line += ` ipv4.gateway ${ip.gateway.trim()}`;
    const dns = parseDns(ip.dns);
    if (dns.length > 0) line += ` ipv4.dns "${dns.join(' ')}"`;
    lines.push(line);
  } else if (ip.ipMode === 'dhcp') {
    lines.push(`nmcli connection modify "${name}" ipv4.method auto`);
  } else {
    lines.push(`nmcli connection modify "${name}" ipv4.method disabled ipv6.method disabled`);
  }
  lines.push(`nmcli connection modify "${name}" connection.autoconnect yes`);
  return lines;
}

/** 生成 nmcli 命令脚本 */
export function buildNmcli(inp: NetInput): string {
  const bond = inp.bond;
  const br = inp.bridge;
  const bondName = bond.name.trim() || 'bond0';
  const brName = br.name.trim() || 'br0';
  const bondInBridge = bond.enabled && br.enabled && br.members.includes(bondName);
  const vlanNames = inp.vlans.map((v) => `${v.parent.trim() || 'eth0'}.${v.id.trim() || '0'}`);
  const slaveCons = bond.enabled ? bond.slaves.map((s) => `bond-slave-${s}`) : [];
  const bridgePhys = br.enabled ? br.members.filter((m) => !(bond.enabled && m === bondName)) : [];
  const bridgeCons = bridgePhys.map((m) => `bridge-slave-${m}`);

  const deleteCons: string[] = [];
  if (bond.enabled) deleteCons.push(bondName);
  if (br.enabled) deleteCons.push(brName);
  deleteCons.push(...slaveCons, ...bridgeCons, ...vlanNames);

  const lines: string[] = [];
  lines.push('#!/usr/bin/env bash');
  lines.push('# 由 MagicTools「网卡 Bond/Bridge/VLAN 配置生成器」生成');
  lines.push('# 建议在 IPMI / 云控制台 / 本地终端执行，避免 SSH 断线');
  lines.push('set -euo pipefail');
  lines.push('# 1. 删除同名连接（可重复执行）');
  lines.push(`for con in ${deleteCons.map((x) => `"${x}"`).join(' ')}; do`);
  lines.push('  nmcli connection delete "$con" 2>/dev/null || true');
  lines.push('done');
  lines.push('# 2. 删除占用物理网卡的旧连接（执行前可先用 nmcli connection show 确认）');
  const nics = parseNics(inp.nics);
  lines.push(`for dev in ${nics.join(' ')}; do`);
  lines.push('  nmcli -t -f UUID,DEVICE connection show | awk -F: -v dev="$dev" \'$2 == dev {print $1}\' | while read -r uuid; do');
  lines.push('    [ -n "$uuid" ] && nmcli connection delete "$uuid" || true');
  lines.push('  done');
  lines.push('done');

  if (bond.enabled) {
    lines.push(`# 3. 创建 Bond ${bondName}`);
    lines.push(`nmcli connection add type bond con-name "${bondName}" ifname "${bondName}" bond.options "${bondOptionString(bond)}"`);
    if (!bondInBridge) lines.push(...nmcliIpLines(bondName, bond));
    for (const s of bond.slaves) {
      lines.push(`nmcli connection add type ethernet con-name "bond-slave-${s}" ifname "${s}" master "${bondName}"`);
      lines.push(`nmcli connection modify "bond-slave-${s}" ipv4.method disabled ipv6.method disabled connection.autoconnect yes`);
    }
  }

  if (br.enabled) {
    lines.push(`# 4. 创建 Bridge ${brName}`);
    lines.push(`nmcli connection add type bridge con-name "${brName}" ifname "${brName}"`);
    const stp = br.stp ? 'yes' : 'no';
    lines.push(`nmcli connection modify "${brName}" bridge.stp ${stp} bridge.priority ${br.priority.trim()} bridge.forward-delay ${br.forwardDelay.trim()} bridge.hello-time ${br.helloTime.trim()}`);
    lines.push(...nmcliIpLines(brName, br));
    if (bondInBridge) {
      lines.push(`# Bond ${bondName} 作为 Bridge 成员，不单独配置 IP`);
      lines.push(`nmcli connection modify "${bondName}" master "${brName}"`);
    }
    for (const m of bridgePhys) {
      lines.push(`nmcli connection add type ethernet con-name "bridge-slave-${m}" ifname "${m}" master "${brName}"`);
      lines.push(`nmcli connection modify "bridge-slave-${m}" ipv4.method disabled ipv6.method disabled connection.autoconnect yes`);
    }
  }

  if (inp.vlans.length > 0) {
    lines.push('# 5. 创建 VLAN 子接口');
    inp.vlans.forEach((v) => {
      const parent = v.parent.trim() || 'eth0';
      const id = v.id.trim() || '0';
      const name = `${parent}.${id}`;
      lines.push(`nmcli connection add type vlan con-name "${name}" ifname "${name}" dev "${parent}" id ${id}`);
      lines.push(...nmcliIpLines(name, v));
    });
  }

  const activate: string[] = [];
  if (bond.enabled) activate.push(bondName);
  if (br.enabled) activate.push(brName);
  activate.push(...slaveCons, ...bridgeCons, ...vlanNames);
  lines.push('# 7. 激活连接（主设备与父接口在前）');
  for (const c of activate) lines.push(`nmcli connection up "${c}"`);
  lines.push('# 8. 查看结果');
  lines.push('nmcli device status');
  lines.push('ip -br addr');
  return lines.join('\n');
}

function yamlIpLines(ip: IpConfig, indent: string): string[] {
  const out: string[] = [];
  if (ip.ipMode === 'static') {
    out.push(`${indent}addresses: [${ip.address.trim()}]`);
    if (ip.gateway.trim()) {
      out.push(`${indent}routes:`);
      out.push(`${indent}  - to: default`);
      out.push(`${indent}    via: ${ip.gateway.trim()}`);
    }
    const dns = parseDns(ip.dns);
    if (dns.length > 0) {
      out.push(`${indent}nameservers:`);
      out.push(`${indent}  addresses: [${dns.join(', ')}]`);
    }
  } else if (ip.ipMode === 'dhcp') {
    out.push(`${indent}dhcp4: true`);
  }
  return out;
}

/** 生成 netplan YAML 配置 */
export function buildNetplan(inp: NetInput): string {
  const bond = inp.bond;
  const br = inp.bridge;
  const bondName = bond.name.trim() || 'bond0';
  const brName = br.name.trim() || 'br0';
  const bondInBridge = bond.enabled && br.enabled && br.members.includes(bondName);
  const nics = parseNics(inp.nics);
  const lines: string[] = [];
  lines.push('# 由 MagicTools 生成 - netplan 配置（建议保存为 /etc/netplan/01-magic-tools.yaml）');
  lines.push('network:');
  lines.push('  version: 2');
  lines.push('  renderer: networkd');
  lines.push('  ethernets:');
  for (const n of nics) lines.push(`    ${n}: {}`);
  if (nics.length === 0) lines.push('    {}');

  if (bond.enabled) {
    lines.push('  bonds:');
    lines.push(`    ${bondName}:`);
    lines.push(`      interfaces: [${bond.slaves.join(', ')}]`);
    lines.push('      parameters:');
    lines.push(`        mode: ${bond.mode}`);
    lines.push(`        mii-monitor-interval: ${bond.miimon.trim()}`);
    if (bond.mode === '802.3ad') lines.push(`        lacp-rate: ${bond.lacpRate}`);
    if ([ '802.3ad', 'balance-xor', 'balance-tlb', 'balance-alb' ].includes(bond.mode)) {
      lines.push(`        transmit-hash-policy: ${bond.hashPolicy}`);
    }
    if (!bondInBridge) lines.push(...yamlIpLines(bond, '      '));
  }

  if (br.enabled) {
    lines.push('  bridges:');
    lines.push(`    ${brName}:`);
    lines.push(`      interfaces: [${br.members.join(', ')}]`);
    lines.push('      parameters:');
    lines.push(`        stp: ${br.stp ? 'true' : 'false'}`);
    lines.push(`        priority: ${br.priority.trim()}`);
    lines.push(`        forward-delay: ${br.forwardDelay.trim()}`);
    lines.push(`        hello-time: ${br.helloTime.trim()}`);
    lines.push(...yamlIpLines(br, '      '));
  }

  if (inp.vlans.length > 0) {
    lines.push('  vlans:');
    for (const v of inp.vlans) {
      const parent = v.parent.trim() || 'eth0';
      const id = v.id.trim() || '0';
      lines.push(`    ${parent}.${id}:`);
      lines.push(`      id: ${id}`);
      lines.push(`      link: ${parent}`);
      lines.push(...yamlIpLines(v, '      '));
    }
  }
  return lines.join('\n');
}

function ifcfgIpLines(ip: IpConfig): string[] {
  const out: string[] = [];
  if (ip.ipMode === 'static') {
    const cidr = parseCidr(ip.address.trim());
    const ipOnly = cidr ? cidr.ip : ip.address.trim();
    out.push('BOOTPROTO=none');
    if (ipOnly) out.push(`IPADDR=${ipOnly}`);
    if (cidr) out.push(`PREFIX=${cidr.prefix}`);
    if (ip.gateway.trim()) out.push(`GATEWAY=${ip.gateway.trim()}`);
    parseDns(ip.dns).forEach((d, i) => out.push(`DNS${i + 1}=${d}`));
  } else if (ip.ipMode === 'dhcp') {
    out.push('BOOTPROTO=dhcp');
  } else {
    out.push('BOOTPROTO=none');
  }
  out.push('ONBOOT=yes');
  return out;
}

/** 生成 RHEL/CentOS ifcfg 配置（多文件拼接） */
export function buildIfcfg(inp: NetInput): string {
  const bond = inp.bond;
  const br = inp.bridge;
  const bondName = bond.name.trim() || 'bond0';
  const brName = br.name.trim() || 'br0';
  const bondInBridge = bond.enabled && br.enabled && br.members.includes(bondName);
  const blocks: string[] = [];

  if (bond.enabled) {
    const lines = [`# /etc/sysconfig/network-scripts/ifcfg-${bondName}`];
    lines.push(`DEVICE=${bondName}`, `NAME=${bondName}`, 'TYPE=Bond', 'BONDING_MASTER=yes');
    lines.push(`BONDING_OPTS="${bondOptionString(bond).replace(/,/g, ' ')}"`);
    if (!bondInBridge) lines.push(...ifcfgIpLines(bond));
    else lines.push('BOOTPROTO=none', 'ONBOOT=yes');
    blocks.push(lines.join('\n'));
  }
  if (br.enabled) {
    const lines = [`# /etc/sysconfig/network-scripts/ifcfg-${brName}`];
    lines.push(`DEVICE=${brName}`, `NAME=${brName}`, 'TYPE=Bridge');
    lines.push(`STP=${br.stp ? 'yes' : 'no'}`, `PRIORITY=${br.priority.trim()}`);
    lines.push(`DELAY=${br.forwardDelay.trim()}`);
    lines.push(...ifcfgIpLines(br));
    blocks.push(lines.join('\n'));
  }
  if (bond.enabled) {
    for (const s of bond.slaves) {
      const lines = [`# /etc/sysconfig/network-scripts/ifcfg-${s}`];
      lines.push(`DEVICE=${s}`, `NAME=${s}`, 'TYPE=Ethernet', `MASTER=${bondName}`, 'SLAVE=yes', 'BOOTPROTO=none', 'ONBOOT=yes');
      blocks.push(lines.join('\n'));
    }
  }
  if (br.enabled) {
    for (const m of br.members) {
      if (bond.enabled && m === bondName) {
        blocks.push([`# 将 ${bondName} 桥接到 ${brName}（请在 ${bondName} 的 ifcfg 中追加下面一行）`, `BRIDGE=${brName}`].join('\n'));
      } else {
        const lines = [`# /etc/sysconfig/network-scripts/ifcfg-${m}`];
        lines.push(`DEVICE=${m}`, `NAME=${m}`, 'TYPE=Ethernet', `BRIDGE=${brName}`, 'BOOTPROTO=none', 'ONBOOT=yes');
        blocks.push(lines.join('\n'));
      }
    }
  }
  for (const v of inp.vlans) {
    const parent = v.parent.trim() || 'eth0';
    const id = v.id.trim() || '0';
    const name = `${parent}.${id}`;
    const lines = [`# /etc/sysconfig/network-scripts/ifcfg-${name}`];
    lines.push(`DEVICE=${name}`, `NAME=${name}`, 'TYPE=Vlan', `PHYSDEV=${parent}`, `VLAN=yes`, `VID=${id}`);
    lines.push(...ifcfgIpLines(v));
    blocks.push(lines.join('\n'));
  }
  return blocks.join('\n\n');
}

function networkIpLines(ip: IpConfig): string[] {
  const out: string[] = [];
  if (ip.ipMode === 'static') {
    out.push(`Address=${ip.address.trim()}`);
    if (ip.gateway.trim()) out.push(`Gateway=${ip.gateway.trim()}`);
    const dns = parseDns(ip.dns);
    if (dns.length > 0) out.push(`DNS=${dns.join(' ')}`);
  } else if (ip.ipMode === 'dhcp') {
    out.push('DHCP=ipv4');
  }
  return out;
}

/** 生成 systemd-networkd 的 .netdev / .network 文件内容 */
export function buildNetworkd(inp: NetInput): string {
  const bond = inp.bond;
  const br = inp.bridge;
  const bondName = bond.name.trim() || 'bond0';
  const brName = br.name.trim() || 'br0';
  const bondInBridge = bond.enabled && br.enabled && br.members.includes(bondName);
  const blocks: string[] = [];

  if (bond.enabled) {
    const dev = [
      `# /etc/systemd/network/10-${bondName}.netdev`,
      '[NetDev]', `Name=${bondName}`, 'Kind=bond', '',
      '[Bond]', `Mode=${bond.mode}`, `MIIMonitorSec=${bond.miimon.trim()}ms`,
    ];
    if (bond.mode === '802.3ad') dev.push(`LACPTransmitRate=${bond.lacpRate}`);
    if ([ '802.3ad', 'balance-xor', 'balance-tlb', 'balance-alb' ].includes(bond.mode)) {
      dev.push(`TransmitHashPolicy=${bond.hashPolicy}`);
    }
    blocks.push(dev.join('\n'));
    const net = [ `# /etc/systemd/network/10-${bondName}.network`, '[Match]', `Name=${bondName}`, '', '[Network]' ];
    if (!bondInBridge) net.push(...networkIpLines(bond));
    else net.push('LinkLocalAddressing=no');
    if (bondInBridge) net.push(`Bridge=${brName}`);
    blocks.push(net.join('\n'));
  }
  if (br.enabled) {
    const dev = [
      `# /etc/systemd/network/10-${brName}.netdev`,
      '[NetDev]', `Name=${brName}`, 'Kind=bridge', '',
      '[Bridge]', `STP=${br.stp ? 'yes' : 'no'}`, `Priority=${br.priority.trim()}`,
      `ForwardDelaySec=${br.forwardDelay.trim()}`, `HelloTimeSec=${br.helloTime.trim()}`,
    ];
    blocks.push(dev.join('\n'));
    const net = [ `# /etc/systemd/network/10-${brName}.network`, '[Match]', `Name=${brName}`, '', '[Network]' ];
    net.push(...networkIpLines(br));
    blocks.push(net.join('\n'));
  }
  if (bond.enabled) {
    for (const s of bond.slaves) {
      blocks.push([ `# /etc/systemd/network/10-${s}.network`, '[Match]', `Name=${s}`, '', '[Network]', `Bond=${bondName}`, 'LinkLocalAddressing=no' ].join('\n'));
    }
  }
  if (br.enabled) {
    for (const m of br.members) {
      if (bond.enabled && m === bondName) continue;
      blocks.push([ `# /etc/systemd/network/10-${m}.network`, '[Match]', `Name=${m}`, '', '[Network]', `Bridge=${brName}`, 'LinkLocalAddressing=no' ].join('\n'));
    }
  }
  for (const v of inp.vlans) {
    const parent = v.parent.trim() || 'eth0';
    const id = v.id.trim() || '0';
    const name = `${parent}.${id}`;
    blocks.push([ `# /etc/systemd/network/10-${name}.netdev`, '[NetDev]', `Name=${name}`, 'Kind=vlan', '', '[VLAN]', `Id=${id}` ].join('\n'));
    const net = [ `# /etc/systemd/network/10-${name}.network`, '[Match]', `Name=${name}`, '', '[Network]' ];
    net.push(...networkIpLines(v));
    blocks.push(net.join('\n'));
  }
  return blocks.join('\n\n');
}

/** 生成备份/应用/验证/回滚部署步骤 */
export function buildDeploySteps(inp: NetInput): string {
  const bondName = inp.bond.enabled ? (inp.bond.name.trim() || 'bond0') : '';
  const lines: string[] = [
    '# 1. 备份现有网络配置',
    'sudo cp -a /etc/NetworkManager/system-connections /root/nm-backup-$(date +%F) 2>/dev/null || true',
    'sudo cp -a /etc/netplan /root/netplan-backup-$(date +%F) 2>/dev/null || true',
    'sudo cp -a /etc/sysconfig/network-scripts /root/ifcfg-backup-$(date +%F) 2>/dev/null || true',
    'sudo cp -a /etc/systemd/network /root/networkd-backup-$(date +%F) 2>/dev/null || true',
    '# 2. 请在 IPMI / 云控制台 / 本地终端操作，不要仅依赖 SSH',
    '# 3. 应用配置（按实际使用的网络管理后端选择一种，不要重复接管同一批网卡）',
    'sudo nmcli connection reload',
    'sudo netplan try   # 60 秒内不确认会自动回滚',
    'sudo netplan apply',
    'sudo systemctl restart systemd-networkd',
    '# 4. 验证结果',
    'ip -br link',
    'ip -br addr',
  ];
  if (bondName) lines.push(`cat /proc/net/bonding/${bondName}`);
  lines.push(
    '# 5. 回滚（示例，按实际后端选择）',
    'sudo cp -a /root/nm-backup-$(date +%F)/. /etc/NetworkManager/system-connections/',
    'sudo cp -a /root/netplan-backup-$(date +%F)/. /etc/netplan/ && sudo netplan apply',
    'sudo cp -a /root/ifcfg-backup-$(date +%F)/. /etc/sysconfig/network-scripts/ && sudo systemctl restart network',
  );
  return lines.join('\n');
}

/** 检查配置风险与使用提示 */
export function checkNetRisks(inp: NetInput): NetRisk[] {
  const risks: NetRisk[] = [];
  const bond = inp.bond;
  const br = inp.bridge;
  const bondName = bond.name.trim() || 'bond0';
  const bondInBridge = bond.enabled && br.enabled && br.members.includes(bondName);
  if (bond.enabled && bond.mode === '802.3ad') {
    risks.push({ level: 'medium', text: '802.3ad（LACP）需要交换机端口配置同一聚合组，且两端速率、双工与 VLAN 放行一致' });
  }
  if (bond.enabled && bond.mode === 'active-backup') {
    risks.push({ level: 'low', text: 'active-backup 主备模式交换机无需聚合配置，但需确认备链路物理连通' });
  }
  if (bondInBridge && bond.ipMode !== 'none') {
    risks.push({ level: 'medium', text: 'Bond {name} 作为 Bridge 成员端口时不应配置 IP，已自动忽略其 IP（IP 应配置在 Bridge 上）', vars: { name: bondName } });
  }
  if (br.enabled && !br.stp) {
    risks.push({ level: 'low', text: 'Bridge 已关闭 STP：请确认拓扑中不存在二层环路' });
  }
  if ((bond.enabled && !bondInBridge && bond.ipMode === 'dhcp') || (br.enabled && br.ipMode === 'dhcp')) {
    risks.push({ level: 'low', text: 'DHCP 获取地址时，请确保网络中存在可用的 DHCP 服务器并保留租约记录' });
  }
  if (inp.vlans.length > 0) {
    risks.push({ level: 'low', text: 'VLAN 对端交换机端口需配置为 Trunk 并放行对应 VLAN ID' });
  }
  const gatewayChecks: { name: string; ip: IpConfig }[] = [];
  if (bond.enabled && !bondInBridge) gatewayChecks.push({ name: bondName, ip: bond });
  if (br.enabled) gatewayChecks.push({ name: br.name.trim() || 'br0', ip: br });
  inp.vlans.forEach((v) => gatewayChecks.push({ name: `${v.parent.trim()}.${v.id.trim()}`, ip: v }));
  for (const g of gatewayChecks) {
    if (g.ip.ipMode !== 'static' || !g.ip.gateway.trim()) continue;
    const cidr = parseCidr(g.ip.address.trim());
    const gw = g.ip.gateway.trim();
    if (cidr && isValidIpv4(gw) && !sameSubnet(g.ip.address.trim(), `${gw}/${cidr.prefix}`)) {
      risks.push({ level: 'low', text: '默认网关 {gw} 不在接口 {name} 的网段内，请确认地址与掩码', vars: { gw, name: g.name } });
    }
  }
  return risks;
}

export function overallNetRisk(risks: NetRisk[]): RiskLevel {
  if (risks.some((x) => x.level === 'high')) return 'high';
  if (risks.some((x) => x.level === 'medium')) return 'medium';
  return 'low';
}

export const NET_RISK_LABEL: Record<RiskLevel, string> = { high: '高', medium: '中', low: '低' };
