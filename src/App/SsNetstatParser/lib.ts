// ss / netstat 输出解析: 识别多种输出格式, 统计监听端口/状态/进程, 标记暴露风险并生成排查命令
export type OutputFormat = 'empty' | 'ss' | 'netstat' | 'windows' | 'unknown';
export type RiskLevel = 'high' | 'medium' | 'low';

export interface SsProcess {
  name: string;
  pid: number | null;
  fd: number | null;
}

export interface SsConnection {
  line: number;
  format: OutputFormat;
  proto: string;
  state: string;
  recvQ: number;
  sendQ: number;
  localAddress: string;
  localPort: number | null;
  localRaw: string;
  remoteAddress: string;
  remotePort: number | null;
  remoteRaw: string;
  process: string;
  pid: number | null;
  pidList: number[];
  processes: SsProcess[];
  raw: string;
}

export interface ParseResult {
  format: OutputFormat;
  connections: SsConnection[];
  totalLines: number;
  skippedLines: number;
}

export interface SsStats {
  total: number;
  listenPorts: number;
  established: number;
  uniqueProcesses: number;
  udpCount: number;
  missingProcess: number;
  stateCounts: Record<string, number>;
}

export interface SsRisk {
  level: RiskLevel;
  text: string;
  vars?: Record<string, string | number>;
}

export interface SsPreset {
  key: string;
  label: string;
  input: string;
}

export const SS_SAMPLE = [
  'Netid State      Recv-Q Send-Q Local Address:Port Peer Address:Port Process',
  'tcp   LISTEN     0      128    0.0.0.0:22         0.0.0.0:*         users:(("sshd",pid=1234,fd=3))',
  'tcp   LISTEN     0      511    0.0.0.0:80         0.0.0.0:*         users:(("nginx",pid=2045,fd=6),("nginx",pid=2046,fd=6))',
  'tcp   LISTEN     0      511    0.0.0.0:443        0.0.0.0:*         users:(("nginx",pid=2045,fd=7),("nginx",pid=2046,fd=7))',
  'tcp   LISTEN     0      128    127.0.0.1:3306     0.0.0.0:*         users:(("mysqld",pid=3100,fd=20))',
  'tcp   LISTEN     1      511    0.0.0.0:6379       0.0.0.0:*         users:(("redis-server",pid=3300,fd=6))',
  'tcp   LISTEN     0      4096   0.0.0.0:2375       0.0.0.0:*         users:(("dockerd",pid=2900,fd=8))',
  'tcp   ESTAB      0      0      10.0.0.5:22        10.0.0.9:52344    users:(("sshd",pid=4100,fd=4))',
  'tcp   ESTAB      131072 0      10.0.0.5:80        10.0.0.9:53120    users:(("nginx",pid=2045,fd=10))',
  'tcp   CLOSE-WAIT 1      0      10.0.0.5:80        10.0.0.7:51002    users:(("nginx",pid=2046,fd=11))',
  'tcp   CLOSE-WAIT 1      0      10.0.0.5:443       10.0.0.7:51003    users:(("nginx",pid=2046,fd=12))',
  'tcp   TIME-WAIT  0      0      10.0.0.5:80        10.0.0.8:49876    users:(("nginx",pid=2045,fd=13))',
  'udp   UNCONN     0      0      0.0.0.0:53         0.0.0.0:*         users:(("systemd-resolve",pid=901,fd=14))',
].join('\n');

export const NETSTAT_SAMPLE = [
  'Active Internet connections (only servers)',
  'Proto Recv-Q Send-Q Local Address           Foreign Address         State       PID/Program name',
  'tcp        0      0 0.0.0.0:22              0.0.0.0:*               LISTEN      1234/sshd',
  'tcp        0      0 127.0.0.1:3306          0.0.0.0:*               LISTEN      3100/mysqld',
  'tcp        0      0 0.0.0.0:6379            0.0.0.0:*               LISTEN      3300/redis-server',
  'tcp        0      0 0.0.0.0:80              0.0.0.0:*               LISTEN      2045/nginx',
  'tcp        0      0 10.0.0.5:22             10.0.0.9:52344          ESTABLISHED 4100/sshd',
  'tcp        0      0 10.0.0.5:80             10.0.0.7:51002          CLOSE_WAIT  2046/nginx: worker process',
  'udp        0      0 0.0.0.0:53              0.0.0.0:*                           901/systemd-resolve',
  'udp        0      0 0.0.0.0:5353            0.0.0.0:*                           700/avahi-daemon: running [web01.local]',
].join('\n');

