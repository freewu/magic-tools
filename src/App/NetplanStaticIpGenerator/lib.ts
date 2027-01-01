// netplan 静态 IP 配置生成: 表单化生成 Ubuntu / Debian Netplan YAML, 附校验、风险提示与部署命令
export type NetplanRenderer = '' | 'networkd' | 'NetworkManager';
export type IpFamily = 4 | 6;
export type RiskLevel = 'high' | 'medium' | 'low';

export interface NetplanRouteInput {
  id: string;
  ifaceId: string;
  to: string;
  via: string;
  metric: string;
}

export interface NetplanIfaceInput {
  id: string;
  name: string;
  mac: string;
  mtu: string;
  optional: boolean;
  addresses: string;
  gateway: string;
  gatewayMetric: string;
  dns: string;
  dnsSearch: string;
}

export interface NetplanInput {
  filename: string;
  renderer: NetplanRenderer;
  interfaces: NetplanIfaceInput[];
  routes: NetplanRouteInput[];
}

export interface NetplanRisk {
  level: RiskLevel;
  text: string;
  vars?: Record<string, string>;
}

export interface NetplanPreset {
  key: string;
  label: string;
  desc: string;
  patch: Partial<NetplanInput>;
}

export interface ParsedCidr {
  family: IpFamily;
  value: bigint;
  prefix: number;
  network: bigint;
}

export const DEFAULT_NETPLAN_INPUT: NetplanInput = {
  filename: '01-netcfg.yaml',
  renderer: '',
  interfaces: [
    {
      id: 'nic-1',
      name: 'eth0',
      mac: '',
      mtu: '',
      optional: false,
      addresses: '192.168.1.10/24',
      gateway: '192.168.1.1',
      gatewayMetric: '',
      dns: '223.5.5.5, 119.29.29.29',
      dnsSearch: '',
    },
  ],
  routes: [],
};

function iface(patch: Partial<NetplanIfaceInput> = {}): NetplanIfaceInput {
  return {
    id: 'nic-1',
    name: 'eth0',
    mac: '',
    mtu: '',
    optional: false,
    addresses: '192.168.1.10/24',
    gateway: '192.168.1.1',
    gatewayMetric: '',
    dns: '223.5.5.5, 119.29.29.29',
    dnsSearch: '',
    ...patch,
  };
}

function route(patch: Partial<NetplanRouteInput> = {}): NetplanRouteInput {
  return { id: 'route-1', ifaceId: 'nic-1', to: '', via: '', metric: '', ...patch };
}

export const NETPLAN_PRESETS: NetplanPreset[] = [
  {
    key: 'single',
    label: '单网卡静态 IP',
    desc: 'eth0 配置 192.168.1.10/24 + 网关 + 公共 DNS',
    patch: {
      filename: '01-netcfg.yaml',
      renderer: '',
      interfaces: [ iface() ],
      routes: [],
    },
  },
  {
    key: 'dual',
    label: '双网卡（业务 + 内网）',
    desc: 'eth0 业务口带默认网关，eth1 内网口仅静态 IP',
    patch: {
      filename: '01-netcfg.yaml',
      renderer: '',
      interfaces: [
        iface({
          id: 'nic-1', name: 'eth0', addresses: '10.0.1.10/24',
          gateway: '10.0.1.1', dns: '223.5.5.5, 119.29.29.29',
        }),
        iface({
          id: 'nic-2', name: 'eth1', addresses: '192.168.100.10/24',
          gateway: '', dns: '',
        }),
      ],
      routes: [],
    },
  },
  {
    key: 'vip',
    label: '单网卡多 IP / VIP',
    desc: '一个网卡同时配置主地址与附加地址',
    patch: {
      filename: '01-netcfg.yaml',
      renderer: '',
      interfaces: [ iface({ addresses: '192.168.1.10/24\n192.168.1.20/24' }) ],
      routes: [],
    },
  },
  {
    key: 'routes',
    label: '静态 IP + 多条路由',
    desc: '配置默认网关，并追加内网网段静态路由',
    patch: {
      filename: '01-netcfg.yaml',
      renderer: '',
      interfaces: [ iface() ],
      routes: [
        route({ id: 'route-1', ifaceId: 'nic-1', to: '10.10.0.0/16', via: '192.168.1.254', metric: '100' }),
        route({ id: 'route-2', ifaceId: 'nic-1', to: '172.16.0.0/12', via: '192.168.1.254', metric: '100' }),
      ],
    },
  },
  {
    key: 'dualstack',
    label: 'IPv4 + IPv6 双栈',
    desc: 'eth0 同时配置 IPv4 与 IPv6 地址和默认路由',
    patch: {
      filename: '01-netcfg.yaml',
      renderer: '',
      interfaces: [
        iface({
          addresses: '192.168.1.10/24\n2001:db8::10/64',
          gateway: '192.168.1.1\n2001:db8::1',
          dns: '223.5.5.5, 119.29.29.29, 2400:3200::1',
        }),
      ],
      routes: [],
    },
  },
];

