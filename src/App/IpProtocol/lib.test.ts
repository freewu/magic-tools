import { lookupProtocol, protocolNameByNumber, IP_PROTOCOLS, PROTOCOL_QUICK } from './lib';

describe('IpProtocol', () => {
  test('按协议号查询', () => {
    const r = lookupProtocol('6');
    expect(r.exact?.keyword).toBe('TCP');
    expect(r.matches).toHaveLength(1);
    expect(lookupProtocol('17').exact?.name).toContain('User Datagram');
    expect(lookupProtocol('999').matches).toHaveLength(0);
  });

  test('按名称/关键字查询', () => {
    const icmp = lookupProtocol('icmp');
    expect(icmp.matches.map((m) => m.number)).toEqual([ 1, 58 ]);
    expect(lookupProtocol('GRE').exact?.number).toBe(47);
    expect(lookupProtocol('').matches).toBe(IP_PROTOCOLS);
    expect(lookupProtocol('ethernet').matches).toHaveLength(1);
  });

  test('协议名称映射与快速查询', () => {
    expect(protocolNameByNumber(47)).toBe('47 (GRE)');
    expect(protocolNameByNumber(250)).toBe('250');
    expect(PROTOCOL_QUICK.length).toBeGreaterThan(0);
  });
});
