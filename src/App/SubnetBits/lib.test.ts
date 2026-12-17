import { buildSubnetBits, BITS_SAMPLES } from './lib';

describe('SubnetBits', () => {
  test('IPv4 逐比特', () => {
    const r = buildSubnetBits('192.168.1.10/24');
    expect(r).not.toBeNull();
    expect(r!.family).toBe('IPv4');
    expect(r!.bits).toHaveLength(32);
    expect(r!.bits.filter((b) => b.isNetwork)).toHaveLength(24);
    expect(r!.addressBinary).toBe('11000000101010000000000100001010');
    expect(r!.networkCidr).toBe('192.168.1.0/24');
    expect(r!.bits[0]).toMatchObject({ bit: '1', isNetwork: true, position: 32, group: 0 });
    expect(r!.bits[31]).toMatchObject({ bit: '0', isNetwork: false, group: 3 });
  });

  test('IPv6 逐比特', () => {
    const r = buildSubnetBits('2001:db8::1/64');
    expect(r).not.toBeNull();
    expect(r!.family).toBe('IPv6');
    expect(r!.bits).toHaveLength(128);
    expect(r!.bits.filter((b) => b.isNetwork)).toHaveLength(64);
    expect(r!.networkCidr).toBe('2001:db8::/64');
    expect(r!.bits[0].bit).toBe('0');
    expect(r!.bits[2].bit).toBe('1');
    expect(r!.bits[127].bit).toBe('1');
  });

  test('非法输入与示例', () => {
    expect(buildSubnetBits('')).toBeNull();
    expect(buildSubnetBits('999.1.1.1/24')).toBeNull();
    expect(buildSubnetBits('2001:db8::/129')).toBeNull();
    expect(BITS_SAMPLES.length).toBeGreaterThan(0);
  });
});
