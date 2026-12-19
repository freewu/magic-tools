// Sysctl 参数生成器: 内置常用内核参数与场景预设, 生成 sysctl.d 配置与 sysctl -w 命令
export type SysctlGroup = 'net' | 'mem' | 'fs' | 'kernel' | 'security';

export interface SysctlParam {
  key: string;
  group: SysctlGroup;
  desc: string;
  value: string;
}

export interface SysctlPreset {
  key: string;
  label: string;
  desc: string;
  params: Record<string, string>;
}

export const GROUP_LABELS: Record<SysctlGroup, string> = {
  net: '网络',
  mem: '内存',
  fs: '文件系统',
  kernel: '内核',
  security: '安全',
};

export const GROUP_ORDER: SysctlGroup[] = [ 'net', 'mem', 'fs', 'kernel', 'security' ];

export const SYSCTL_PARAMS: SysctlParam[] = [
  // 网络
  { key: 'net.core.somaxconn', group: 'net', value: '4096', desc: '已完成三次握手的连接等待队列上限，高并发服务需调大' },
  { key: 'net.core.netdev_max_backlog', group: 'net', value: '16384', desc: '网卡收包队列长度，万兆网卡与高 PPS 场景需调大' },
  { key: 'net.ipv4.tcp_max_syn_backlog', group: 'net', value: '8192', desc: 'SYN 半连接队列上限，抗 SYN Flood 与高并发建连' },
  { key: 'net.ipv4.ip_local_port_range', group: 'net', value: '1024 65000', desc: '客户端可用临时端口范围，作为反向代理或大量外连时扩大' },
  { key: 'net.ipv4.tcp_tw_reuse', group: 'net', value: '1', desc: '允许复用 TIME_WAIT 连接，缓解主动关闭方端口耗尽' },
  { key: 'net.ipv4.tcp_fin_timeout', group: 'net', value: '30', desc: 'FIN_WAIT2 状态的超时秒数，默认 60' },
  { key: 'net.ipv4.tcp_keepalive_time', group: 'net', value: '600', desc: '连接空闲多久后开始探活，默认 7200 秒' },
  { key: 'net.ipv4.tcp_congestion_control', group: 'net', value: 'bbr', desc: '拥塞控制算法，bbr 在高延迟丢包链路更稳（需模块支持）' },
  { key: 'net.core.rmem_max', group: 'net', value: '16777216', desc: '单个 socket 接收缓冲区上限，大带宽长肥管道需要' },
  { key: 'net.core.wmem_max', group: 'net', value: '16777216', desc: '单个 socket 发送缓冲区上限' },
  { key: 'net.ipv4.tcp_rmem', group: 'net', value: '4096 87380 16777216', desc: 'TCP 接收缓冲区 最小/默认/最大 三档取值' },
  { key: 'net.ipv4.tcp_wmem', group: 'net', value: '4096 65536 16777216', desc: 'TCP 发送缓冲区 最小/默认/最大 三档取值' },
  { key: 'net.ipv4.ip_forward', group: 'net', value: '1', desc: '开启 IPv4 转发，做路由、NAT 网关、K8s 节点必须打开' },
  { key: 'net.bridge.bridge-nf-call-iptables', group: 'net', value: '1', desc: '网桥流量交给 iptables 处理，K8s 与 Docker 网络必需（依赖 br_netfilter）' },
  // 内存
  { key: 'vm.swappiness', group: 'mem', value: '10', desc: '交换分区使用倾向，数据库类服务建议 1，0 会禁用匿名页换出' },
  { key: 'vm.overcommit_memory', group: 'mem', value: '1', desc: '内存分配策略，1 表示总是允许 overcommit（Redis 等场景常用）' },
  { key: 'vm.max_map_count', group: 'mem', value: '262144', desc: '单进程最大内存映射区域数，Elasticsearch、K8s 必需' },
  { key: 'vm.dirty_ratio', group: 'mem', value: '20', desc: '脏页占内存上限比例，超过后写操作同步阻塞' },
  { key: 'vm.dirty_background_ratio', group: 'mem', value: '10', desc: '脏页占内存比例达到后触发后台回写' },
  // 文件系统
  { key: 'fs.file-max', group: 'fs', value: '1048576', desc: '系统全局文件句柄上限' },
  { key: 'fs.inotify.max_user_watches', group: 'fs', value: '524288', desc: '单用户 inotify 监听数量上限，前端构建与日志采集常需调大' },
  { key: 'fs.inotify.max_user_instances', group: 'fs', value: '1024', desc: '单用户 inotify 实例数上限' },
  // 内核
  { key: 'kernel.pid_max', group: 'kernel', value: '4194304', desc: '系统最大进程号，容器密集场景避免 PID 回绕' },
  { key: 'kernel.panic', group: 'kernel', value: '10', desc: '内核 panic 后多少秒自动重启，0 表示不重启' },
  { key: 'kernel.panic_on_oops', group: 'kernel', value: '1', desc: '发生 oops 时立即 panic，便于故障快速暴露' },
  // 安全
  { key: 'net.ipv4.conf.all.rp_filter', group: 'security', value: '1', desc: '开启反向路径过滤，防止 IP 欺骗' },
  { key: 'net.ipv4.conf.all.accept_redirects', group: 'security', value: '0', desc: '拒绝接收 ICMP 重定向，防止路由被篡改' },
  { key: 'net.ipv4.conf.all.send_redirects', group: 'security', value: '0', desc: '禁止发送 ICMP 重定向' },
  { key: 'net.ipv4.conf.default.accept_source_route', group: 'security', value: '0', desc: '拒绝源路由数据包' },
  { key: 'net.ipv4.icmp_echo_ignore_broadcasts', group: 'security', value: '1', desc: '忽略广播 ICMP 请求，防 Smurf 放大' },
  { key: 'net.ipv4.tcp_syncookies', group: 'security', value: '1', desc: '开启 SYN Cookie，缓解 SYN Flood' },
  { key: 'kernel.dmesg_restrict', group: 'security', value: '1', desc: '仅 root 可读取内核日志' },
  { key: 'kernel.kptr_restrict', group: 'security', value: '2', desc: '隐藏内核指针地址，降低内核漏洞利用面' },
];

