// 端口规划表生成: 端口规划条目解析、校验、冲突检测、风险提醒与 Markdown/CSV/核对命令生成

export type PortProtocol = 'tcp' | 'udp' | 'both';
export type PortExpose = 'localhost' | 'internal' | 'public';

export interface PortRow {
  id: string;
  service: string;
  protocol: PortProtocol;
  port: string;
  node: string;
  expose: PortExpose;
  note: string;
}

export type PortRowSeed = Omit<PortRow, 'id'>;

export interface PortIssue {
  level: 'error' | 'warning';
  text: string;
  vars?: Record<string, string | number>;
}

export interface ParsedPort {
  start: number;
  end: number;
}

export type ParsePortResult =
  | { ok: true; range: ParsedPort }
  | { ok: false; code: 'empty' | 'format' | 'range' | 'order' };

export interface PortSummary {
  entries: number;
  totalPorts: number;
  publicEntries: number;
  errorCount: number;
  warningCount: number;
}

export interface PortPreset {
  key: string;
  label: string;
  desc: string;
  rows: PortRowSeed[];
}

export const PROTOCOL_LABEL: Record<PortProtocol, string> = {
  tcp: 'TCP',
  udp: 'UDP',
  both: 'TCP+UDP',
};

export const EXPOSE_LABEL: Record<PortExpose, string> = {
  localhost: '仅本机',
  internal: '内网',
  public: '公网',
};

// Linux 默认临时端口范围与“过大端口范围”阈值
export const EPHEMERAL_START = 32768;
export const EPHEMERAL_END = 60999;
export const LARGE_RANGE_PORTS = 1024;
export const PUBLIC_LARGE_RANGE_PORTS = 100;

// 公网暴露时需要重点提示的高危端口
export const HIGH_RISK_PORTS: Record<number, string> = {
  21: 'FTP',
  23: 'Telnet',
  445: 'SMB',
  2375: 'Docker',
  2379: 'etcd',
  2380: 'etcd',
  3306: 'MySQL',
  3389: 'RDP',
  5432: 'PostgreSQL',
  5672: 'RabbitMQ',
  5900: 'VNC',
  6379: 'Redis',
  6443: 'Kubernetes API',
  9200: 'Elasticsearch',
  9300: 'Elasticsearch',
  10250: 'Kubelet',
  15672: 'RabbitMQ',
  27017: 'MongoDB',
};

const WEB_ROWS: PortRowSeed[] = [
  { service: 'Nginx HTTP', protocol: 'tcp', port: '80', node: '*', expose: 'public', note: '对外 Web 访问，可跳转 HTTPS' },
  { service: 'Nginx HTTPS', protocol: 'tcp', port: '443', node: '*', expose: 'public', note: '对外 HTTPS 服务' },
  { service: 'SSH', protocol: 'tcp', port: '22', node: '*', expose: 'internal', note: '运维登录，建议限制堡垒机/办公网' },
  { service: '应用服务', protocol: 'tcp', port: '8080', node: 'app-*', expose: 'internal', note: '后端应用监听，由 Nginx 反向代理' },
  { service: '健康检查', protocol: 'tcp', port: '9000', node: 'app-*', expose: 'localhost', note: '应用健康检查 / 指标端口' },
];

