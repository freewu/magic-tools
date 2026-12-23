import {
  CARD_SIZES,
  CONTEXT_OPTIONS,
  KV_PRECISIONS,
  MODEL_PRESETS,
  MODE_INFER,
  MODE_TRAIN,
  TP_OPTIONS,
  VRAM_DRAFT_KEY,
  WEIGHT_PRECISIONS,
  cardFitsOf,
  cardsNeeded,
  computeVram,
  contextText,
  defaultDraft,
  fmtGB,
  fmtPct,
  loadVramDraft,
  maxBatchOf,
  paramsText,
  parseIntegerText,
  parseNumberText,
  saveVramDraft,
} from './lib';
import type { VramDraft, VramInput } from './lib';

const baseInput = (over: Partial<VramInput> = {}): VramInput => ({
  mode: MODE_INFER,
  paramsB: 7,
  weightPrecision: 1,
  layers: 28,
  kvHeads: 4,
  headDim: 128,
  contextLength: 8192,
  kvPrecision: 0,
  batch: 1,
  overheadPct: 8,
  reservePct: 10,
  activationPct: 20,
  tp: 1,
  ...over,
});

beforeEach(() => localStorage.clear());

describe('LlmVram lib', () => {
  test('预设与常量', () => {
    expect(WEIGHT_PRECISIONS.map((p) => p.bytes)).toEqual([ 4, 2, 1, 0.5 ]);
    expect(KV_PRECISIONS.map((p) => p.bytes)).toEqual([ 2, 1 ]);
    expect(CONTEXT_OPTIONS).toEqual([ 2048, 8192, 32768, 131072, 1048576 ]);
    expect(TP_OPTIONS).toEqual([ 1, 2, 4, 8 ]);
    expect(CARD_SIZES).toEqual([ 24, 48, 80, 141 ]);
    expect(MODEL_PRESETS.length).toBe(10);
    expect(MODEL_PRESETS.find((p) => p.name === 'Qwen2.5 7B')).toEqual({
      name: 'Qwen2.5 7B', paramsB: 7, layers: 28, kvHeads: 4, headDim: 128,
    });
  });

  test('推理: 默认 Qwen2.5 7B BF16 / 8K / BF16 KV', () => {
    const r = computeVram(baseInput());
    expect(r.weightGB).toBeCloseTo(14, 6);
    expect(r.kvGB).toBeCloseTo(0.469762048, 9);
    expect(r.gradGB).toBe(0);
    expect(r.optimizerGB).toBe(0);
    expect(r.activationGB).toBe(0);
    expect(r.overheadGB).toBeCloseTo(14.469762048 * 0.08, 9);
    expect(r.reserveGB).toBeCloseTo((14.469762048 * 1.08) * 0.1, 9);
    expect(r.totalGB).toBeCloseTo(17.190077313024, 9);
    expect(r.perCardGB).toBeCloseTo(r.totalGB, 9);
    expect(fmtGB(r.totalGB)).toBe('17.2 GB');
  });

  test('推理: FP32 权重翻倍, FP8 KV 减半, INT4 权重四分之一', () => {
    const fp32 = computeVram(baseInput({ weightPrecision: 0 }));
    expect(fp32.weightGB).toBeCloseTo(28, 6);
    const int4 = computeVram(baseInput({ weightPrecision: 3 }));
    expect(int4.weightGB).toBeCloseTo(3.5, 6);
    const fp8kv = computeVram(baseInput({ kvPrecision: 1 }));
    expect(fp8kv.kvGB).toBeCloseTo(0.469762048 / 2, 9);
    const twoBatch = computeVram(baseInput({ batch: 2 }));
    expect(twoBatch.kvGB).toBeCloseTo(0.469762048 * 2, 9);
  });

  test('推理: 长上下文 KV 变大', () => {
    const r = computeVram(baseInput({ contextLength: 131072 }));
    expect(r.kvGB).toBeCloseTo(0.469762048 * 16, 6);
  });

  test('训练: 权重 + 梯度 + AdamW 12 字节/参数 + 激活', () => {
    const r = computeVram(baseInput({ mode: MODE_TRAIN }));
    expect(r.gradGB).toBeCloseTo(14, 6);
    expect(r.optimizerGB).toBeCloseTo(84, 6);
    expect(r.activationGB).toBeCloseTo(2.8, 6);
    expect(r.trainBytesPerParam).toBe(16);
    // base = 14.469762048 + 14 + 84 + 2.8
    const base = 14.469762048 + 14 + 84 + 2.8;
    expect(r.overheadGB).toBeCloseTo(base * 0.08, 9);
    expect(r.totalGB).toBeCloseTo(base * 1.08 * 1.1, 9);
    expect(fmtGB(r.totalGB)).toBe('136.9 GB');
  });

  test('TP 多卡: 单卡 = 总量 / TP', () => {
    const single = computeVram(baseInput());
    const two = computeVram(baseInput({ tp: 2 }));
    expect(two.totalGB).toBeCloseTo(single.totalGB, 9);
    expect(two.perCardGB).toBeCloseTo(single.totalGB / 2, 9);
    const four = computeVram(baseInput({ tp: 4 }));
    expect(four.perCardGB).toBeCloseTo(single.totalGB / 4, 9);
    // TP 非法值按 1 处理
    expect(computeVram(baseInput({ tp: 0 })).perCardGB).toBeCloseTo(single.totalGB, 9);
  });

  test('cardsNeeded / cardFitsOf', () => {
    expect(cardsNeeded(0.5, 24)).toBe(1);
    expect(cardsNeeded(24, 24)).toBe(1);
    expect(cardsNeeded(136.940477313024, 24)).toBe(6);
    expect(cardsNeeded(136.940477313024, 48)).toBe(3);
    expect(cardsNeeded(136.940477313024, 80)).toBe(2);
    expect(cardsNeeded(136.940477313024, 141)).toBe(1);
    expect(cardsNeeded(100, 0)).toBe(1);
    const fits = cardFitsOf(136.940477313024);
    expect(fits.map((f) => f.text)).toEqual([ '6 × 24 GB', '3 × 48 GB', '2 × 80 GB', '1 × 141 GB' ]);
    expect(fits.map((f) => f.fits)).toEqual([ false, false, false, true ]);
    const small = cardFitsOf(17.19);
    expect(small.map((f) => f.fits)).toEqual([ true, true, true, true ]);
  });

  test('maxBatchOf: 80 GB 卡默认设置约 113 路并发', () => {
    const input = baseInput();
    expect(maxBatchOf(input, 80)).toBe(113);
    expect(computeVram(baseInput({ batch: 113 })).totalGB).toBeLessThanOrEqual(80);
    expect(computeVram(baseInput({ batch: 114 })).totalGB).toBeGreaterThan(80);
    // 放不下返回 0
    expect(maxBatchOf(baseInput({ paramsB: 70 }), 80)).toBe(0);
  });

  test('fmtGB / fmtPct / contextText / paramsText', () => {
    expect(fmtGB(-1)).toBe('0 GB');
    expect(fmtGB(0)).toBe('0.00 GB');
    expect(fmtGB(0.469762048)).toBe('0.47 GB');
    expect(fmtGB(0.996)).toBe('1.00 GB');
    expect(fmtGB(9.999)).toBe('10.00 GB');
    expect(fmtGB(10)).toBe('10.0 GB');
    expect(fmtGB(17.190077313024)).toBe('17.2 GB');
    expect(fmtGB(136.940477313024)).toBe('136.9 GB');
    expect(fmtPct(1, 4)).toBe('25.0%');
    expect(fmtPct(1, 3)).toBe('33.3%');
    expect(fmtPct(1, 0)).toBe('0%');
    expect(contextText(512)).toBe('512');
    expect(contextText(2048)).toBe('2K');
    expect(contextText(8192)).toBe('8K');
    expect(contextText(131072)).toBe('128K');
    expect(contextText(1048576)).toBe('1M');
    expect(paramsText(1.2)).toBe('1.2B');
    expect(paramsText(70)).toBe('70B');
  });

  test('parseNumberText / parseIntegerText', () => {
    expect(parseNumberText('7')).toBe(7);
    expect(parseNumberText(' 1.5 ')).toBe(1.5);
    expect(parseNumberText('0')).toBe(0);
    expect(parseNumberText('')).toBe(-1);
    expect(parseNumberText('1.2.3')).toBe(-1);
    expect(parseNumberText('abc')).toBe(-1);
    expect(parseNumberText('-1')).toBe(-1);
    expect(parseNumberText('1e3')).toBe(-1);
    expect(parseNumberText('1234567890123')).toBe(-1);

    expect(parseIntegerText('28')).toBe(28);
    expect(parseIntegerText('8192')).toBe(8192);
    expect(parseIntegerText('0')).toBe(-1);
    expect(parseIntegerText('1.5')).toBe(-1);
    expect(parseIntegerText('+1')).toBe(-1);
    expect(parseIntegerText('')).toBe(-1);
  });

  test('草稿保存 / 读取与容错', () => {
    expect(loadVramDraft()).toEqual(defaultDraft());

    const draft: VramDraft = { ...defaultDraft(), mode: MODE_TRAIN, paramsB: 70, layers: 80, kvHeads: 8, headDim: 128, contextLength: 131072, kvPrecision: 1, batch: 4, tp: 4, overheadPct: 12, reservePct: 15, activationPct: 25 };
    saveVramDraft(draft);
    expect(loadVramDraft()).toEqual(draft);

    localStorage.setItem(VRAM_DRAFT_KEY, '{oops');
    expect(loadVramDraft()).toEqual(defaultDraft());

    // 非法字段逐个回退
    localStorage.setItem(VRAM_DRAFT_KEY, JSON.stringify({
      mode: 9, paramsB: -3, weightPrecision: 99, layers: 0, kvHeads: 1.5, headDim: 64,
      contextLength: 12345, kvPrecision: 'x', batch: 2, tp: 3, overheadPct: 5, reservePct: 0, activationPct: -1,
    }));
    const loaded = loadVramDraft();
    expect(loaded.mode).toBe(MODE_INFER);
    expect(loaded.paramsB).toBe(7);
    expect(loaded.weightPrecision).toBe(1);
    expect(loaded.layers).toBe(28);
    expect(loaded.kvHeads).toBe(4);
    expect(loaded.headDim).toBe(64);
    expect(loaded.contextLength).toBe(8192);
    expect(loaded.kvPrecision).toBe(0);
    expect(loaded.batch).toBe(2);
    expect(loaded.tp).toBe(1);
    expect(loaded.overheadPct).toBe(5);
    expect(loaded.reservePct).toBe(0);
    expect(loaded.activationPct).toBe(20);
  });
});
