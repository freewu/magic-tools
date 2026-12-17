import { buildCheatSheet, cheatToCsv } from './lib';

describe('SubnetCheatSheet', () => {
  test('生成 33 行 /0 - /32', () => {
    const rows = buildCheatSheet();
    expect(rows).toHaveLength(33);
    expect(rows[0]).toMatchObject({ prefix: 0, mask: '0.0.0.0', wildcard: '255.255.255.255', total: 2 ** 32 });
    expect(rows[24]).toMatchObject({ prefix: 24, mask: '255.255.255.0', wildcard: '0.0.0.255', total: 256, usable: 254 });
    expect(rows[30]).toMatchObject({ prefix: 30, total: 4, usable: 2 });
    expect(rows[31]).toMatchObject({ prefix: 31, total: 2, usable: 2 });
    expect(rows[32]).toMatchObject({ prefix: 32, total: 1, usable: 1 });
  });

  test('CSV 导出', () => {
    const csv = cheatToCsv(buildCheatSheet().slice(24, 25));
    expect(csv.split('\n')).toHaveLength(2);
    expect(csv).toContain('/24,255.255.255.0');
  });
});