export const WINDOWS_SAMPLE = [
  'Active Connections',
  '',
  '  Proto  Local Address          Foreign Address        State           PID',
  '  TCP    0.0.0.0:135            0.0.0.0:0              LISTENING       1024',
  '  TCP    0.0.0.0:445            0.0.0.0:0              LISTENING       4',
  '  TCP    0.0.0.0:3389           0.0.0.0:0              LISTENING       1200',
  '  TCP    10.0.0.5:139           0.0.0.0:0              LISTENING       4',
  '  TCP    10.0.0.5:22            10.0.0.9:52344         ESTABLISHED     2200',
  '  TCP    10.0.0.5:22            10.0.0.8:49780         TIME_WAIT       0',
  '  UDP    0.0.0.0:53             *:*                                    2040',
  '  UDP    0.0.0.0:123            *:*                                    880',
].join('\n');

export const DEFAULT_INPUT = SS_SAMPLE;

export const PRESETS: SsPreset[] = [
  { key: 'ss', label: 'ss 示例', input: SS_SAMPLE },
  { key: 'netstat', label: 'netstat 示例', input: NETSTAT_SAMPLE },
];

/** 敏感服务端口 -> 服务名 (仅当监听在通配地址时提示暴露风险) */
export const SENSITIVE_PORTS: Record<number, string> = {
  1433: 'SQL Server',
  1521: 'Oracle',
  2181: 'ZooKeeper',
  2375: 'Docker API',
  2376: 'Docker API (TLS)',
  2379: 'etcd',
  3306: 'MySQL',
  5432: 'PostgreSQL',
  5672: 'RabbitMQ',
  6379: 'Redis',
  6443: 'Kubernetes API',
  9042: 'Cassandra',
  9200: 'Elasticsearch',
  9300: 'Elasticsearch',
  11211: 'Memcached',
  27017: 'MongoDB',
  27018: 'MongoDB',
};

export const TIME_WAIT_WARN = 10;
export const QUEUE_BACKLOG_WARN = 65536;

const STATE_MAP: Record<string, string> = {
  LISTEN: 'LISTEN',
  LISTENING: 'LISTEN',
  ESTAB: 'ESTABLISHED',
  ESTABLISHED: 'ESTABLISHED',
  'TIME-WAIT': 'TIME-WAIT',
  TIME_WAIT: 'TIME-WAIT',
  'CLOSE-WAIT': 'CLOSE-WAIT',
  CLOSE_WAIT: 'CLOSE-WAIT',
  'FIN-WAIT-1': 'FIN-WAIT-1',
  FIN_WAIT1: 'FIN-WAIT-1',
  'FIN-WAIT-2': 'FIN-WAIT-2',
  FIN_WAIT2: 'FIN-WAIT-2',
  'SYN-SENT': 'SYN-SENT',
  SYN_SENT: 'SYN-SENT',
  'SYN-RECV': 'SYN-RECV',
  SYN_RECV: 'SYN-RECV',
  'LAST-ACK': 'LAST-ACK',
  LAST_ACK: 'LAST-ACK',
  CLOSING: 'CLOSING',
  UNCONN: 'UNCONN',
};

const PROTO_SET = new Set([ 'tcp', 'udp', 'tcp6', 'udp6', 'raw', 'raw6', 'sctp' ]);

export function normalizeState(raw: string): string {
  const key = raw.trim().toUpperCase();
  return STATE_MAP[key] ?? key;
}

export function parseAddress(raw: string): { address: string; port: number | null; raw: string } {
  const s = raw.trim();
  const idx = s.lastIndexOf(':');
  if (idx < 0) {
    return { address: s.replace(/^\[|\]$/g, ''), port: null, raw: s };
  }
  let address = s.slice(0, idx);
  const portStr = s.slice(idx + 1);
  if (address.startsWith('[') && address.endsWith(']')) address = address.slice(1, -1);
  // 去掉 ss 可能带上的网卡作用域后缀, 例如 127.0.0.1%lo
  address = address.replace(/%.*$/, '');
  const port = /^\d+$/.test(portStr) ? Number(portStr) : null;
  return { address, port, raw: s };
}

