import {
  BANDWIDTH_REFERENCE, BANDWIDTH_UNITS, BDP_PRESETS, MSS_BYTES, RTT_REFERENCE, TCP_WINDOW_MAX,
  calcBdp, formatBandwidth, formatBits, formatBytesIec, formatInt, formatValue,
} from './lib';

describe('BDP 计算', () => {
  test('100 Mbit/s × 40 ms = 4 Mbit = 500 KB', () => {
    const r = calcBdp(100, 'Mbit/s', 40);
    expect(r).not.toBeNull();
    expect(r!.bandwidthBps).toBe(100e6);
    expect(r!.bdpBits).toBe(4e6);
    expect(r!.bdpBytes).toBe(500000);
  });

  test('1 Gbit/s × 150 ms: BDP 与建议窗口 (2 × BDP)', () => {
    const r = calcBdp(1, 'Gbit/s', 150)!;
    expect(r.bdpBits).toBe(150e6);
    expect(r.bdpBytes).toBe(18_750_000);
    expect(r.recommendWindowBytes).toBe(37_500_000);
  });

  test('单位换算: bit/s / Kbit/s / Mbit/s / Gbit/s 依次 ×1000', () => {
    const bps = (unit: 'bit/s' | 'Kbit/s' | 'Mbit/s' | 'Gbit/s') => calcBdp(1, unit, 1000)!.bdpBytes;
    expect(bps('bit/s')).toBe(0.125);
    expect(bps('Kbit/s')).toBe(125);
    expect(bps('Mbit/s')).toBe(125_000);
    expect(bps('Gbit/s')).toBe(125_000_000);
  });

  test('在途数据包数按 MSS 向上取整', () => {
    expect(calcBdp(1, 'Mbit/s', 1)!.inFlightPackets).toBe(Math.ceil(125 / MSS_BYTES));
    expect(calcBdp(1000, 'Mbit/s', 1000)!.inFlightPackets).toBe(Math.ceil(125e6 / MSS_BYTES));
  });

  test('窗口缩放: BDP 未超过 65535 字节时不需要', () => {
    const r = calcBdp(1, 'Mbit/s', 1)!; // 125 字节
    expect(r.needWindowScale).toBe(false);
    expect(r.windowScale).toBe(0);
  });

  test('窗口缩放: BDP 超过 65535 字节时按 2 的幂给出系数', () => {
    const r = calcBdp(100, 'Mbit/s', 40)!; // 500000 字节 → 2^3
    expect(r.needWindowScale).toBe(true);
    expect(r.windowScale).toBe(3);
    expect(TCP_WINDOW_MAX * Math.pow(2, r.windowScale)).toBeGreaterThanOrEqual(r.bdpBytes);
    // 系数不超过上限 14
    expect(calcBdp(100, 'Gbit/s', 1000)!.windowScale).toBe(14);
  });

  test('非法参数返回 null', () => {
    expect(calcBdp(0, 'Mbit/s', 40)).toBeNull();
    expect(calcBdp(-1, 'Mbit/s', 40)).toBeNull();
    expect(calcBdp(NaN, 'Mbit/s', 40)).toBeNull();
    expect(calcBdp(100, 'Mbit/s', 0)).toBeNull();
    expect(calcBdp(100, 'Mbit/s', -5)).toBeNull();
    expect(calcBdp(100, 'Xbit/s' as never, 40)).toBeNull();
  });

  test('单位列表与预设、参考表齐备', () => {
    expect(BANDWIDTH_UNITS).toEqual(['bit/s', 'Kbit/s', 'Mbit/s', 'Gbit/s']);
    expect(BDP_PRESETS.length).toBeGreaterThan(0);
    BDP_PRESETS.forEach((p) => {
      expect(BANDWIDTH_UNITS).toContain(p.unit);
      expect(calcBdp(p.bandwidth, p.unit, p.rttMs)).not.toBeNull();
    });
    expect(RTT_REFERENCE.length).toBeGreaterThan(0);
    expect(BANDWIDTH_REFERENCE.length).toBeGreaterThan(0);
    [...RTT_REFERENCE, ...BANDWIDTH_REFERENCE].forEach((row) => {
      expect(row.scene).not.toBe('');
      expect(row.value).not.toBe('');
    });
  });
});

describe('格式化', () => {
  test('千分位整数', () => {
    expect(formatInt(0)).toBe('0');
    expect(formatInt(999)).toBe('999');
    expect(formatInt(1000)).toBe('1,000');
    expect(formatInt(1234567)).toBe('1,234,567');
    expect(formatInt(-1234)).toBe('-1,234');
    expect(formatInt(NaN)).toBe('0');
    expect(formatValue(0.125)).toBe('0.13');
    expect(formatValue(12)).toBe('12');
    expect(formatValue(1500)).toBe('1,500');
  });

  test('比特 (SI 1000 进制)', () => {
    expect(formatBits(0)).toBe('0 bit');
    expect(formatBits(999)).toBe('999 bit');
    expect(formatBits(1000)).toBe('1.00 Kbit');
    expect(formatBits(150e6)).toBe('150.00 Mbit');
    expect(formatBits(2e9)).toBe('2.00 Gbit');
  });

  test('字节 (IEC 1024 进制)', () => {
    expect(formatBytesIec(0)).toBe('0 B');
    expect(formatBytesIec(0.125)).toBe('0.13 B');
    expect(formatBytesIec(512)).toBe('512 B');
    expect(formatBytesIec(1024)).toBe('1.00 KiB');
    expect(formatBytesIec(500000)).toBe('488.28 KiB');
    expect(formatBytesIec(18_750_000)).toBe('17.88 MiB');
  });

  test('带宽带 /s 后缀', () => {
    expect(formatBandwidth(100e6)).toBe('100.00 Mbit/s');
  });
});
