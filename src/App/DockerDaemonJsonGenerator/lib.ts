// Docker daemon.json 生成: 纯函数逻辑层 (输入类型、预设、校验、配置/命令生成、风险检查)
export type RiskLevel = 'high' | 'medium' | 'low';
export type StorageDriver = '' | 'overlay2' | 'btrfs' | 'zfs' | 'vfs';
export type CgroupDriver = '' | 'systemd' | 'cgroupfs';
export type LogDriver = 'json-file' | 'local' | 'journald' | 'syslog' | 'none';

export interface DockerDaemonInput {
  dataRoot: string;
  storageDriver: StorageDriver;
  cgroupDriver: CgroupDriver;
  logDriver: LogDriver;
  maxSize: string;
  maxFile: string;
  liveRestore: boolean;
  bip: string;
  fixedCidr: string;
  addressPoolBase: string;
  addressPoolSize: string;
  disableBridge: boolean;
  iptables: boolean;
  ipForward: boolean;
  ipMasq: boolean;
  userlandProxy: boolean;
  registryMirrors: string;
  insecureRegistries: string;
  dns: string;
  dnsSearch: string;
  maxConcurrentDownloads: string;
  maxConcurrentUploads: string;
  metricsAddr: string;
  noNewPrivileges: boolean;
  enableUlimits: boolean;
  ulimits: string;
  experimental: boolean;
}

export interface DockerRisk {
  level: RiskLevel;
  text: string;
  vars?: Record<string, string>;
}

export interface DockerPreset {
  key: string;
  label: string;
  desc: string;
  patch: Partial<DockerDaemonInput>;
}

export const DAEMON_JSON_PATH = '/etc/docker/daemon.json';
export const DEFAULT_DATA_ROOT = '/var/lib/docker';

/** 默认输入: 对应原站默认输出 (overlay2 + json-file 100m x 3 + live-restore) */
export const DEFAULT_DOCKER_DAEMON_INPUT: DockerDaemonInput = {
  dataRoot: '/var/lib/docker',
  storageDriver: 'overlay2',
  cgroupDriver: '',
  logDriver: 'json-file',
  maxSize: '100m',
  maxFile: '3',
  liveRestore: true,
  bip: '',
  fixedCidr: '',
  addressPoolBase: '',
  addressPoolSize: '',
  disableBridge: false,
  iptables: true,
  ipForward: true,
  ipMasq: true,
  userlandProxy: true,
  registryMirrors: '',
  insecureRegistries: '',
  dns: '',
  dnsSearch: '',
  maxConcurrentDownloads: '',
  maxConcurrentUploads: '',
  metricsAddr: '',
  noNewPrivileges: false,
  enableUlimits: false,
  ulimits: '65535:65535',
  experimental: false,
};

/** 五套场景预设 */
export const DOCKER_DAEMON_PRESETS: DockerPreset[] = [
  {
    key: 'prod',
    label: '生产推荐',
    desc: 'overlay2 + 日志轮转 + live-restore',
    patch: { ...DEFAULT_DOCKER_DAEMON_INPUT },
  },
  {
    key: 'logrotate',
    label: '日志轮转与磁盘保护',
    desc: 'json-file 100m × 5 + live-restore',
    patch: { ...DEFAULT_DOCKER_DAEMON_INPUT, logDriver: 'json-file', maxSize: '100m', maxFile: '5', liveRestore: true },
  },
  {
    key: 'k8s',
    label: 'K8s 节点',
    desc: 'systemd cgroup + userland-proxy 关闭 + 地址池规划',
    patch: {
      ...DEFAULT_DOCKER_DAEMON_INPUT,
      storageDriver: 'overlay2',
      cgroupDriver: 'systemd',
      userlandProxy: false,
      addressPoolBase: '10.20.0.0/16',
      addressPoolSize: '24',
    },
  },
  {
    key: 'mirror',
    label: '镜像加速与日志轮转',
    desc: 'registry-mirrors + DNS + 日志轮转',
    patch: {
      ...DEFAULT_DOCKER_DAEMON_INPUT,
      registryMirrors: 'https://docker.m.daocloud.io\nhttps://dockerproxy.com',
      dns: '223.5.5.5, 119.29.29.29',
      dnsSearch: 'example.internal',
    },
  },
  {
    key: 'security',
    label: '安全加固',
    desc: 'no-new-privileges + 本地日志驱动 + 指标端口',
    patch: {
      ...DEFAULT_DOCKER_DAEMON_INPUT,
      logDriver: 'local',
      maxSize: '100m',
      maxFile: '5',
      noNewPrivileges: true,
      enableUlimits: true,
      ulimits: '65535:65535',
      metricsAddr: '127.0.0.1:9323',
      experimental: true,
    },
  },
];