export function isWildcardAddress(addr: string): boolean {
  return addr === '0.0.0.0' || addr === '::' || addr === '*' || addr === '';
}

function parseSsProcesses(seg: string): SsProcess[] {
  const out: SsProcess[] = [];
  const re = /"([^"]+)",pid=(\d+)(?:,fd=(\d+))?/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(seg)) !== null) {
    out.push({
      name: m[1],
      pid: m[2] ? Number(m[2]) : null,
      fd: m[3] ? Number(m[3]) : null,
    });
  }
  return out;
}

function parsePidProgram(text: string): SsProcess[] {
  const t = text.trim();
  if (!t) return [];
  const m = t.match(/^(\d+|-)\/(.*)$/);
  if (!m) {
    if (/^\d+$/.test(t)) return [ { name: '', pid: Number(t), fd: null } ];
    return [];
  }
  return [ { name: m[2].trim(), pid: m[1] === '-' ? null : Number(m[1]), fd: null } ];
}

function isHeaderLine(trimmed: string): boolean {
  if (trimmed.startsWith('#')) return true;
  if (/^(Netid|Proto|Active\s|Socket\b|State\s+Recv-Q)/i.test(trimmed)) return true;
  if (/^Proto\s+Local Address/i.test(trimmed)) return true;
  return false;
}

interface LineParse {
  format: OutputFormat;
  conn: SsConnection;
}

function makeConn(
  format: OutputFormat,
  line: number,
  raw: string,
  fields: {
    proto: string; state: string; recvQ: number; sendQ: number;
    local: string; remote: string; processes: SsProcess[];
  },
): SsConnection {
  const local = parseAddress(fields.local);
  const remote = parseAddress(fields.remote);
  const pidList = fields.processes
    .map((p) => p.pid)
    .filter((p): p is number => p !== null);
  return {
    line,
    format,
    proto: fields.proto,
    state: fields.state,
    recvQ: fields.recvQ,
    sendQ: fields.sendQ,
    localAddress: local.address,
    localPort: local.port,
    localRaw: local.raw,
    remoteAddress: remote.address,
    remotePort: remote.port,
    remoteRaw: remote.raw,
    process: fields.processes[0]?.name ?? '',
    pid: fields.processes[0]?.pid ?? null,
    pidList,
    processes: fields.processes,
    raw,
  };
}

/** 解析单行, 无法识别时返回 null */
export function parseLine(raw: string, lineNo = 0): LineParse | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const tokens = trimmed.split(/\s+/);
  if (tokens.length < 4) return null;

  // Windows netstat -ano: 协议大写, 第二列即 Local Address(含冒号)
  if (/^(TCP|UDP|TCPV6|UDPV6)$/.test(tokens[0]) && tokens[1].includes(':')) {
    const proto = tokens[0].toLowerCase().startsWith('udp') ? 'udp' : 'tcp';
    const local = tokens[1];
    const remote = tokens[2];
    let state = '';
    let pidToken: string | null = null;
    if (tokens.length >= 5) {
      state = normalizeState(tokens[3]);
      pidToken = tokens[4];
    } else if (tokens.length === 4) {
      pidToken = tokens[3];
      state = proto === 'udp' ? 'UNCONN' : '';
    }
    const process = /^\d+$/.test(pidToken ?? '')
      ? { name: '', pid: Number(pidToken), fd: null }
      : null;
    const conn = makeConn('windows', lineNo, raw, {
      proto, state: state || (proto === 'udp' ? 'UNCONN' : ''), recvQ: 0, sendQ: 0,
      local, remote, processes: process ? [ process ] : [],
    });
    return { format: 'windows', conn };
  }

  const first = tokens[0].toLowerCase();
  if (PROTO_SET.has(first)) {
    // Linux netstat: 第二列是 Recv-Q 数字; ss: 第二列是 State
    if (/^\d+$/.test(tokens[1])) return parseNetstatLine(raw, lineNo);
    return parseSsLine(raw, trimmed, tokens, lineNo);
  }

  // ss 不带 Netid 的输出: 首列即 State
  if (/^[A-Z][A-Z0-9-]*$/.test(tokens[0]) && /^\d+$/.test(tokens[1])) {
    return parseSsLine(raw, trimmed, tokens, lineNo);
  }
  return null;
}

