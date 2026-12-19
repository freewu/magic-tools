import { Alert, Button, Card, Input, Select, Space, Tabs, Typography, message } from 'antd';
import { useMemo, useState } from 'react';
import { copyTextToClipboard } from '../../lib';
import { useLocale } from '../../hook/locale-context';
import { u } from './lang';
import {
  DEFAULT_SYSTEMD_CONFIG, SYSTEMD_TEMPLATES, buildInstallCommands, buildUnitFile,
  validateSystemd,
} from './lib';
import type { RestartPolicy, SystemdConfig, SystemdType } from './lib';

const { Text } = Typography;
const { TextArea } = Input;

const TYPE_OPTIONS: Array<{ value: SystemdType; label: string }> = [
  { value: 'simple', label: 'simple — 前台进程，最常用（默认）' },
  { value: 'forking', label: 'forking — 程序自行 daemonize' },
  { value: 'oneshot', label: 'oneshot — 一次性任务' },
  { value: 'notify', label: 'notify — 通过 sd_notify 通知就绪' },
  { value: 'idle', label: 'idle — 等待其它任务空闲后启动' },
];

const RESTART_OPTIONS: RestartPolicy[] = [ 'no', 'on-failure', 'always', 'on-abnormal' ];
const WANTED_BY_OPTIONS = [ 'multi-user.target', 'graphical.target', 'basic.target' ];

