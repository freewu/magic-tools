import { Alert, Button, Card, Checkbox, Input, Radio, Select, Space, Switch, Tabs, Tag, Typography, message } from 'antd';
import { useMemo, useState } from 'react';
import { copyTextToClipboard } from '../../lib';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import {
  BOND_MODES, DEFAULT_NET_INPUT, NET_PRESETS, NET_RISK_LABEL, buildDeploySteps, buildIfcfg,
  buildNetplan, buildNetworkd, buildNmcli, checkNetRisks, overallNetRisk, parseNics,
  validateNetInput,
} from './lib';
import type { BondMode, IpConfig, IpMode, NetInput, RiskLevel, VlanConfig } from './lib';

const { Text } = Typography;

const RISK_COLOR: Record<RiskLevel, string> = { high: 'red', medium: 'orange', low: 'green' };

const MODE_LABEL: Record<BondMode, string> = {
  '802.3ad': '802.3ad（LACP 动态聚合）',
  'active-backup': 'active-backup（主备，mode=1）',
  'balance-rr': 'balance-rr（轮询，mode=0）',
  'balance-xor': 'balance-xor（异或哈希，mode=2）',
  'broadcast': 'broadcast（广播，mode=3）',
  'balance-tlb': 'balance-tlb（发送负载均衡，mode=5）',
  'balance-alb': 'balance-alb（收发负载均衡，mode=6）',
};

type TFunc = (zh: string) => string;

const IpFields: React.FC<{ ip: IpConfig; onChange: (p: Partial<IpConfig>) => void; t: TFunc; }> = ({ ip, onChange, t }) => (
  <Space direction="vertical" size={8} style={{ width: '100%' }}>
    <Radio.Group
      value={ip.ipMode}
      onChange={(e) => onChange({ ipMode: e.target.value as IpMode })}
      options={[
        { value: 'none', label: t('不配置 IP') },
        { value: 'static', label: t('静态 IPv4') },
        { value: 'dhcp', label: t('DHCPv4') },
      ]}
    />
    {ip.ipMode === 'static' && (
      <Space wrap size={[ 12, 8 ]}>
        <span>
          <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('地址（CIDR）')}</Text>
          <Input value={ip.address} style={{ width: 200 }} placeholder="192.168.10.10/24" onChange={(e) => onChange({ address: e.target.value })} />
        </span>
        <span>
          <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('默认网关')}</Text>
          <Input value={ip.gateway} style={{ width: 170 }} placeholder="192.168.10.1" onChange={(e) => onChange({ gateway: e.target.value })} />
        </span>
        <span>
          <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('DNS（逗号分隔）')}</Text>
          <Input value={ip.dns} style={{ width: 260 }} placeholder="223.5.5.5, 119.29.29.29" onChange={(e) => onChange({ dns: e.target.value })} />
        </span>
      </Space>
    )}
  </Space>
);