export const PORT_PRESETS: PortPreset[] = [
  {
    key: 'web',
    label: 'Web 应用基础',
    desc: 'Nginx 80/443 + SSH + 应用 8080',
    rows: WEB_ROWS,
  },
  {
    key: 'database',
    label: '数据库服务器',
    desc: 'MySQL / Redis / PostgreSQL + 监控端口',
    rows: [
      { service: 'MySQL', protocol: 'tcp', port: '3306', node: 'db-*', expose: 'internal', note: '业务数据库，仅允许应用网段访问' },
      { service: 'Redis', protocol: 'tcp', port: '6379', node: 'db-*', expose: 'internal', note: '缓存服务，建议设置密码并绑定内网' },
      { service: 'PostgreSQL', protocol: 'tcp', port: '5432', node: 'db-*', expose: 'internal', note: '业务数据库，按需放开给指定应用' },
      { service: '主机监控指标', protocol: 'tcp', port: '9100', node: 'db-*', expose: 'internal', note: 'node_exporter 指标采集端口' },
      { service: '数据库监控指标', protocol: 'tcp', port: '9104', node: 'db-*', expose: 'internal', note: 'mysqld_exporter 指标采集端口' },
    ],
  },
  {
    key: 'kubernetes',
    label: 'Kubernetes 节点',
    desc: 'apiserver / etcd / kubelet / NodePort',
    rows: [
      { service: 'Kubernetes API Server', protocol: 'tcp', port: '6443', node: 'cp-*', expose: 'internal', note: 'kube-apiserver，仅控制面与节点访问' },
      { service: 'etcd 客户端', protocol: 'tcp', port: '2379', node: 'cp-*', expose: 'internal', note: 'etcd 客户端与健康检查端口' },
      { service: 'etcd 对等通信', protocol: 'tcp', port: '2380', node: 'cp-*', expose: 'internal', note: 'etcd 节点间数据同步端口' },
      { service: 'Kubelet API', protocol: 'tcp', port: '10250', node: 'node-*', expose: 'internal', note: 'kubelet API，仅控制面访问' },
      { service: 'NodePort 服务', protocol: 'tcp', port: '30000-32767', node: 'node-*', expose: 'internal', note: 'Kubernetes NodePort 端口范围' },
    ],
  },
  {
    key: 'middleware',
    label: '中间件集群',
    desc: 'RabbitMQ / Kafka / ZooKeeper / Elasticsearch',
    rows: [
      { service: 'RabbitMQ AMQP', protocol: 'tcp', port: '5672', node: 'mq-*', expose: 'internal', note: 'AMQP 协议端口，供业务应用连接' },
      { service: 'RabbitMQ 管理台', protocol: 'tcp', port: '15672', node: 'mq-*', expose: 'internal', note: '管理界面，建议限制管理网段' },
      { service: 'Kafka Broker', protocol: 'tcp', port: '9092', node: 'kafka-*', expose: 'internal', note: 'Kafka 客户端接入端口' },
      { service: 'ZooKeeper 客户端', protocol: 'tcp', port: '2181', node: 'zk-*', expose: 'internal', note: 'ZooKeeper 客户端端口' },
      { service: 'Elasticsearch HTTP', protocol: 'tcp', port: '9200', node: 'es-*', expose: 'internal', note: 'REST 接口，禁止公网暴露' },
      { service: 'Elasticsearch 传输', protocol: 'tcp', port: '9300', node: 'es-*', expose: 'internal', note: '节点间传输端口' },
    ],
  },
  {
    key: 'monitor',
    label: '监控与运维',
    desc: 'Prometheus / Grafana / Loki / Exporters',
    rows: [
      { service: 'Prometheus', protocol: 'tcp', port: '9090', node: 'mon-*', expose: 'internal', note: 'Prometheus 服务与 Web 界面' },
      { service: 'Grafana', protocol: 'tcp', port: '3000', node: 'mon-*', expose: 'internal', note: 'Grafana 可视化面板' },
      { service: 'Loki HTTP', protocol: 'tcp', port: '3100', node: 'mon-*', expose: 'internal', note: 'Loki 日志写入与查询接口' },
      { service: '节点指标采集', protocol: 'tcp', port: '9100', node: 'node-*', expose: 'internal', note: 'node_exporter 主机指标' },
      { service: 'Alertmanager', protocol: 'tcp', port: '9093', node: 'mon-*', expose: 'internal', note: '告警通知与去重' },
    ],
  },
];

const withIds = (rows: PortRowSeed[], prefix: string): PortRow[] =>
  rows.map((r, i) => ({ ...r, id: `${prefix}-${i + 1}` }));

export const DEFAULT_PORT_ROWS: PortRow[] = withIds(PORT_PRESETS[0].rows, 'web');

export function rowsFromPreset(key: string): PortRow[] {
  const preset = PORT_PRESETS.find((p) => p.key === key) || PORT_PRESETS[0];
  return withIds(preset.rows, preset.key);
}

let rowSeq = 0;

/** 新建一行空白端口记录 */
export function createEmptyRow(): PortRow {
  rowSeq += 1;
  return {
    id: `custom-${rowSeq}`,
    service: '',
    protocol: 'tcp',
    port: '',
    node: '*',
    expose: 'internal',
    note: '',
  };
}

