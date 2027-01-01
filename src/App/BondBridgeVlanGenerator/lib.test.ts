import {
  DEFAULT_NET_INPUT, NET_PRESETS, buildDeploySteps, buildIfcfg, buildNetplan, buildNetworkd,
  buildNmcli, checkNetRisks, overallNetRisk, parseCidr, parseDns, parseNics, sameSubnet,
  validateNetInput,
} from './lib';
import type { NetInput } from './lib';

const cfg = (patch: Partial<NetInput> = {}): NetInput => ({ ...DEFAULT_NET_INPUT, ...patch });
const withBond = (bond: Partial<NetInput['bond']>, patch: Partial<NetInput> = {}): NetInput =>
  cfg({ ...patch, bond: { ...DEFAULT_NET_INPUT.bond, ...bond } });
const withBridge = (bridge: Partial<NetInput['bridge']>, patch: Partial<NetInput> = {}): NetInput =>
  cfg({ ...patch, bridge: { ...DEFAULT_NET_INPUT.bridge, ...bridge } });

describe('BondBridgeVlanGenerator 解析与校验', () => {
  test('网卡、CIDR 与 DNS 解析', () => {
    expect(parseNics('eth0, eth1  eth0 enp3s0')).toEqual([ 'eth0', 'eth1', 'enp3s0' ]);
    expect(parseNics('  ')).toEqual([]);
    expect(parseCidr('192.168.10.10/24')).toEqual({ ip: '192.168.10.10', prefix: 24, value: 3232238090 });
    expect(parseCidr('192.168.10.10')).toBeNull();
    expect(parseCidr('192.168.10.10/33')).toBeNull();
    expect(parseCidr('999.1.1.1/24')).toBeNull();
    expect(parseDns('223.5.5.5, 119.29.29.29')).toEqual([ '223.5.5.5', '119.29.29.29' ]);
    expect(sameSubnet('192.168.10.10/24', '192.168.10.200/24')).toBe(true);
    expect(sameSubnet('192.168.10.10/24', '192.168.20.10/24')).toBe(false);
  });

  test('默认输入校验通过', () => {
    expect(validateNetInput(DEFAULT_NET_INPUT)).toEqual([]);
  });

  test('非法输入校验错误', () => {
    const msg = (inp: NetInput) => validateNetInput(inp).join(' | ');
    expect(msg(cfg({ nics: '' }))).toContain('物理网卡列表不能为空');
    expect(msg(cfg({ nics: 'bad nic!' }))).toContain('物理网卡名称格式无效');
    expect(msg(withBond({ name: '' }))).toContain('Bond 接口名不能为空');
    expect(msg(withBond({ name: 'a-very-long-bond-name' }))).toContain('Bond 接口名不能超过 15 个字符');
    expect(msg(withBond({ name: 'eth0' }))).toContain('Bond 接口名不能与物理网卡重名');
    expect(msg(withBond({ slaves: [ 'eth0' ] }))).toContain('Bond 从网卡至少选择 2 块');
    expect(msg(withBond({ slaves: [ 'eth0', 'eth9' ] }))).toContain('Bond 从网卡必须在物理网卡列表中');
    expect(msg(withBond({ miimon: '0' }))).toContain('miimon 必须为大于 0 的整数');
    expect(msg(withBond({ address: '192.168.10.10' }))).toContain('静态 IP 地址格式无效');
    expect(msg(withBond({ gateway: '192.168.10' }))).toContain('默认网关格式无效');
    expect(msg(withBond({ dns: '8.8.8.8, bad' }))).toContain('DNS 格式无效');
    expect(msg(withBridge({ enabled: true, members: [ 'eth9' ] }, { bond: { ...DEFAULT_NET_INPUT.bond, enabled: false, slaves: [] } }))).toContain('Bridge 成员端口必须在物理网卡列表或已启用的 Bond 中');
    expect(msg(withBridge({ enabled: true, members: [ 'eth1' ] }, { bond: { ...DEFAULT_NET_INPUT.bond, name: 'bond0', slaves: [ 'eth1', 'eth0' ] } }))).toContain('已被 Bond 占用的物理网卡不能同时作为 Bridge 成员');
    expect(msg(withBridge({ enabled: true, members: [ 'bond0' ], priority: '70000' }))).toContain('STP 优先级需为 0-65535 的整数');
    expect(msg(withBridge({ enabled: true, members: [ 'bond0' ], forwardDelay: '1' }))).toContain('forward-delay');
    expect(msg(withBridge({ enabled: true, members: [ 'bond0' ], helloTime: '11' }))).toContain('hello-time');
  });

  test('VLAN 与 IP 冲突校验', () => {
    const msg = (inp: NetInput) => validateNetInput(inp).join(' | ');
    const vlan = (id: string, parent: string, address: string, gateway = '') => ({
      id, parent, ipMode: 'static' as const, address, gateway, dns: '', note: '',
    });
    expect(msg(cfg({ vlans: [ vlan('0', 'bond0', '10.0.0.2/24') ] }))).toContain('VLAN ID 需为 1-4094 的整数');
    expect(msg(cfg({ vlans: [ vlan('4095', 'bond0', '10.0.0.2/24') ] }))).toContain('VLAN ID 需为 1-4094 的整数');
    expect(msg(cfg({ vlans: [ vlan('100', 'eth0', '10.0.0.2/24') ] }))).toContain('VLAN 父接口不能是已被 Bond 占用的物理网卡');
    const dupId = cfg({ vlans: [ vlan('100', 'bond0', '10.0.0.2/24'), vlan('100', 'bond0', '10.0.1.2/24') ] });
    expect(msg(dupId)).toContain('同一父接口上存在重复的 VLAN ID');
    const dupIp = cfg({ vlans: [ vlan('100', 'bond0', '192.168.10.10/24') ] });
    expect(msg(dupIp)).toContain('存在重复的 IP 地址');
    const sameNet = cfg({ vlans: [ vlan('100', 'bond0', '192.168.10.11/24') ] });
    expect(msg(sameNet)).toContain('存在相同网段的多个接口地址');
    const multiGw = cfg({
      bond: { ...DEFAULT_NET_INPUT.bond, ipMode: 'none' },
      vlans: [
        vlan('100', 'bond0', '10.0.0.2/24', '10.0.0.1'),
        vlan('200', 'bond0', '10.0.1.2/24', '10.0.1.1'),
      ],
    });
    expect(msg(multiGw)).toContain('存在多个默认网关');
    const bridgeMemberBond = withBridge({ enabled: true, members: [ 'bond0' ], ipMode: 'none' }, {
      bond: { ...DEFAULT_NET_INPUT.bond, ipMode: 'none' },
      vlans: [ vlan('100', 'bond0', '10.0.0.2/24') ],
    });
    expect(msg(bridgeMemberBond)).toContain('VLAN 父接口不能是作为 Bridge 成员的 Bond');
  });

  test('全部场景预设合法', () => {
    expect(NET_PRESETS.length).toBe(6);
    for (const p of NET_PRESETS) {
      expect(validateNetInput({ ...DEFAULT_NET_INPUT, ...p.patch })).toEqual([]);
    }
  });
});

