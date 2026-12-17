import { parseAsn, toAsdot, checkAsn, checkAsBatch, buildBgpConfig, AS_SAMPLE } from './lib';

describe('AsCheck', () => {
  test('解析 ASN 与 asdot', () => {
    expect(parseAsn('65001')).toBe(65001);
    expect(parseAsn('AS65001')).toBe(65001);
    expect(parseAsn('1.10')).toBe(65546);
    expect(parseAsn('4294967296')).toBeNull();
    expect(parseAsn('abc')).toBeNull();
    expect(toAsdot(65546)).toBe('1.10');
    expect(toAsdot(65001)).toBe('0.65001');
  });

  test('范围分类', () => {
    expect(checkAsn('65001')).toMatchObject({ valid: true, kind: 'private', asn: 65001 });
    expect(checkAsn('64512')).toMatchObject({ valid: true, kind: 'private' });
    expect(checkAsn('4200000000')).toMatchObject({ valid: true, kind: 'private' });
    expect(checkAsn('23456')).toMatchObject({ valid: false, kind: 'reserved' });
    expect(checkAsn('0')).toMatchObject({ valid: false, kind: 'reserved' });
    expect(checkAsn('4294967295')).toMatchObject({ valid: false, kind: 'reserved' });
    expect(checkAsn('64496')).toMatchObject({ valid: true, kind: 'documentation' });
    expect(checkAsn('65536')).toMatchObject({ valid: true, kind: 'documentation' });
    expect(checkAsn('65552')).toMatchObject({ valid: true, kind: 'public' });
    expect(checkAsn('99999999999')).toMatchObject({ valid: false, kind: 'invalid' });
  });

  test('批量校验与 BGP 配置', () => {
    const r = checkAsBatch(AS_SAMPLE);
    expect(r.rows).toHaveLength(7);
    expect(r.valid).toBe(4);
    expect(r.privateCount).toBe(3);
    const cisco = buildBgpConfig(65001, '203.0.113.2', 'cisco');
    expect(cisco).toContain('router bgp 65001');
    expect(cisco).toContain('neighbor 203.0.113.2 remote-as 65001');
    const huawei = buildBgpConfig(65001, '203.0.113.2', 'huawei');
    expect(huawei).toContain('peer 203.0.113.2 as-number 65001');
  });
});