/** 深拷贝输入, 避免预设与状态共享引用 */
export function cloneNetplanInput(inp: NetplanInput): NetplanInput {
  return {
    ...inp,
    interfaces: inp.interfaces.map((i) => ({ ...i })),
    routes: inp.routes.map((r) => ({ ...r })),
  };
}

/** 将预设转换成完整输入 */
export function presetToInput(preset: NetplanPreset): NetplanInput {
  return cloneNetplanInput({ ...DEFAULT_NETPLAN_INPUT, ...preset.patch });
}

/** 按逗号、分号或空白拆分列表 */
export function splitList(raw: string): string[] {
  return raw.split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean);
}

/** 按换行或逗号拆分多值(地址、网关) */
export function splitLines(raw: string): string[] {
  return raw.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
}

export function parseIPv4(s: string): bigint | null {
  const parts = s.split('.');
  if (parts.length !== 4) return null;
  let n = 0n;
  for (const p of parts) {
    if (!/^\d{1,3}$/.test(p)) return null;
    if (p.length > 1 && p.startsWith('0')) return null;
    const v = Number(p);
    if (v > 255) return null;
    n = (n << 8n) | BigInt(v);
  }
  return n;
}

export function parseIPv6(s: string): bigint | null {
  if (!s.includes(':')) return null;
  if ((s.match(/::/g) ?? []).length > 1) return null;
  let full = s;
  if (s.includes('::')) {
    const [ a, b ] = s.split('::');
    const ga = a ? a.split(':') : [];
    const gb = b ? b.split(':') : [];
    const missing = 8 - ga.length - gb.length;
    if (missing < 1) return null;
    full = [ ...ga, ...Array<string>(missing).fill('0'), ...gb ].join(':');
  }
  const groups = full.split(':');
  if (groups.length !== 8) return null;
  let n = 0n;
  for (const g of groups) {
    if (!/^[0-9A-Fa-f]{1,4}$/.test(g)) return null;
    n = (n << 16n) | BigInt(parseInt(g, 16));
  }
  return n;
}

/** 解析 IP 地址, 返回协议族与数值 */
export function parseIp(raw: string): { family: IpFamily; value: bigint } | null {
  const s = raw.trim();
  if (!s) return null;
  if (s.includes(':')) {
    const v6 = parseIPv6(s);
    return v6 === null ? null : { family: 6, value: v6 };
  }
  const v4 = parseIPv4(s);
  return v4 === null ? null : { family: 4, value: v4 };
}

function bitsOf(family: IpFamily): number {
  return family === 4 ? 32 : 128;
}

function maskOf(family: IpFamily, prefix: number): bigint {
  const bits = bitsOf(family);
  if (prefix <= 0) return 0n;
  const full = (1n << BigInt(bits)) - 1n;
  return (full << BigInt(bits - prefix)) & full;
}

