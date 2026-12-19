import { Alert, Button, Card, Checkbox, Input, InputNumber, Select, Space, Tabs, Typography, message } from 'antd';
import { useMemo, useState } from 'react';
import { copyTextToClipboard } from '../../lib';
import { useLocale } from '../../hook/locale-context';
import { u } from './lang';
import {
  DEFAULT_SSHD_CONFIG, FORWARD_MODES, LOG_LEVELS, PERMIT_ROOT_OPTIONS, SFTP_SUBSYSTEMS, SSHD_PRESETS,
  buildSshdConfig, buildTestCommands, validateSshd,
} from './lib';
import type { ForwardMode, PermitRootLogin, SftpSubsystem, SshdConfig, SshdLogLevel } from './lib';

const { Text } = Typography;
const { TextArea } = Input;

const SshdGen: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const [ cfg, setCfg ] = useState<SshdConfig>(DEFAULT_SSHD_CONFIG);
  const [ notice, contextHolder ] = message.useMessage();

  const patch = (p: Partial<SshdConfig>) => setCfg((c) => ({ ...c, ...p }));
  const configText = useMemo(() => buildSshdConfig(cfg), [ cfg ]);
  const commands = useMemo(() => buildTestCommands(cfg), [ cfg ]);
  const issues = useMemo(() => validateSshd(cfg), [ cfg ]);
  const errors = issues.filter((i) => i.level === 'error');
  const warnings = issues.filter((i) => i.level === 'warning');

  const copy = (text: string) => {
    copyTextToClipboard(text);
    notice.success(t('已复制'));
  };

  const bool = (label: string, key: keyof SshdConfig) => (
    <Checkbox checked={Boolean(cfg[key])} onChange={(e) => patch({ [key]: e.target.checked } as Partial<SshdConfig>)}>{t(label)}</Checkbox>
  );

  const authForm = (
    <Space direction="vertical" size={12} style={{ width: '100%' }}>
      <Space wrap size={[ 16, 12 ]}>
        <span><label>Port </label><InputNumber<number> min={1} max={65535} style={{ width: 100 }} value={cfg.port} onChange={(v) => patch({ port: Number(v ?? 22) })} /></span>
        <span><label>ListenAddress </label><Input style={{ width: 180 }} placeholder="0.0.0.0" value={cfg.listenAddress} onChange={(e) => patch({ listenAddress: e.target.value })} /></span>
        <span>
          <label>PermitRootLogin </label>
          <Select<PermitRootLogin> style={{ width: 210 }} value={cfg.permitRootLogin} onChange={(v) => patch({ permitRootLogin: v })} options={PERMIT_ROOT_OPTIONS.map((o) => ({ value: o.value, label: `${o.value} — ${t(o.desc)}` }))} />
        </span>
      </Space>
      <Space wrap size={[ 16, 8 ]}>
        {bool('公钥认证', 'pubkeyAuthentication')}
        {bool('密码认证', 'passwordAuthentication')}
        {bool('键盘交互认证', 'kbdInteractiveAuthentication')}
        {bool('允许空密码', 'permitEmptyPasswords')}
        {bool('UsePAM', 'usePAM')}
      </Space>
      <Space wrap size={[ 16, 12 ]}>
        <span><label>MaxAuthTries </label><InputNumber<number> min={1} max={10} style={{ width: 90 }} value={cfg.maxAuthTries} onChange={(v) => patch({ maxAuthTries: Number(v ?? 3) })} /></span>
        <span><label>LoginGraceTime </label><Input style={{ width: 100 }} value={cfg.loginGraceTime} onChange={(e) => patch({ loginGraceTime: e.target.value })} /></span>
        <span>
          <label>LogLevel </label>
          <Select<SshdLogLevel> style={{ width: 130 }} value={cfg.logLevel} onChange={(v) => patch({ logLevel: v })} options={LOG_LEVELS.map((v) => ({ value: v, label: v }))} />
        </span>
        <span><label>AuthorizedKeysFile </label><Input style={{ width: 220 }} value={cfg.authorizedKeysFile} onChange={(e) => patch({ authorizedKeysFile: e.target.value })} /></span>
      </Space>
    </Space>
  );

  const keepaliveForm = (
    <Space wrap size={[ 16, 12 ]}>
      <span><label>ClientAliveInterval </label><InputNumber<number> min={0} style={{ width: 110 }} value={cfg.clientAliveInterval} onChange={(v) => patch({ clientAliveInterval: Number(v ?? 0) })} /></span>
      <span><label>ClientAliveCountMax </label><InputNumber<number> min={0} style={{ width: 110 }} value={cfg.clientAliveCountMax} onChange={(v) => patch({ clientAliveCountMax: Number(v ?? 0) })} /></span>
      <span><label>MaxSessions </label><InputNumber<number> min={1} style={{ width: 110 }} value={cfg.maxSessions} onChange={(v) => patch({ maxSessions: Number(v ?? 1) })} /></span>
    </Space>
  );

  const accessForm = (
    <Space direction="vertical" size={10} style={{ width: '100%' }}>
      <Space wrap size={[ 16, 12 ]}>
        <span><label>AllowUsers </label><Input style={{ width: 260 }} placeholder="user1 user2@10.0.0.*" value={cfg.allowUsers} onChange={(e) => patch({ allowUsers: e.target.value })} /></span>
        <span><label>AllowGroups </label><Input style={{ width: 220 }} placeholder="ssh-users" value={cfg.allowGroups} onChange={(e) => patch({ allowGroups: e.target.value })} /></span>
        <span><label>DenyUsers </label><Input style={{ width: 220 }} placeholder="baduser" value={cfg.denyUsers} onChange={(e) => patch({ denyUsers: e.target.value })} /></span>
      </Space>
      <Text type="secondary" style={{ fontSize: 12 }}>{t('多个用户或组用空格分隔；AllowUsers/AllowGroups 为空表示不限制。')}</Text>
    </Space>
  );

  const forwardForm = (
    <Space direction="vertical" size={12} style={{ width: '100%' }}>
      <Space wrap size={[ 16, 8 ]}>
        {bool('X11Forwarding', 'x11Forwarding')}
        {bool('AllowAgentForwarding', 'allowAgentForwarding')}
        {bool('UseDNS', 'useDNS')}
        {bool('GSSAPIAuthentication', 'gssapiAuthentication')}
        {bool('PrintMotd', 'printMotd')}
      </Space>
      <Space wrap size={[ 16, 12 ]}>
        <span>
          <label>AllowTcpForwarding </label>
          <Select<ForwardMode> style={{ width: 120 }} value={cfg.allowTcpForwarding} onChange={(v) => patch({ allowTcpForwarding: v })} options={FORWARD_MODES.map((v) => ({ value: v, label: v }))} />
        </span>
        <span>
          <label>Subsystem sftp </label>
          <Select<SftpSubsystem> style={{ width: 280 }} value={cfg.subsystemSftp} onChange={(v) => patch({ subsystemSftp: v })} options={SFTP_SUBSYSTEMS.map((v) => ({ value: v, label: v }))} />
        </span>
        <span><label>Banner </label><Input style={{ width: 220 }} placeholder="/etc/ssh/banner.txt" value={cfg.banner} onChange={(e) => patch({ banner: e.target.value })} /></span>
      </Space>
    </Space>
  );

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      {contextHolder}
      <Alert
        type="info"
        showIcon
        message={t('sshd_config 生成器')}
        description={t('按安全基线生成 sshd_config 配置片段，并给出校验、语法检查与重载命令')}
      />

      <Card size="small" title={t('安全预设')}>
        <Space wrap>
          {SSHD_PRESETS.map((p) => (
            <Button key={p.key} onClick={() => setCfg((cur) => ({ ...cur, ...p.patch }))}>
              <div style={{ textAlign: 'left' }}>
                <div>{t(p.label)}</div>
                <div style={{ fontSize: 11, opacity: 0.7 }}>{t(p.desc)}</div>
              </div>
            </Button>
          ))}
        </Space>
      </Card>

      <Card size="small" title={t('参数配置')}>
        <Tabs
          items={[
            { key: 'auth', label: t('网络与认证'), children: authForm },
            { key: 'keepalive', label: t('会话保活'), children: keepaliveForm },
            { key: 'access', label: t('访问控制'), children: accessForm },
            { key: 'forward', label: t('转发与其他'), children: forwardForm },
          ]}
        />
      </Card>

      {errors.length > 0 && (
        <Alert
          type="error"
          showIcon
          message={t('配置存在错误')}
          description={<ul style={{ margin: 0, paddingLeft: 18 }}>{errors.map((e) => <li key={e.message}>{e.message}</li>)}</ul>}
        />
      )}
      {warnings.length > 0 && (
        <Alert
          type="warning"
          showIcon
          message={t('安全建议')}
          description={<ul style={{ margin: 0, paddingLeft: 18 }}>{warnings.map((e) => <li key={e.message}>{e.message}</li>)}</ul>}
        />
      )}

      <Card
        size="small"
        title={t('生成的配置片段')}
        extra={<Button type="primary" size="small" onClick={() => copy(configText)}>{t('复制配置')}</Button>}
      >
        <TextArea readOnly rows={24} value={configText} style={{ fontFamily: 'monospace', fontSize: 12 }} />
      </Card>

      <Card
        size="small"
        title={t('校验与重载命令')}
        extra={<Button size="small" onClick={() => copy(commands)}>{t('复制命令')}</Button>}
      >
        <TextArea readOnly rows={10} value={commands} style={{ fontFamily: 'monospace', fontSize: 12 }} />
        <Text type="secondary" style={{ display: 'block', marginTop: 8 }}>
          {t('建议把片段放到 /etc/ssh/sshd_config.d/99-custom.conf 并在主配置顶部 Include 该目录；重载前先用 sshd -t 校验。')}
        </Text>
      </Card>
    </Space>
  );
};

export default SshdGen;
