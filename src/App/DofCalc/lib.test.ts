import {
  APERTURES,
  FILM_FORMATS,
  FOCAL_LENGTHS,
  calcDof,
  dofRangeText,
  formatDistance,
  formatOf,
} from './lib';

describe('景深计算器 纯逻辑', () => {
  test('预设数据: 7 种画幅 + 焦距 / 光圈列表', () => {
    expect(FILM_FORMATS.map((f) => f.id)).toEqual([ '35mm', '645', '66', '67', '69', '4x5', '8x10' ]);
    expect(formatOf('35mm')?.coc).toBe(0.03);
    expect(formatOf('8x10')?.coc).toBe(0.3);
    expect(formatOf('nope')).toBeUndefined();
    expect(FOCAL_LENGTHS[0].value).toBe(14);
    expect(FOCAL_LENGTHS[FOCAL_LENGTHS.length - 1].value).toBe(600);
    expect(APERTURES.map((a) => a.value)).toEqual([ 1.4, 2, 2.8, 3.5, 4, 5.6, 8, 11, 16, 22, 32 ]);
  });

  test('默认参数 35mm / 50mm / f8 / 5m', () => {
    const r = calcDof({ formatId: '35mm', focalLength: 50, aperture: 8, focusDistance: 5 })!;
    expect(r.hyperfocal).toBeCloseTo(10.4667, 3);
    expect(r.nearLimit).toBeCloseTo(3.3894, 3);
    expect(r.farLimit).toBeCloseTo(9.5274, 3);
    expect(r.totalDof).toBeCloseTo(6.1381, 3);
    expect(r.coc).toBe(0.03);
    expect(r.sensor).toBe('36 × 24');
    expect(dofRangeText(r)).toBe('6.14 m');
  });

  test('对焦距离超过超焦距时远景深到无穷远', () => {
    const r = calcDof({ formatId: '35mm', focalLength: 50, aperture: 8, focusDistance: 20 })!;
    expect(r.hyperfocal).toBeCloseTo(10.4667, 3);
    expect(r.nearLimit).toBeCloseTo(6.8606, 3);
    expect(r.farLimit).toBe(Infinity);
    expect(r.totalDof).toBe(Infinity);
    expect(dofRangeText(r)).toBe('6.86 m — 无穷远');
    expect(formatDistance(r.farLimit)).toBe('无穷远');
    expect(formatDistance(r.farLimit, 'Infinity')).toBe('Infinity');
  });

  test('长焦大光圈: 85mm f/1.4 5m 景深很浅', () => {
    const r = calcDof({ formatId: '35mm', focalLength: 85, aperture: 1.4, focusDistance: 5 })!;
    expect(r.hyperfocal).toBeCloseTo(172.1088, 2);
    expect(r.totalDof).toBeCloseTo(0.28595, 5);
    expect(dofRangeText(r)).toBe('28.6 cm');
  });

  test('微距级极浅景深落到毫米', () => {
    const r = calcDof({ formatId: '35mm', focalLength: 200, aperture: 2.8, focusDistance: 0.5 })!;
    expect(r.totalDof).toBeCloseTo(0.00063, 6);
    expect(dofRangeText(r)).toBe('0.6 mm');
  });

  test('画幅越大(弥散圆越大) 超焦距越短、景深越深', () => {
    const small = calcDof({ formatId: '35mm', focalLength: 50, aperture: 8, focusDistance: 5 })!;
    const big = calcDof({ formatId: '8x10', focalLength: 50, aperture: 8, focusDistance: 5 })!;
    expect(big.hyperfocal).toBeLessThan(small.hyperfocal);
    expect(big.totalDof).toBe(Infinity);
    expect(dofRangeText(big)).toBe('86.9 cm — 无穷远');
  });

  test('非法输入返回 null', () => {
    expect(calcDof({ formatId: '35mm', focalLength: 0, aperture: 8, focusDistance: 5 })).toBeNull();
    expect(calcDof({ formatId: '35mm', focalLength: 50, aperture: -1, focusDistance: 5 })).toBeNull();
    expect(calcDof({ formatId: '35mm', focalLength: 50, aperture: 8, focusDistance: 0 })).toBeNull();
    expect(calcDof({ formatId: 'unknown', focalLength: 50, aperture: 8, focusDistance: 5 })).toBeNull();
  });

  test('formatDistance 单位分级', () => {
    expect(formatDistance(1500)).toBe('1.50 km');
    expect(formatDistance(10.4667)).toBe('10.47 m');
    expect(formatDistance(1)).toBe('1.00 m');
    expect(formatDistance(0.05)).toBe('5.0 cm');
    expect(formatDistance(0.01)).toBe('1.0 cm');
    expect(formatDistance(0.00063)).toBe('0.6 mm');
    expect(formatDistance(0)).toBe('0.0 mm');
  });
});
