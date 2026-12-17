import { calcIpv6Subnet, IPV6_SAMPLE, IPV6_SUBNET_LIMIT } from './lib';

describe('Ipv6Subnet', () => {
  test('/32 划分 /48 子网', () => {
    const r = calcIpv6Subnet('2001:db8:1234::1/32', 48);
    if ('error' in r) throw new Error(r.error);
    expect(r.networkCompressed).toBe('2001:db8::');
    expect(r.networkFull).toBe('2001:0db8:0000:0000:0000:0000:0000:0000');
    expect(r.networkCidr).toBe('2001:db8::/32');
    expect(r.subnetCount).toBe('65536');
    expect(r.subnets).toHaveLength(IPV6_SUBNET_LIMIT);
    expect(r.subnets[0]).toMatchObject({ compressed: '2001:db8::', cidr: '2001:db8::/48' });
    expect(r.subnets[1]).toMatchObject({ compressed: '2001:db8:1::', cidr: '2001:db8:1::/48' });
    expect(r.truncated).toBe(true);
    expect(r.rangeEnd).toBe('2001:db8:ffff:ffff:ffff:ffff:ffff:ffff');
  });

  test('不指定目标前缀时只有 1 个子网', () => {
    const r = calcIpv6Subnet('2001:db8::/48');
    if ('error' in r) throw new Error(r.error);
    expect(r.targetPrefix).toBe(48);
    expect(r.subnetCount).toBe('1');
    expect(r.subnets).toHaveLength(1);
    expect(r.truncated).toBe(false);
    expect(r.totalAddresses).toBe((2n ** 80n).toString());
  });

  test('错误情况与示例', () => {
    expect(calcIpv6Subnet('bad')).toEqual({ error: 'invalidInput' });
    expect(calcIpv6Subnet('2001:db8::/48', 32)).toEqual({ error: 'targetTooSmall' });
    expect(calcIpv6Subnet('2001:db8::/48', 129)).toEqual({ error: 'invalidTarget' });
    expect(IPV6_SAMPLE.length).toBeGreaterThan(0);
  });
});