describe('BondBridgeVlanGenerator 配置生成', () => {
  test('默认 nmcli 脚本内容', () => {
    const out = buildNmcli(DEFAULT_NET_INPUT);
    expect(out).toContain('#!/usr/bin/env bash');
    expect(out).toContain('# 由 MagicTools「网卡 Bond/Bridge/VLAN 配置生成器」生成');
    expect(out).toContain('for con in "bond0" "bond-slave-eth0" "bond-slave-eth1"; do');
    expect(out).toContain('nmcli connection add type bond con-name "bond0" ifname "bond0" bond.options "mode=802.3ad,miimon=100,lacp_rate=fast,xmit_hash_policy=layer3+4"');
    expect(out).toContain('nmcli connection modify "bond0" ipv4.method manual ipv4.addresses 192.168.10.10/24 ipv4.gateway 192.168.10.1 ipv4.dns "223.5.5.5 119.29.29.29"');
    expect(out).toContain('nmcli connection add type ethernet con-name "bond-slave-eth0" ifname "eth0" master "bond0"');
    expect(out).toContain('nmcli connection up "bond0"');
    expect(out).toContain('nmcli connection up "bond-slave-eth1"');
    expect(out.indexOf('nmcli connection up "bond0"')).toBeLessThan(out.indexOf('nmcli connection up "bond-slave-eth0"'));
  });

  test('切换为主备 DHCP 与多 VLAN 预设', () => {
    const activeBackup = { ...DEFAULT_NET_INPUT, ...NET_PRESETS[1].patch };
    const out = buildNmcli(activeBackup);
    expect(out).toContain('bond.options "mode=active-backup,miimon=100"');
    expect(out).toContain('nmcli connection modify "bond0" ipv4.method auto');
    expect(out).not.toContain('ipv4.addresses');

    const vlanPreset = { ...DEFAULT_NET_INPUT, ...NET_PRESETS[2].patch };
    const vlanOut = buildNmcli(vlanPreset);
    expect(vlanOut).toContain('nmcli connection add type vlan con-name "bond0.100" ifname "bond0.100" dev "bond0" id 100');
    expect(vlanOut).toContain('nmcli connection add type vlan con-name "bond0.200" ifname "bond0.200" dev "bond0" id 200');
    expect(vlanOut).toContain('ipv4.addresses 192.168.100.10/24 ipv4.gateway 192.168.100.1');
  });

  test('Bond 作为 Bridge 成员时忽略其 IP', () => {
    const inp = { ...DEFAULT_NET_INPUT, ...NET_PRESETS[3].patch };
    const out = buildNmcli(inp);
    expect(out).toContain('nmcli connection add type bridge con-name "br0" ifname "br0"');
    expect(out).toContain('bridge.stp yes bridge.priority 32768 bridge.forward-delay 15 bridge.hello-time 2');
    expect(out).toContain('nmcli connection modify "bond0" master "br0"');
    expect(out).not.toContain('nmcli connection modify "bond0" ipv4.method manual');
    expect(out).toContain('ipv4.addresses 192.168.10.20/24');
    const risks = checkNetRisks(inp);
    expect(risks.some((r) => r.text.includes('作为 Bridge 成员端口时不应配置 IP'))).toBe(false);
    const withIp = withBond({ ipMode: 'static', address: '192.168.10.10/24', gateway: '', dns: '' }, {
      bridge: { ...DEFAULT_NET_INPUT.bridge, enabled: true, members: [ 'bond0' ], ipMode: 'none' },
    });
    expect(checkNetRisks(withIp).some((r) => r.text.includes('作为 Bridge 成员端口时不应配置 IP') && r.vars?.name === 'bond0')).toBe(true);
  });

  test('netplan / ifcfg / networkd / 部署步骤', () => {
    const netplan = buildNetplan(DEFAULT_NET_INPUT);
    expect(netplan).toContain('renderer: networkd');
    expect(netplan).toContain('bond0:');
    expect(netplan).toContain('interfaces: [eth0, eth1]');
    expect(netplan).toContain('mode: 802.3ad');
    expect(netplan).toContain('addresses: [192.168.10.10/24]');
    expect(netplan).toContain('via: 192.168.10.1');
    expect(netplan).toContain('addresses: [223.5.5.5, 119.29.29.29]');

    const ifcfg = buildIfcfg(DEFAULT_NET_INPUT);
    expect(ifcfg).toContain('# /etc/sysconfig/network-scripts/ifcfg-bond0');
    expect(ifcfg).toContain('BONDING_OPTS="mode=802.3ad miimon=100 lacp_rate=fast xmit_hash_policy=layer3+4"');
    expect(ifcfg).toContain('IPADDR=192.168.10.10');
    expect(ifcfg).toContain('PREFIX=24');
    expect(ifcfg).toContain('GATEWAY=192.168.10.1');
    expect(ifcfg).toContain('MASTER=bond0');
    expect(ifcfg).toContain('SLAVE=yes');

    const networkd = buildNetworkd(DEFAULT_NET_INPUT);
    expect(networkd).toContain('[NetDev]');
    expect(networkd).toContain('Kind=bond');
    expect(networkd).toContain('MIIMonitorSec=100ms');
    expect(networkd).toContain('Address=192.168.10.10/24');
    expect(networkd).toContain('Bond=bond0');

    const deploy = buildDeploySteps(DEFAULT_NET_INPUT);
    expect(deploy).toContain('sudo netplan try');
    expect(deploy).toContain('cat /proc/net/bonding/bond0');
    expect(deploy).toContain('ip -br link');
  });

  test('VLAN / Bridge 输出', () => {
    const vlan = { ...DEFAULT_NET_INPUT, ...NET_PRESETS[4].patch };
    expect(buildNetplan(vlan)).toContain('eth0.10:');
    expect(buildIfcfg(vlan)).toContain('PHYSDEV=eth0');
    expect(buildIfcfg(vlan)).toContain('VID=10');
    expect(buildNetworkd(vlan)).toContain('Kind=vlan');
    expect(buildNmcli(vlan)).toContain('nmcli connection add type vlan con-name "eth0.10" ifname "eth0.10" dev "eth0" id 10');

    const bridge = { ...DEFAULT_NET_INPUT, ...NET_PRESETS[5].patch };
    expect(buildIfcfg(bridge)).toContain('TYPE=Bridge');
    expect(buildIfcfg(bridge)).toContain('BRIDGE=br0');
    expect(buildNetplan(bridge)).toContain('stp: true');
    expect(buildNetworkd(bridge)).toContain('Kind=bridge');
  });
});

