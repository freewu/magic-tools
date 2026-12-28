import { Alert, Button, Card, Checkbox, Input, Radio, Select, Space, Table, Tag, Typography, message } from 'antd';
import { useMemo, useState } from 'react';
import { copyTextToClipboard } from '../../lib';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import {
  DEFAULT_SUDOERS_INPUT, SUDOERS_PRESETS, SUDO_RISK_LABEL, buildSudoers,
  buildSudoersCommands, checkSudoRisks, overallSudoRisk, parseCommands, parseHosts,
  validateSudoers,
} from './lib';
import type { RiskLevel, SudoTargetType, SudoCommandMode, SudoersInput } from './lib';

const { Text } = Typography;

const RISK_COLOR: Record<RiskLevel, string> = { high: 'red', medium: 'orange', low: 'green' };

const SudoersGenerator: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ inp, setInp ] = useState<SudoersInput>(DEFAULT_SUDOERS_INPUT);
  const [ notice, contextHolder ] = message.useMessage();

  const patch = (p: Partial<SudoersInput>) => setInp((c) => ({ ...c, ...p }));
  const errors = useMemo(() => validateSudoers(inp), [ inp ]);
  const config = useMemo(() => buildSudoers(inp), [ inp ]);
  const deploy = useMemo(() => buildSudoersCommands(inp), [ inp ]);
  const risks = useMemo(() => checkSudoRisks(inp), [ inp ]);
  const level = overallSudoRisk(risks);
  const hosts = useMemo(() => parseHosts(inp.hosts), [ inp.hosts ]);
  const cmds = useMemo(() => parseCommands(inp.commands).commands, [ inp.commands ]);

  const copy = (text: string) => {
    copyTextToClipboard(text);
    notice.success(t('已复制'));
  };

  const referenceRows = [
    { key: 'svc', scene: '服务启停', example: '/bin/systemctl restart nginx', note: '尽量写到具体服务名，避免通配多个 unit；不要授权 systemctl edit' },
    { key: 'log', scene: '日志查看', example: '/usr/bin/journalctl -u nginx -n 200 --no-pager', note: '必须加 --no-pager，避免分页器交互逃逸；tail 只授权具体日志文件' },
    { key: 'script', scene: '自定义脚本', example: '/usr/local/bin/check_disk.sh', note: '脚本及所在目录必须仅 root 可写，脚本内不能根据外部参数执行任意命令' },
    { key: 'group', scene: '用户组授权', example: '%ops ALL=(root) ...', note: '% 开头表示用户组，组内成员越多攻击面越大，建议配合主机与命令白名单' },
    { key: 'deny', scene: '禁止授权', example: 'ALL、vi/vim、bash、python、find、less、tar、git、docker', note: '这些命令可执行子进程或修改系统文件，白名单授权基本等价于 root 权限' },
    { key: 'nopasswd', scene: '免密 NOPASSWD', example: '(root) NOPASSWD: APP_OPS_CMDS', note: '仅用于自动化或明确需要免密的命令集，最小化授权范围并开启审计' },
  ];

  const hostCountText = hosts.isAll
    ? t('所有主机')
    : tt('{n} 台主机', { n: hosts.lines.length });
  const scopeText = inp.mode === 'all'
    ? t('全部命令（ALL）')
    : tt('{n} 条白名单命令', { n: cmds.length });

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      {contextHolder}
      <Alert
        type="info"
        showIcon
        message={t('sudoers 配置生成器')}
        description={t('按用户/组、主机与命令白名单生成 /etc/sudoers.d 配置片段，自动做风险检查并给出校验部署步骤')}
      />

      <Card size="small" title={t('场景预设')}>
        <Space wrap size={[ 8, 8 ]}>
          {SUDOERS_PRESETS.map((p) => (
            <Button key={p.key} title={t(p.desc)} onClick={() => setInp({ ...DEFAULT_SUDOERS_INPUT, ...p.patch })}>
              {t(p.label)}
            </Button>
          ))}
        </Space>
      </Card>

      <Card size="small" title={t('授权对象与主机')}>
        <Space wrap size={[ 16, 12 ]}>
          <span>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('目标类型')}</Text>
            <Select
              value={inp.targetType}
              style={{ width: 200 }}
              onChange={(v: SudoTargetType) => patch({ targetType: v })}
              options={[
                { value: 'user', label: t('用户') },
                { value: 'group', label: t('用户组（%group）') },
              ]}
            />
          </span>
          <span>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{inp.targetType === 'group' ? t('用户组名称') : t('用户名')}</Text>
            <Input value={inp.target} style={{ width: 180 }} placeholder={inp.targetType === 'group' ? 'ops' : 'deploy'} onChange={(e) => patch({ target: e.target.value })} />
          </span>
          <span>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('Runas 执行身份（默认 root）')}</Text>
            <Input value={inp.runas} style={{ width: 160 }} onChange={(e) => patch({ runas: e.target.value })} />
          </span>
          <span>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('策略名称（文件名与别名）')}</Text>
            <Input value={inp.policyName} style={{ width: 180 }} onChange={(e) => patch({ policyName: e.target.value })} />
          </span>
        </Space>
        <Space wrap size={[ 16, 12 ]} style={{ marginTop: 12, width: '100%' }}>
          <span style={{ flex: 1, minWidth: 320 }}>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('生效主机（留空或 ALL 表示所有主机，多个用逗号分隔）')}</Text>
            <Input value={inp.hosts} style={{ width: 420, maxWidth: '100%' }} placeholder="web01, web02" onChange={(e) => patch({ hosts: e.target.value })} />
          </span>
          <span style={{ flex: 1, minWidth: 320 }}>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('用途备注（可选，写入配置注释）')}</Text>
            <Input value={inp.comment} style={{ width: 420, maxWidth: '100%' }} onChange={(e) => patch({ comment: e.target.value })} />
          </span>
        </Space>
      </Card>

      <Card size="small" title={t('授权命令与选项')}>
        <Space direction="vertical" size={12} style={{ width: '100%' }}>
          <Radio.Group
            value={inp.mode}
            onChange={(e) => patch({ mode: e.target.value as SudoCommandMode })}
            options={[
              { value: 'whitelist', label: t('命令白名单（推荐）') },
              { value: 'all', label: t('全部命令（ALL）') },
            ]}
          />
          {inp.mode === 'whitelist' && (
            <div>
              <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>{t('命令白名单（每行一条，必须使用绝对路径，可带参数）')}</Text>
              <Input.TextArea
                rows={6}
                value={inp.commands}
                spellCheck={false}
                style={{ fontFamily: 'monospace' }}
                placeholder={'/bin/systemctl status nginx\n/bin/systemctl restart nginx'}
                onChange={(e) => patch({ commands: e.target.value })}
              />
              <Text type="secondary" style={{ fontSize: 12 }}>
                {t('以 # 开头的行会被忽略；路径需与目标主机 which 命令一致；命令参数中暂不支持英文逗号、# 与反斜杠')}
              </Text>
            </div>
          )}

          <Space direction="vertical" size={8}>
            <label>
              <Checkbox checked={inp.nopasswd} onChange={(e) => patch({ nopasswd: e.target.checked })}>{t('免密执行（NOPASSWD）')}</Checkbox>
              <div><Text type="secondary" style={{ fontSize: 12 }}>{t('目标用户执行时无需输入自己的密码')}</Text></div>
            </label>
            <label>
              <Checkbox checked={inp.noexec} onChange={(e) => patch({ noexec: e.target.checked })}>{t('禁止派生新进程（NOEXEC）')}</Checkbox>
              <div><Text type="secondary" style={{ fontSize: 12 }}>{t('阻止授权命令调用子进程，部分命令可能无法正常工作')}</Text></div>
            </label>
            <label>
              <Checkbox checked={inp.setenv} onChange={(e) => patch({ setenv: e.target.checked })}>{t('允许保留环境变量（SETENV）')}</Checkbox>
              <div><Text type="secondary" style={{ fontSize: 12 }}>{t('允许 sudo -E 透传环境变量，可能带来提权风险')}</Text></div>
            </label>
            <label>
              <Checkbox checked={inp.logIo} onChange={(e) => patch({ logIo: e.target.checked })}>{t('记录输入输出（LOG_INPUT / LOG_OUTPUT）')}</Checkbox>
              <div><Text type="secondary" style={{ fontSize: 12 }}>{t('审计命令输入输出，需要系统启用 sudo I/O 日志')}</Text></div>
            </label>
          </Space>
        </Space>
      </Card>

      {errors.length > 0 && (
        <Alert
          type="error"
          showIcon
          message={t('参数有误')}
          description={<ul style={{ margin: 0, paddingLeft: 18 }}>{errors.map((e) => <li key={e}>{t(e)}</li>)}</ul>}
        />
      )}

      {errors.length === 0 && (
        <>
          <Card
            size="small"
            title={tt('生成的 sudoers 配置（/etc/sudoers.d/{name}）', { name: inp.policyName.trim() })}
            extra={<Button type="primary" size="small" onClick={() => copy(config)}>{t('复制配置')}</Button>}
          >
            <Space wrap size={[ 8, 8 ]} style={{ marginBottom: 8 }}>
              <Text>{t('权限建议 0440、属主 root；保存后务必执行')} <Text code>visudo -cf /etc/sudoers.d/{inp.policyName.trim()}</Text> {t('校验')}</Text>
            </Space>
            <pre style={{ margin: '8px 0', padding: 12, background: 'rgba(127,127,127,0.08)', borderRadius: 4, fontSize: 12, overflowX: 'auto' }}>
              {config}
            </pre>
            <Space wrap size={[ 24, 8 ]}>
              <span><Text type="secondary">{t('目标账号')}: </Text><Text strong>{inp.targetType === 'group' ? `%${inp.target.trim()}` : inp.target.trim()}</Text></span>
              <span><Text type="secondary">{t('生效主机')}: </Text><Text strong>{hostCountText}</Text></span>
              <span><Text type="secondary">{t('授权范围')}: </Text><Text strong>{scopeText}</Text></span>
              <span><Text type="secondary">{t('风险等级')}: </Text><Tag color={RISK_COLOR[level]}>{t(SUDO_RISK_LABEL[level])}</Tag></span>
            </Space>
          </Card>

          <Card size="small" title={t('安全风险检查')}>
            <Space direction="vertical" size={6} style={{ width: '100%' }}>
              <div>
                <Text strong>{t('风险等级')}：</Text>
                <Tag color={RISK_COLOR[level]}>{t(SUDO_RISK_LABEL[level])}</Tag>
              </div>
              {risks.length === 0 ? (
                <Text type="secondary">{t('未发现明显风险。仍建议遵循最小权限原则：只授权必要命令与参数，定期复核 sudoers 规则，并保留 sudo 操作日志。')}</Text>
              ) : (
                risks.map((x, i) => (
                  <div key={`${x.level}-${i}`}>
                    <Tag color={RISK_COLOR[x.level]}>{t(SUDO_RISK_LABEL[x.level])}</Tag>
                    <Text>{tt(x.text, x.vars)}</Text>
                  </div>
                ))
              )}
            </Space>
          </Card>

          <Alert
            type="warning"
            showIcon
            message={
              <Space direction="vertical" size={4}>
                <Text>{t('规则仅在 Host_Alias 匹配的主机上生效；如需限制登录来源 IP，请配合 sshd 与防火墙')}</Text>
                <Text>{t('命令路径需与目标主机 `which <命令>` 输出一致（例如 /bin/systemctl 与 /usr/bin/systemctl 可能只是不同路径的软链）')}</Text>
                <Text>{t('修改 sudoers 时请保持另一个 root 会话，先用 visudo -cf 校验，再在新终端验证 sudo -l，避免配置错误导致无法提权')}</Text>
              </Space>
            }
          />

          <Card
            size="small"
            title={t('部署与校验步骤')}
            extra={<Button size="small" onClick={() => copy(deploy)}>{t('复制命令')}</Button>}
          >
            <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 6 }}>{t('先校验语法再安装，另开 root 会话操作，避免配置错误导致无法提权')}</Text>
            <pre style={{ margin: 0, padding: 12, background: 'rgba(127,127,127,0.08)', borderRadius: 4, fontSize: 12, overflowX: 'auto' }}>
              {deploy}
            </pre>
          </Card>
        </>
      )}

      <Card size="small" title={t('sudoers 安全授权参考')}>
        <Table
          size="small"
          rowKey="key"
          pagination={false}
          scroll={{ x: 'max-content' }}
          dataSource={referenceRows}
          columns={[
            { title: t('场景'), dataIndex: 'scene', render: (v: string) => <Text strong>{t(v)}</Text> },
            { title: t('建议写法'), dataIndex: 'example', render: (v: string) => <Text code>{v}</Text> },
            { title: t('注意事项'), dataIndex: 'note', render: (v: string) => <Text type="secondary" style={{ fontSize: 12 }}>{t(v)}</Text> },
          ]}
        />
      </Card>

      <Card size="small" title={t('使用说明与安全建议')}>
        <ul style={{ margin: 0, paddingLeft: 18 }}>
          <li>{t('生成的文件建议保存到 /etc/sudoers.d/<策略名>，属主 root、权限 0440；sudo 会忽略文件名中含点号（.）或以 ~ 结尾的文件。')}</li>
          <li>
            {t('安装前先用 visudo -cf 检查临时文件，安装后再检查一次；主配置 /etc/sudoers 需要包含 @includedir /etc/sudoers.d。')}
          </li>
          <li>{t('Host_Alias 只限制规则在哪台主机上生效，并不限制登录来源 IP；来源访问控制应交给 sshd AllowUsers、防火墙或跳板机。')}</li>
          <li>{t('sudoers 中通配符 * 会匹配任意参数，可能被用来执行未预期命令；授权命令时尽量写全参数，避免授权编辑器、分页器、脚本解释器与容器管理命令。')}</li>
          <li>{t('NOPASSWD 会跳过密码校验，SETENV 会允许环境变量透传带来 LD_PRELOAD 等提权风险，NOEXEC 可能让部分命令异常，均需结合业务实测。')}</li>
          <li>{t('修改 sudoers 时请保持另一个 root 会话，并在新终端用 sudo -l -U 用户名 验证授权结果，避免配置失误导致无法提权。')}</li>
        </ul>
      </Card>
    </Space>
  );
};

export default SudoersGenerator;
