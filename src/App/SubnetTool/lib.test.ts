import { splitSubnet, splitToCsv, MAX_SPLIT_SUBNETS } from './lib';

describe('SubnetTool', () => {
  test('/24 划分为 4 个 /26', () => {
    const r = splitSubnet('192.168.1.0/24', 26);
    expect('rows' in r).toBe(true);
    if (!('rows' in r)) return;
    expect(r.count).toBe(4);
    expect(r.rows.map((x) => x.network)).toEqual([
      '192.168.1.0', '192.168.1.64', '192.168.1.128', '192.168.1.192',
    ]);
    expect(r.rows[0].broadcast).toBe('192.168.1.63');
    expect(r.rows[3].last).toBe('192.168.1.254');
    expect(r.rows[0].usable).toBe(62);
    expect(splitToCsv(r)).toContain('Index,Network');
  });

  test('相同前缀只有一个子网', () => {
    const r = splitSubnet('10.0.0.0/8', 8);
    if (!('rows' in r)) throw new Error('unexpected');
    expect(r.count).toBe(1);
    expect(r.rows[0].network).toBe('10.0.0.0');
  });

  test('错误情况', () => {
    expect(splitSubnet('bad', 24)).toEqual({ error: 'invalidCidr' });
    expect(splitSubnet('10.0.0.0/24', 16)).toEqual({ error: 'prefixTooSmall' });
    expect(splitSubnet('10.0.0.0/24', 33)).toEqual({ error: 'invalidPrefix' });
    expect(splitSubnet('10.0.0.0/8', 24)).toEqual({ error: 'tooMany' });
    expect(MAX_SPLIT_SUBNETS).toBe(1024);
  });
});
