// Systemd Unit 生成器: 按表单生成 .service 文件与安装命令
export type SystemdType = 'simple' | 'forking' | 'oneshot' | 'notify' | 'idle';
export type RestartPolicy = 'no' | 'on-failure' | 'always' | 'on-abnormal';
export type SystemdTemplateKey = 'node' | 'python' | 'oneshot';

export interface SystemdConfig {
  name: string;
  description: string;
  type: SystemdType;
  user: string;
  group: string;
  workdir: string;
  execStart: string;
  execStop: string;
  execReload: string;
  envFile: string;
  after: string;
  env: string;
  restart: RestartPolicy;
  restartSec: string;
  timeoutStopSec: string;
  limitNofile: string;
  wantedBy: string;
}

export const SYSTEMD_TEMPLATES: Array<{ key: SystemdTemplateKey; label: string; desc: string; patch: Partial<SystemdConfig> }> = [
  {
    key: 'node',
    label: 'Node / Java 应用',
    desc: '前台常驻进程，自动重启',
    patch: {
      name: 'myapp',
      description: 'My Application',
      type: 'simple',
      user: 'www',
      group: 'www',
      workdir: '/opt/myapp',
      execStart: '/usr/local/bin/myapp --config /etc/myapp/config.yml',
      execStop: '',
      execReload: '',
      envFile: '/etc/myapp/env',
      after: 'network.target network-online.target',
      env: '',
      restart: 'on-failure',
      restartSec: '5',
      timeoutStopSec: '30',
      limitNofile: '65536',
      wantedBy: 'multi-user.target',
    },
  },
  {
    key: 'python',
    label: 'Python 脚本服务',
    desc: 'venv 里的入口脚本',
    patch: {
      name: 'myscript',
      description: 'My Python Service',
      type: 'simple',
      user: 'app',
      group: 'app',
      workdir: '/opt/myscript',
      execStart: '/opt/myscript/.venv/bin/python -u /opt/myscript/main.py',
      execStop: '',
      execReload: '',
      envFile: '-/etc/myscript/env',
      after: 'network.target',
      env: 'PYTHONUNBUFFERED=1\nTZ=Asia/Shanghai',
      restart: 'on-failure',
      restartSec: '10',
      timeoutStopSec: '30',
      limitNofile: '32768',
      wantedBy: 'multi-user.target',
    },
  },
  {
    key: 'oneshot',
    label: '一次性任务',
    desc: '挂载、初始化、备份脚本',
    patch: {
      name: 'init-data',
      description: 'Initialize data volume',
      type: 'oneshot',
      user: 'root',
      group: 'root',
      workdir: '/usr/local/bin',
      execStart: '/usr/local/bin/init-data.sh',
      execStop: '',
      execReload: '',
      envFile: '',
      after: 'local-fs.target network.target',
      env: '',
      restart: 'no',
      restartSec: '',
      timeoutStopSec: '120',
      limitNofile: '',
      wantedBy: 'multi-user.target',
    },
  },
];

export const DEFAULT_SYSTEMD_CONFIG: SystemdConfig = {
  ...SYSTEMD_TEMPLATES[0].patch,
} as SystemdConfig;

/** 规范化服务名 (补 .service 后缀, 非法字符替换为 -) */
export function unitName(name: string): string {
  const raw = (name || 'myapp').trim().replace(/[^A-Za-z0-9@._-]/g, '-');
  return raw.endsWith('.service') ? raw : `${raw}.service`;
}

/** 去 `.service` 后缀的短名, 用于 systemctl 参数 */
export function serviceShortName(name: string): string {
  return unitName(name).replace(/\.service$/, '');
}

