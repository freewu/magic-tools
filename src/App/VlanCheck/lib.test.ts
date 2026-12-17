import { checkVlan, checkVlanBatch, VLAN_SAMPLE } from './lib';

describe('VlanCheck', () => {
  test('单值校验与范围识别', () => {
    expect(checkVlan('10')).toMatchObject({ valid: true, level: 'standard', vlan: 10 });
    expect(checkVlan('1').note).toContain('默认');
    expect(checkVlan('1002')).toMatchObject({ valid: true, level: 'reserved' });
    expect(checkVlan('1006')).toMatchObject({ valid: true, level: 'extended' });
    expect(checkVlan('0')).toMatchObject({ valid: false, level: 'reserved' });
    expect(checkVlan('4095')).toMatchObject({ valid: false, level: 'reserved' });
    expect(checkVlan('4096').valid).toBe(false);
    expect(checkVlan('abc').valid).toBe(false);
  });

  test('批量校验与重复标记', () => {
    const s = checkVlanBatch(VLAN_SAMPLE);
    expect(s.total).toBe(9);
    expect(s.rows.filter((r) => r.valid)).toHaveLength(6);
    expect(s.duplicates).toBe(1);
    expect(s.rows[8].duplicate).toBe(true);
    expect(s.reserved).toBe(5);
  });
});
