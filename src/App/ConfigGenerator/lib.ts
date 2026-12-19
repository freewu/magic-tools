// 网络设备配置生成器: 按厂商 (Cisco / 华为 / H3C) 与配置类型生成路由器 / 交换机配置模板
export type DeviceKey = 'cisco-router' | 'cisco-switch' | 'huawei-router' | 'huawei-switch' | 'h3c-switch';
export type ConfigType = 'basic' | 'vlan' | 'ospf' | 'bgp' | 'acl' | 'nat';
export type Vendor = 'cisco' | 'huawei' | 'h3c';

export const DEVICE_LIST: Array<{ key: DeviceKey; label: string }> = [
  { key: 'cisco-router', label: 'Cisco 路由器' },
  { key: 'cisco-switch', label: 'Cisco 交换机' },
  { key: 'huawei-router', label: '华为 路由器' },
  { key: 'huawei-switch', label: '华为 交换机' },
  { key: 'h3c-switch', label: 'H3C 交换机' },
];

export const CONFIG_TYPE_LIST: Array<{ key: ConfigType; label: string }> = [
  { key: 'basic', label: '基础配置' },
  { key: 'vlan', label: 'VLAN 配置' },
  { key: 'ospf', label: 'OSPF 配置' },
  { key: 'bgp', label: 'BGP 配置' },
  { key: 'acl', label: 'ACL 配置' },
  { key: 'nat', label: 'NAT 配置' },
];

export function vendorOf(device: DeviceKey): Vendor {
  if (device.startsWith('cisco')) return 'cisco';
  if (device.startsWith('huawei')) return 'huawei';
  return 'h3c';
}

export function isSwitch(device: DeviceKey): boolean {
  return device.endsWith('-switch');
}

/** 清洗主机名: 仅保留字母、数字、- _ . */
export function sanitizeHostname(input: string, device?: DeviceKey): string {
  const cleaned = input.trim().replace(/[^A-Za-z0-9\-_.]/g, '');
  if (cleaned) return cleaned;
  return device && isSwitch(device) ? 'SW1' : 'R1';
}

type Block = (sw: boolean) => string;

const CISCO: Record<ConfigType, Block> = {
  basic: (sw) => sw
    ? [
      'spanning-tree mode rapid-pvst',
      '!',
      'vlan 10',
      ' name Users',
      'vlan 20',
      ' name Servers',
      'vlan 99',
      ' name Management',
      '!',
      'interface GigabitEthernet0/1',
      ' switchport mode trunk',
      ' switchport trunk allowed vlan 10,20,99',
      '!',
      'interface range GigabitEthernet0/2 - 23',
      ' switchport mode access',
      ' switchport access vlan 10',
      ' spanning-tree portfast',
      '!',
      'interface Vlan99',
      ' ip address 192.168.99.11 255.255.255.0',
      ' no shutdown',
      '!',
      'ip default-gateway 192.168.99.1',
      '!',
      'end',
    ].join('\n')
    : [
      'service password-encryption',
      'no ip domain-lookup',
      '!',
      'interface GigabitEthernet0/0',
      ' description LAN',
      ' ip address 192.168.1.1 255.255.255.0',
      ' no shutdown',
      '!',
      'interface GigabitEthernet0/1',
      ' description WAN',
      ' ip address 203.0.113.2 255.255.255.252',
      ' no shutdown',
      '!',
      'ip route 0.0.0.0 0.0.0.0 203.0.113.1',
      '!',
      'line con 0',
      ' logging synchronous',
      'line vty 0 4',
      ' login local',
      ' transport input ssh',
      '!',
      'end',
    ].join('\n'),
  vlan: (sw) => sw
    ? [
      'vlan 10',
      ' name Users',
      'vlan 20',
      ' name Servers',
      'vlan 99',
      ' name Management',
      '!',
      'interface GigabitEthernet0/1',
      ' switchport mode trunk',
      ' switchport trunk allowed vlan 10,20,99',
      '!',
      'interface GigabitEthernet0/2',
      ' switchport mode access',
      ' switchport access vlan 10',
      '!',
      'end',
    ].join('\n')
    : [
      '! 单臂路由: 每个 VLAN 一个子接口',
      'interface GigabitEthernet0/0',
      ' no shutdown',
      '!',
      'interface GigabitEthernet0/0.10',
      ' encapsulation dot1Q 10',
      ' ip address 192.168.10.1 255.255.255.0',
      '!',
      'interface GigabitEthernet0/0.20',
      ' encapsulation dot1Q 20',
      ' ip address 192.168.20.1 255.255.255.0',
      '!',
      'end',
    ].join('\n'),
  ospf: () => [
    'router ospf 1',
    ' router-id 1.1.1.1',
    ' network 192.168.1.0 0.0.0.255 area 0',
    ' network 203.0.113.0 0.0.0.3 area 0',
    ' passive-interface GigabitEthernet0/0',
    '!',
    'end',
  ].join('\n'),
  bgp: () => [
    'router bgp 65001',
    ' bgp router-id 1.1.1.1',
    ' neighbor 203.0.113.1 remote-as 65000',
    ' network 192.168.1.0 mask 255.255.255.0',
    ' !',
    ' address-family ipv4 unicast',
    '  neighbor 203.0.113.1 activate',
    ' exit-address-family',
    '!',
    'end',
  ].join('\n'),
  acl: () => [
    'ip access-list extended ACL-MGMT-IN',
    ' permit tcp 192.168.99.0 0.0.0.255 any eq 22',
    ' deny ip any any log',
    '!',
    'interface GigabitEthernet0/1',
    ' ip access-group ACL-MGMT-IN in',
    '!',
    'end',
  ].join('\n'),
  nat: () => [
    'interface GigabitEthernet0/0',
    ' ip nat inside',
    'interface GigabitEthernet0/1',
    ' ip nat outside',
    '!',
    'ip access-list standard NAT-INSIDE',
    ' permit 192.168.1.0 0.0.0.255',
    '!',
    'ip nat inside source list NAT-INSIDE interface GigabitEthernet0/1 overload',
    '!',
    'end',
  ].join('\n'),
};

