import { Alert, Button, Card, Checkbox, Input, Select, Space, Tabs, Tag, Typography, message } from 'antd';
import { useMemo, useState } from 'react';
import { copyTextToClipboard } from '../../lib';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import {
  CGROUP_DRIVER_OPTIONS, DAEMON_JSON_PATH, DEFAULT_DOCKER_DAEMON_INPUT, DOCKER_DAEMON_PRESETS,
  DOCKER_RISK_LABEL, LOG_DRIVER_OPTIONS, STORAGE_DRIVER_OPTIONS, buildDaemonCheckCommands,
  buildDaemonDeployCommands, buildDaemonJson, checkDockerRisks, overallDockerRisk, validateDockerDaemon,
} from './lib';
import type { CgroupDriver, DockerDaemonInput, LogDriver, RiskLevel, StorageDriver } from './lib';

const { Text } = Typography;
const { TextArea } = Input;

const RISK_COLOR: Record<RiskLevel, string> = { high: 'red', medium: 'orange', low: 'green' };

const FieldLabel: React.FC<{ text: string }> = ({ text }) => (
  <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{text}</Text>
);

const DockerDaemonJsonGenerator: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ inp, setInp ] = useState<DockerDaemonInput>(DEFAULT_DOCKER_DAEMON_INPUT);
  const [ notice, contextHolder ] = message.useMessage();

  const patch = (p: Partial<DockerDaemonInput>) => setInp((c) => ({ ...c, ...p }));
  const errors = useMemo(() => validateDockerDaemon(inp), [ inp ]);
  const json = useMemo(() => buildDaemonJson(inp), [ inp ]);
  const deploy = useMemo(() => buildDaemonDeployCommands(inp), [ inp ]);
  const check = useMemo(() => buildDaemonCheckCommands(inp), [ inp ]);
  const risks = useMemo(() => checkDockerRisks(inp), [ inp ]);
  const level = overallDockerRisk(risks);

  const copy = (text: string) => {
    copyTextToClipboard(text);
    notice.success(t('已复制'));
  };

  const preStyle: React.CSSProperties = {
    margin: '8px 0 0', padding: 12, background: 'rgba(127,127,127,0.08)', borderRadius: 4, fontSize: 12, overflowX: 'auto',
  };

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      {contextHolder}
      <Alert
        type="info"
        showIcon
        message={t('Docker daemon.json 生成器')}
        description={t('可视化生成 /etc/docker/daemon.json，覆盖数据目录、日志轮转、网络地址池、镜像源与安全选项，附校验与排障命令')}
      />

      <Card size="small" title={t('场景预设')}>
        <Space wrap size={[ 8, 8 ]}>
          {DOCKER_DAEMON_PRESETS.map((p) => (
            <Button key={p.key} title={t(p.desc)} onClick={() => setInp({ ...DEFAULT_DOCKER_DAEMON_INPUT, ...p.patch })}>
              {t(p.label)}
            </Button>
          ))}
        </Space>
      </Card>

      <Card size="small" title={t('数据目录、存储与日志')}>
        <Space wrap size={[ 16, 12 ]}>
          <span>
            <FieldLabel text={t('数据目录（data-root）')} />
            <Input value={inp.dataRoot} style={{ width: 240 }} placeholder="/var/lib/docker" onChange={(e) => patch({ dataRoot: e.target.value })} />
          </span>
          <span>
            <FieldLabel text={t('存储驱动（storage-driver）')} />
            <Select
              value={inp.storageDriver}
              style={{ width: 200 }}
              onChange={(v: StorageDriver) => patch({ storageDriver: v })}
              options={STORAGE_DRIVER_OPTIONS.map((o) => ({ value: o.value, label: t(o.label) }))}
            />
          </span>
          <span>
            <FieldLabel text={t('cgroup 驱动（exec-opts）')} />
            <Select
              value={inp.cgroupDriver}
              style={{ width: 260 }}
              onChange={(v: CgroupDriver) => patch({ cgroupDriver: v })}
              options={CGROUP_DRIVER_OPTIONS.map((o) => ({ value: o.value, label: t(o.label) }))}
            />
          </span>
          <span>
            <FieldLabel text={t('日志驱动（log-driver）')} />
            <Select
              value={inp.logDriver}
              style={{ width: 260 }}
              onChange={(v: LogDriver) => patch({ logDriver: v })}
              options={LOG_DRIVER_OPTIONS.map((o) => ({ value: o.value, label: t(o.label) }))}
            />
          </span>
          <span>
            <FieldLabel text={t('日志单文件上限（max-size）')} />
            <Input value={inp.maxSize} style={{ width: 140 }} placeholder="100m" onChange={(e) => patch({ maxSize: e.target.value })} />
          </span>
          <span>
            <FieldLabel text={t('日志保留文件数（max-file）')} />
            <Input value={inp.maxFile} style={{ width: 140 }} placeholder="3" onChange={(e) => patch({ maxFile: e.target.value })} />
          </span>
        </Space>
        <Space direction="vertical" size={8} style={{ marginTop: 12 }}>
          <Checkbox checked={inp.liveRestore} onChange={(e) => patch({ liveRestore: e.target.checked })}>
            {t('live-restore（重启 dockerd 时保持容器运行）')}
          </Checkbox>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('json-file 与 local 支持 max-size / max-file，可防止容器日志写满磁盘；live-restore 与 Docker Swarm 模式不兼容，单机 / Compose 场景更适用。修改 data-root 不会自动迁移已有数据。')}
          </Text>
        </Space>
      </Card>

      <Card size="small" title={t('网络、地址池与镜像仓库')}>
        <Space wrap size={[ 16, 12 ]}>
          <span>
            <FieldLabel text={t('默认网桥网关（bip）')} />
            <Input value={inp.bip} style={{ width: 200 }} placeholder="172.17.0.1/16" onChange={(e) => patch({ bip: e.target.value })} />
          </span>
          <span>
            <FieldLabel text={t('默认网桥容器网段（fixed-cidr）')} />
            <Input value={inp.fixedCidr} style={{ width: 200 }} placeholder="172.17.0.0/16" onChange={(e) => patch({ fixedCidr: e.target.value })} />
          </span>
          <span>
            <FieldLabel text={t('默认地址池 base')} />
            <Input value={inp.addressPoolBase} style={{ width: 200 }} placeholder="10.20.0.0/16" onChange={(e) => patch({ addressPoolBase: e.target.value })} />
          </span>
          <span>
            <FieldLabel text={t('默认地址池子网大小 size')} />
            <Input value={inp.addressPoolSize} style={{ width: 120 }} placeholder="24" onChange={(e) => patch({ addressPoolSize: e.target.value })} />
          </span>
        </Space>
        <Space wrap size={[ 20, 8 ]} style={{ marginTop: 12 }}>
          <Checkbox checked={inp.disableBridge} onChange={(e) => patch({ disableBridge: e.target.checked })}>
            {t('禁用默认 docker0 网桥（bridge: none）')}
          </Checkbox>
          <Checkbox checked={inp.iptables} onChange={(e) => patch({ iptables: e.target.checked })}>
            {t('iptables（默认启用，关闭会写入 false）')}
          </Checkbox>
          <Checkbox checked={inp.ipForward} onChange={(e) => patch({ ipForward: e.target.checked })}>
            {t('ip-forward')}
          </Checkbox>
          <Checkbox checked={inp.ipMasq} onChange={(e) => patch({ ipMasq: e.target.checked })}>
            {t('ip-masq')}
          </Checkbox>
          <Checkbox checked={inp.userlandProxy} onChange={(e) => patch({ userlandProxy: e.target.checked })}>
            {t('userland-proxy（关闭后写入 false）')}
          </Checkbox>
        </Space>
        <Space direction="vertical" size={12} style={{ marginTop: 12, width: '100%' }}>
          <div>
            <FieldLabel text={t('镜像加速地址 registry-mirrors（每行一个 URL）')} />
            <TextArea
              rows={3}
              value={inp.registryMirrors}
              spellCheck={false}
              style={{ fontFamily: 'monospace' }}
              placeholder={'https://docker.m.daocloud.io'}
              onChange={(e) => patch({ registryMirrors: e.target.value })}
            />
          </div>
          <div>
            <FieldLabel text={t('不安全仓库 insecure-registries（每行一个 host/IP/CIDR，不含 http://）')} />
            <TextArea
              rows={3}
              value={inp.insecureRegistries}
              spellCheck={false}
              style={{ fontFamily: 'monospace' }}
              placeholder={'registry.internal:5000\n10.0.0.10:5000'}
              onChange={(e) => patch({ insecureRegistries: e.target.value })}
            />
          </div>
          <Space wrap size={[ 16, 12 ]}>
            <span>
              <FieldLabel text={t('DNS 服务器（逗号或空格分隔，可选）')} />
              <Input value={inp.dns} style={{ width: 300 }} placeholder="223.5.5.5, 119.29.29.29" onChange={(e) => patch({ dns: e.target.value })} />
            </span>
            <span>
              <FieldLabel text={t('DNS 搜索域 dns-search（可选）')} />
              <Input value={inp.dnsSearch} style={{ width: 300 }} placeholder="example.internal" onChange={(e) => patch({ dnsSearch: e.target.value })} />
            </span>
          </Space>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('地址池用于自动创建自定义网络（docker network create），可避开公司内网与 K8s Pod/Service 网段；镜像加速地址需包含 http(s)://，优先使用 HTTPS。')}
          </Text>
        </Space>
      </Card>

      <Card size="small" title={t('资源限制、安全与监控')}>
        <Space wrap size={[ 16, 12 ]}>
          <span>
            <FieldLabel text={t('最大并发下载（留空默认）')} />
            <Input value={inp.maxConcurrentDownloads} style={{ width: 160 }} placeholder="3" onChange={(e) => patch({ maxConcurrentDownloads: e.target.value })} />
          </span>
          <span>
            <FieldLabel text={t('最大并发上传（留空默认）')} />
            <Input value={inp.maxConcurrentUploads} style={{ width: 160 }} placeholder="5" onChange={(e) => patch({ maxConcurrentUploads: e.target.value })} />
          </span>
          <span>
            <FieldLabel text={t('metrics-addr（Prometheus 指标地址，可选）')} />
            <Input value={inp.metricsAddr} style={{ width: 240 }} placeholder="127.0.0.1:9323" onChange={(e) => patch({ metricsAddr: e.target.value })} />
          </span>
        </Space>
        <Space direction="vertical" size={8} style={{ marginTop: 12 }}>
          <Checkbox checked={inp.noNewPrivileges} onChange={(e) => patch({ noNewPrivileges: e.target.checked })}>
            {t('启用 no-new-privileges（禁止容器内 setuid 提权）')}
          </Checkbox>
          <Space wrap size={[ 12, 8 ]}>
            <Checkbox checked={inp.enableUlimits} onChange={(e) => patch({ enableUlimits: e.target.checked })}>
              {t('配置 default-ulimits（nofile）')}
            </Checkbox>
            <Input value={inp.ulimits} style={{ width: 180 }} placeholder="65535:65535" onChange={(e) => patch({ ulimits: e.target.value })} />
          </Space>
          <Checkbox checked={inp.experimental} onChange={(e) => patch({ experimental: e.target.checked })}>
            {t('同时写入 experimental: true（部分 Docker 版本开启 metrics 需要）')}
          </Checkbox>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('no-new-privileges 适合安全基线，但可能影响依赖 sudo/su 或 setuid 的容器镜像；default-ulimits 可提高容器内文件描述符上限（默认继承 dockerd 的限制）。')}
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('设置 metrics-addr 后，Docker 会在该地址暴露 Prometheus 指标（如 http://127.0.0.1:9323/metrics）；建议绑定 127.0.0.1 并通过防火墙或反向代理限制访问。')}
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('关闭 userland-proxy 可减少 docker-proxy 进程、提升端口转发性能，但要求 iptables 开启；两者同时关闭会导致 -p 端口发布失效。')}
          </Text>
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
          <Alert
            type="success"
            showIcon
            message={t('配置校验通过：数据目录、日志轮转、网络地址池、DNS、资源限制与指标地址等检查均正常。部署前请确认 systemd drop-in 中没有与 daemon.json 冲突的启动参数。')}
          />
          <Card size="small" title={t('生成结果')}>
            <Tabs
              size="small"
              items={[
                {
                  key: 'json',
                  label: t('daemon.json'),
                  children: (
                    <div>
                      <Space wrap size={[ 8, 8 ]}>
                        <Button type="primary" size="small" onClick={() => copy(json)}>{t('复制配置')}</Button>
                        <Text type="secondary" style={{ fontSize: 12 }}>{t('保存到')} <Text code>/etc/docker/daemon.json</Text></Text>
                      </Space>
                      <pre style={preStyle}>{json}</pre>
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        {t('请将 JSON 保存到 /etc/docker/daemon.json，确保文件是合法 JSON 且没有 systemd drop-in 冲突参数；重启 Docker 可能影响正在运行的容器，建议在可中断窗口操作并准备回滚备份。')}
                      </Text>
                    </div>
                  ),
                },
                {
                  key: 'deploy',
                  label: t('部署步骤'),
                  children: (
                    <div>
                      <Button size="small" onClick={() => copy(deploy)}>{t('复制命令')}</Button>
                      <pre style={preStyle}>{deploy}</pre>
                    </div>
                  ),
                },
                {
                  key: 'check',
                  label: t('校验与排查'),
                  children: (
                    <div>
                      <Button size="small" onClick={() => copy(check)}>{t('复制命令')}</Button>
                      <pre style={preStyle}>{check}</pre>
                    </div>
                  ),
                },
              ]}
            />
          </Card>
          <Card size="small" title={t('风险与建议')}>
            <Space direction="vertical" size={6} style={{ width: '100%' }}>
              <div>
                <Text strong>{t('风险等级')}：</Text>
                <Tag color={RISK_COLOR[level]}>{t(DOCKER_RISK_LABEL[level])}</Tag>
              </div>
              {risks.length === 0 ? (
                <Text type="secondary">{t('未发现明显风险。仍建议遵循最小权限原则，修改配置前备份并在可中断窗口重启 Docker。')}</Text>
              ) : (
                risks.map((x, i) => (
                  <div key={`${x.level}-${i}`}>
                    <Tag color={RISK_COLOR[x.level]}>{t(DOCKER_RISK_LABEL[x.level])}</Tag>
                    <Text>{tt(x.text, x.vars)}</Text>
                  </div>
                ))
              )}
            </Space>
          </Card>
        </>
      )}

      <Card size="small" title={t('配置说明与安全建议')}>
        <ul style={{ margin: 0, paddingLeft: 18 }}>
          <li>{t('daemon.json 位于 /etc/docker/daemon.json；修改后需要重启 docker 服务生效（live-restore 可减少容器中断，但不能替代配置变更后的重启）。')}</li>
          <li>{t('log-driver 为 json-file 或 local 时支持 max-size 与 max-file，强烈建议配置日志轮转避免磁盘被容器日志写满。')}</li>
          <li>{t('data-root 修改后 Docker 不会自动迁移旧数据目录，需要停止 Docker 后同步原有镜像与容器数据；storage-driver 切换通常只影响新建容器与镜像。')}</li>
          <li>{t('bip / fixed-cidr 控制默认 docker0 网桥与容器地址段，default-address-pools 控制 docker network create 自动分配的子网；请避开内网、K8s Pod/Service 与 VPC 已使用网段。')}</li>
          <li>{t('registry-mirrors 仅加速 Docker Hub 拉取，不会代理私有仓库；insecure-registries 会允许 HTTP 或跳过 TLS 校验，存在中间人风险，仅用于受信内网。')}</li>
          <li>{t('systemd drop-in（如 /etc/systemd/system/docker.service.d/*.conf）中的 --data-root、--log-driver、--bip 等参数会覆盖或冲突 daemon.json，修改前请用 grep -R ExecStart 检查。')}</li>
          <li>{t('重启 Docker 前请确认业务可中断，downtime 影响可通过多节点编排、提前迁移或 live-restore 降低；出现异常可用备份恢复 daemon.json 并查看 journalctl -u docker。')}</li>
        </ul>
      </Card>
    </Space>
  );
};

export default DockerDaemonJsonGenerator;