/** 解析 CIDR (地址/前缀) 并计算网段 */
export function parseCidr(raw: string): ParsedCidr | null {
  const s = raw.trim();
  const idx = s.lastIndexOf('/');
  if (idx <= 0) return null;
  const ip = parseIp(s.slice(0, idx));
  if (!ip) return null;
  const prefixStr = s.slice(idx + 1);
  if (!/^\d{1,3}$/.test(prefixStr)) return null;
  if (prefixStr.length > 1 && prefixStr.startsWith('0')) return null;
  const prefix = Number(prefixStr);
  const max = bitsOf(ip.family);
  if (prefix < 0 || prefix > max) return null;
  const network = ip.value & maskOf(ip.family, prefix);
  return { family: ip.family, value: ip.value, prefix, network };
}

/** 判断两个网段是否重叠(同协议族) */
export function cidrsOverlap(a: ParsedCidr, b: ParsedCidr): boolean {
  if (a.family !== b.family) return false;
  const minPrefix = Math.min(a.prefix, b.prefix);
  const mask = maskOf(a.family, minPrefix);
  return (a.network & mask) === (b.network & mask);
}

function parseMetric(raw: string): number | null | 'invalid' {
  const s = raw.trim();
  if (!s) return null;
  if (!/^\d+$/.test(s)) return 'invalid';
  const n = Number(s);
  if (!Number.isSafeInteger(n) || n < 0 || n > 4294967295) return 'invalid';
  return n;
}

function parseMtu(raw: string): number | null | 'invalid' {
  const s = raw.trim();
  if (!s) return null;
  if (!/^\d+$/.test(s)) return 'invalid';
  const n = Number(s);
  if (n < 68 || n > 65535) return 'invalid';
  return n;
}

