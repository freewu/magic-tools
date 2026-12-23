// 大模型显存估算 纯逻辑层 (从 magic-tools-lite 的 vram 移植)
//
// 推理: 总显存 = 权重 + KV Cache + 激活 / 框架开销 + 预留余量
//   · 权重 GB = 参数量(B) × 每参数字节数 (FP32 4 / BF16 2 / INT8 1 / INT4 0.5)
//   · KV GB = 2 × 层数 × KV 头数 × head 维度 × 上下文长度 × KV 精度字节 × 并发 / 1e9
//   · 激活与框架开销、预留余量按比例叠加 (CUDA 上下文、显存碎片、临时张量)
// 训练: 总显存 = 权重 + 梯度 + 优化器状态 + 激活 + KV + 开销 + 预留
//   · 梯度与权重同精度, 优化器按 AdamW FP32 (主权重 4 + 一阶 4 + 二阶 4 = 12 字节 / 参数)
//   · BF16 + AdamW 全参训练 ≈ 16 字节 / 参数 (不含激活), 即约 8 倍 BF16 权重
// 多卡: 权重与 KV 都按张量并行 TP 均分, 单卡 ≈ 总量 / TP。
// 单位统一用 1e9 字节 (厂商标称 GB), 实际 GiB 会小 7% 左右。

export interface Precision {
  key: string;
  label: string;
  bytes: number;
}

/** 权重量化精度 */
export const WEIGHT_PRECISIONS: Precision[] = [
  { key: 'fp32', label: 'FP32', bytes: 4 },
  { key: 'bf16', label: 'BF16 / FP16', bytes: 2 },
  { key: 'int8', label: 'FP8 / INT8', bytes: 1 },
  { key: 'int4', label: 'INT4', bytes: 0.5 },
];

/** KV Cache 精度 */
export const KV_PRECISIONS: Precision[] = [
  { key: 'bf16', label: 'BF16', bytes: 2 },
  { key: 'fp8', label: 'FP8', bytes: 1 },
];

/** 注意力结构预设 (层数 / KV 头数 / 单头维度), KV 头数已按 GQA 填好 */
export interface ModelPreset {
  name: string;
  paramsB: number;
  layers: number;
  kvHeads: number;
  headDim: number;
}

export const MODEL_PRESETS: ModelPreset[] = [
  { name: 'Llama 3.2 1B', paramsB: 1.2, layers: 16, kvHeads: 8, headDim: 64 },
  { name: 'Llama 3.2 3B', paramsB: 3, layers: 28, kvHeads: 8, headDim: 128 },
  { name: 'Llama 3.1 8B', paramsB: 8, layers: 32, kvHeads: 8, headDim: 128 },
  { name: 'Qwen2.5 7B', paramsB: 7, layers: 28, kvHeads: 4, headDim: 128 },
  { name: 'Qwen3 8B', paramsB: 8, layers: 36, kvHeads: 8, headDim: 128 },
  { name: 'GLM-4 9B', paramsB: 9, layers: 40, kvHeads: 4, headDim: 128 },
  { name: 'Gemma 2 27B', paramsB: 27, layers: 46, kvHeads: 16, headDim: 128 },
  { name: 'Qwen2.5 32B', paramsB: 32, layers: 64, kvHeads: 8, headDim: 128 },
  { name: 'Llama 3.1 70B', paramsB: 70, layers: 80, kvHeads: 8, headDim: 128 },
  { name: 'Qwen2.5 72B', paramsB: 72, layers: 80, kvHeads: 8, headDim: 128 },
];

/** 上下文长度可选项 */
export const CONTEXT_OPTIONS: number[] = [ 2048, 8192, 32768, 131072, 1048576 ];
/** 张量并行可选项 (卡数) */
export const TP_OPTIONS: number[] = [ 1, 2, 4, 8 ];
/** 单卡显存档位 (GB) */
export const CARD_SIZES: number[] = [ 24, 48, 80, 141 ];

export const MODE_INFER = 0;
export const MODE_TRAIN = 1;

export interface VramInput {
  /** 0 推理 / 1 训练 */
  mode: number;
  paramsB: number;
  /** WEIGHT_PRECISIONS 下标 */
  weightPrecision: number;
  layers: number;
  kvHeads: number;
  headDim: number;
  contextLength: number;
  /** KV_PRECISIONS 下标 */
  kvPrecision: number;
  /** 并发序列数 */
  batch: number;
  /** 激活 / 框架开销 (占 权重 + KV + 训练项 的比例, %) */
  overheadPct: number;
  /** 预留余量 (%) */
  reservePct: number;
  /** 训练时的激活开销 (占权重的比例, %) */
  activationPct: number;
  /** 张量并行卡数 */
  tp: number;
}