const BondBridgeVlanGenerator: React.FC = () => {
  const { locale } = useLocale();
  const t: TFunc = (zh) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ inp, setInp ] = useState<NetInput>(DEFAULT_NET_INPUT);
  const [ notice, contextHolder ] = message.useMessage();

  const patch = (p: Partial<NetInput>) => setInp((c) => ({ ...c, ...p }));
  const patchBond = (p: Partial<NetInput['bond']>) => setInp((c) => ({ ...c, bond: { ...c.bond, ...p } }));
  const patchBridge = (p: Partial<NetInput['bridge']>) => setInp((c) => ({ ...c, bridge: { ...c.bridge, ...p } }));
  const patchVlan = (idx: number, p: Partial<VlanConfig>) => setInp((c) => ({
    ...c,
    vlans: c.vlans.map((v, i) => (i === idx ? { ...v, ...p } : v)),
  }));

  const nics = useMemo(() => parseNics(inp.nics), [ inp.nics ]);
  const bondName = inp.bond.name.trim();
  const brName = inp.bridge.name.trim();
  const bondInBridge = inp.bond.enabled && inp.bridge.enabled && inp.bridge.members.includes(bondName);

  const errors = useMemo(() => validateNetInput(inp), [ inp ]);
  const nmcli = useMemo(() => buildNmcli(inp), [ inp ]);
  const netplan = useMemo(() => buildNetplan(inp), [ inp ]);
  const ifcfg = useMemo(() => buildIfcfg(inp), [ inp ]);
  const networkd = useMemo(() => buildNetworkd(inp), [ inp ]);
  const deploy = useMemo(() => buildDeploySteps(inp), [ inp ]);
  const risks = useMemo(() => checkNetRisks(inp), [ inp ]);
  const level = overallNetRisk(risks);

  const copy = (text: string) => {
    copyTextToClipboard(text);
    notice.success(t('已复制'));
  };

  const bridgeMemberOptions = [
    ...nics.filter((n) => !(inp.bond.enabled && inp.bond.slaves.includes(n))),
    ...(inp.bond.enabled ? [ bondName || 'bond0' ] : []),
  ];
  const vlanParentOptions = [
    ...nics.filter((n) => !(inp.bond.enabled && inp.bond.slaves.includes(n))),
    ...(inp.bond.enabled && !bondInBridge ? [ bondName || 'bond0' ] : []),
    ...(inp.bridge.enabled ? [ brName || 'br0' ] : []),
  ];

  const addVlan = () => {
    const parent = inp.bridge.enabled
      ? (brName || 'br0')
      : (inp.bond.enabled && !bondInBridge ? (bondName || 'bond0') : (nics[0] || 'eth0'));
    const used = new Set(inp.vlans.map((v) => v.id.trim()));
    let next = 100;
    while (used.has(String(next))) next += 1;
    setInp((c) => ({
      ...c,
      vlans: [ ...c.vlans, { id: String(next), parent, ipMode: 'none', address: '', gateway: '', dns: '', note: '' } ],
    }));
  };

  const preStyle: React.CSSProperties = {
    margin: '8px 0', padding: 12, background: 'rgba(127,127,127,0.08)', borderRadius: 4,
    fontSize: 12, overflowX: 'auto',
  };

  const resultTabs = [
    { key: 'nmcli', label: t('nmcli 命令'), text: nmcli },
    { key: 'netplan', label: t('netplan'), text: netplan },
    { key: 'ifcfg', label: t('ifcfg'), text: ifcfg },
    { key: 'networkd', label: t('networkd'), text: networkd },
    { key: 'deploy', label: t('部署步骤'), text: deploy },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      {contextHolder}
      <Alert
        type="info"
        showIcon
        message={t('网卡 Bond / Bridge / VLAN 配置生成器')}
        description={t('可视化生成 Linux 网卡绑定、网桥与 VLAN 配置，同步输出 nmcli、netplan、ifcfg 与 systemd-networkd 格式')}
      />

      <Card size="small" title={t('场景预设')}>
        <Space wrap size={[ 8, 8 ]}>
          {NET_PRESETS.map((p) => (
            <Button key={p.key} title={t(p.desc)} onClick={() => setInp({ ...DEFAULT_NET_INPUT, ...p.patch })}>
              {t(p.label)}
            </Button>
          ))}
        </Space>
      </Card>

      <Card size="small" title={t('物理网卡')}>
        <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>
          {t('网卡名称列表（逗号或空格分隔）')}
        </Text>
        <Input value={inp.nics} style={{ maxWidth: 420 }} onChange={(e) => patch({ nics: e.target.value })} />
        <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 4 }}>
          {t('用 ip -br link 查看实际网卡名（可能是 ens33、enp3s0、eno1 等），按实际名称填写；这些网卡会在 Bond 从网卡、Bridge 成员端口和 VLAN 父接口中被选择。')}
        </Text>
      </Card>

      <Card
        size="small"
        title={<Space size={8}><span>{t('Bond 网卡绑定')}</span><Text type="secondary" style={{ fontSize: 12 }}>{t('链路聚合 / 主备冗余')}</Text></Space>}
        extra={<Space size={8}><Text style={{ fontSize: 12 }}>{t('已启用 Bond')}</Text><Switch checked={inp.bond.enabled} onChange={(v) => patchBond({ enabled: v })} /></Space>}
      >
        {!inp.bond.enabled ? (
          <Text type="secondary">{t('未启用 Bond：物理网卡可直接配置 IP 或作为 Bridge 成员、VLAN 父接口。')}</Text>
        ) : (
          <Space direction="vertical" size={12} style={{ width: '100%' }}>
            <Space wrap size={[ 16, 12 ]}>
              <span>
                <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('Bond 接口名')}</Text>
                <Input value={inp.bond.name} style={{ width: 160 }} placeholder="bond0" onChange={(e) => patchBond({ name: e.target.value })} />
              </span>
              <span>
                <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('聚合模式')}</Text>
                <Select
                  value={inp.bond.mode}
                  style={{ width: 280 }}
                  onChange={(v: BondMode) => patchBond({ mode: v })}
                  options={BOND_MODES.map((m) => ({ value: m, label: t(MODE_LABEL[m]) }))}
                />
              </span>
              <span>
                <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('miimon（毫秒）')}</Text>
                <Input value={inp.bond.miimon} style={{ width: 120 }} onChange={(e) => patchBond({ miimon: e.target.value })} />
              </span>
              <span>
                <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('LACP 速率')}</Text>
                <Select
                  value={inp.bond.lacpRate}
                  style={{ width: 190 }}
                  onChange={(v) => patchBond({ lacpRate: v })}
                  options={[
                    { value: 'fast', label: t('fast（推荐，每秒一次）') },
                    { value: 'slow', label: t('slow（每 30 秒一次）') },
                  ]}
                />
              </span>
              <span>
                <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('哈希策略')}</Text>
                <Select
                  value={inp.bond.hashPolicy}
                  style={{ width: 160 }}
                  onChange={(v) => patchBond({ hashPolicy: v })}
                  options={[ 'layer2', 'layer2+3', 'layer3+4' ].map((v) => ({ value: v, label: v }))}
                />
              </span>
            </Space>
            <Text type="secondary" style={{ fontSize: 12 }}>
              {t('需要交换机端口配置同一 LACP 聚合组，推荐生产使用。交换机侧需配置 LACP 聚合组（如华为 Eth-Trunk、思科 Port-channel），且两端速率、双工与 VLAN 放行一致。')}
            </Text>
            <div>
              <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('从网卡（至少 2 块，勾选后该网卡不再作为 Bridge 端口）')}</Text>
              <Checkbox.Group
                value={inp.bond.slaves}
                options={nics.map((n) => ({ label: n, value: n }))}
                onChange={(vals) => patchBond({ slaves: vals as string[] })}
              />
            </div>
            <div>
              <Text strong style={{ display: 'block', marginBottom: 6 }}>{t('IP 配置')}</Text>
              {bondInBridge && (
                <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 6 }}>
                  {t('当前 Bond 作为 Bridge 成员端口，其 IP 配置会被自动忽略，IP 应配置在 Bridge 上。')}
                </Text>
              )}
              <IpFields ip={inp.bond} t={t} onChange={(p) => patchBond(p)} />
            </div>
          </Space>
        )}
      </Card>

      <Card
        size="small"
        title={<Space size={8}><span>{t('Bridge 网桥')}</span><Text type="secondary" style={{ fontSize: 12 }}>{t('虚拟化 / 容器桥接转发')}</Text></Space>}
        extra={<Space size={8}><Text style={{ fontSize: 12 }}>{t('已启用 Bridge')}</Text><Switch checked={inp.bridge.enabled} onChange={(v) => patchBridge({ enabled: v })} /></Space>}
      >
        {!inp.bridge.enabled ? (
          <Text type="secondary">{t('未启用 Bridge。物理网卡或 Bond 可直接配置 IP；如需承载虚拟机 / 容器网桥，请勾选右上角启用。')}</Text>
        ) : (
          <Space direction="vertical" size={12} style={{ width: '100%' }}>
            <Space wrap size={[ 16, 12 ]}>
              <span>
                <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('Bridge 接口名')}</Text>
                <Input value={inp.bridge.name} style={{ width: 160 }} placeholder="br0" onChange={(e) => patchBridge({ name: e.target.value })} />
              </span>
              <span>
                <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('STP 优先级')}</Text>
                <Input value={inp.bridge.priority} style={{ width: 110 }} onChange={(e) => patchBridge({ priority: e.target.value })} />
              </span>
              <span>
                <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('forward-delay（秒）')}</Text>
                <Input value={inp.bridge.forwardDelay} style={{ width: 110 }} onChange={(e) => patchBridge({ forwardDelay: e.target.value })} />
              </span>
              <span>
                <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('hello-time（秒）')}</Text>
                <Input value={inp.bridge.helloTime} style={{ width: 110 }} onChange={(e) => patchBridge({ helloTime: e.target.value })} />
              </span>
              <span>
                <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('STP 开关')}</Text>
                <Switch checked={inp.bridge.stp} onChange={(v) => patchBridge({ stp: v })} />
              </span>
            </Space>
            <div>
              <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('成员端口')}</Text>
              <Checkbox.Group
                value={inp.bridge.members}
                options={bridgeMemberOptions.map((m) => ({ label: m, value: m }))}
                onChange={(vals) => patchBridge({ members: vals as string[] })}
              />
            </div>
            <div>
              <Text strong style={{ display: 'block', marginBottom: 6 }}>{t('IP 配置')}</Text>
              <IpFields ip={inp.bridge} t={t} onChange={(p) => patchBridge(p)} />
            </div>
          </Space>
        )}
      </Card>

      <Card
        size="small"
        title={<Space size={8}><span>{t('VLAN 虚拟局域网')}</span><Text type="secondary" style={{ fontSize: 12 }}>{tt('802.1Q 子接口，共 {n} 个', { n: inp.vlans.length })}</Text></Space>}
        extra={<Button type="primary" size="small" onClick={addVlan}>{t('添加 VLAN')}</Button>}
      >
        {inp.vlans.length === 0 ? (
          <Space direction="vertical" size={6}>
            <Text type="secondary">{t('未配置 VLAN。绑定/网桥接口可直接使用，也可以在其上划分多个 VLAN 子接口（接口名自动为 父接口.VLAN ID，例如 bond0.100）。')}</Text>
          </Space>
        ) : (
          <Space direction="vertical" size={16} style={{ width: '100%' }}>
            {inp.vlans.map((v, idx) => (
              <Card key={idx} size="small" type="inner" title={tt('VLAN {id}', { id: v.id || '?' })}
                extra={<Button danger size="small" onClick={() => setInp((c) => ({ ...c, vlans: c.vlans.filter((_, i) => i !== idx) }))}>{t('删除')}</Button>}
              >
                <Space wrap size={[ 16, 12 ]}>
                  <span>
                    <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('VLAN ID')}</Text>
                    <Input value={v.id} style={{ width: 100 }} onChange={(e) => patchVlan(idx, { id: e.target.value })} />
                  </span>
                  <span>
                    <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('父接口')}</Text>
                    <Select
                      value={v.parent}
                      style={{ width: 160 }}
                      onChange={(val: string) => patchVlan(idx, { parent: val })}
                      options={Array.from(new Set([ ...vlanParentOptions, v.parent ].filter(Boolean))).map((p) => ({ value: p, label: p }))}
                    />
                  </span>
                  <span>
                    <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('备注（可选）')}</Text>
                    <Input value={v.note} style={{ width: 180 }} onChange={(e) => patchVlan(idx, { note: e.target.value })} />
                  </span>
                </Space>
                <div style={{ marginTop: 12 }}>
                  <Text strong style={{ display: 'block', marginBottom: 6 }}>{t('IP 配置')}</Text>
                  <IpFields ip={v} t={t} onChange={(p) => patchVlan(idx, p)} />
                </div>
              </Card>
            ))}
          </Space>
        )}
        <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 8 }}>
          {t('VLAN 的父接口只能是未被 Bond 占用的独立物理网卡、已启用的 Bond（未作为网桥成员时）或已启用的 Bridge；对端交换机端口需配置为 Trunk 并放行对应 VLAN。')}
        </Text>
      </Card>

      {errors.length > 0 ? (
        <Alert
          type="error"
          showIcon
          message={t('参数有误')}
          description={<ul style={{ margin: 0, paddingLeft: 18 }}>{errors.map((e, i) => <li key={`${e}-${i}`}>{t(e)}</li>)}</ul>}
        />
      ) : (
        <Alert
          type="success"
          showIcon
          message={t('校验结果')}
          description={t('配置校验通过：接口名、VLAN ID、IP/CIDR、网关、STP 参数等检查均正常。应用前请确认交换机聚合/Trunk 配置与服务器一致，并准备好控制台回滚手段。')}
        />
      )}

      {errors.length === 0 && (
        <>
          <Card size="small" title={t('生成结果')}>
            <Tabs
              items={resultTabs.map((tab) => ({
                key: tab.key,
                label: tab.label,
                children: (
                  <div>
                    <Button size="small" onClick={() => copy(tab.text)}>{t('复制')}</Button>
                    <pre style={preStyle}>{tab.text}</pre>
                  </div>
                ),
              }))}
            />
            <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 4 }}>
              {t('根据服务器实际使用的网络管理后端选择对应标签内容应用，不要在 NetworkManager、networking、systemd-networkd 之间重复接管同一批网卡；远程操作请先备份配置，并保留 IPMI / 云控制台 / 本地终端作为回滚入口。')}
            </Text>
          </Card>

          <Card size="small" title={t('配置提示与风险')}>
            <Space direction="vertical" size={6} style={{ width: '100%' }}>
              <div>
                <Text strong>{t('风险等级')}：</Text>
                <Tag color={RISK_COLOR[level]}>{t(NET_RISK_LABEL[level])}</Tag>
              </div>
              {risks.length === 0 ? (
                <Text type="secondary">{t('未发现明显风险。仍建议在控制台或带外环境中验证配置，并保留回滚手段。')}</Text>
              ) : (
                risks.map((x, i) => (
                  <div key={`${x.level}-${i}`}>
                    <Tag color={RISK_COLOR[x.level]}>{t(NET_RISK_LABEL[x.level])}</Tag>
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
          <li>{t('Bond 模式：802.3ad 为 LACP 动态聚合，必须与交换机同一聚合组配合；active-backup 主备模式交换机无需聚合配置；miimon=100 表示每 100 毫秒检测链路。')}</li>
          <li>{t('Bond / Bridge 接口名不能超过 15 个字符（Linux 限制），且不能与物理网卡重名；VLAN 接口名默认为 父接口.VLAN ID。')}</li>
          <li>{t('作为 Bridge 成员端口的 Bond 不应配置 IP，IP 应配置在 Bridge 上；工具会自动忽略 Bond 上的 IP 并给出提示。')}</li>
          <li>{t('Bridge 开启 STP 可避免二层环路，但收敛需要数十秒；KVM / 容器虚拟网桥在无环拓扑下常关闭 STP，具体按网络规划决定。')}</li>
          <li>{t('应用前务必在控制台或带外环境中验证；Netplan 可先用 sudo netplan try（60 秒内不确认会自动回滚），再执行 sudo netplan apply。')}</li>
          <li>{t('ifcfg 为 RHEL/CentOS 传统 network-scripts 格式，适合 CentOS 7 等老系统；RHEL 8+ 建议使用 nmcli / NetworkManager 或 systemd-networkd。')}</li>
        </ul>
      </Card>
    </Space>
  );
};

export default BondBridgeVlanGenerator;