const IFNAME_RE = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,14}$/;
const MAC_RE = /^([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$/;
const DOMAIN_RE = /^[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?(\.[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?)*$/;
const FILENAME_RE = /^[A-Za-z0-9][A-Za-z0-9_.-]*\.ya?ml$/;

interface IfaceParsed {
  addresses: ParsedCidr[];
  badAddresses: string[];
  gateways: { family: IpFamily; value: bigint }[];
  badGateways: string[];
  dns: string[];
  badDns: string[];
  search: string[];
  badSearch: string[];
}

function parseIfaceFields(ifaceInp: NetplanIfaceInput): IfaceParsed {
  const addresses: ParsedCidr[] = [];
  const badAddresses: string[] = [];
  for (const a of splitLines(ifaceInp.addresses)) {
    const c = parseCidr(a);
    if (c) addresses.push(c);
    else badAddresses.push(a);
  }
  const gateways: { family: IpFamily; value: bigint }[] = [];
  const badGateways: string[] = [];
  for (const g of splitLines(ifaceInp.gateway)) {
    const p = parseIp(g);
    if (p && !g.includes('/')) gateways.push(p);
    else badGateways.push(g);
  }
  const dns: string[] = [];
  const badDns: string[] = [];
  for (const d of splitList(ifaceInp.dns)) {
    if (parseIp(d)) dns.push(d);
    else badDns.push(d);
  }
  const search = splitList(ifaceInp.dnsSearch);
  const badSearch = search.filter((s) => !DOMAIN_RE.test(s));
  return { addresses, badAddresses, gateways, badGateways, dns, badDns, search, badSearch };
}

/** 校验 netplan 输入, 返回中文错误列表 */
export function validateNetplan(inp: NetplanInput): string[] {
  const errors: string[] = [];
  const filename = inp.filename.trim();
  if (!filename) {
    errors.push('配置文件名不能为空');
  } else if (filename.includes('/') || filename.includes('\\') || !FILENAME_RE.test(filename)) {
    errors.push('配置文件名格式无效（仅文件名，需以 .yaml 或 .yml 结尾）');
  }
  if (inp.interfaces.length === 0) {
    errors.push('至少需要一个网卡接口');
  }
  const names = new Map<string, number>();
  const allCidrs: { ifaceIdx: number; cidr: ParsedCidr }[] = [];
  const defaultRoutes: { family: IpFamily; metric: number | null }[] = [];
  let addressCount = 0;

  for (let ifaceIdx = 0; ifaceIdx < inp.interfaces.length; ifaceIdx += 1) {
    const ifaceInp = inp.interfaces[ifaceIdx];
    const name = ifaceInp.name.trim();
    if (!name) {
      errors.push('网卡名称不能为空');
    } else if (!IFNAME_RE.test(name)) {
      errors.push('网卡名称格式无效（最多 15 个字符，仅允许字母、数字、下划线、点号、连字符与冒号）');
    } else {
      names.set(name, (names.get(name) ?? 0) + 1);
    }
    if (ifaceInp.mac.trim() && !MAC_RE.test(ifaceInp.mac.trim())) {
      errors.push('MAC 地址格式无效（如 aa:bb:cc:dd:ee:ff）');
    }
    if (parseMtu(ifaceInp.mtu) === 'invalid') {
      errors.push('MTU 必须为 68-65535 之间的整数');
    }
    const parsed = parseIfaceFields(ifaceInp);
    if (ifaceInp.addresses.trim() === '') {
      errors.push('至少需要一个静态 IP 地址');
    } else if (parsed.badAddresses.length > 0) {
      errors.push('IP/CIDR 格式无效（应为 地址/前缀，如 192.168.1.10/24）');
    }
    if (parsed.badGateways.length > 0) {
      errors.push('默认网关格式无效（应为 IPv4 或 IPv6 地址）');
    }
    if (parsed.badDns.length > 0) {
      errors.push('DNS 服务器格式无效（应为 IPv4 或 IPv6 地址）');
    }
    if (parsed.badSearch.length > 0) {
      errors.push('DNS 搜索域格式无效（应为域名，如 example.com）');
    }
    if (ifaceInp.gatewayMetric.trim() && parseMetric(ifaceInp.gatewayMetric) === 'invalid') {
      errors.push('metric 必须为 0-4294967295 之间的整数');
    }
    // 网关协议族需与网卡地址一致, 且落在同族地址的网段内
    const metricVal = parseMetric(ifaceInp.gatewayMetric);
    for (const gw of parsed.gateways) {
      const sameFamily = parsed.addresses.filter((a) => a.family === gw.family);
      if (sameFamily.length === 0) {
        errors.push('默认网关协议族需与网卡地址协议族一致');
      } else if (!sameFamily.some((a) => (gw.value & maskOf(a.family, a.prefix)) === a.network)) {
        errors.push('默认网关不在网卡地址所在网段内');
      }
      defaultRoutes.push({ family: gw.family, metric: typeof metricVal === 'number' ? metricVal : null });
    }
    // 同一网卡内地址重复
    const seen = new Set<string>();
    for (const a of parsed.addresses) {
      const key = `${a.family}:${a.value.toString()}/${a.prefix}`;
      if (seen.has(key)) errors.push('IP 地址重复');
      seen.add(key);
      allCidrs.push({ ifaceIdx, cidr: a });
      addressCount += 1;
    }
  }
  for (const [, count] of names) {
    if (count > 1) errors.push('网卡名称重复');
  }
  // 网段重叠（仅检查不同网卡之间，同网卡多 IP/VIP 属于正常用法）
  let overlap = false;
  for (let i = 0; i < allCidrs.length && !overlap; i += 1) {
    for (let j = i + 1; j < allCidrs.length; j += 1) {
      if (allCidrs[i].ifaceIdx === allCidrs[j].ifaceIdx) continue;
      if (cidrsOverlap(allCidrs[i].cidr, allCidrs[j].cidr)) {
        overlap = true;
        break;
      }
    }
  }
  if (overlap) errors.push('存在网段重叠（同一或不同网卡的 IP 子网相互重叠）');
  if (inp.interfaces.length > 0 && addressCount === 0 && errors.every((e) => !e.includes('静态 IP'))) {
    errors.push('至少需要一个静态 IP 地址');
  }

  // 附加静态路由
  const ifaceIds = new Set(inp.interfaces.map((i) => i.id));
  for (const r of inp.routes) {
    if (!r.ifaceId || !ifaceIds.has(r.ifaceId)) {
      errors.push('附加路由必须选择所在网卡');
    }
    const to = parseCidr(r.to);
    if (!to) {
      errors.push('附加路由目标网段格式无效（应为 CIDR，如 10.0.0.0/8）');
    }
    const via = parseIp(r.via);
    if (!via || r.via.includes('/')) {
      errors.push('附加路由下一跳格式无效（应为 IPv4 或 IPv6 地址）');
    }
    if (to && via && to.family !== via.family) {
      errors.push('附加路由目标网段与下一跳协议族不一致');
    }
    if (r.metric.trim() && parseMetric(r.metric) === 'invalid') {
      errors.push('metric 必须为 0-4294967295 之间的整数');
    }
    if (to && to.prefix === 0) {
      const m = parseMetric(r.metric);
      defaultRoutes.push({ family: to.family, metric: typeof m === 'number' ? m : null });
    }
  }
  // 同一协议族存在多个默认网关时, metric 必须互不相同且显式设置
  for (const family of [ 4, 6 ] as const) {
    const list = defaultRoutes.filter((r) => r.family === family);
    if (list.length > 1) {
      const metrics = list.map((r) => r.metric);
      const valid = metrics.every((m) => m !== null) && new Set(metrics).size === metrics.length;
      if (!valid) errors.push('同一协议族存在多个默认网关时，请为每个网关设置不同的 metric');
    }
  }
  // 去重保持顺序
  return Array.from(new Set(errors));
}

function yamlToken(s: string): string {
  const v = s.trim();
  return /^[:#?&*!|>'"%@`]/.test(v) || v.includes(': ') || v.includes(' #') ? `"${v}"` : v;
}

interface RouteOut {
  to: string;
  via: string;
  metric?: number;
}

function ifaceRoutes(ifaceInp: NetplanIfaceInput, allRoutes: NetplanRouteInput[]): RouteOut[] {
  const out: RouteOut[] = [];
  const parsed = parseIfaceFields(ifaceInp);
  const metricRaw = parseMetric(ifaceInp.gatewayMetric);
  const metric = typeof metricRaw === 'number' ? metricRaw : undefined;
  for (const gw of parsed.gateways) {
    out.push({
      to: gw.family === 4 ? 'default' : '"::/0"',
      via: gw.family === 4 ? formatIPv4(gw.value) : formatIPv6(gw.value),
      ...(metric !== undefined ? { metric } : {}),
    });
  }
  for (const r of allRoutes) {
    if (r.ifaceId !== ifaceInp.id) continue;
    const to = parseCidr(r.to);
    const via = parseIp(r.via);
    if (!to || !via) continue;
    const m = parseMetric(r.metric);
    out.push({
      to: yamlToken(r.to.trim()),
      via: yamlToken(r.via.trim()),
      ...(typeof m === 'number' ? { metric: m } : {}),
    });
  }
  return out;
}

function formatIPv6(value: bigint): string {
  // 将 128 位整数转成压缩后的 IPv6 文本, 用于生成默认网关字符串
  const groups: string[] = [];
  for (let i = 0; i < 8; i += 1) {
    groups.unshift(((value >> BigInt(i * 16)) & 0xffffn).toString(16));
  }
  // 找出最长连续 0 组并压缩
  let bestStart = -1;
  let bestLen = 0;
  for (let i = 0; i < 8; i += 1) {
    if (groups[i] === '0') {
      let j = i;
      while (j < 8 && groups[j] === '0') j += 1;
      if (j - i > bestLen) {
        bestStart = i;
        bestLen = j - i;
      }
    }
  }
  if (bestLen >= 2) {
    const head = groups.slice(0, bestStart).join(':');
    const tail = groups.slice(bestStart + bestLen).join(':');
    return `${head}::${tail}`;
  }
  return groups.join(':');
}

/** 生成 netplan YAML 配置文本 */
export function buildNetplanYaml(inp: NetplanInput): string {
  const filename = inp.filename.trim() || '01-netcfg.yaml';
  const lines: string[] = [];
  lines.push(`# /etc/netplan/${filename}`);
  lines.push('# 由 MagicTools 生成 - netplan 静态 IP 配置');
  lines.push('# 应用前先 ls /etc/netplan/ 检查是否与 cloud-init 等配置冲突');
  lines.push(`# 验证与应用：sudo chmod 600 /etc/netplan/${filename} && sudo netplan try`);
  lines.push('network:');
  lines.push('  version: 2');
  if (inp.renderer) lines.push(`  renderer: ${inp.renderer}`);
  lines.push('  ethernets:');
  for (const ifaceInp of inp.interfaces) {
    const name = ifaceInp.name.trim() || 'eth0';
    const parsed = parseIfaceFields(ifaceInp);
    const mtu = parseMtu(ifaceInp.mtu);
    lines.push(`    ${name}:`);
    lines.push('      dhcp4: false');
    lines.push('      dhcp6: false');
    if (ifaceInp.mac.trim()) {
      lines.push('      match:');
      lines.push(`        macaddress: "${ifaceInp.mac.trim()}"`);
    }
    if (typeof mtu === 'number') lines.push(`      mtu: ${mtu}`);
    if (ifaceInp.optional) lines.push('      optional: true');
    if (parsed.addresses.length > 0) {
      lines.push('      addresses:');
      for (const a of parsed.addresses) {
        lines.push(`        - ${a.family === 4 ? formatIPv4(a.value) : formatIPv6(a.value)}/${a.prefix}`);
      }
    }
    const routes = ifaceRoutes(ifaceInp, inp.routes);
    if (routes.length > 0) {
      lines.push('      routes:');
      for (const r of routes) {
        lines.push(`        - to: ${r.to}`);
        lines.push(`          via: ${r.via}`);
        if (r.metric !== undefined) lines.push(`          metric: ${r.metric}`);
      }
    }
    if (parsed.dns.length > 0 || parsed.search.length > 0) {
      lines.push('      nameservers:');
      if (parsed.dns.length > 0) {
        lines.push('        addresses:');
        for (const d of parsed.dns) {
          lines.push(`          - ${yamlToken(d)}`);
        }
      }
      if (parsed.search.length > 0) {
        lines.push('        search:');
        for (const s of parsed.search) {
          lines.push(`          - ${yamlToken(s)}`);
        }
      }
    }
  }
  return lines.join('\n');
}

function formatIPv4(value: bigint): string {
  return [ 24n, 16n, 8n, 0n ].map((shift) => String((value >> shift) & 255n)).join('.');
}

/** 生成应用、校验与回滚命令 */
export function buildNetplanCommands(inp: NetplanInput): string {
  const filename = inp.filename.trim() || '01-netcfg.yaml';
  const yaml = buildNetplanYaml(inp);
  let pingTarget = '223.5.5.5';
  for (const ifaceInp of inp.interfaces) {
    const parsed = parseIfaceFields(ifaceInp);
    if (parsed.dns.length > 0) {
      pingTarget = parsed.dns[0];
      break;
    }
  }
  return [
    '# 1. 查看现有配置，确认无 cloud-init 等冲突',
    'ls -l /etc/netplan/',
    '# 2. 备份当前 netplan 配置',
    'sudo cp -a /etc/netplan /etc/netplan.bak.$(date +%Y%m%d%H%M%S)',
    `# 3. 写入新配置并收紧权限（属主 root，权限 600）`,
    `sudo tee /etc/netplan/${filename} > /dev/null <<'EOF'`,
    yaml,
    'EOF',
    `sudo chown root:root /etc/netplan/${filename}`,
    `sudo chmod 600 /etc/netplan/${filename}`,
    '# 4. 检查 cloud-init 是否同时管理网络（如有冲突需禁用其网络配置）',
    'grep -R "network" /etc/cloud/cloud.cfg /etc/cloud/cloud.cfg.d/ 2>/dev/null',
    '# 5. 生成后端配置并校验 YAML 语法',
    'sudo netplan generate',
    '# 6. 试运行：60 秒内未确认会自动回滚',
    'sudo netplan try',
    '# 7. 确认无误后正式应用',
    'sudo netplan apply',
    '# 8. 验证地址、路由与 DNS',
    'ip -br addr show',
    'ip route show',
    'ip -6 route show',
    'resolvectl status 2>/dev/null || cat /etc/resolv.conf',
    `ping -c 3 ${pingTarget}`,
    '# 9. 异常时回滚：恢复备份目录后重新应用',
    '# sudo cp -a /etc/netplan.bak.<时间戳>/. /etc/netplan/ && sudo netplan apply',
  ].join('\n');
}

export interface NetplanSummary {
  interfaces: number;
  addresses: number;
  additionalRoutes: number;
  defaultRoutes: number;
}

/** 统计网卡、地址与路由数量 */
export function summarizeNetplan(inp: NetplanInput): NetplanSummary {
  let addresses = 0;
  let defaultRoutes = 0;
  for (const ifaceInp of inp.interfaces) {
    const parsed = parseIfaceFields(ifaceInp);
    addresses += parsed.addresses.length;
    defaultRoutes += parsed.gateways.length;
  }
  for (const r of inp.routes) {
    const to = parseCidr(r.to);
    if (to && to.prefix === 0) defaultRoutes += 1;
  }
  return {
    interfaces: inp.interfaces.length,
    addresses,
    additionalRoutes: inp.routes.length,
    defaultRoutes,
  };
}

/** 检查配置中的潜在风险与注意事项 */
export function checkNetplanRisks(inp: NetplanInput): NetplanRisk[] {
  const risks: NetplanRisk[] = [];
  if (!inp.renderer) {
    risks.push({ level: 'low', text: '未指定 renderer：netplan 会使用系统默认后端，建议根据系统显式指定 networkd 或 NetworkManager' });
  }
  const summary = summarizeNetplan(inp);
  if (summary.defaultRoutes > 1) {
    risks.push({ level: 'low', text: '配置了多个默认网关或默认路由：请确认业务流量走向，并为同协议族默认网关设置不同 metric' });
  }
  if (summary.defaultRoutes === 0) {
    risks.push({ level: 'low', text: '未配置默认网关：服务器可能无法访问其它网段，如仅内网互联可忽略' });
  }
  if (inp.interfaces.some((i) => splitList(i.dns).length === 0)) {
    risks.push({ level: 'low', text: '存在未配置 DNS 服务器的网卡：可能需要手动维护 /etc/resolv.conf' });
  }
  if (inp.interfaces.some((i) => i.mac.trim() !== '')) {
    risks.push({ level: 'low', text: '使用 match: macaddress 按 MAC 匹配网卡：更换网卡后配置不会自动生效，请同步更新 macaddress' });
  }
  if (inp.routes.some((r) => r.metric.trim() === '')) {
    risks.push({ level: 'low', text: '附加静态路由未设置 metric：多条同目标路由时可能产生优先级冲突' });
  }
  if (inp.filename.trim() && inp.filename.trim() !== '01-netcfg.yaml') {
    risks.push({ level: 'low', text: '配置文件名不是 01-netcfg.yaml：请确认 /etc/netplan/ 下没有其它配置冲突' });
  }
  return risks;
}

export function overallNetplanRisk(risks: NetplanRisk[]): RiskLevel {
  if (risks.some((r) => r.level === 'high')) return 'high';
  if (risks.some((r) => r.level === 'medium')) return 'medium';
  return 'low';
}

export const NETPLAN_RISK_LABEL: Record<RiskLevel, string> = { high: '高', medium: '中', low: '低' };