export const SYSCTL_PRESETS: SysctlPreset[] = [
  {
    key: 'basic',
    label: '基础通用',
    desc: '所有服务器都建议复核的一组参数',
    params: {
      'fs.file-max': '1048576',
      'net.core.somaxconn': '4096',
      'net.ipv4.tcp_tw_reuse': '1',
      'vm.swappiness': '10',
      'vm.dirty_ratio': '20',
      'vm.dirty_background_ratio': '10',
      'kernel.pid_max': '4194304',
      'kernel.panic': '10',
    },
  },
  {
    key: 'web',
    label: '高并发 Web',
    desc: 'Nginx / 网关，抗大量短连接',
    params: {
      'net.core.somaxconn': '8192',
      'net.core.netdev_max_backlog': '16384',
      'net.ipv4.tcp_max_syn_backlog': '8192',
      'net.ipv4.ip_local_port_range': '1024 65000',
      'net.ipv4.tcp_tw_reuse': '1',
      'net.ipv4.tcp_fin_timeout': '30',
      'net.ipv4.tcp_keepalive_time': '600',
      'net.core.rmem_max': '16777216',
      'net.core.wmem_max': '16777216',
      'net.ipv4.tcp_rmem': '4096 87380 16777216',
      'net.ipv4.tcp_wmem': '4096 65536 16777216',
      'fs.file-max': '1048576',
    },
  },
  {
    key: 'db',
    label: '数据库服务器',
    desc: 'MySQL / PostgreSQL / Redis',
    params: {
      'vm.swappiness': '1',
      'vm.overcommit_memory': '1',
      'vm.max_map_count': '262144',
      'vm.dirty_ratio': '20',
      'vm.dirty_background_ratio': '10',
      'net.core.somaxconn': '8192',
      'net.ipv4.tcp_tw_reuse': '1',
      'fs.file-max': '1048576',
    },
  },
  {
    key: 'k8s',
    label: 'K8s 节点',
    desc: '需要转发与 br_netfilter',
    params: {
      'net.ipv4.ip_forward': '1',
      'net.bridge.bridge-nf-call-iptables': '1',
      'vm.max_map_count': '262144',
      'net.core.somaxconn': '4096',
      'vm.swappiness': '10',
      'net.core.netdev_max_backlog': '16384',
    },
  },
  {
    key: 'security',
    label: '安全加固',
    desc: '关闭重定向、开启反向路径过滤',
    params: {
      'net.ipv4.conf.all.rp_filter': '1',
      'net.ipv4.conf.all.accept_redirects': '0',
      'net.ipv4.conf.all.send_redirects': '0',
      'net.ipv4.conf.default.accept_source_route': '0',
      'net.ipv4.icmp_echo_ignore_broadcasts': '1',
      'net.ipv4.tcp_syncookies': '1',
      'kernel.dmesg_restrict': '1',
    },
  },
];

