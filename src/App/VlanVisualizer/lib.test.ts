import { parseVlanPortLine, visualizeVlans, VLAN_VIS_SAMPLE, VLAN_DOMAIN_COLORS } from './lib';

describe('VlanVisualizer', () => {
  test('单行解析 access / trunk', () => {
    expect(parseVlanPortLine('Gi0/1 access 10')).toEqual({ port: 'Gi0/1', mode: 'access', vlan: 10, allowed: [ 10 ] });
    expect(parseVlanPortLine('Gi0/24 trunk 20,10,20')).toEqual({ port: 'Gi0/24', mode: 'trunk', vlan: null, allowed: [ 10, 20 ] });
    expect(parseVlanPortLine('Gi0/1 access 4095')).toBeNull();
    expect(parseVlanPortLine('Gi0/1 access 0')).toBeNull();
    expect(parseVlanPortLine('Gi0/1 hybrid 10')).toBeNull();
    expect(parseVlanPortLine('Gi0/1 trunk a,b')).toBeNull();
  });

  test('广播域与 Trunk 统计', () => {
    const r = visualizeVlans(VLAN_VIS_SAMPLE);
    expect(r.ports).toHaveLength(6);
    expect(r.domains.map((d) => d.vlan)).toEqual([ 10, 20, 30 ]);
    expect(r.domains[0]).toEqual({ vlan: 10, accessPorts: [ 'Gi0/1', 'Gi0/2' ], trunkPorts: [ 'Gi0/24' ] });
    expect(r.domains[2].accessPorts).toEqual([ 'Gi0/5' ]);
    expect(r.broadcastDomainCount).toBe(3);
    expect(r.trunkPorts).toEqual([ 'Gi0/24' ]);
    expect(r.trunkVlans).toEqual([ 10, 20, 30 ]);
  });

  test('非法行、重复端口与空输入', () => {
    const r = visualizeVlans('Gi0/1 access 10\nGi0/1 access 20\nbad line');
    expect(r.invalid).toEqual([ 'bad line' ]);
    expect(r.errors).toEqual([ 'Gi0/1' ]);
    expect(r.ports).toHaveLength(1);
    expect(visualizeVlans('').domains).toHaveLength(0);
    expect(VLAN_DOMAIN_COLORS.length).toBeGreaterThan(0);
  });
});