/** 校验表单, 返回错误列表 (zh 文案) */
export function validateSystemd(cfg: SystemdConfig): string[] {
  const errors: string[] = [];
  if (!cfg.name.trim()) errors.push('服务名不能为空');
  if (!cfg.description.trim()) errors.push('Description 不能为空');
  if (!cfg.execStart.trim()) errors.push('ExecStart 不能为空');
  else if (!cfg.execStart.trim().startsWith('/')) errors.push('ExecStart 必须使用绝对路径');
  if (cfg.type === 'oneshot' && cfg.restart !== 'no') errors.push('Type=oneshot 不建议配置 Restart (会与服务语义冲突)');
  if (cfg.type === 'forking' && !cfg.execStart.includes('daemon')) errors.push('Type=forking 要求程序自己能 fork 到后台 (老程序 daemonize)');
  if (cfg.limitNofile && !/^\d+(:\d+)?$/.test(cfg.limitNofile.trim())) errors.push('LimitNOFILE 必须是数字或 软限:硬限');
  if (cfg.restartSec && !/^\d+(s|min)?$/.test(cfg.restartSec.trim())) errors.push('RestartSec 必须是秒数或带 s / min 的时长');
  return errors;
}

/** 生成 .service unit 文件内容 */
export function buildUnitFile(cfg: SystemdConfig): string {
  const lines: string[] = [];
  lines.push('[Unit]');
  lines.push(`Description=${cfg.description.trim() || serviceShortName(cfg.name)}`);
  if (cfg.after.trim()) lines.push(`After=${cfg.after.trim()}`);
  lines.push('Wants=network-online.target');
  lines.push('');
  lines.push('[Service]');
  lines.push(`Type=${cfg.type}`);
  if (cfg.user.trim()) lines.push(`User=${cfg.user.trim()}`);
  if (cfg.group.trim()) lines.push(`Group=${cfg.group.trim()}`);
  if (cfg.workdir.trim()) lines.push(`WorkingDirectory=${cfg.workdir.trim()}`);
  if (cfg.envFile.trim()) lines.push(`EnvironmentFile=${cfg.envFile.trim()}`);
  for (const line of cfg.env.split('\n').map((s) => s.trim()).filter(Boolean)) {
    lines.push(`Environment="${line.replace(/"/g, '\\"')}"`);
  }
  lines.push(`ExecStart=${cfg.execStart.trim()}`);
  if (cfg.execStop.trim()) lines.push(`ExecStop=${cfg.execStop.trim()}`);
  if (cfg.execReload.trim()) lines.push(`ExecReload=${cfg.execReload.trim()}`);
  lines.push(`Restart=${cfg.restart}`);
  if (cfg.restartSec.trim()) lines.push(`RestartSec=${cfg.restartSec.trim()}`);
  if (cfg.timeoutStopSec.trim()) lines.push(`TimeoutStopSec=${cfg.timeoutStopSec.trim()}`);
  if (cfg.limitNofile.trim()) lines.push(`LimitNOFILE=${cfg.limitNofile.trim()}`);
  if (cfg.type === 'oneshot') lines.push('RemainAfterExit=yes');
  lines.push('StandardOutput=journal');
  lines.push('StandardError=journal');
  lines.push('');
  lines.push('[Install]');
  lines.push(`WantedBy=${cfg.wantedBy.trim() || 'multi-user.target'}`);
  return lines.join('\n') + '\n';
}

/** 生成安装 / 排障命令 (含写入 heredoc) */
export function buildInstallCommands(cfg: SystemdConfig): string {
  const unit = unitName(cfg.name);
  const short = serviceShortName(cfg.name);
  const unitFile = buildUnitFile(cfg).trimEnd();
  return [
    '# 1. 写入 unit 文件 (改完必须 daemon-reload)',
    `sudo tee /etc/systemd/system/${unit} > /dev/null <<'EOF'`,
    unitFile,
    'EOF',
    '',
    '# 2. 重载并设为开机自启 + 立即启动',
    'sudo systemctl daemon-reload',
    `sudo systemctl enable --now ${unit}`,
    '',
    '# 3. 查看状态与最近日志',
    `sudo systemctl status ${short} --no-pager`,
    `journalctl -u ${short} -n 50 --no-pager`,
    '',
    '# 4. 修改配置后重新加载',
    `sudo systemctl daemon-reload && sudo systemctl restart ${short}`,
  ].join('\n') + '\n';
}