export const PARAM_MAP: Record<string, SysctlParam> = Object.fromEntries(
  SYSCTL_PARAMS.map((p) => [ p.key, p ]),
);

/** 追加预设建议值 (不取消已有选择) */
export function applyPreset(selected: Record<string, string>, preset: SysctlPreset): Record<string, string> {
  return { ...selected, ...preset.params };
}

/** 校验参数值, 返回错误文案或 null */
export function validateSysctlValue(key: string, value: string): string | null {
  const v = value.trim();
  if (!v) return `${key} 的值不能为空`;
  if (/[\r\n]/.test(value)) return `${key} 的值不能包含换行`;
  if (key === 'net.ipv4.ip_local_port_range') {
    const parts = v.split(/\s+/);
    if (parts.length !== 2 || !parts.every((x) => /^\d+$/.test(x))) return '端口范围格式应为 "start end"';
    const [ a, b ] = parts.map(Number);
    if (a < 1 || b > 65535 || a >= b) return '端口范围需满足 1 <= start < end <= 65535';
  }
  return null;
}

/** 生成 sysctl.d 配置文件内容 */
export function buildSysctlConfig(selected: Record<string, string>): string {
  const keys = Object.keys(selected).filter((k) => PARAM_MAP[k]);
  const lines = [ '# /etc/sysctl.d/99-tuning.conf', '# 生效: sysctl --system' ];
  if (keys.length === 0) {
    lines.push('# 尚未选择任何参数');
    return lines.join('\n');
  }
  for (const group of GROUP_ORDER) {
    const groupKeys = keys.filter((k) => PARAM_MAP[k].group === group).sort();
    if (groupKeys.length === 0) continue;
    lines.push('');
    lines.push(`# ${GROUP_LABELS[group]}`);
    for (const k of groupKeys) lines.push(`${k} = ${selected[k].trim()}`);
  }
  return lines.join('\n');
}

/** 生成 sysctl -w 命令 */
export function buildSysctlCommand(selected: Record<string, string>): string {
  const keys = Object.keys(selected).filter((k) => PARAM_MAP[k]).sort();
  if (keys.length === 0) return 'sysctl -w';
  const args = keys.map((k) => `${k}=${JSON.stringify(selected[k].trim())}`).join(' ');
  return `sysctl -w ${args}`;
}

/** 收集全部校验错误 */
export function validateSelection(selected: Record<string, string>): string[] {
  const errors: string[] = [];
  for (const k of Object.keys(selected).filter((x) => PARAM_MAP[x]).sort()) {
    const err = validateSysctlValue(k, selected[k]);
    if (err) errors.push(err);
  }
  return errors;
}
