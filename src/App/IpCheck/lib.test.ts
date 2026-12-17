import { classifyIpv4, classifyIpv4Batch, IP_CHECK_SAMPLE } from './lib';

describe('IpCheck', () => {
  test('分类各类 IPv4 地址', () => {
    expect(classifyIpv4('8.8.8.8')).toMatchObject({ category: 'public', range: '其余地址空间' });
    expect(classifyIpv4('192.168.1.1')).toMatchObject({ category: 'private', range: '192.168.0.0/16', rfc: 'RFC 1918' });
    expect(classifyIpv4('172.16.0.1').category).toBe('private');
    expect(classifyIpv4('172.31.255.255').category).toBe('private');
    expect(classifyIpv4('172.32.0.1').category).toBe('public');
    expect(classifyIpv4('100.64.0.1')).toMatchObject({ category: 'cgnat', range: '100.64.0.0/10' });
    expect(classifyIpv4('100.128.0.1').category).toBe('public');
    expect(classifyIpv4('127.0.0.1').category).toBe('loopback');
    expect(classifyIpv4('169.254.1.1').category).toBe('link-local');
    expect(classifyIpv4('224.0.0.1').category).toBe('multicast');
    expect(classifyIpv4('192.0.2.1')).toMatchObject({ category: 'documentation', range: '192.0.2.0/24' });
    expect(classifyIpv4('203.0.113.5').category).toBe('documentation');
    expect(classifyIpv4('198.18.0.1').category).toBe('benchmark');
    expect(classifyIpv4('255.255.255.255').category).toBe('broadcast');
    expect(classifyIpv4('240.0.0.1').category).toBe('reserved');
    expect(classifyIpv4('999.1.1.1').category).toBe('invalid');
    expect(classifyIpv4(' 8.8.4.4 ').ip).toBe('8.8.4.4');
  });

  test('批量分类汇总', () => {
    const r = classifyIpv4Batch(IP_CHECK_SAMPLE);
    expect(r.rows).toHaveLength(12);
    expect(r.invalid).toEqual([ '999.1.1.1' ]);
    expect(r.summary.private).toBe(3);
    expect(r.summary.documentation).toBe(1);
    expect(r.summary.public).toBe(1);
    expect(r.summary.invalid).toBe(1);
    expect(classifyIpv4Batch('').rows).toHaveLength(0);
  });
});