const HUAWEI: Record<ConfigType, Block> = {
  basic: (sw) => sw
    ? [
      'vlan batch 10 20 99',
      '#',
      'interface GigabitEthernet0/0/1',
      ' port link-type trunk',
      ' port trunk allow-pass vlan 10 20 99',
      '#',
      'interface GigabitEthernet0/0/2',
      ' port link-type access',
      ' port default vlan 10',
      ' stp edged-port enable',
      '#',
      'interface Vlanif99',
      ' ip address 192.168.99.11 255.255.255.0',
      '#',
      'ip route-static 0.0.0.0 0.0.0.0 192.168.99.1',
      '#',
    ].join('\n')
    : [
      'undo info-center enable',
      '#',
      'interface GigabitEthernet0/0/0',
      ' description LAN',
      ' ip address 192.168.1.1 255.255.255.0',
      '#',
      'interface GigabitEthernet0/0/1',
      ' description WAN',
      ' ip address 203.0.113.2 255.255.255.252',
      '#',
      'ip route-static 0.0.0.0 0.0.0.0 203.0.113.1',
      '#',
      'user-interface console 0',
      ' history-command max-size 20',
      '#',
      'user-interface vty 0 4',
      ' authentication-mode aaa',
      ' protocol inbound ssh',
      '#',
      'aaa',
      ' local-user admin password irreversible-cipher ChangeMe@123',
      ' local-user admin privilege level 15',
      ' local-user admin service-type ssh',
      '#',
      'stelnet server enable',
      'ssh user admin',
      'ssh user admin authentication-type password',
      'ssh user admin service-type stelnet',
      '#',
    ].join('\n'),
  vlan: (sw) => sw
    ? [
      'vlan batch 10 20 99',
      '#',
      'vlan 10',
      ' description Users',
      'vlan 20',
      ' description Servers',
      'vlan 99',
      ' description Management',
      '#',
      'interface GigabitEthernet0/0/1',
      ' port link-type trunk',
      ' port trunk allow-pass vlan 10 20 99',
      '#',
      'interface GigabitEthernet0/0/2',
      ' port link-type access',
      ' port default vlan 10',
      '#',
      'interface Vlanif99',
      ' ip address 192.168.99.11 255.255.255.0',
      '#',
    ].join('\n')
    : [
      '! 单臂路由: 每个 VLAN 一个子接口',
      'interface GigabitEthernet0/0/0',
      '#',
      'interface GigabitEthernet0/0/0.10',
      ' dot1q termination vid 10',
      ' ip address 192.168.10.1 255.255.255.0',
      ' arp broadcast enable',
      '#',
      'interface GigabitEthernet0/0/0.20',
      ' dot1q termination vid 20',
      ' ip address 192.168.20.1 255.255.255.0',
      ' arp broadcast enable',
      '#',
    ].join('\n'),
  ospf: () => [
    'ospf 1 router-id 1.1.1.1',
    ' area 0.0.0.0',
    '  network 192.168.1.0 0.0.0.255',
    '  network 203.0.113.0 0.0.0.3',
    ' #',
    ' silent-interface GigabitEthernet0/0/0',
    '#',
  ].join('\n'),
  bgp: () => [
    'bgp 65001',
    ' router-id 1.1.1.1',
    ' peer 203.0.113.1 as-number 65000',
    ' #',
    ' ipv4-family unicast',
    '  network 192.168.1.0 255.255.255.0',
    '  peer 203.0.113.1 enable',
    ' #',
    '#',
  ].join('\n'),
  acl: () => [
    'acl 3000',
    ' rule 5 permit tcp source 192.168.99.0 0.0.0.255 destination-port eq 22',
    ' rule 10 deny ip',
    '#',
    'interface GigabitEthernet0/0/1',
    ' traffic-filter inbound acl 3000',
    '#',
  ].join('\n'),
  nat: () => [
    'acl 2000',
    ' rule 5 permit source 192.168.1.0 0.0.0.255',
    '#',
    'interface GigabitEthernet0/0/0',
    ' nat outbound 2000',
    '#',
    'interface GigabitEthernet0/0/1',
    ' nat server protocol tcp global current-interface 8080 inside 192.168.1.100 80',
    '#',
  ].join('\n'),
};

