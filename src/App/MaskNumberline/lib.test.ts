import { calcNumberline, maskBitStrip, NUMBERLINE_PREFIXES } from './lib';

describe('MaskNumberline', () => {
  test('父网段与两个子网段', () => {
    const r = calcNumberline('192.168.1.130', 25);
    expect(r).not.toBeNull();
    expect(r!.parentPrefix).toBe(24);
    expect(r!.parentStart).toBe('192.168.1.0');
    expect(r!.parentEnd).toBe('192.168.1.255');
    expect(r!.segments).toHaveLength(2);
    expect(r!.segments[0]).toMatchObject({ start: '192.168.1.0', end: '192.168.1.127', isCurrent: false });
    expect(r!.segments[1]).toMatchObject({ start: '192.168.1.128', end: '192.168.1.255', isCurrent: true });
    expect(r!.network).toBe('192.168.1.128');
    expect(r!.ipPositionPercent).toBeCloseTo((130 / 256) * 100, 5);
    expect(r!.cutBitPosition).toBe(8);
  });

  test('/0 与非法输入', () => {
    const r = calcNumberline('10.0.0.1', 0);
    expect(r!.segments).toHaveLength(1);
    expect(r!.segments[0].widthPercent).toBe(100);
    expect(r!.cutBitPosition).toBeNull();
    expect(calcNumberline('bad', 24)).toBeNull();
    expect(calcNumberline('10.0.0.1', 33)).toBeNull();
  });

  test('掩码位串与快捷前缀', () => {
    expect(maskBitStrip(8)).toBe('11111111' + '0'.repeat(24));
    expect(maskBitStrip(32)).toBe('1'.repeat(32));
    expect(NUMBERLINE_PREFIXES.length).toBeGreaterThan(0);
  });
});
