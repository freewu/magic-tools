import {
  DEFAULT_NETPLAN_INPUT, NETPLAN_PRESETS, buildNetplanCommands, buildNetplanYaml,
  checkNetplanRisks, cidrsOverlap, cloneNetplanInput, overallNetplanRisk, parseCidr,
  parseIp, presetToInput, summarizeNetplan, validateNetplan,
} from './lib';
import type { NetplanInput } from './lib';

const cfg = (patch: Partial<NetplanInput> = {}): NetplanInput => ({ ...cloneNetplanInput(DEFAULT_NETPLAN_INPUT), ...patch });
const iface = (patch: Partial<NetplanInput['interfaces'][number]> = {}) => ({ ...cloneNetplanInput(DEFAULT_NETPLAN_INPUT).interfaces[0], ...patch });

describe('Netplan 解析与校验', () => {
  test('IP 与 CIDR 解析', () => {
    expect(parseIp('192.168.1.1')).toEqual({ family: 4, value: 3232235777n });
    expect(parseIp('2001:db8::1')).not.toBeNull();
    expect(parseIp('2001::db8::1')).toBeNull();
    expect(parseIp('999.1.1.1')).toBeNull();
    expect(parseCidr('192.168.1.10/24')?.prefix).toBe(24);
    expect(parseCidr('192.168.1.10/33')).toBeNull();
    expect(parseCidr('192.168.1.10')).toBeNull();
    expect(parseCidr('2001:db8::10/64')?.family).toBe(6);
    expect(parseCidr('2001:db8::10/129')).toBeNull();
    expect(cidrsOverlap(parseCidr('10.0.0.0/8')!, parseCidr('10.1.0.0/16')!)).toBe(true);
    expect(cidrsOverlap(parseCidr('10.0.0.0/8')!, parseCidr('11.0.0.0/8')!)).toBe(false);
  });

  test('默认输入校验通过', () => {
    expect(validateNetplan(DEFAULT_NETPLAN_INPUT)).toEqual([]);
  });

  test('全局与网卡字段校验', () => {
    expect(validateNetplan(cfg({ filename: '' })).join(' ')).toContain('配置文件名不能为空');
    expect(validateNetplan(cfg({ filename: '../etc/passwd' })).join(' ')).toContain('配置文件名格式无效');
    expect(validateNetplan(cfg({ filename: 'net.txt' })).join(' ')).toContain('配置文件名格式无效');
    expect(validateNetplan(cfg({ interfaces: [] })).join(' ')).toContain('至少需要一个网卡接口');
    expect(validateNetplan(cfg({ interfaces: [ iface({ name: '' }) ] })).join(' ')).toContain('网卡名称不能为空');
    expect(validateNetplan(cfg({ interfaces: [ iface({ name: 'bad name' }) ] })).join(' ')).toContain('网卡名称格式无效');
    expect(validateNetplan(cfg({ interfaces: [ iface(), iface({ id: 'nic-2', addresses: '192.168.2.10/24' }) ] })).join(' ')).toContain('网卡名称重复');
    expect(validateNetplan(cfg({ interfaces: [ iface({ mac: 'zz:bb:cc:dd:ee:ff' }) ] })).join(' ')).toContain('MAC 地址格式无效');
    expect(validateNetplan(cfg({ interfaces: [ iface({ mtu: '10' }) ] })).join(' ')).toContain('MTU');
    expect(validateNetplan(cfg({ interfaces: [ iface({ addresses: '' }) ] })).join(' ')).toContain('至少需要一个静态 IP 地址');
    expect(validateNetplan(cfg({ interfaces: [ iface({ addresses: '192.168.1.10' }) ] })).join(' ')).toContain('IP/CIDR 格式无效');
    expect(validateNetplan(cfg({ interfaces: [ iface({ addresses: '192.168.1.10/33' }) ] })).join(' ')).toContain('IP/CIDR 格式无效');
    expect(validateNetplan(cfg({ interfaces: [ iface({ addresses: '192.168.1.10/24\n192.168.1.10/24' }) ] })).join(' ')).toContain('IP 地址重复');
  });

  test('网关、DNS、搜索域与 metric 校验', () => {
    expect(validateNetplan(cfg({ interfaces: [ iface({ gateway: 'not-an-ip' }) ] })).join(' ')).toContain('默认网关格式无效');
    expect(validateNetplan(cfg({ interfaces: [ iface({ gateway: '2001:db8::1' }) ] })).join(' ')).toContain('协议族需与网卡地址');
    expect(validateNetplan(cfg({ interfaces: [ iface({ gateway: '192.168.2.1' }) ] })).join(' ')).toContain('不在网卡地址所在网段');
    expect(validateNetplan(cfg({ interfaces: [ iface({ dns: '223.5.5.5, bad' }) ] })).join(' ')).toContain('DNS 服务器格式无效');
    expect(validateNetplan(cfg({ interfaces: [ iface({ dnsSearch: 'bad_domain' }) ] })).join(' ')).toContain('DNS 搜索域格式无效');
    expect(validateNetplan(cfg({ interfaces: [ iface({ gatewayMetric: '-1' }) ] })).join(' ')).toContain('metric 必须为');
  });

  test('网段重叠仅跨网卡检查', () => {
    expect(validateNetplan(cfg({ interfaces: [ iface({ addresses: '192.168.1.10/24\n192.168.1.20/24' }) ] }))).toEqual([]);
    const overlap = cfg({
      interfaces: [
        iface({ id: 'nic-1', name: 'eth0', addresses: '192.168.1.10/24', gateway: '192.168.1.1' }),
        iface({ id: 'nic-2', name: 'eth1', addresses: '192.168.1.20/24', gateway: '' }),
      ],
    });
    expect(validateNetplan(overlap).join(' ')).toContain('存在网段重叠');
  });

  test('附加路由校验与多默认网关 metric', () => {
    const base = cfg({
      routes: [ { id: 'r1', ifaceId: 'nic-1', to: '10.0.0.0/8', via: '192.168.1.254', metric: '100' } ],
    });
    expect(validateNetplan(base)).toEqual([]);
    expect(validateNetplan(cfg({ routes: [ { id: 'r1', ifaceId: 'missing', to: '10.0.0.0/8', via: '192.168.1.254', metric: '' } ] })).join(' ')).toContain('必须选择所在网卡');
    expect(validateNetplan(cfg({ routes: [ { id: 'r1', ifaceId: 'nic-1', to: 'bad', via: '192.168.1.254', metric: '' } ] })).join(' ')).toContain('目标网段格式无效');
    expect(validateNetplan(cfg({ routes: [ { id: 'r1', ifaceId: 'nic-1', to: '10.0.0.0/8', via: 'bad', metric: '' } ] })).join(' ')).toContain('下一跳格式无效');
    expect(validateNetplan(cfg({ routes: [ { id: 'r1', ifaceId: 'nic-1', to: '10.0.0.0/8', via: '2001:db8::1', metric: '' } ] })).join(' ')).toContain('协议族不一致');
    expect(validateNetplan(cfg({ routes: [ { id: 'r1', ifaceId: 'nic-1', to: '10.0.0.0/8', via: '192.168.1.254', metric: 'abc' } ] })).join(' ')).toContain('metric 必须为');

    const twoGw = cfg({
      interfaces: [
        iface({ id: 'nic-1', name: 'eth0', addresses: '192.168.1.10/24', gateway: '192.168.1.1' }),
        iface({ id: 'nic-2', name: 'eth1', addresses: '10.0.0.10/24', gateway: '10.0.0.1' }),
      ],
    });
    expect(validateNetplan(twoGw).join(' ')).toContain('同一协议族存在多个默认网关');
    expect(validateNetplan({
      ...twoGw,
      interfaces: [
        iface({ id: 'nic-1', name: 'eth0', addresses: '192.168.1.10/24', gateway: '192.168.1.1', gatewayMetric: '100' }),
        iface({ id: 'nic-2', name: 'eth1', addresses: '10.0.0.10/24', gateway: '10.0.0.1', gatewayMetric: '200' }),
      ],
    })).toEqual([]);
  });
});