function parseSsLine(raw: string, trimmed: string, tokens: string[], lineNo: number): LineParse | null {
  let segment = '';
  let prefix = trimmed;
  const usersIdx = trimmed.indexOf('users:(');
  if (usersIdx >= 0) {
    prefix = trimmed.slice(0, usersIdx).trim();
    segment = trimmed.slice(usersIdx);
  }
  const parts = prefix.split(/\s+/);
  let proto = '';
  let offset = 0;
  if (PROTO_SET.has(parts[0].toLowerCase())) {
    proto = parts[0].toLowerCase();
    offset = 1;
  }
  if (parts.length < offset + 5) return null;
  const stateRaw = parts[offset];
  const recv = parts[offset + 1];
  const send = parts[offset + 2];
  const local = parts[offset + 3];
  const remote = parts[offset + 4];
  if (!/^\d+$/.test(recv) || !/^\d+$/.test(send)) return null;
  const state = normalizeState(stateRaw);
  if (!state) return null;
  if (!proto) proto = state === 'UNCONN' ? 'udp' : 'tcp';
  const processes = parseSsProcesses(segment);
  const conn = makeConn('ss', lineNo, raw, {
    proto, state, recvQ: Number(recv), sendQ: Number(send), local, remote, processes,
  });
  return { format: 'ss', conn };
}

const NETSTAT_STATES = new Set([
  'LISTEN', 'ESTABLISHED', 'TIME_WAIT', 'TIME-WAIT', 'CLOSE_WAIT', 'CLOSE-WAIT',
  'FIN_WAIT1', 'FIN_WAIT2', 'SYN_SENT', 'SYN_RECV', 'LAST_ACK', 'CLOSING', 'UNCONN',
]);

function parseNetstatLine(raw: string, lineNo: number): LineParse | null {
  const tokens = raw.trim().split(/\s+/);
  if (tokens.length < 6) return null;
  const proto = tokens[0].toLowerCase();
  const recv = tokens[1];
  const send = tokens[2];
  const local = tokens[3];
  const remote = tokens[4];
  if (!/^\d+$/.test(recv) || !/^\d+$/.test(send)) return null;
  let state = '';
  let tail = tokens.slice(5).join(' ');
  const maybeState = tokens[5].toUpperCase();
  if (NETSTAT_STATES.has(maybeState)) {
    state = normalizeState(maybeState);
    tail = tokens.slice(6).join(' ');
  } else if (proto.startsWith('udp')) {
    state = 'UNCONN';
  }
  const processes = parsePidProgram(tail);
  const conn = makeConn('netstat', lineNo, raw, {
    proto, state, recvQ: Number(recv), sendQ: Number(send), local, remote, processes,
  });
  return { format: 'netstat', conn };
}

/** 解析整段 ss / netstat 输出 */
export function parseOutput(text: string): ParseResult {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  const connections: SsConnection[] = [];
  let totalLines = 0;
  let skippedLines = 0;
  const counts: Record<string, number> = { ss: 0, netstat: 0, windows: 0 };
  lines.forEach((raw, i) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    totalLines++;
    if (isHeaderLine(trimmed)) return;
    const parsed = parseLine(raw, i + 1);
    if (!parsed) {
      skippedLines++;
      return;
    }
    connections.push(parsed.conn);
    counts[parsed.format] = (counts[parsed.format] ?? 0) + 1;
  });
  let format: OutputFormat = 'empty';
  if (totalLines > 0) {
    if (connections.length === 0) {
      format = 'unknown';
    } else if (counts.windows >= counts.ss && counts.windows >= counts.netstat && counts.windows > 0) {
      format = 'windows';
    } else if (counts.ss >= counts.netstat) {
      format = 'ss';
    } else {
      format = 'netstat';
    }
  }
  return { format, connections, totalLines, skippedLines };
}