export const STORAGE_DRIVER_OPTIONS: { value: StorageDriver; label: string }[] = [
  { value: '', label: '不指定（默认 overlay2）' },
  { value: 'overlay2', label: 'overlay2（推荐）' },
  { value: 'btrfs', label: 'btrfs' },
  { value: 'zfs', label: 'zfs' },
  { value: 'vfs', label: 'vfs（无 CoW，性能差）' },
];

export const CGROUP_DRIVER_OPTIONS: { value: CgroupDriver; label: string }[] = [
  { value: '', label: '不指定' },
  { value: 'systemd', label: 'systemd（K8s / systemd 主机推荐）' },
  { value: 'cgroupfs', label: 'cgroupfs' },
];

export const LOG_DRIVER_OPTIONS: { value: LogDriver; label: string }[] = [
  { value: 'json-file', label: 'json-file（默认）' },
  { value: 'local', label: 'local（推荐，结构化小体积）' },
  { value: 'journald', label: 'journald（写入 systemd-journald）' },
  { value: 'syslog', label: 'syslog（转发 syslog）' },
  { value: 'none', label: 'none（丢弃日志，不建议）' },
];

// ---------- 解析与地址计算辅助 ----------

/** 按行拆分, 去掉空行与首尾空白 */
export function parseLines(text: string): string[] {
  return text.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
}

/** 按逗号或空白拆分 (DNS / 搜索域) */
export function parseTokens(text: string): string[] {
  return text.split(/[,\s]+/).map((s) => s.trim()).filter(Boolean);
}

export function isValidIPv4(ip: string): boolean {
  const m = ip.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return false;
  return m.slice(1).every((p) => Number(p) >= 0 && Number(p) <= 255 && String(Number(p)) === p);
}

function ipToInt(ip: string): number | null {
  if (!isValidIPv4(ip)) return null;
  const parts = ip.split('.').map(Number);
  return (((parts[0] << 24) >>> 0) + (parts[1] << 16) + (parts[2] << 8) + parts[3]) >>> 0;
}

export interface ParsedCidr {
  ip: string;
  prefix: number;
  start: number;
  end: number;
}

/** 解析 CIDR (如 172.17.0.1/16 或 10.20.0.0/16), 非法返回 null */
export function parseCidr(text: string): ParsedCidr | null {
  const m = text.match(/^([^/]+)\/(\d{1,2})$/);
  if (!m) return null;
  const ipInt = ipToInt(m[1]);
  const prefix = Number(m[2]);
  if (ipInt === null || prefix < 0 || prefix > 32) return null;
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  const start = (ipInt & mask) >>> 0;
  const size = prefix === 32 ? 1 : 2 ** (32 - prefix);
  return { ip: m[1], prefix, start, end: start + size - 1 };
}

/** inner 网段是否完全包含在 outer 网段内 */
export function cidrContains(outer: string, inner: string): boolean {
  const a = parseCidr(outer);
  const b = parseCidr(inner);
  if (!a || !b) return false;
  return b.start >= a.start && b.end <= a.end;
}

function rangesOverlap(a: ParsedCidr, b: ParsedCidr): boolean {
  return a.start <= b.end && b.start <= a.end;
}

export function supportsLogRotation(driver: LogDriver): boolean {
  return driver === 'json-file' || driver === 'local';
}

export function parseUlimit(raw: string): { soft: number; hard: number } | null {
  const m = raw.trim().match(/^(\d+)(?::(\d+))?$/);
  if (!m) return null;
  const soft = Number(m[1]);
  const hard = m[2] === undefined ? soft : Number(m[2]);
  if (soft > hard) return null;
  return { soft, hard };
}

// ---------- 参数校验 ----------