/** 解析端口/端口范围: 支持 8080 与 30000-32767 */
export function parsePortRange(input: string): ParsePortResult {
  const raw = input.trim().replace(/\s+/g, '');
  if (!raw) return { ok: false, code: 'empty' };
  const m = /^(\d+)(?:-(\d+))?$/.exec(raw);
  if (!m) return { ok: false, code: 'format' };
  const start = Number(m[1]);
  const end = m[2] === undefined ? start : Number(m[2]);
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 1 || start > 65535 || end < 1 || end > 65535) {
    return { ok: false, code: 'range' };
  }
  if (start > end) return { ok: false, code: 'order' };
  return { ok: true, range: { start, end } };
}

/** 节点归一化: 留空或 * 均视为所有节点 */
export function normalizeNode(node: string): string {
  const n = node.trim();
  return n === '' || n === '*' ? '*' : n;
}

function protocolList(p: PortProtocol): Array<'tcp' | 'udp'> {
  if (p === 'both') return [ 'tcp', 'udp' ];
  return [ p ];
}

function protocolOverlapLabel(a: PortProtocol, b: PortProtocol): string | null {
  const shared = protocolList(a).filter((p) => protocolList(b).includes(p));
  if (shared.length === 0) return null;
  if (shared.length === 2) return 'TCP+UDP';
  return shared[0] === 'tcp' ? 'TCP' : 'UDP';
}

function patternOverlap(a: string, b: string): boolean {
  if (a === b) return true;
  const toRe = (p: string) => new RegExp(`^${p.split('*').map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*')}$`);
  if (a.includes('*') && toRe(a).test(b)) return true;
  if (b.includes('*') && toRe(b).test(a)) return true;
  return false;
}

/** 判断两个节点是否可能重叠（* 与任意节点重叠） */
export function nodesConflict(a: string, b: string): boolean {
  const na = normalizeNode(a);
  const nb = normalizeNode(b);
  if (na === '*' || nb === '*') return true;
  return patternOverlap(na, nb);
}

function rangesOverlap(a: ParsedPort, b: ParsedPort): boolean {
  return a.start <= b.end && b.start <= a.end;
}

function displayService(row: PortRow): string {
  return row.service.trim() || '未命名';
}

function conflictNodeLabel(a: string, b: string): string {
  const na = normalizeNode(a);
  const nb = normalizeNode(b);
  if (na === nb) return na;
  if (na === '*') return nb;
  if (nb === '*') return na;
  return `${na} / ${nb}`;
}

/** 校验端口规划（错误级）: 必填、端口格式与范围、同节点同协议端口冲突 */
export function validatePortPlan(rows: PortRow[]): PortIssue[] {
  const issues: PortIssue[] = [];
  if (rows.length === 0) {
    issues.push({ level: 'error', text: '至少需要保留一条端口规划记录' });
    return issues;
  }
  const parsed: Array<ParsedPort | null> = [];
  rows.forEach((row, idx) => {
    const rowNo = idx + 1;
    const svc = displayService(row);
    if (!row.service.trim()) {
      issues.push({ level: 'error', text: '第 {row} 行：服务 / 组件名称不能为空', vars: { row: rowNo } });
    }
    const res = parsePortRange(row.port);
    if (!res.ok) {
      parsed.push(null);
      if (res.code === 'empty') {
        issues.push({ level: 'error', text: '第 {row} 行（{svc}）：端口不能为空', vars: { row: rowNo, svc } });
      } else if (res.code === 'format') {
        issues.push({ level: 'error', text: '第 {row} 行（{svc}）：端口格式无效，仅支持单端口（如 8080）或范围（如 30000-32767）', vars: { row: rowNo, svc } });
      } else if (res.code === 'range') {
        issues.push({ level: 'error', text: '第 {row} 行（{svc}）：端口范围必须在 1–65535 之间', vars: { row: rowNo, svc } });
      } else {
        issues.push({ level: 'error', text: '第 {row} 行（{svc}）：起始端口不能大于结束端口', vars: { row: rowNo, svc } });
      }
      return;
    }
    parsed.push(res.range);
  });

  for (let i = 0; i < rows.length; i += 1) {
    const ra = parsed[i];
    if (!ra) continue;
    for (let j = i + 1; j < rows.length; j += 1) {
      const rb = parsed[j];
      if (!rb) continue;
      const a = rows[i];
      const b = rows[j];
      const proto = protocolOverlapLabel(a.protocol, b.protocol);
      if (!proto) continue;
      if (!rangesOverlap(ra, rb)) continue;
      if (!nodesConflict(a.node, b.node)) continue;
      issues.push({
        level: 'error',
        text: '端口冲突：节点 {node} 上的 {proto} 端口 {portA} 与 {portB} 重叠（{svcA} 与 {svcB}）',
        vars: {
          node: conflictNodeLabel(a.node, b.node),
          proto,
          portA: a.port.trim(),
          portB: b.port.trim(),
          svcA: displayService(a),
          svcB: displayService(b),
        },
      });
    }
  }
  return issues;
}