export interface VramResult {
  weightGB: number;
  kvGB: number;
  gradGB: number;
  optimizerGB: number;
  activationGB: number;
  overheadGB: number;
  reserveGB: number;
  totalGB: number;
  /** 单卡 (按 TP 均分) */
  perCardGB: number;
  /** 训练总字节 / 参数, 方便核对 */
  trainBytesPerParam: number;
}

export function fmtGB(value: number): string {
  if (value < 0) return '0 GB';
  if (value >= 10) return `${(Math.round(value * 10) / 10).toFixed(1)} GB`;
  return `${(Math.round(value * 100) / 100).toFixed(2)} GB`;
}

export function fmtPct(part: number, total: number): string {
  if (total <= 0) return '0%';
  return `${(Math.round(part / total * 1000) / 10).toFixed(1)}%`;
}

export function computeVram(input: VramInput): VramResult {
  const weightBytes = WEIGHT_PRECISIONS[input.weightPrecision]?.bytes ?? 2;
  const kvBytes = KV_PRECISIONS[input.kvPrecision]?.bytes ?? 2;

  // 权重: 参数量(B) × 每参数字节
  const weightGB = input.paramsB * weightBytes;

  // KV Cache: 2 × L × Hkv × Dhead × S × 字节 × 并发
  const kvBytesTotal = 2 * input.layers * input.kvHeads * input.headDim * input.contextLength * kvBytes * input.batch;
  const kvGB = kvBytesTotal / 1000000000;

  let base = weightGB + kvGB;
  let gradGB = 0;
  let optimizerGB = 0;
  let activationGB = 0;
  let trainBytesPerParam = 0;
  if (input.mode === MODE_TRAIN) {
    // 梯度与权重同精度
    gradGB = input.paramsB * weightBytes;
    // AdamW: 主权重 FP32 + 一阶矩 + 二阶矩, 共 12 字节 / 参数
    optimizerGB = input.paramsB * 12;
    // 激活按权重的比例粗估 (随 batch、序列长度增长, 差异很大)
    activationGB = weightGB * input.activationPct / 100;
    trainBytesPerParam = weightBytes * 2 + 12;
    base = base + gradGB + optimizerGB + activationGB;
  }

  const overheadGB = base * input.overheadPct / 100;
  const reserveGB = (base + overheadGB) * input.reservePct / 100;
  const totalGB = base + overheadGB + reserveGB;
  const tp = input.tp >= 1 ? input.tp : 1;
  const perCardGB = totalGB / tp;

  return {
    weightGB,
    kvGB,
    gradGB,
    optimizerGB,
    activationGB,
    overheadGB,
    reserveGB,
    totalGB,
    perCardGB,
    trainBytesPerParam,
  };
}

/** 按单卡显存档位估算需要的卡数 (向上取整, 至少 1 张) */
export function cardsNeeded(totalGB: number, cardGB: number): number {
  if (cardGB <= 0) return 1;
  const count = Math.ceil(totalGB / cardGB);
  return count < 1 ? 1 : count;
}

/** 给定可用显存下能放下的最大并发数 (KV Cache 线性增长, 二分查找); 放不下返回 0 */
export function maxBatchOf(input: VramInput, availableGB: number): number {
  let low = 1;
  let high = 512;
  if (computeVram({ ...input, batch: 1 }).totalGB > availableGB) return 0;
  while (low < high) {
    const mid = Math.floor((low + high + 1) / 2);
    if (computeVram({ ...input, batch: mid }).totalGB <= availableGB) low = mid;
    else high = mid - 1;
  }
  return low;
}

/** 解析正数 (允许小数), 非法返回 -1 */
export function parseNumberText(text: string): number {
  const s = text.trim();
  if (s.length === 0 || s.length > 12) return -1;
  let dotCount = 0;
  let digits = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c === 46) {
      dotCount++;
      if (dotCount > 1) return -1;
    } else if (c >= 48 && c <= 57) {
      digits++;
    } else {
      return -1;
    }
  }
  if (digits === 0) return -1;
  const value = parseFloat(s);
  if (value < 0 || value > 1000000000) return -1;
  return value;
}