const MAX_SIZE_RE = /^\d+[kmg]$/i;
const METRICS_RE = /^[A-Za-z0-9.\-\[\]:]+:(\d{1,5})$/;
const INSECURE_RE = /^[A-Za-z0-9.\-\[\]:]+(\/\d{1,2})?$/;
const DOMAIN_RE = /^[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?(\.[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?)*$/;

/** 返回阻塞性校验错误 (有错误时界面不渲染生成结果) */
export function validateDockerDaemon(inp: DockerDaemonInput): string[] {
  const errors: string[] = [];
  const dataRoot = inp.dataRoot.trim();
  if (!dataRoot) errors.push('数据目录（data-root）不能为空');
  else if (!dataRoot.startsWith('/')) errors.push('数据目录（data-root）必须是绝对路径（以 / 开头）');
  else if (/\s/.test(dataRoot)) errors.push('数据目录（data-root）不能包含空白字符');

  if (supportsLogRotation(inp.logDriver)) {
    const size = inp.maxSize.trim();
    const file = inp.maxFile.trim();
    if (size && !MAX_SIZE_RE.test(size)) errors.push('日志单文件上限 max-size 格式无效，示例：100m 或 1g');
    if (file && !/^[1-9]\d*$/.test(file)) errors.push('日志保留文件数 max-file 必须为正整数');
  }

  const bip = inp.bip.trim();
  const fixed = inp.fixedCidr.trim();
  if (inp.disableBridge && (bip || fixed)) {
    errors.push('已禁用默认网桥（bridge: none），不能再配置 bip 与 fixed-cidr');
  }
  const bipParsed = bip ? parseCidr(bip) : null;
  if (bip && !bipParsed) errors.push('默认网桥网关（bip）格式无效，示例：172.17.0.1/16');
  if (fixed) {
    const fixedParsed = parseCidr(fixed);
    if (!fixedParsed) errors.push('默认网桥容器网段（fixed-cidr）格式无效，示例：172.17.0.0/16');
    else if (bipParsed && !cidrContains(bip, fixed)) errors.push('fixed-cidr 必须包含在 bip 指定的网段内');
  }

  const poolBase = inp.addressPoolBase.trim();
  const poolSize = inp.addressPoolSize.trim();
  if (poolBase) {
    const baseParsed = parseCidr(poolBase);
    if (!baseParsed) {
      errors.push('默认地址池 base 格式无效，示例：10.20.0.0/16');
    } else {
      if (!poolSize) errors.push('填写默认地址池 base 后需同时填写子网大小 size（16~32）');
      else if (!/^\d+$/.test(poolSize) || Number(poolSize) < 16 || Number(poolSize) > 32) {
        errors.push('默认地址池子网大小 size 必须为 16 到 32 之间的整数');
      } else if (Number(poolSize) < baseParsed.prefix) {
        errors.push('默认地址池 size 不能小于 base 的前缀长度');
      } else if (bipParsed && rangesOverlap(bipParsed, baseParsed)) {
        errors.push('默认地址池与默认网桥 bip 网段重叠，请更换地址池');
      }
    }
  } else if (poolSize) {
    errors.push('填写默认地址池 size 前需先填写 base 网段');
  }

  for (const m of parseLines(inp.registryMirrors)) {
    if (!/^https?:\/\/[^\s/]+/i.test(m)) errors.push('镜像加速地址必须以 http:// 或 https:// 开头');
  }
  for (const r of parseLines(inp.insecureRegistries)) {
    const ok = /^https?:\/\//i.test(r) ? false : INSECURE_RE.test(r) && (!r.includes('/') || parseCidr(r) !== null);
    if (!ok) errors.push('不安全仓库格式无效（仅填 host、IP 或 CIDR，不要带 http://）');
  }
  for (const d of parseTokens(inp.dns)) {
    if (!isValidIPv4(d)) errors.push('DNS 服务器格式无效（逗号或空格分隔的 IPv4 地址）');
  }
  for (const s of parseTokens(inp.dnsSearch)) {
    if (!DOMAIN_RE.test(s)) errors.push('DNS 搜索域格式无效（逗号或空格分隔的域名）');
  }
  if (inp.maxConcurrentDownloads.trim() && !/^[1-9]\d*$/.test(inp.maxConcurrentDownloads.trim())) {
    errors.push('最大并发下载必须为正整数');
  }
  if (inp.maxConcurrentUploads.trim() && !/^[1-9]\d*$/.test(inp.maxConcurrentUploads.trim())) {
    errors.push('最大并发上传必须为正整数');
  }
  const metrics = inp.metricsAddr.trim();
  if (metrics) {
    const m = metrics.match(METRICS_RE);
    const port = m ? Number(m[1]) : 0;
    if (!m || port < 1 || port > 65535) errors.push('metrics-addr 格式无效，示例：127.0.0.1:9323');
  }
  if (inp.enableUlimits) {
    const raw = inp.ulimits.trim();
    if (!raw) errors.push('default-ulimits 的值不能为空，格式为 Soft:Hard（如 65535:65535）');
    else if (!/^\d+(?::\d+)?$/.test(raw)) errors.push('default-ulimits 格式无效，示例：65535:65535');
    else if (parseUlimit(raw) === null) errors.push('default-ulimits 的 Soft 不能大于 Hard');
  }
  return errors;
}

// ---------- 配置生成 ----------

/** 构建 daemon.json 对象 (键顺序与原站默认输出一致) */
export function buildDaemonConfig(inp: DockerDaemonInput): Record<string, unknown> {
  const cfg: Record<string, unknown> = {};
  cfg['data-root'] = inp.dataRoot.trim();
  if (inp.storageDriver) cfg['storage-driver'] = inp.storageDriver;
  if (inp.cgroupDriver) cfg['exec-opts'] = [`native.cgroupdriver=${inp.cgroupDriver}`];
  cfg['log-driver'] = inp.logDriver;
  if (supportsLogRotation(inp.logDriver)) {
    const logOpts: Record<string, string> = {};
    if (inp.maxSize.trim()) logOpts['max-size'] = inp.maxSize.trim();
    if (inp.maxFile.trim()) logOpts['max-file'] = inp.maxFile.trim();
    if (Object.keys(logOpts).length > 0) cfg['log-opts'] = logOpts;
  }
  if (inp.liveRestore) cfg['live-restore'] = true;
  if (inp.disableBridge) cfg['bridge'] = 'none';
  if (inp.bip.trim()) cfg['bip'] = inp.bip.trim();
  if (inp.fixedCidr.trim()) cfg['fixed-cidr'] = inp.fixedCidr.trim();
  if (inp.addressPoolBase.trim()) {
    cfg['default-address-pools'] = [ { base: inp.addressPoolBase.trim(), size: Number(inp.addressPoolSize.trim() || '24') } ];
  }
  if (!inp.iptables) cfg['iptables'] = false;
  if (!inp.ipForward) cfg['ip-forward'] = false;
  if (!inp.ipMasq) cfg['ip-masq'] = false;
  if (!inp.userlandProxy) cfg['userland-proxy'] = false;
  const mirrors = parseLines(inp.registryMirrors);
  if (mirrors.length > 0) cfg['registry-mirrors'] = mirrors;
  const insecure = parseLines(inp.insecureRegistries);
  if (insecure.length > 0) cfg['insecure-registries'] = insecure;
  const dns = parseTokens(inp.dns);
  if (dns.length > 0) cfg['dns'] = dns;
  const search = parseTokens(inp.dnsSearch);
  if (search.length > 0) cfg['dns-search'] = search;
  if (inp.maxConcurrentDownloads.trim()) cfg['max-concurrent-downloads'] = Number(inp.maxConcurrentDownloads.trim());
  if (inp.maxConcurrentUploads.trim()) cfg['max-concurrent-uploads'] = Number(inp.maxConcurrentUploads.trim());
  if (inp.metricsAddr.trim()) cfg['metrics-addr'] = inp.metricsAddr.trim();
  if (inp.noNewPrivileges) cfg['no-new-privileges'] = true;
  if (inp.enableUlimits) {
    const lim = parseUlimit(inp.ulimits) ?? { soft: 65535, hard: 65535 };
    cfg['default-ulimits'] = { nofile: { Name: 'nofile', Hard: lim.hard, Soft: lim.soft } };
  }
  if (inp.experimental) cfg['experimental'] = true;
  return cfg;
}

/** 生成格式化 daemon.json 文本 */
export function buildDaemonJson(inp: DockerDaemonInput): string {
  return JSON.stringify(buildDaemonConfig(inp), null, 2);
}

// ---------- 部署与排查命令 ----------

/** 生成备份、写入、校验、迁移、重启、验证与回滚步骤 */
export function buildDaemonDeployCommands(inp: DockerDaemonInput): string {
  const root = inp.dataRoot.trim() || DEFAULT_DATA_ROOT;
  const lines: string[] = [];
  lines.push('# 1. 备份现有 daemon.json（不存在时忽略）');
  lines.push(`sudo cp ${DAEMON_JSON_PATH} ${DAEMON_JSON_PATH}.bak 2>/dev/null || true`);
  lines.push('# 2. 将上方生成的 JSON 保存为 ./daemon.json 后写入目标路径（权限 0644）');
  lines.push(`sudo mkdir -p /etc/docker && sudo install -m 0644 ./daemon.json ${DAEMON_JSON_PATH}`);
  lines.push('# 3. 校验 JSON 与 Docker 配置（Docker 20.10+ 支持 --validate）');
  lines.push(`sudo dockerd --validate --config-file ${DAEMON_JSON_PATH}`);
  if (root !== DEFAULT_DATA_ROOT) {
    lines.push(`# 4. 修改了 data-root（${root}）：先停 Docker 再同步旧数据，确认新目录磁盘空间充足`);
    lines.push('sudo systemctl stop docker docker.socket');
    lines.push(`sudo mkdir -p ${root} && sudo rsync -aP ${DEFAULT_DATA_ROOT}/ ${root}/`);
  } else {
    lines.push('# 4. data-root 未修改，无需迁移数据目录');
  }
  lines.push('# 5. 重启 Docker 使配置生效（会中断容器，建议在可中断窗口执行）');
  lines.push('sudo systemctl daemon-reload && sudo systemctl restart docker');
  lines.push('# 6. 验证配置生效');
  lines.push("docker info --format '{{.DockerRootDir}} {{.Driver}} {{.LoggingDriver}}'");
  lines.push('# 7. 回滚（启动失败时恢复备份并重启）');
  lines.push(`sudo cp ${DAEMON_JSON_PATH}.bak ${DAEMON_JSON_PATH} && sudo systemctl restart docker`);
  return lines.join('\n');
}

/** 生成配置生效、存储占用与 systemd drop-in 冲突排查命令 */
export function buildDaemonCheckCommands(inp?: DockerDaemonInput): string {
  const root = inp?.dataRoot.trim() || DEFAULT_DATA_ROOT;
  return [
    '# 查看配置是否生效（数据目录 / 存储驱动 / 日志驱动 / 镜像加速）',
    "docker info --format '{{.DockerRootDir}} {{.Driver}} {{.LoggingDriver}}'",
    "docker info --format '{{json .RegistryConfig.Mirrors}}'",
    '# 查看存储占用与最大的容器日志文件',
    `sudo du -sh ${root}`,
    `sudo find ${root}/containers -name '*-json.log' -exec du -h {} + 2>/dev/null | sort -h | tail -10`,
    '# 排查 systemd drop-in 与 daemon.json 的冲突参数',
    'grep -R "ExecStart" /etc/systemd/system/docker.service.d/ /lib/systemd/system/docker.service /etc/systemd/system/docker.service 2>/dev/null',
    '# 查看 dockerd 启动日志与报错',
    'sudo journalctl -u docker -n 100 --no-pager',
    '# 查看默认网桥与地址池占用',
    "docker network inspect bridge --format '{{json .IPAM.Config}}'",
  ].join('\n');
}

// ---------- 风险与建议 ----------

function isLoopback(addr: string): boolean {
  const host = addr.replace(/:\d+$/, '');
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host === '::1' || host.startsWith('127.');
}

export function checkDockerRisks(inp: DockerDaemonInput): DockerRisk[] {
  const risks: DockerRisk[] = [];
  const root = inp.dataRoot.trim();
  if (root && root !== DEFAULT_DATA_ROOT) {
    risks.push({ level: 'medium', text: '修改了数据目录 data-root（{path}）：Docker 不会自动迁移旧数据目录，需停止服务后同步原有镜像与容器数据，并确认新目录空间充足', vars: { path: root } });
  }
  if (inp.storageDriver === 'vfs') {
    risks.push({ level: 'medium', text: '使用 vfs 存储驱动：无写时复制（CoW），性能与磁盘占用表现差，仅建议用于测试环境' });
  }
  if (inp.cgroupDriver === 'cgroupfs') {
    risks.push({ level: 'low', text: '显式指定 cgroupfs：K8s / systemd 主机建议使用 native.cgroupdriver=systemd，与 kubelet 保持一致' });
  }
  if (inp.logDriver === 'none') {
    risks.push({ level: 'high', text: '日志驱动 none 会丢弃全部容器日志，不建议用于生产环境' });
  }
  if (!supportsLogRotation(inp.logDriver)) {
    risks.push({ level: 'low', text: '当前日志驱动 {driver} 不写入本地文件，max-size 与 max-file 不会写入配置', vars: { driver: inp.logDriver } });
  } else if (!inp.maxSize.trim() || !inp.maxFile.trim()) {
    risks.push({ level: 'medium', text: '未完整配置日志轮转（max-size 与 max-file）：容器日志可能写满磁盘，建议两者同时设置' });
  }
  if (inp.liveRestore) {
    risks.push({ level: 'low', text: '已启用 live-restore：重启 dockerd 时可保持容器运行，但与 Docker Swarm 模式不兼容，单机 / Compose 场景更适用' });
  }
  if (inp.disableBridge) {
    risks.push({ level: 'medium', text: '禁用了默认 docker0 网桥（bridge: none）：未指定自定义网络的容器将无法使用默认网桥' });
  }
  if (!inp.iptables && !inp.userlandProxy) {
    risks.push({ level: 'high', text: '同时关闭 iptables 与 userland-proxy：容器 -p 端口发布将失效，只能依赖 host 网络或外部转发' });
  } else if (!inp.iptables) {
    risks.push({ level: 'medium', text: '关闭 iptables：Docker 不再管理防火墙规则，端口发布与容器网络隔离需自行维护' });
  } else if (!inp.userlandProxy) {
    risks.push({ level: 'low', text: '关闭 userland-proxy：减少 docker-proxy 进程并提升端口转发性能，依赖 iptables 开启' });
  }
  if (!inp.ipForward) {
    risks.push({ level: 'medium', text: '关闭 ip-forward：容器访问外部网络与端口转发可能失效' });
  }
  if (!inp.ipMasq) {
    risks.push({ level: 'low', text: '关闭 ip-masq：容器访问外部地址时不做源地址转换，需自行配置 SNAT' });
  }
  if (parseLines(inp.registryMirrors).some((m) => /^http:\/\//i.test(m))) {
    risks.push({ level: 'medium', text: '镜像加速地址使用 http:// 明文：存在被中继篡改的风险，优先使用 HTTPS 地址' });
  }
  if (parseLines(inp.insecureRegistries).length > 0) {
    risks.push({ level: 'medium', text: '配置了 insecure-registries：允许 HTTP 或跳过 TLS 校验，存在中间人风险，仅用于受信内网' });
  }
  if (inp.noNewPrivileges) {
    risks.push({ level: 'low', text: '已启用 no-new-privileges：适合安全基线，但可能影响依赖 sudo/su 或 setuid 的容器镜像' });
  }
  if (inp.enableUlimits) {
    risks.push({ level: 'low', text: '已配置 default-ulimits（nofile {value}）：容器内文件描述符上限会继承该值，默认继承 dockerd 的限制', vars: { value: inp.ulimits.trim() } });
  }
  const metrics = inp.metricsAddr.trim();
  if (metrics) {
    if (isLoopback(metrics)) {
      risks.push({ level: 'low', text: '已开启 metrics-addr（{addr}）：指标通过 http://{addr}/metrics 暴露，建议用防火墙或反向代理限制访问', vars: { addr: metrics } });
    } else {
      risks.push({ level: 'medium', text: 'metrics-addr 监听了非回环地址（{addr}）：Prometheus 指标会暴露到外部网络，建议绑定 127.0.0.1 并限制访问', vars: { addr: metrics } });
    }
  }
  if (inp.experimental) {
    risks.push({ level: 'low', text: '已写入 experimental: true：部分 Docker 版本开启 metrics-addr 等特性需要 experimental' });
  }
  return risks;
}

export function overallDockerRisk(risks: DockerRisk[]): RiskLevel {
  if (risks.some((x) => x.level === 'high')) return 'high';
  if (risks.some((x) => x.level === 'medium')) return 'medium';
  return 'low';
}

export const DOCKER_RISK_LABEL: Record<RiskLevel, string> = { high: '高', medium: '中', low: '低' };