const H3C: Record<ConfigType, Block> = {
  basic: (sw) => sw
    ? [
      'vlan 10',
      ' name Users',
      'vlan 20',
      ' name Servers',
      'vlan 99',
      ' name Management',
      '#',
      'interface GigabitEthernet1/0/1',
      ' port link-type trunk',
      ' port trunk permit vlan 10 20 99',
      '#',
      'interface GigabitEthernet1/0/2',
      ' port link-type access',
      ' port access vlan 10',
      '#',
      'interface Vlan-interface99',
      ' ip address 192.168.99.11 255.255.255.0',
      '#',
      'ip route-static 0.0.0.0 0 192.168.99.1',
      '#',
    ].join('\n')
    : [
      'interface GigabitEthernet1/0/1',
      ' port link-type trunk',
      ' port trunk permit vlan 10 20 99',
      '#',
      'interface Vlan-interface99',
      ' ip address 192.168.99.11 255.255.255.0',
      '#',
    ].join('\n'),
  vlan: () => [
    'vlan 10',
    ' name Users',
    'vlan 20',
    ' name Servers',
    '#',
    'interface GigabitEthernet1/0/1',
    ' port link-type trunk',
    ' port trunk permit vlan 10 20 99',
    '#',
    'interface GigabitEthernet1/0/2',
    ' port link-type access',
    ' port access vlan 10',
    '#',
  ].join('\n'),
  ospf: () => [
    'ospf 1 router-id 1.1.1.1',
    ' area 0.0.0.0',
    '  network 192.168.1.0 0.0.0.255',
    '  network 203.0.113.0 0.0.0.3',
    ' #',
    ' silent-interface GigabitEthernet1/0/2',
    '#',
  ].join('\n'),
  bgp: () => [
    'bgp 65001',
    ' router-id 1.1.1.1',
    ' peer 203.0.113.1 as-number 65000',
    ' address-family ipv4 unicast',
    '  network 192.168.1.0 255.255.255.0',
    '  peer 203.0.113.1 enable',
    '#',
  ].join('\n'),
  acl: () => [
    'acl advanced 3000',
    ' rule 5 permit tcp source 192.168.99.0 0.0.0.255 destination-port eq 22',
    ' rule 10 deny ip',
    '#',
    'interface GigabitEthernet1/0/1',
    ' packet-filter 3000 inbound',
    '#',
  ].join('\n'),
  nat: () => [
    'acl basic 2000',
    ' rule 5 permit source 192.168.1.0 0.0.0.255',
    '#',
    'interface GigabitEthernet1/0/1',
    ' nat outbound 2000',
    '#',
    'interface GigabitEthernet1/0/2',
    ' nat server protocol tcp global current-interface 8080 inside 192.168.1.100 80',
    '#',
  ].join('\n'),
};

/** 生成配置文本 */
export function generateConfig(device: DeviceKey, type: ConfigType, hostname: string): string {
  const name = sanitizeHostname(hostname, device);
  const vendor = vendorOf(device);
  const sw = isSwitch(device);
  const head = vendor === 'cisco' ? `hostname ${name}\n!` : `sysname ${name}\n#`;
  const table = vendor === 'cisco' ? CISCO : vendor === 'huawei' ? HUAWEI : H3C;
  return `${head}\n${table[type](sw)}\n`;
}