function rangeCovers(range: ParsedPort, start: number, end: number): boolean {
  return range.start <= end && range.start !== 0 && range.end >= start;
}

/** 检查规划风险（警告级）: 特权端口、临时端口重叠、过大范围、公网高危端口与公网 SSH 等 */
export function checkPortWarnings(rows: PortRow[]): PortIssue[] {
  const issues: PortIssue[] = [];
  const valid = rows
    .map((row) => ({ row, res: parsePortRange(row.port) }))
    .filter((x): x is { row: PortRow; res: { ok: true; range: ParsedPort } } => x.res.ok)
    .map((x) => ({ row: x.row, range: x.res.range }));

  const privileged = valid.filter((x) => x.range.start <= 1023);
  if (privileged.length > 0) {
    const list = privileged.map((x) => `${displayService(x.row)}（${x.row.port.trim()}）`).join('、');
    issues.push({
      level: 'warning',
      text: '包含 1–1023 特权端口：{list}；非 root 或未授予 CAP_NET_BIND_SERVICE 的进程无法监听。',
      vars: { list },
    });
  }

  const ephemeral = valid.filter((x) => rangeCovers(x.range, EPHEMERAL_START, EPHEMERAL_END));
  if (ephemeral.length > 0) {
    const list = ephemeral.map((x) => `${displayService(x.row)}（${x.row.port.trim()}）`).join('、');
    issues.push({
      level: 'warning',
      text: '端口范围与 Linux 默认临时端口范围 32768–60999 重叠：{list}；服务监听端口尽量避开该区间，或调整 net.ipv4.ip_local_port_range。',
      vars: { list },
    });
  }

  for (const x of valid) {
    const count = x.range.end - x.range.start + 1;
    if (count > LARGE_RANGE_PORTS) {
      issues.push({
        level: 'warning',
        text: '{svc}（{port}）覆盖 {count} 个端口，端口范围过大，建议按实际需要缩小范围。',
        vars: { svc: displayService(x.row), port: x.row.port.trim(), count },
      });
    }
  }

  const publicRows = valid.filter((x) => x.row.expose === 'public');
  if (publicRows.length > 0) {
    const risky: string[] = [];
    for (const x of publicRows) {
      const hit: string[] = [];
      for (const [ portStr, name ] of Object.entries(HIGH_RISK_PORTS)) {
        const port = Number(portStr);
        if (x.range.start <= port && x.range.end >= port) hit.push(`${name}（${port}）`);
      }
      if (hit.length > 0) {
        risky.push(`${displayService(x.row)}（${hit.join('、')}）`);
      }
    }
    if (risky.length > 0) {
      issues.push({
        level: 'warning',
        text: '公网暴露高危端口：{list}；生产建议仅暴露必要的 80/443 等入口，数据面与管理端口收敛到内网或通过 VPN/跳板机访问。',
        vars: { list: risky.join('；') },
      });
    }

    const ssh = publicRows.filter((x) => x.range.start <= 22 && x.range.end >= 22);
    if (ssh.length > 0) {
      const list = ssh.map((x) => `${displayService(x.row)}（${x.row.port.trim()}）`).join('、');
      issues.push({
        level: 'warning',
        text: '公网暴露 SSH（22）：{list}；建议限制来源 IP 或改用堡垒机登录。',
        vars: { list },
      });
    }

    for (const x of publicRows) {
      const count = x.range.end - x.range.start + 1;
      if (count > PUBLIC_LARGE_RANGE_PORTS) {
        issues.push({
          level: 'warning',
          text: '公网暴露大范围端口：{svc}（{port}，共 {count} 个端口），建议仅放行必要端口。',
          vars: { svc: displayService(x.row), port: x.row.port.trim(), count },
        });
      }
    }
  }

  return issues;
}

/** 规划概览统计 */
export function summarizePortPlan(rows: PortRow[]): PortSummary {
  let totalPorts = 0;
  for (const row of rows) {
    const res = parsePortRange(row.port);
    if (res.ok) totalPorts += res.range.end - res.range.start + 1;
  }
  const errors = validatePortPlan(rows);
  const warnings = checkPortWarnings(rows);
  return {
    entries: rows.length,
    totalPorts,
    publicEntries: rows.filter((r) => r.expose === 'public').length,
    errorCount: errors.length,
    warningCount: warnings.length,
  };
}

