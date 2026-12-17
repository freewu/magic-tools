import { summarizeRoutes, ROUTE_SAMPLE } from './lib';

describe('RouteSum', () => {
  test('合并相邻与重复网段', () => {
    const r = summarizeRoutes(ROUTE_SAMPLE);
    expect(r.inputRows).toHaveLength(6);
    expect(r.invalid).toHaveLength(0);
    expect(r.summary.map((s) => s.cidr)).toEqual([ '10.0.0.0/24', '192.168.0.0/22' ]);
    expect(r.summary[1].total).toBe(1024);
  });

  test('非法输入与空输入', () => {
    const r = summarizeRoutes('bad 192.168.1.1/33 10.0.0.0/8');
    expect(r.invalid).toEqual([ 'bad', '192.168.1.1/33' ]);
    expect(r.summary).toHaveLength(1);
    expect(r.summary[0].cidr).toBe('10.0.0.0/8');
    expect(summarizeRoutes('').summary).toHaveLength(0);
  });

  test('非相邻网段不可合并', () => {
    const r = summarizeRoutes('192.168.0.0/24\n192.168.2.0/24');
    expect(r.summary.map((s) => s.cidr)).toEqual([ '192.168.0.0/24', '192.168.2.0/24' ]);
  });
});
