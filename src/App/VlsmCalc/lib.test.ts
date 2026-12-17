import { parseVlsmLines, prefixForHosts, allocateVlsm, vlsmToText, VLSM_SAMPLE } from './lib';

describe('VlsmCalc', () => {
  test('解析主机数需求', () => {
    const p = parseVlsmLines(`${VLSM_SAMPLE}\n10\nbad line\n0`);
    expect(p.requests).toHaveLength(4);
    expect(p.requests[0]).toEqual({ name: '办公网', hosts: 100 });
    expect(p.requests[3].name).toBe('Subnet1');
    expect(p.invalid).toEqual([ 'bad line', '0' ]);
  });

  test('前缀选择', () => {
    expect(prefixForHosts(1, 0)).toBe(32);
    expect(prefixForHosts(2, 0)).toBe(31);
    expect(prefixForHosts(3, 0)).toBe(29);
    expect(prefixForHosts(100, 0)).toBe(25);
    expect(prefixForHosts(300, 24)).toBeNull();
  });

  test('VLSM 分配与剩余空间', () => {
    const reqs = parseVlsmLines(VLSM_SAMPLE).requests;
    const r = allocateVlsm('192.168.1.0/24', reqs);
    if ('error' in r) throw new Error(r.error);
    expect(r.rows).toHaveLength(3);
    expect(r.rows[0]).toMatchObject({ name: '办公网', cidr: '192.168.1.0/25', first: '192.168.1.1', last: '192.168.1.126' });
    expect(r.rows[1]).toMatchObject({ name: '服务器区', cidr: '192.168.1.128/26' });
    expect(r.rows[2]).toMatchObject({ name: '会议室', cidr: '192.168.1.192/27' });
    expect(r.freeCidrs).toEqual([{ cidr: '192.168.1.224/27', total: 32 }]);
    expect(vlsmToText(r)).toContain('办公网: 192.168.1.0/25');
  });

  test('容量与错误校验', () => {
    expect(allocateVlsm('bad', [ { name: 'a', hosts: 1 } ])).toEqual({ error: 'invalidCidr' });
    expect(allocateVlsm('10.0.0.0/24', [])).toEqual({ error: 'empty' });
    expect(allocateVlsm('10.0.0.0/24', [ { name: 'a', hosts: 300 } ])).toEqual({ error: 'tooLarge', detail: 'a' });
    expect(allocateVlsm('10.0.0.0/24', [ { name: 'a', hosts: 200 }, { name: 'b', hosts: 100 } ])).toEqual({ error: 'noSpace', detail: 'b' });
  });
});
