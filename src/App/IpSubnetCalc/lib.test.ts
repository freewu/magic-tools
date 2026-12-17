import { calcSubnet, ipClassOf, formatSubnetText, SUBNET_PRESETS, intToIpv4 } from './lib';
import { ipv4ToInt } from '../../lib/netaddr';

describe('IpSubnetCalc', () => {
  test('计算 /24 子网', () => {
    const r = calcSubnet('192.168.1.130/24');
    expect(r).not.toBeNull();
    expect(r!.network).toBe('192.168.1.0');
    expect(r!.broadcast).toBe('192.168.1.255');
    expect(r!.first).toBe('192.168.1.1');
    expect(r!.last).toBe('192.168.1.254');
    expect(r!.usable).toBe(254);
    expect(r!.mask).toBe('255.255.255.0');
    expect(r!.wildcard).toBe('0.0.0.255');
    expect(r!.networkBits).toBe('11000000101010000000000100000000');
  });

  test('纯 IP + 点分掩码', () => {
    const r = calcSubnet('172.16.5.1', '255.255.0.0');
    expect(r!.prefix).toBe(16);
    expect(r!.network).toBe('172.16.0.0');
    expect(r!.networkClass).toBe('B');
  });

  test('非法输入返回 null', () => {
    expect(calcSubnet('', '24')).toBeNull();
    expect(calcSubnet('999.1.1.1/24')).toBeNull();
    expect(calcSubnet('10.0.0.1/33')).toBeNull();
    expect(calcSubnet('10.0.0.1', 'abc')).toBeNull();
  });

  test('地址类别与文本输出', () => {
    expect(ipClassOf(ipv4ToInt([10, 0, 0, 1]))).toBe('A');
    expect(ipClassOf(ipv4ToInt([224, 0, 0, 1]))).toContain('D');
    expect(formatSubnetText(calcSubnet('192.168.1.0/24')!)).toContain('可用主机数: 254');
    expect(SUBNET_PRESETS.length).toBeGreaterThan(0);
    expect(intToIpv4(1)).toBe('0.0.0.1');
  });
});
