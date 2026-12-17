import {
  parseIpv4, ipv4ToInt, intToIpv4, parseCidr, parsePrefixToken, maskToPrefix,
  subnetInfo, ipInCidr, cidrRange, rangeToCidrs, summarizeCidrs,
  parseIpv6, formatIpv6Full, formatIpv6Compressed, ipv6Mask, parseIpv6Cidr,
  prefixToMaskInt, prefixToWildcardInt, intToBinary32,
} from './netaddr';

describe('IPv4 与 CIDR 基础', () => {
  test('解析 IPv4', () => {
    expect(parseIpv4('192.168.1.1')).toEqual([192, 168, 1, 1]);
    expect(parseIpv4(' 0.0.0.0 ')).toEqual([0, 0, 0, 0]);
    expect(parseIpv4('256.1.1.1')).toBeNull();
    expect(parseIpv4('01.2.3.4')).toBeNull();
    expect(parseIpv4('1.2.3')).toBeNull();
  });

  test('整数互转', () => {
    expect(ipv4ToInt([1, 2, 3, 4])).toBe(16909060);
    expect(intToIpv4(16909060)).toBe('1.2.3.4');
    expect(intToIpv4(0xffffffff)).toBe('255.255.255.255');
  });

  test('掩码 / 前缀 / 通配符', () => {
    expect(prefixToMaskInt(24)).toBe(ipv4ToInt([255, 255, 255, 0]));
    expect(prefixToWildcardInt(24)).toBe(ipv4ToInt([0, 0, 0, 255]));
    expect(maskToPrefix(ipv4ToInt([255, 255, 255, 0]))).toBe(24);
    expect(maskToPrefix(ipv4ToInt([255, 0, 255, 0]))).toBeNull();
    expect(parsePrefixToken('/24')).toBe(24);
    expect(parsePrefixToken('255.255.0.0')).toBe(16);
    expect(parsePrefixToken('33')).toBeNull();
    expect(intToBinary32(1)).toBe('0'.repeat(31) + '1');
  });

  test('parseCidr', () => {
    expect(parseCidr('192.168.1.0/24')).toEqual({ ip: ipv4ToInt([192, 168, 1, 0]), prefix: 24 });
    expect(parseCidr('10.0.0.1/255.0.0.0')).toEqual({ ip: ipv4ToInt([10, 0, 0, 1]), prefix: 8 });
    expect(parseCidr('1.2.3.4')).toEqual({ ip: ipv4ToInt([1, 2, 3, 4]), prefix: 32 });
    expect(parseCidr('1.2.3.4/33')).toBeNull();
    expect(parseCidr('x')).toBeNull();
  });

  test('subnetInfo / ipInCidr', () => {
    const s = subnetInfo(ipv4ToInt([192, 168, 1, 130]), 24);
    expect(s.network).toBe('192.168.1.0');
    expect(s.broadcast).toBe('192.168.1.255');
    expect(s.first).toBe('192.168.1.1');
    expect(s.last).toBe('192.168.1.254');
    expect(s.total).toBe(256);
    expect(s.usable).toBe(254);
    expect(s.mask).toBe('255.255.255.0');
    expect(ipInCidr(ipv4ToInt([192, 168, 1, 9]), s.networkInt, 24)).toBe(true);
    expect(ipInCidr(ipv4ToInt([192, 168, 2, 9]), s.networkInt, 24)).toBe(false);
    expect(subnetInfo(ipv4ToInt([10, 0, 0, 1]), 31).usable).toBe(2);
    expect(subnetInfo(ipv4ToInt([10, 0, 0, 1]), 32).usable).toBe(1);
  });

  test('rangeToCidrs / summarizeCidrs', () => {
    const cidrs = summarizeCidrs([
      { network: ipv4ToInt([192, 168, 0, 0]), prefix: 24 },
      { network: ipv4ToInt([192, 168, 1, 0]), prefix: 24 },
      { network: ipv4ToInt([10, 0, 0, 0]), prefix: 8 },
    ]);
    expect(cidrs).toContainEqual({ network: ipv4ToInt([192, 168, 0, 0]), prefix: 23 });
    expect(cidrs).toContainEqual({ network: ipv4ToInt([10, 0, 0, 0]), prefix: 8 });
    expect(rangeToCidrs(0, 0xffffffff)).toEqual([{ network: 0, prefix: 0 }]);
    expect(cidrRange(ipv4ToInt([10, 0, 0, 0]), 24)).toEqual({ start: ipv4ToInt([10, 0, 0, 0]), end: ipv4ToInt([10, 0, 0, 255]) });
  });
});

describe('IPv6', () => {
  test('解析与格式化', () => {
    const v = parseIpv6('2001:db8::1');
    expect(v).not.toBeNull();
    expect(formatIpv6Full(v as bigint)).toBe('2001:0db8:0000:0000:0000:0000:0000:0001');
    expect(formatIpv6Compressed(v as bigint)).toBe('2001:db8::1');
    expect(formatIpv6Compressed(0n)).toBe('::');
    expect(formatIpv6Compressed(parseIpv6('::ffff:192.0.2.1') as bigint)).toBe('::ffff:c000:201');
    expect(parseIpv6('1:2:3:4:5:6:7:8')).toBe(parseIpv6('1:2:3:4:5:6:7:8'));
    expect(parseIpv6('1::2::3')).toBeNull();
    expect(parseIpv6('gggg::1')).toBeNull();
    expect(parseIpv6('1:2:3:4:5:6:7')).toBeNull();
  });

  test('前缀掩码与 CIDR', () => {
    expect(ipv6Mask(0)).toBe(0n);
    expect(ipv6Mask(128)).toBe((1n << 128n) - 1n);
    expect(parseIpv6Cidr('2001:db8::/32')).not.toBeNull();
    expect(parseIpv6Cidr('2001:db8::/129')).toBeNull();
    expect(parseIpv6Cidr('2001:db8::')).toEqual({ value: parseIpv6('2001:db8::'), prefix: 128 });
  });
});