function escapeMdCell(value: string): string {
  return value.replace(/\r?\n/g, ' ').replace(/\|/g, '\\|').trim();
}

/** 生成 Markdown 表格 */
export function buildMarkdownTable(rows: PortRow[]): string {
  const lines: string[] = [];
  lines.push('# 端口规划表');
  lines.push('| 服务 / 组件 | 协议 | 端口 / 范围 | 节点 / 主机 | 暴露范围 | 用途说明 |');
  lines.push('| --- | --- | --- | --- | --- | --- |');
  for (const row of rows) {
    const cells = [
      escapeMdCell(row.service),
      PROTOCOL_LABEL[row.protocol],
      escapeMdCell(row.port),
      normalizeNode(row.node),
      EXPOSE_LABEL[row.expose],
      escapeMdCell(row.note),
    ];
    lines.push(`| ${cells.join(' | ')} |`);
  }
  return lines.join('\n');
}

function escapeCsvCell(value: string): string {
  const v = value.replace(/\r?\n/g, ' ');
  return /[",]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

/** 生成 CSV（逗号与引号已转义，可直接导入 Excel） */
export function buildCsv(rows: PortRow[]): string {
  const lines: string[] = [];
  lines.push('服务 / 组件,协议,端口 / 范围,节点 / 主机,暴露范围,用途说明');
  for (const row of rows) {
    const cells = [
      row.service.trim(),
      PROTOCOL_LABEL[row.protocol],
      row.port.trim(),
      normalizeNode(row.node),
      EXPOSE_LABEL[row.expose],
      row.note.trim(),
    ];
    lines.push(cells.map(escapeCsvCell).join(','));
  }
  return lines.join('\n');
}

/** 生成端口核对命令（ss / lsof / fuser / 防火墙 / nc / nmap） */
export function buildCheckCommands(rows: PortRow[]): string {
  const lines: string[] = [];
  lines.push('# 端口核对命令（请在目标主机或可访问目标主机的环境中按最小权限执行）');
  lines.push('# 1. 查看实际监听端口（ss）');
  lines.push('ss -tulnp');

  const valid = rows
    .map((row) => ({ row, res: parsePortRange(row.port) }))
    .filter((x): x is { row: PortRow; res: { ok: true; range: ParsedPort } } => x.res.ok);

  const singlePorts = Array.from(new Set(valid.filter((x) => x.res.range.start === x.res.range.end).map((x) => String(x.res.range.start))));
  if (singlePorts.length > 0) {
    lines.push('# 仅过滤规划中涉及的端口');
    lines.push(`ss -tulnp | grep -E ':(${singlePorts.join('|')})\\b'`);
  }

  lines.push('# 2. 查看指定端口占用进程（lsof / fuser）');
  const seen = new Set<string>();
  for (const x of valid) {
    const port = x.row.port.trim();
    const protos = protocolList(x.row.protocol);
    for (const proto of protos) {
      const cmd = proto === 'tcp'
        ? `lsof -nP -iTCP:${port} -sTCP:LISTEN`
        : `lsof -nP -iUDP:${port}`;
      if (!seen.has(cmd)) {
        seen.add(cmd);
        lines.push(cmd);
      }
    }
  }
  const tcpSingles = singlePorts;
  if (tcpSingles.length > 0) {
    lines.push(`fuser -vn tcp ${tcpSingles.join(' ')}`);
  }

  lines.push('# 3. 核对防火墙与安全组放行规则');
  lines.push('firewall-cmd --list-all');
  lines.push('ufw status verbose');
  lines.push('nft list ruleset');
  lines.push('iptables -S');
  lines.push('# 云服务器需同时核对安全组 / 网络 ACL；Kubernetes 需核对 Service、NodePort、NetworkPolicy 与负载均衡监听');

  lines.push('# 4. 外部连通性验证（将 <目标主机> 替换为实际地址）');
  for (const p of singlePorts) {
    lines.push(`nc -zv <目标主机> ${p}`);
  }
  const nmapPorts = Array.from(new Set(rows.map((r) => r.port.trim()).filter(Boolean)));
  if (nmapPorts.length > 0) {
    lines.push(`nmap -Pn -p ${nmapPorts.join(',')} <目标主机>`);
  }
  return lines.join('\n');
}
