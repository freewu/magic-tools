import { planDhcpPool, dhcpSummaryText, reservedToCidrs, DHCP_SAMPLE, DHCP_ERROR_TEXT } from './lib';

describe('DhcpPool', () => {
  test('默认示例计算可用地址数', () => {
    const r = planDhcpPool(DHCP_SAMPLE);
    expect(r.errors).toEqual([]);
    expect(r.cidr).toBe('192.168.10.0/24');
    expect(r.subnetSize).toBe(256);
    expect(r.gatewayValid).toBe(true);
    expect(r.poolSize).toBe(101);
    expect(r.usable).toBe(95);
    expect(r.reservedInPool).toBe(6);
    expect(r.reserved).toHaveLength(4);
    expect(r.reserved[0]).toMatchObject({ start: 0xc0a80a01, count: 1, inPool: false, valid: true });
    expect(reservedToCidrs(r)).toEqual([ '192.168.10.150/32', '192.168.10.151/32', '192.168.10.160/30' ]);
    expect(dhcpSummaryText(r)).toContain('可用 95');
    expect(DHCP_ERROR_TEXT.invalidCidr).toBeTruthy();
  });

  test('网关在池内会被自动扣除', () => {
    const r = planDhcpPool({
      cidr: '192.168.1.0/24',
      gateway: '192.168.1.1',
      start: '192.168.1.1',
      end: '192.168.1.10',
      excludedText: '192.168.1.5\n192.168.1.5',
    });
    expect(r.errors).toEqual([]);
    expect(r.poolSize).toBe(10);
    expect(r.reservedInPool).toBe(2);
    expect(r.usable).toBe(8);
    expect(r.reserved[0].inPool).toBe(true);
  });

  test('校验错误与告警', () => {
    const bad = planDhcpPool({ cidr: 'bad', gateway: '1.1.1.1', start: '', end: '' });
    expect(bad.errors).toContain('invalidCidr');
    const outside = planDhcpPool({
      cidr: '192.168.1.0/24', gateway: '192.168.2.1', start: '192.168.1.100', end: '192.168.1.50', excludedText: '10.0.0.1\nbad-excl',
    });
    expect(outside.errors).toContain('invalidGateway');
    expect(outside.errors).toContain('rangeReversed');
    expect(outside.warnings).toContain('exclusionOutsideSubnet:10.0.0.1');
    expect(outside.invalidExclusions).toEqual([ 'bad-excl' ]);
    const netGw = planDhcpPool({ cidr: '192.168.1.0/24', gateway: '192.168.1.0', start: '192.168.1.100', end: '192.168.1.200' });
    expect(netGw.errors).toContain('gatewayIsNetworkOrBroadcast');
    const edge = planDhcpPool({ cidr: '192.168.1.0/24', gateway: '192.168.1.1', start: '192.168.1.0', end: '192.168.1.255' });
    expect(edge.errors).toContain('poolIncludesNetworkOrBroadcast');
  });
});
