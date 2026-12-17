import { detectCidrOverlaps, overlapReportCsv, CIDR_OVERLAP_SAMPLE } from './lib';

describe('CidrOverlap', () => {
  test('批量检测重叠与冲突组', () => {
    const r = detectCidrOverlaps(CIDR_OVERLAP_SAMPLE);
    expect(r.totalValid).toBe(6);
    expect(r.invalid).toEqual([ 'bad-cidr' ]);
    expect(r.hasOverlap).toBe(true);
    expect(r.pairs.length).toBeGreaterThan(0);
    expect(r.pairs[0]).toMatchObject({
      a: '192.168.0.0/24', b: '192.168.0.0/25', overlapStart: '192.168.0.0', overlapEnd: '192.168.0.127', overlapSize: 128,
    });
    expect(r.groups).toHaveLength(2);
    expect(r.groups[0].members).toBe(3);
    expect(r.groups[0].rangeStart).toBe('192.168.0.0');
    expect(r.groups[1].members).toBe(2);
  });

  test('无重叠与空输入', () => {
    const r = detectCidrOverlaps('10.0.0.0/25 10.0.0.128/25');
    expect(r.hasOverlap).toBe(false);
    expect(r.groups).toHaveLength(0);
    expect(detectCidrOverlaps('').rows).toHaveLength(0);
  });

  test('CSV 报告', () => {
    const r = detectCidrOverlaps('10.0.0.0/24\n10.0.0.128/25');
    const csv = overlapReportCsv(r);
    expect(csv.split('\n')[0]).toBe('Type,Network A,Network B,Range Start,Range End,Addresses');
    expect(csv).toContain('overlap,10.0.0.0/24,10.0.0.128/25,10.0.0.128,10.0.0.255,128');
  });
});