describe('BondBridgeVlanGenerator 风险提示', () => {
  test('默认风险与风险等级', () => {
    const risks = checkNetRisks(DEFAULT_NET_INPUT);
    expect(risks.some((r) => r.level === 'medium' && r.text.includes('802.3ad'))).toBe(true);
    expect(overallNetRisk(risks)).toBe('medium');
    expect(overallNetRisk([])).toBe('low');
    expect(overallNetRisk([ { level: 'low', text: 'x' } ])).toBe('low');
  });

  test('其他提示', () => {
    expect(checkNetRisks(withBond({ mode: 'active-backup' })).some((r) => r.text.includes('active-backup'))).toBe(true);
    expect(checkNetRisks(withBridge({ enabled: true, members: [ 'bond0' ], stp: false, ipMode: 'dhcp' })).some((r) => r.text.includes('关闭 STP'))).toBe(true);
    expect(checkNetRisks(withBridge({ enabled: true, members: [ 'bond0' ], ipMode: 'dhcp' })).some((r) => r.text.includes('DHCP'))).toBe(true);
    expect(checkNetRisks(cfg({ vlans: [ { id: '100', parent: 'bond0', ipMode: 'none', address: '', gateway: '', dns: '', note: '' } ] })).some((r) => r.text.includes('Trunk'))).toBe(true);
    const gw = checkNetRisks(withBond({ gateway: '10.0.0.1' }));
    expect(gw.some((r) => r.text.includes('默认网关 {gw}') || r.text.includes('不在接口 {name} 的网段内'))).toBe(true);
  });
});