describe('Netplan YAML 与命令生成', () => {
  test('默认配置输出', () => {
    const out = buildNetplanYaml(DEFAULT_NETPLAN_INPUT);
    expect(out).toContain('# /etc/netplan/01-netcfg.yaml');
    expect(out).toContain('# 由 MagicTools 生成 - netplan 静态 IP 配置');
    expect(out).toContain('network:');
    expect(out).toContain('  version: 2');
    expect(out).not.toContain('renderer:');
    expect(out).toContain('  ethernets:');
    expect(out).toContain('    eth0:');
    expect(out).toContain('      dhcp4: false');
    expect(out).toContain('      dhcp6: false');
    expect(out).toContain('      addresses:');
    expect(out).toContain('        - 192.168.1.10/24');
    expect(out).toContain('      routes:');
    expect(out).toContain('        - to: default');
    expect(out).toContain('          via: 192.168.1.1');
    expect(out).toContain('      nameservers:');
    expect(out).toContain('          - 223.5.5.5');
    expect(out).toContain('          - 119.29.29.29');
  });

  test('renderer、MAC、MTU、optional、DNS 搜索域与附加路由', () => {
    const out = buildNetplanYaml(cfg({
      filename: '99-custom.yaml',
      renderer: 'networkd',
      interfaces: [ iface({
        mac: 'aa:bb:cc:dd:ee:ff', mtu: '1500', optional: true, dnsSearch: 'example.com corp.local',
      }) ],
      routes: [ { id: 'r1', ifaceId: 'nic-1', to: '10.10.0.0/16', via: '192.168.1.254', metric: '100' } ],
    }));
    expect(out).toContain('# /etc/netplan/99-custom.yaml');
    expect(out).toContain('  renderer: networkd');
    expect(out).toContain('      match:');
    expect(out).toContain('        macaddress: "aa:bb:cc:dd:ee:ff"');
    expect(out).toContain('      mtu: 1500');
    expect(out).toContain('      optional: true');
    expect(out).toContain('        - to: 10.10.0.0/16');
    expect(out).toContain('          via: 192.168.1.254');
    expect(out).toContain('          metric: 100');
    expect(out).toContain('        search:');
    expect(out).toContain('          - example.com');
  });

  test('双栈与 IPv6 默认路由', () => {
    const p = NETPLAN_PRESETS.find((x) => x.key === 'dualstack')!;
    const out = buildNetplanYaml(presetToInput(p));
    expect(out).toContain('        - 192.168.1.10/24');
    expect(out).toContain('        - 2001:db8::10/64');
    expect(out).toContain('        - to: default');
    expect(out).toContain('        - to: "::/0"');
    expect(out).toContain('          via: 2001:db8::1');
    expect(out).toContain('          - 2400:3200::1');
  });

  test('预设均合法且结果随预设变化', () => {
    expect(NETPLAN_PRESETS.length).toBe(5);
    for (const p of NETPLAN_PRESETS) {
      expect(validateNetplan(presetToInput(p))).toEqual([]);
    }
    const dual = buildNetplanYaml(presetToInput(NETPLAN_PRESETS[1]));
    expect(dual).toContain('    eth1:');
    expect(dual).toContain('        - 192.168.100.10/24');
    const vip = buildNetplanYaml(presetToInput(NETPLAN_PRESETS[2]));
    expect(vip).toContain('        - 192.168.1.20/24');
    const routes = buildNetplanYaml(presetToInput(NETPLAN_PRESETS[3]));
    expect(routes).toContain('        - to: 10.10.0.0/16');
    expect(routes).toContain('        - to: 172.16.0.0/12');
  });

  test('统计与应用命令', () => {
    const routesPreset = presetToInput(NETPLAN_PRESETS[3]);
    expect(summarizeNetplan(routesPreset)).toEqual({ interfaces: 1, addresses: 1, additionalRoutes: 2, defaultRoutes: 1 });
    const cmds = buildNetplanCommands(routesPreset);
    expect(cmds).toContain('ls -l /etc/netplan/');
    expect(cmds).toContain('sudo cp -a /etc/netplan');
    expect(cmds).toContain('sudo tee /etc/netplan/01-netcfg.yaml');
    expect(cmds).toContain('sudo chmod 600 /etc/netplan/01-netcfg.yaml');
    expect(cmds).toContain('sudo netplan generate');
    expect(cmds).toContain('sudo netplan try');
    expect(cmds).toContain('sudo netplan apply');
    expect(cmds).toContain('resolvectl status');
    expect(cmds).toContain('ping -c 3 223.5.5.5');
    expect(cmds).toContain('sudo cp -a /etc/netplan.bak');
  });

  test('风险提示', () => {
    const def = checkNetplanRisks(DEFAULT_NETPLAN_INPUT);
    expect(def.some((r) => r.text.includes('未指定 renderer'))).toBe(true);
    expect(overallNetplanRisk(def)).toBe('low');
    const r = checkNetplanRisks(cfg({
      renderer: 'networkd',
      filename: '99-net.yaml',
      interfaces: [ iface({ mac: 'aa:bb:cc:dd:ee:ff', dns: '' }) ],
      routes: [ { id: 'r1', ifaceId: 'nic-1', to: '10.0.0.0/8', via: '192.168.1.254', metric: '' } ],
    }));
    expect(r.some((x) => x.text.includes('MAC'))).toBe(true);
    expect(r.some((x) => x.text.includes('DNS'))).toBe(true);
    expect(r.some((x) => x.text.includes('metric'))).toBe(true);
    expect(r.some((x) => x.text.includes('01-netcfg.yaml'))).toBe(true);
    const noGw = checkNetplanRisks(cfg({ renderer: 'networkd', interfaces: [ iface({ gateway: '' }) ] }));
    expect(noGw.some((x) => x.text.includes('未配置默认网关'))).toBe(true);
    expect(overallNetplanRisk([ { level: 'high', text: 'x' } ])).toBe('high');
    expect(overallNetplanRisk([ { level: 'medium', text: 'x' } ])).toBe('medium');
  });
});
