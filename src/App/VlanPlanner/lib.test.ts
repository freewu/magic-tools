import { planVlans, buildVlanConfig, planToCsv, MAX_VLAN_PLAN } from './lib';

describe('VlanPlanner', () => {
  test('自动按数量切分', () => {
    const r = planVlans('192.168.0.0/16', 10, 4);
    if ('error' in r) throw new Error(r.error);
    expect(r.newPrefix).toBe(18);
    expect(r.rows).toHaveLength(4);
    expect(r.rows[0]).toMatchObject({ vlanId: 10, name: 'VLAN10', network: '192.168.0.0', cidr: '192.168.0.0/18', first: '192.168.0.1' });
    expect(r.rows[3].network).toBe('192.168.192.0');
  });

  test('指定目标前缀', () => {
    const r = planVlans('10.0.0.0/8', 100, 3, 24);
    if ('error' in r) throw new Error(r.error);
    expect(r.rows.map((x) => x.network)).toEqual([ '10.0.0.0', '10.0.1.0', '10.0.2.0' ]);
    expect(r.rows[0].usable).toBe(254);
  });

  test('错误情况', () => {
    expect(planVlans('bad', 1, 1)).toEqual({ error: 'invalidCidr' });
    expect(planVlans('10.0.0.0/8', 1, 0)).toEqual({ error: 'invalidCount' });
    expect(planVlans('10.0.0.0/8', 4094, 2)).toEqual({ error: 'vlanOverflow' });
    expect(planVlans('10.0.0.0/16', 1, 4, 8)).toEqual({ error: 'prefixTooSmall' });
    expect(planVlans('10.0.0.0/24', 1, 4, 24)).toEqual({ error: 'notEnoughSubnets' });
    expect(planVlans('10.0.0.0/8', 1, 1, 40)).toEqual({ error: 'invalidPrefix' });
    expect(MAX_VLAN_PLAN).toBe(256);
  });

  test('配置与 CSV', () => {
    const r = planVlans('10.0.0.0/8', 10, 1, 24);
    if ('error' in r) throw new Error(r.error);
    const cisco = buildVlanConfig(r.rows, 'cisco');
    expect(cisco).toContain('vlan 10');
    expect(cisco).toContain('interface Vlan10');
    expect(cisco).toContain('ip address 10.0.0.1 255.255.255.0');
    const huawei = buildVlanConfig(r.rows, 'huawei');
    expect(huawei).toContain('interface Vlanif10');
    expect(huawei).toContain('ip address 10.0.0.1 24');
    expect(planToCsv(r.rows)).toContain('VLAN ID,Name');
    expect(buildVlanConfig([], 'cisco')).toBe('');
  });
});