/** 统计总连接数、监听端口数、已建立连接数、独立进程数与状态分布 */
export function computeStats(connections: SsConnection[]): SsStats {
  const stateCounts: Record<string, number> = {};
  const listenPorts = new Set<string>();
  const processes = new Set<string>();
  let established = 0;
  let udpCount = 0;
  let missingProcess = 0;
  for (const c of connections) {
    const state = c.state || 'UNKNOWN';
    stateCounts[state] = (stateCounts[state] ?? 0) + 1;
    if (c.state === 'LISTEN') listenPorts.add(c.localPort !== null ? String(c.localPort) : c.localRaw);
    if (c.state === 'ESTABLISHED') established++;
    if (c.proto.startsWith('udp')) udpCount++;
    if (c.pid === null) missingProcess++;
    if (c.pid !== null) processes.add(`pid:${c.pid}`);
    else if (c.process) processes.add(`name:${c.process}`);
  }
  return {
    total: connections.length,
    listenPorts: listenPorts.size,
    established,
    uniqueProcesses: processes.size,
    udpCount,
    missingProcess,
    stateCounts,
  };
}

/** 监听在通配地址且端口属于敏感服务的连接 */
export function findExposed(connections: SsConnection[]): SsConnection[] {
  return connections.filter((c) => {
    if (c.localPort === null) return false;
    if (!(c.localPort in SENSITIVE_PORTS)) return false;
    if (!isWildcardAddress(c.localAddress)) return false;
    return c.state === 'LISTEN' || c.proto.startsWith('udp');
  });
}

/** 分析常见问题与暴露风险 */
export function analyzeRisks(connections: SsConnection[], stats?: SsStats): SsRisk[] {
  const st = stats ?? computeStats(connections);
  const risks: SsRisk[] = [];

  const seenExposed = new Set<string>();
  for (const c of findExposed(connections)) {
    const key = `${c.localAddress}:${c.localPort}`;
    if (seenExposed.has(key)) continue;
    seenExposed.add(key);
    const service = SENSITIVE_PORTS[c.localPort as number];
    risks.push({
      level: 'high',
      text: '端口 {port}（{service}）监听在通配地址 {addr}，对全网暴露；建议只绑定 127.0.0.1 或通过防火墙、安全组限制来源',
      vars: { port: c.localPort as number, service, addr: c.localAddress },
    });
  }

  const listenBacklog = connections.filter((c) => c.state === 'LISTEN' && c.recvQ > 0);
  if (listenBacklog.length > 0) {
    const ports = Array.from(new Set(listenBacklog.map((c) => c.localPort).filter((p): p is number => p !== null)));
    risks.push({
      level: 'medium',
      text: '检测到 {n} 个 LISTEN 连接 Recv-Q 非空（端口 {ports}）：accept 队列有积压，请检查对应服务是否阻塞或 worker 不足',
      vars: { n: listenBacklog.length, ports: ports.join(', ') || '-' },
    });
  }

  const closeWait = connections.filter((c) => c.state === 'CLOSE-WAIT');
  if (closeWait.length > 0) {
    risks.push({
      level: 'medium',
      text: '检测到 {n} 个 CLOSE-WAIT 连接：本端未调用 close()，持续堆积会耗尽文件描述符，请定位进程并修复代码',
      vars: { n: closeWait.length },
    });
  }

  const timeWait = connections.filter((c) => c.state === 'TIME-WAIT');
  if (timeWait.length >= TIME_WAIT_WARN) {
    risks.push({
      level: 'medium',
      text: '检测到 {n} 个 TIME-WAIT 连接：短连接过多可能耗尽本地端口，建议启用长连接复用或调整 tcp_tw_reuse',
      vars: { n: timeWait.length },
    });
  }

  const backlog = connections.filter((c) =>
    c.state !== 'LISTEN' && (c.recvQ >= QUEUE_BACKLOG_WARN || c.sendQ >= QUEUE_BACKLOG_WARN));
  if (backlog.length > 0) {
    risks.push({
      level: 'medium',
      text: '检测到 {n} 个连接队列积压（Recv-Q 或 Send-Q ≥ {threshold} 字节）：应用读取慢或网络拥塞，请结合 ss -ti 排查',
      vars: { n: backlog.length, threshold: QUEUE_BACKLOG_WARN },
    });
  }

  if (st.missingProcess > 0) {
    risks.push({
      level: 'low',
      text: '有 {n} 条连接缺少进程信息：输出进程名与 PID 需要 root 或 CAP_NET_ADMIN 权限，请用 sudo ss -tulnp 或 sudo netstat -tunlp 重新采集',
      vars: { n: st.missingProcess },
    });
  }

  return risks;
}

