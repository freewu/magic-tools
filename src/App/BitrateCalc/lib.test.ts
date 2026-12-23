import {
  BITRATE_PRESETS,
  GIB_PER_GB,
  calcBitrate,
  calcSize,
  formatCapacity,
  formatMbps,
} from './lib';

describe('BitrateCalc lib', () => {
  describe('calcSize (码率 → 体积)', () => {
    test('4K H.265 15 Mbps + 640 kbps, 120 分钟 ≈ 14.08 GB', () => {
      const r = calcSize({ minutes: 120, videoMbps: 15, audioKbps: 640, overheadPct: 0 });
      expect(r).not.toBeNull();
      expect(r!.totalMbps).toBeCloseTo(15.64, 6);
      expect(r!.gb).toBeCloseTo(14.076, 3);
      expect(r!.gbPerHour).toBeCloseTo(7.038, 3);
      expect(r!.gbPerMinute).toBeCloseTo(0.1173, 4);
      expect(r!.gib).toBeCloseTo(14.076 * GIB_PER_GB, 3);
    });

    test('封装开销按百分比放大体积', () => {
      const base = calcSize({ minutes: 60, videoMbps: 8, audioKbps: 192, overheadPct: 0 })!;
      const withOv = calcSize({ minutes: 60, videoMbps: 8, audioKbps: 192, overheadPct: 10 })!;
      expect(withOv.gb).toBeCloseTo(base.gb * 1.1, 6);
    });

    test('UHD 原盘 80 Mbps + 5 Mbps, 2 小时 ≈ 76.5 GB', () => {
      const r = calcSize({ minutes: 120, videoMbps: 80, audioKbps: 5000, overheadPct: 0 })!;
      expect(r.gb).toBeCloseTo(76.5, 3);
    });

    test('参数非法返回 null', () => {
      expect(calcSize({ minutes: 0, videoMbps: 8, audioKbps: 192, overheadPct: 0 })).toBeNull();
      expect(calcSize({ minutes: -1, videoMbps: 8, audioKbps: 192, overheadPct: 0 })).toBeNull();
      expect(calcSize({ minutes: 60, videoMbps: -1, audioKbps: 192, overheadPct: 0 })).toBeNull();
      expect(calcSize({ minutes: 60, videoMbps: 0, audioKbps: 0, overheadPct: 0 })).toBeNull();
      expect(calcSize({ minutes: 60, videoMbps: 8, audioKbps: 192, overheadPct: 101 })).toBeNull();
      expect(calcSize({ minutes: NaN, videoMbps: 8, audioKbps: 192, overheadPct: 0 })).toBeNull();
    });
  });

  describe('calcBitrate (体积 → 码率)', () => {
    test('20 GB / 120 分钟 / 音频 640 kbps / 开销 5% 反推可用视频码率', () => {
      const r = calcBitrate({ targetGb: 20, minutes: 120, audioKbps: 640, overheadPct: 5 });
      expect(r).not.toBeNull();
      expect(r!.totalMbps).toBeCloseTo(21.164, 3);
      expect(r!.videoMbps).toBeCloseTo(20.524, 3);
      expect(r!.gbPerHour).toBeCloseTo(9.5238, 3);
    });

    test('反算结果代回正算体积与目标一致', () => {
      const target = { targetGb: 4.7, minutes: 90, audioKbps: 192, overheadPct: 3 };
      const b = calcBitrate(target)!;
      const size = calcSize({
        minutes: target.minutes,
        videoMbps: b.videoMbps,
        audioKbps: target.audioKbps,
        overheadPct: target.overheadPct,
      })!;
      expect(size.gb).toBeCloseTo(target.targetGb, 6);
    });

    test('目标体积装不下音轨与封装时返回 null', () => {
      expect(calcBitrate({ targetGb: 0.01, minutes: 120, audioKbps: 640, overheadPct: 5 })).toBeNull();
      expect(calcBitrate({ targetGb: 0, minutes: 120, audioKbps: 0, overheadPct: 0 })).toBeNull();
      expect(calcBitrate({ targetGb: 20, minutes: 0, audioKbps: 0, overheadPct: 0 })).toBeNull();
      expect(calcBitrate({ targetGb: 20, minutes: 120, audioKbps: 0, overheadPct: 200 })).toBeNull();
    });
  });

  describe('档位与格式化', () => {
    test('常用档位含 5 个预设且码率递增', () => {
      expect(BITRATE_PRESETS.length).toBe(5);
      expect(BITRATE_PRESETS[0].videoMbps).toBe(8);
      expect(BITRATE_PRESETS[BITRATE_PRESETS.length - 1].videoMbps).toBe(80);
    });

    test('formatCapacity 自动在 MB / GB / TB 间切换', () => {
      expect(formatCapacity(0)).toBe('0 GB');
      expect(formatCapacity(0.5)).toBe('500 MB');
      expect(formatCapacity(14.076)).toBe('14.08 GB');
      expect(formatCapacity(43.2)).toBe('43.2 GB');
      expect(formatCapacity(1500)).toBe('1.5 TB');
    });

    test('formatMbps 去掉多余小数', () => {
      expect(formatMbps(0)).toBe('0 Mbps');
      expect(formatMbps(15.64)).toBe('15.64 Mbps');
      expect(formatMbps(21.5822)).toBe('21.582 Mbps');
      expect(formatMbps(8)).toBe('8 Mbps');
    });
  });
});
