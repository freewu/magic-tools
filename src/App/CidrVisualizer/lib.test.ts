import { visualizeCidrs, CIDR_COLORS, CIDR_VIS_SAMPLE } from './lib';

describe('CidrVisualizer', () => {
  test('色块定位与重叠检测', () => {
    const r = visualizeCidrs(CIDR_VIS_SAMPLE);
    expect(r.bars).toHaveLength(5);
    expect(r.bars[0].cidr).toBe('192.168.0.0/24');
    expect(r.bars[0].leftPercent).toBe(0);
    expect(r.bars[0].widthPercent).toBeCloseTo(33.333, 2);
    expect(r.overlapPairs).toHaveLength(2);
    expect(r.overlapPairs[0].overlapSize).toBe(128);
    expect(r.totalAssigned).toBe(256 + 128 + 256 + 128 + 256);
    expect(r.unionSize).toBe(768);
    expect(r.overlapSize).toBe(256);
    expect(r.spanStart).toBe('192.168.0.0');
    expect(r.spanEnd).toBe('192.168.2.255');
    expect(r.utilizationPercent).toBeCloseTo(100, 5);
  });

  test('非法与空输入', () => {
    const r = visualizeCidrs('bad\n10.0.0.0/8');
    expect(r.invalid).toEqual([ 'bad' ]);
    expect(r.bars).toHaveLength(1);
    const empty = visualizeCidrs('');
    expect(empty.bars).toHaveLength(0);
    expect(empty.spanSize).toBe(0);
    expect(CIDR_COLORS.length).toBeGreaterThan(0);
  });

  test('跨大范围利用率', () => {
    const r = visualizeCidrs('10.0.0.0/24\n10.0.1.0/24');
    expect(r.bars[1].leftPercent).toBeCloseTo(50, 5);
    expect(r.unionSize).toBe(512);
    expect(r.spanSize).toBe(512);
    expect(r.bars[0].overlapWith).toEqual([]);
  });
});