export function overallRiskLevel(risks: SsRisk[]): RiskLevel {
  if (risks.some((r) => r.level === 'high')) return 'high';
  if (risks.some((r) => r.level === 'medium')) return 'medium';
  return 'low';
}

export const RISK_LABEL: Record<RiskLevel, string> = { high: '高', medium: '中', low: '低' };

/** 校验输入文本, 返回中文错误列表 */
export function validateInput(text: string): string[] {
  if (!text.trim()) return [ '请粘贴 ss 或 netstat 输出' ];
  const parsed = parseOutput(text);
  if (parsed.format === 'empty') return [ '请粘贴 ss 或 netstat 输出' ];
  if (parsed.connections.length === 0) {
    return [ '未识别到有效的连接记录，请确认粘贴的是 ss 或 netstat 输出' ];
  }
  return [];
}

/** 按状态与关键字过滤连接 */
export function filterConnections(
  connections: SsConnection[],
  stateFilter: string,
  query: string,
): SsConnection[] {
  const q = query.trim().toLowerCase();
  return connections.filter((c) => {
    if (stateFilter === 'UDP') {
      if (!c.proto.startsWith('udp')) return false;
    } else if (stateFilter !== 'ALL' && c.state !== stateFilter) {
      return false;
    }
    if (!q) return true;
    const hay = [
      c.localAddress, c.localPort !== null ? String(c.localPort) : '',
      c.remoteAddress, c.remotePort !== null ? String(c.remotePort) : '',
      c.process, c.pid !== null ? String(c.pid) : '', ...c.pidList.map(String),
    ].join(' ').toLowerCase();
    return hay.includes(q);
  });
}

/** 生成连接明细 TSV (表头 + 每行一条) */
export function buildTsv(connections: SsConnection[]): string {
  const header = [ '协议', '状态', '本地地址', '本地端口', '远端地址', '远端端口', 'Recv-Q', 'Send-Q', '进程', 'PID' ];
  const rows = connections.map((c) => [
    c.proto, c.state,
    c.localAddress, c.localPort !== null ? String(c.localPort) : '*',
    c.remoteAddress, c.remotePort !== null ? String(c.remotePort) : '*',
    String(c.recvQ), String(c.sendQ),
    c.process || '-', c.pidList.length > 0 ? c.pidList.join(',') : '-',
  ].join('\t'));
  return [ header.join('\t'), ...rows ].join('\n');
}

/** 针对选中连接生成排查命令 */
export function buildTroubleshootCommands(conn: SsConnection): string {
  const port = conn.localPort !== null ? String(conn.localPort) : '<端口>';
  const lines: string[] = [];
  lines.push('# 1. 按端口与状态过滤（ss）');
  if (conn.state === 'LISTEN') {
    lines.push(`ss -lntp 'sport = :${port}'`);
  } else if (conn.state && conn.state !== 'UNCONN') {
    lines.push(`ss -tanp state ${conn.state.toLowerCase()} '( sport = :${port} or dport = :${port} )'`);
  } else {
    lines.push(`ss -tanp '( sport = :${port} or dport = :${port} )'`);
  }
  if (conn.state === 'CLOSE-WAIT') {
    lines.push(`ss -tanp state close-wait '( sport = :${port} or dport = :${port} )'`);
  }
  lines.push('# 2. 查哪个进程占用端口（lsof）');
  lines.push(`lsof -i :${port} -nP`);
  if (conn.pid !== null) {
    lines.push('# 3. 定位进程与可执行文件（ps 与 /proc）');
    lines.push(`ps -fp ${conn.pid}`);
    lines.push(`ls -l /proc/${conn.pid}/exe`);
  } else {
    lines.push('# 3. 输出缺少 PID：请用 sudo 重新采集，或按进程名查找');
  }
  if (conn.process) {
    lines.push('# 4. 按进程名查找（pgrep）');
    lines.push(`pgrep -a '${conn.process}'`);
  }
  lines.push('# 5. 确认异常后再停止进程（先确认业务影响）');
  if (conn.pid !== null) {
    lines.push(`sudo kill -15 ${conn.pid}`);
  } else if (conn.process) {
    lines.push(`pkill -15 -x '${conn.process}'`);
  } else {
    lines.push('# 缺少 PID 与进程名，无法自动生成停止命令');
  }
  return lines.join('\n');
}