const SystemdGen: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const [ cfg, setCfg ] = useState<SystemdConfig>(DEFAULT_SYSTEMD_CONFIG);
  const [ notice, contextHolder ] = message.useMessage();

  const patch = (p: Partial<SystemdConfig>) => setCfg((c) => ({ ...c, ...p }));
  const unitText = useMemo(() => buildUnitFile(cfg), [ cfg ]);
  const installText = useMemo(() => buildInstallCommands(cfg), [ cfg ]);
  const errors = useMemo(() => validateSystemd(cfg), [ cfg ]);

  const copy = (text: string) => {
    copyTextToClipboard(text);
    notice.success(t('已复制'));
  };

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      {contextHolder}
      <Alert
        type="info"
        showIcon
        message={t('Systemd Unit 生成器')}
        description={t('按表单生成 .service 文件与安装命令，含依赖、重启策略、环境变量与资源限制。')}
      />

      <Card size="small" title={t('常用模板')}>
        <Space wrap>
          {SYSTEMD_TEMPLATES.map((tpl) => (
            <Button key={tpl.key} onClick={() => setCfg({ ...DEFAULT_SYSTEMD_CONFIG, ...tpl.patch })} title={t(tpl.desc)}>
              {t(tpl.label)}
            </Button>
          ))}
        </Space>
      </Card>

      <Card size="small" title={t('基础信息')}>
        <Space wrap size={[ 16, 12 ]}>
          <span><label>{t('服务名')} </label><Input style={{ width: 190 }} value={cfg.name} onChange={(e) => patch({ name: e.target.value })} /></span>
          <span><label>Description </label><Input style={{ width: 260 }} value={cfg.description} onChange={(e) => patch({ description: e.target.value })} /></span>
          <span>
            <label>Type </label>
            <Select<SystemdType> style={{ width: 220 }} value={cfg.type} onChange={(v) => patch({ type: v })} options={TYPE_OPTIONS.map((o) => ({ value: o.value, label: t(o.label) }))} />
          </span>
          <span><label>User </label><Input style={{ width: 130 }} value={cfg.user} onChange={(e) => patch({ user: e.target.value })} /></span>
          <span><label>Group </label><Input style={{ width: 130 }} value={cfg.group} onChange={(e) => patch({ group: e.target.value })} /></span>
          <span><label>WorkingDirectory </label><Input style={{ width: 220 }} value={cfg.workdir} onChange={(e) => patch({ workdir: e.target.value })} /></span>
          <span style={{ width: '100%' }}><label>ExecStart（必填，绝对路径）</label><Input style={{ width: '100%', fontFamily: 'monospace' }} value={cfg.execStart} onChange={(e) => patch({ execStart: e.target.value })} /></span>
          <span><label>ExecStop（可选）</label><Input style={{ width: 260, fontFamily: 'monospace' }} value={cfg.execStop} onChange={(e) => patch({ execStop: e.target.value })} /></span>
          <span><label>ExecReload（可选）</label><Input style={{ width: 260, fontFamily: 'monospace' }} value={cfg.execReload} onChange={(e) => patch({ execReload: e.target.value })} /></span>
        </Space>
      </Card>

      <Card size="small" title={t('环境与策略')}>
        <Space wrap size={[ 16, 12 ]}>
          <span><label>EnvironmentFile（可用 - 前缀忽略缺失）</label><Input style={{ width: 300, fontFamily: 'monospace' }} value={cfg.envFile} onChange={(e) => patch({ envFile: e.target.value })} /></span>
          <span><label>After（多个用空格分隔）</label><Input style={{ width: 300 }} value={cfg.after} onChange={(e) => patch({ after: e.target.value })} /></span>
          <span>
            <label>Restart </label>
            <Select<RestartPolicy> style={{ width: 160 }} value={cfg.restart} onChange={(v) => patch({ restart: v })} options={RESTART_OPTIONS.map((o) => ({ value: o, label: o }))} />
          </span>
          <span><label>RestartSec </label><Input style={{ width: 110 }} value={cfg.restartSec} onChange={(e) => patch({ restartSec: e.target.value })} /></span>
          <span><label>TimeoutStopSec </label><Input style={{ width: 110 }} value={cfg.timeoutStopSec} onChange={(e) => patch({ timeoutStopSec: e.target.value })} /></span>
          <span><label>LimitNOFILE </label><Input style={{ width: 120 }} value={cfg.limitNofile} onChange={(e) => patch({ limitNofile: e.target.value })} /></span>
          <span>
            <label>WantedBy </label>
            <Select<string> style={{ width: 200 }} value={cfg.wantedBy} onChange={(v) => patch({ wantedBy: v })} options={WANTED_BY_OPTIONS.map((o) => ({ value: o, label: o }))} />
          </span>
          <span style={{ width: '100%' }}>
            <label>{t('Environment（每行一条 KEY=VALUE）')}</label>
            <TextArea rows={3} style={{ fontFamily: 'monospace' }} value={cfg.env} onChange={(e) => patch({ env: e.target.value })} />
          </span>
        </Space>
      </Card>

      {errors.length > 0 && (
        <Alert
          type="error"
          showIcon
          message={t('校验错误')}
          description={<ul style={{ margin: 0, paddingLeft: 18 }}>{errors.map((e) => <li key={e}>{t(e)}</li>)}</ul>}
        />
      )}

      <Card size="small">
        <Tabs
          items={[
            {
              key: 'unit',
              label: t('unit 文件'),
              children: (
                <>
                  <Space style={{ marginBottom: 8 }}>
                    <Button type="primary" size="small" onClick={() => copy(unitText)}>{t('复制')}</Button>
                    <Text type="secondary">{cfg.name}</Text>
                  </Space>
                  <TextArea readOnly rows={18} value={unitText} style={{ fontFamily: 'monospace', fontSize: 13 }} />
                </>
              ),
            },
            {
              key: 'install',
              label: t('安装命令'),
              children: (
                <>
                  <Space style={{ marginBottom: 8 }}>
                    <Button type="primary" size="small" onClick={() => copy(installText)}>{t('复制')}</Button>
                  </Space>
                  <TextArea readOnly rows={18} value={installText} style={{ fontFamily: 'monospace', fontSize: 13 }} />
                </>
              ),
            },
          ]}
        />
      </Card>

      <Card size="small" title={t('使用说明')}>
        <Space direction="vertical" size={6}>
          {[
            'unit 文件放在 /etc/systemd/system/（自行编写）或 /usr/lib/systemd/system/（软件包提供），改完必须 systemctl daemon-reload。',
            'ExecStart 必须是绝对路径，且不经过 shell：管道、重定向、&& 请写进脚本或用 bash -c "..." 包一层。',
            '程序本身要能前台运行：如果是自己 daemonize 的老程序，用 Type=forking 并配置 PIDFile，不要再用 nohup/screen 包一层。',
            'EnvironmentFile 前加 - 表示文件不存在时不报错，适合可选配置；变量值含空格时用引号。',
            'oneshot 配 RemainAfterExit=yes 才会显示为 active；配 Restart=always 会与服务语义冲突。',
            '服务起不来先看 systemctl status 与 journalctl -u 服务名 -n 50，多数问题来自路径、权限（User 无权读配置）或端口占用。',
          ].map((line) => <Text key={line} type="secondary" style={{ fontSize: 13 }}>· {t(line)}</Text>)}
        </Space>
      </Card>
    </Space>
  );
};

export default SystemdGen;
