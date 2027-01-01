import { Alert, Button, Card, Checkbox, Input, Select, Space, Tag, Typography, message } from 'antd';
import { useMemo, useState } from 'react';
import { copyTextToClipboard } from '../../lib';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import {
  DEFAULT_NETPLAN_INPUT, NETPLAN_PRESETS, NETPLAN_RISK_LABEL, buildNetplanCommands,
  buildNetplanYaml, checkNetplanRisks, cloneNetplanInput, overallNetplanRisk,
  presetToInput, summarizeNetplan, validateNetplan,
} from './lib';
import type { NetplanIfaceInput, NetplanInput, NetplanRenderer, NetplanRouteInput } from './lib';

const { Text } = Typography;

const RISK_COLOR: Record<string, string> = { high: 'red', medium: 'orange', low: 'green' };

function nextId(items: { id: string }[], prefix: string): string {
  const used = new Set(items.map((i) => i.id));
  let n = items.length + 1;
  while (used.has(`${prefix}${n}`)) n += 1;
  return `${prefix}${n}`;
}

const NetplanStaticIpGenerator: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ inp, setInp ] = useState<NetplanInput>(() => cloneNetplanInput(DEFAULT_NETPLAN_INPUT));
  const [ notice, contextHolder ] = message.useMessage();

  const patch = (p: Partial<NetplanInput>) => setInp((c) => ({ ...c, ...p }));
  const patchIface = (id: string, p: Partial<NetplanIfaceInput>) => setInp((c) => ({
    ...c,
    interfaces: c.interfaces.map((i) => (i.id === id ? { ...i, ...p } : i)),
  }));
  const patchRoute = (id: string, p: Partial<NetplanRouteInput>) => setInp((c) => ({
    ...c,
    routes: c.routes.map((r) => (r.id === id ? { ...r, ...p } : r)),
  }));
  const addIface = () => setInp((c) => {
    const id = nextId(c.interfaces, 'nic-');
    const n = c.interfaces.length + 1;
    const item: NetplanIfaceInput = {
      id, name: `eth${n - 1}`, mac: '', mtu: '', optional: false,
      addresses: '', gateway: '', gatewayMetric: '', dns: '', dnsSearch: '',
    };
    return { ...c, interfaces: [ ...c.interfaces, item ] };
  });
  const removeIface = (id: string) => setInp((c) => {
    if (c.interfaces.length <= 1) return c;
    return {
      ...c,
      interfaces: c.interfaces.filter((i) => i.id !== id),
      routes: c.routes.filter((r) => r.ifaceId !== id),
    };
  });
  const addRoute = () => setInp((c) => {
    const id = nextId(c.routes, 'route-');
    return {
      ...c,
      routes: [ ...c.routes, { id, ifaceId: c.interfaces[0]?.id ?? '', to: '', via: '', metric: '' } ],
    };
  });

  const errors = useMemo(() => validateNetplan(inp), [ inp ]);
  const yaml = useMemo(() => buildNetplanYaml(inp), [ inp ]);
  const commands = useMemo(() => buildNetplanCommands(inp), [ inp ]);
  const risks = useMemo(() => checkNetplanRisks(inp), [ inp ]);
  const riskLevel = overallNetplanRisk(risks);
  const summary = useMemo(() => summarizeNetplan(inp), [ inp ]);
  const filename = inp.filename.trim() || '01-netcfg.yaml';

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
        message={t('netplan 静态 IP 配置生成器')}
        description={t('表单化生成 Ubuntu / Debian Netplan YAML，支持多网卡、IPv4/IPv6、多地址、静态路由与 DNS')}
      />

      <Card size="small" title={t('场景预设')}>
        <Space wrap size={[ 8, 8 ]}>
          {NETPLAN_PRESETS.map((p) => (
            <Button key={p.key} title={t(p.desc)} onClick={() => setInp(presetToInput(p))}>
              {t(p.label)}
            </Button>
          ))}
        </Space>
      </Card>

      <Card size="small" title={t('全局选项')}>
        <Space wrap size={[ 16, 12 ]}>
          <span>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('配置文件名（写入 /etc/netplan/）')}</Text>
            <Input
              value={inp.filename}
              style={{ width: 220 }}
              placeholder="01-netcfg.yaml"
              onChange={(e) => patch({ filename: e.target.value })}
            />
          </span>
          <span>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('Renderer（网络渲染后端）')}</Text>
            <Select
              value={inp.renderer}
              style={{ width: 300 }}
              onChange={(v: NetplanRenderer) => patch({ renderer: v })}
              options={[
                { value: '', label: t('不指定（使用系统默认 renderer）') },
                { value: 'networkd', label: t('networkd（systemd-networkd）') },
                { value: 'NetworkManager', label: t('NetworkManager') },
              ]}
            />
          </span>
        </Space>
        <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 8 }}>
          {t('不确定后端时保持「不指定」即可；networkd 对应 systemd-networkd，NetworkManager 对应桌面版或使用 nmcli 管理的服务器。')}
        </Text>
      </Card>

      <Card
        size="small"
        title={tt('网卡接口（共 {n} 个）', { n: inp.interfaces.length })}
        extra={<Button size="small" onClick={addIface}>{t('添加网卡')}</Button>}
      >
        <Space direction="vertical" size={12} style={{ width: '100%' }}>
          {inp.interfaces.map((iface, idx) => (
            <div key={iface.id} style={{ border: '1px solid rgba(127,127,127,0.25)', borderRadius: 6, padding: 12 }}>
              <Space wrap size={[ 12, 8 ]} style={{ marginBottom: 8 }}>
                <Text strong>{tt('网卡 #{n}', { n: idx + 1 })}</Text>
                <Text type="secondary">{tt('接口：{name}', { name: iface.name.trim() || '-' })}</Text>
                <Button danger size="small" disabled={inp.interfaces.length <= 1} onClick={() => removeIface(iface.id)}>
                  {t('删除')}
                </Button>
              </Space>
              <Space wrap size={[ 12, 8 ]} style={{ width: '100%' }}>
                <span>
                  <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('网卡名')}</Text>
                  <Input value={iface.name} style={{ width: 160 }} placeholder="eth0" onChange={(e) => patchIface(iface.id, { name: e.target.value })} />
                </span>
                <span>
                  <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('MAC 地址（可选，按 MAC 匹配）')}</Text>
                  <Input value={iface.mac} style={{ width: 200 }} placeholder="aa:bb:cc:dd:ee:ff" onChange={(e) => patchIface(iface.id, { mac: e.target.value })} />
                </span>
                <span>
                  <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('MTU（可选）')}</Text>
                  <Input value={iface.mtu} style={{ width: 110 }} placeholder="1500" onChange={(e) => patchIface(iface.id, { mtu: e.target.value })} />
                </span>
                <span style={{ alignSelf: 'flex-end' }}>
                  <Checkbox checked={iface.optional} onChange={(e) => patchIface(iface.id, { optional: e.target.checked })}>
                    {t('optional（未插网线也允许启动）')}
                  </Checkbox>
                </span>
              </Space>
              <div style={{ marginTop: 10 }}>
                <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>
                  {t('静态 IP 地址（CIDR，每行一个或用逗号分隔，支持 IPv4 / IPv6）')}
                </Text>
                <Input.TextArea
                  rows={3}
                  value={iface.addresses}
                  spellCheck={false}
                  style={{ fontFamily: 'monospace' }}
                  placeholder={'192.168.1.10/24'}
                  onChange={(e) => patchIface(iface.id, { addresses: e.target.value })}
                />
              </div>
              <Space wrap size={[ 12, 8 ]} style={{ marginTop: 10, width: '100%' }}>
                <span>
                  <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('默认网关（IPv4 / IPv6，可选）')}</Text>
                  <Input value={iface.gateway} style={{ width: 220 }} placeholder="192.168.1.1" onChange={(e) => patchIface(iface.id, { gateway: e.target.value })} />
                </span>
                <span>
                  <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('网关 metric（可选）')}</Text>
                  <Input value={iface.gatewayMetric} style={{ width: 120 }} placeholder="100" onChange={(e) => patchIface(iface.id, { gatewayMetric: e.target.value })} />
                </span>
                <span>
                  <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('DNS 服务器（逗号 / 空格分隔）')}</Text>
                  <Input value={iface.dns} style={{ width: 260 }} placeholder="223.5.5.5, 119.29.29.29" onChange={(e) => patchIface(iface.id, { dns: e.target.value })} />
                </span>
                <span>
                  <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('DNS 搜索域（可选，逗号分隔）')}</Text>
                  <Input value={iface.dnsSearch} style={{ width: 220 }} placeholder="example.com" onChange={(e) => patchIface(iface.id, { dnsSearch: e.target.value })} />
                </span>
              </Space>
              <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 8 }}>
                {t('用 ip -br link 查看实际网卡名。默认网关会写成 netplan 的 routes: to: default；多网卡均有默认网关时，建议设置不同的 metric。')}
              </Text>
            </div>
          ))}
        </Space>
      </Card>

      <Card
        size="small"
        title={tt('附加静态路由（可选，共 {n} 条）', { n: inp.routes.length })}
        extra={<Button size="small" onClick={addRoute}>{t('添加路由')}</Button>}
      >
        {inp.routes.length === 0 ? (
          <Text type="secondary">
            {t('未配置附加静态路由。如需访问经由其他网关到达的网段（如内网专线、对端 VPC、多网段互联），可点击「添加路由」。')}
          </Text>
        ) : (
          <Space direction="vertical" size={10} style={{ width: '100%' }}>
            {inp.routes.map((r) => (
              <Space key={r.id} wrap size={[ 12, 8 ]} align="end">
                <span>
                  <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('所在网卡')}</Text>
                  <Select
                    value={r.ifaceId}
                    style={{ width: 130 }}
                    onChange={(v: string) => patchRoute(r.id, { ifaceId: v })}
                    options={inp.interfaces.map((i) => ({ value: i.id, label: i.name.trim() || t('未命名网卡') }))}
                  />
                </span>
                <span>
                  <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('目标网段 CIDR')}</Text>
                  <Input value={r.to} style={{ width: 180 }} placeholder="10.0.0.0/8" onChange={(e) => patchRoute(r.id, { to: e.target.value })} />
                </span>
                <span>
                  <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('下一跳 via')}</Text>
                  <Input value={r.via} style={{ width: 170 }} placeholder="192.168.1.254" onChange={(e) => patchRoute(r.id, { via: e.target.value })} />
                </span>
                <span>
                  <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('metric（可选）')}</Text>
                  <Input value={r.metric} style={{ width: 100 }} placeholder="100" onChange={(e) => patchRoute(r.id, { metric: e.target.value })} />
                </span>
                <Button danger size="small" onClick={() => patch({ routes: inp.routes.filter((x) => x.id !== r.id) })}>
                  {t('删除')}
                </Button>
              </Space>
            ))}
          </Space>
        )}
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
            message={t('配置校验通过：网卡名、IP/CIDR、网关、DNS、路由与 metric 等检查均正常。应用前建议先用 sudo netplan try 验证，60 秒内不确认会自动回滚。')}
          />

          <Card
            size="small"
            title={t('netplan YAML')}
            extra={<Button type="primary" size="small" onClick={() => copy(yaml)}>{t('复制')}</Button>}
          >
            <Space wrap size={[ 8, 8 ]} style={{ marginBottom: 8 }}>
              <Tag>{tt('{n} 个网卡', { n: summary.interfaces })}</Tag>
              <Tag>{tt('{n} 个地址', { n: summary.addresses })}</Tag>
              <Tag>{tt('{n} 条附加路由', { n: summary.additionalRoutes })}</Tag>
              <Tag>{tt('{n} 个默认网关', { n: summary.defaultRoutes })}</Tag>
            </Space>
            <pre style={{ margin: '8px 0', padding: 12, background: 'rgba(127,127,127,0.08)', borderRadius: 4, fontSize: 12, overflowX: 'auto' }}>
              {yaml}
            </pre>
            <Text type="secondary" style={{ fontSize: 12 }}>
              {tt('请将 YAML 保存到 /etc/netplan/{name} 并设置 chmod 600；远程改网络前先备份配置并准备 IPMI / 云控制台 / 本地终端。', { name: filename })}
            </Text>
          </Card>

          <Card size="small" title={t('配置风险提示')}>
            <Space direction="vertical" size={6} style={{ width: '100%' }}>
              <div>
                <Text strong>{t('风险等级')}：</Text>
                <Tag color={RISK_COLOR[riskLevel]}>{t(NETPLAN_RISK_LABEL[riskLevel])}</Tag>
              </div>
              {risks.length === 0 ? (
                <Text type="secondary">{t('未发现明显风险。仍建议应用前备份配置并准备带外控制台')}</Text>
              ) : (
                risks.map((x, i) => (
                  <div key={`${x.level}-${i}`}>
                    <Tag color={RISK_COLOR[x.level]}>{t(NETPLAN_RISK_LABEL[x.level])}</Tag>
                    <Text>{tt(x.text, x.vars)}</Text>
                  </div>
                ))
              )}
            </Space>
          </Card>

          <Card
            size="small"
            title={t('应用与验证')}
            extra={<Button size="small" onClick={() => copy(commands)}>{t('复制命令')}</Button>}
          >
            <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 6 }}>
              {t('先 netplan generate 校验，再 netplan try 测试（60 秒内不确认自动回滚），确认后用 netplan apply 应用')}
            </Text>
            <pre style={{ margin: 0, padding: 12, background: 'rgba(127,127,127,0.08)', borderRadius: 4, fontSize: 12, overflowX: 'auto' }}>
              {commands}
            </pre>
          </Card>

          <Alert
            type="warning"
            showIcon
            message={t('修改网络配置可能导致远程 SSH 断线，务必先备份并在带外控制台操作；sudo netplan try 会在 60 秒内未确认时自动回滚到原配置。')}
          />
        </>
      )}

      <Card size="small" title={t('配置说明与安全建议')}>
        <ul style={{ margin: 0, paddingLeft: 18 }}>
          <li>{t('Netplan 是 Ubuntu 18.04+ / Debian 10+ 的网络配置抽象层，后端由 renderer 决定：Ubuntu Server 通常是 networkd，桌面与部分云镜像使用 NetworkManager。')}</li>
          <li>{t('默认网关生成在 routes: 下（to: default 或 "::/0"），不再使用已废弃的 gateway4 / gateway6 字段，兼容较新的 netplan 版本。')}</li>
          <li>{t('静态 IP 地址使用 CIDR 写法（如 192.168.1.10/24），同一个网卡可配置多个地址或同时配置 IPv4 与 IPv6；地址与 DNS 支持 IPv6。')}</li>
          <li>{t('填写 MAC 地址会生成 match: macaddress，适合网卡名可能变化的环境；网卡改名场景请结合 set-name 使用。')}</li>
          <li>{t('云服务器常自带 /etc/netplan/50-cloud-init.yaml，写入前先 ls /etc/netplan/ 检查，必要时清理或禁用 cloud-init 网络配置，避免多份配置互相覆盖。')}</li>
          <li>{t('修改网络配置可能导致远程 SSH 断线，务必先备份并在带外控制台操作；sudo netplan try 会在 60 秒内未确认时自动回滚到原配置。')}</li>
          <li>{t('保存到 /etc/netplan/ 后权限应为 600（属主 root），应用前先 netplan generate 校验，再 netplan try / netplan apply。')}</li>
        </ul>
      </Card>
    </Space>
  );
};

export default NetplanStaticIpGenerator;