/** 解析正整数 (层数、头数、上下文、并发、卡数), 非法返回 -1 */
export function parseIntegerText(text: string): number {
  const s = text.trim();
  if (s.length === 0 || s.length > 9) return -1;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 48 || c > 57) return -1;
  }
  const value = parseInt(s, 10);
  if (value <= 0 || value > 1000000000) return -1;
  return value;
}

/** 上下文长度 → 「128K」这种文案 */
export function contextText(length: number): string {
  if (length >= 1048576) return `${Math.round(length / 1048576 * 10) / 10}M`;
  if (length >= 1024) return `${Math.round(length / 1024)}K`;
  return String(length);
}

/** 参数量 → 「70B」这种文案 */
export function paramsText(paramsB: number): string {
  return `${Math.round(paramsB * 10) / 10}B`;
}

export interface CardFit {
  cardGB: number;
  cards: number;
  fits: boolean;
  text: string;
}

export function cardFitsOf(totalGB: number): CardFit[] {
  return CARD_SIZES.map((size) => {
    const count = cardsNeeded(totalGB, size);
    return { cardGB: size, cards: count, fits: count === 1, text: `${count} × ${size} GB` };
  });
}

// ---------------------------------------------------------------- 记住上次输入

export const VRAM_DRAFT_KEY = 'llm-vram-draft';

export interface VramDraft {
  mode: number;
  paramsB: number;
  weightPrecision: number;
  layers: number;
  kvHeads: number;
  headDim: number;
  contextLength: number;
  kvPrecision: number;
  batch: number;
  tp: number;
  overheadPct: number;
  reservePct: number;
  activationPct: number;
}

export function defaultDraft(): VramDraft {
  return {
    mode: MODE_INFER,
    paramsB: 7,
    weightPrecision: 1,
    layers: 28,
    kvHeads: 4,
    headDim: 128,
    contextLength: 8192,
    kvPrecision: 0,
    batch: 1,
    tp: 1,
    overheadPct: 8,
    reservePct: 10,
    activationPct: 20,
  };
}

const isPosInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v > 0;
const isNonNeg = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;

/** 从 localStorage 读上次输入, 字段非法则回退默认值 */
export function loadVramDraft(): VramDraft {
  const draft = defaultDraft();
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(VRAM_DRAFT_KEY);
  } catch {
    return draft;
  }
  if (!raw) return draft;
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return draft;
  }
  if (!parsed || typeof parsed !== 'object') return draft;
  if (parsed.mode === MODE_TRAIN) draft.mode = MODE_TRAIN;
  if (isNonNeg(parsed.paramsB) && parsed.paramsB > 0) draft.paramsB = parsed.paramsB;
  if (typeof parsed.weightPrecision === 'number' && parsed.weightPrecision >= 0 && parsed.weightPrecision < WEIGHT_PRECISIONS.length) {
    draft.weightPrecision = parsed.weightPrecision;
  }
  if (isPosInt(parsed.layers)) draft.layers = parsed.layers;
  if (isPosInt(parsed.kvHeads)) draft.kvHeads = parsed.kvHeads;
  if (isPosInt(parsed.headDim)) draft.headDim = parsed.headDim;
  if (isPosInt(parsed.contextLength) && CONTEXT_OPTIONS.includes(parsed.contextLength)) {
    draft.contextLength = parsed.contextLength;
  }
  if (typeof parsed.kvPrecision === 'number' && parsed.kvPrecision >= 0 && parsed.kvPrecision < KV_PRECISIONS.length) {
    draft.kvPrecision = parsed.kvPrecision;
  }
  if (isPosInt(parsed.batch)) draft.batch = parsed.batch;
  if (isPosInt(parsed.tp) && TP_OPTIONS.includes(parsed.tp)) draft.tp = parsed.tp;
  if (isNonNeg(parsed.overheadPct)) draft.overheadPct = parsed.overheadPct;
  if (isNonNeg(parsed.reservePct)) draft.reservePct = parsed.reservePct;
  if (isNonNeg(parsed.activationPct)) draft.activationPct = parsed.activationPct;
  return draft;
}

export function saveVramDraft(draft: VramDraft): void {
  try {
    localStorage.setItem(VRAM_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // 隐私模式 / 存储不可用: 忽略
  }
}
