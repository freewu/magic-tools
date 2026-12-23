// 景深计算器 纯逻辑层 (参考 3dsoo.com/tools/depth-of-field-calculator)
//
// 公式 (长度统一先按毫米算):
//   超焦距  H = f² / (N × c) + f
//   对焦距离 a = d × 1000 (d 为米)
//   近景深点 u = a × (H − f) / (H + a − 2f)
//   远景深点 t = a < H − f ? a × (H − f) / (H − a) : ∞   (对焦距离超过超焦距即远景深到无穷远)
//   总景深   = t − u  (t 为 ∞ 时总景深也是 ∞)
// 其中 f 为焦距(mm)、N 为光圈值、c 为弥散圆直径(mm, 随画幅变化)。
// 结果统一换算成米输出。

export interface FilmFormat {
  id: string;
  /** 中文名 (界面按 locale 翻译) */
  name: string;
  /** 画幅尺寸说明, 如 36 × 24 */
  size: string;
  /** 弥散圆直径 (mm) */
  coc: number;
}

/** 常用画幅与对应弥散圆 (mm) */
export const FILM_FORMATS: FilmFormat[] = [
  { id: '35mm', name: '35mm 全画幅', size: '36 × 24', coc: 0.03 },
  { id: '645', name: '645 中画幅', size: '56 × 41.5', coc: 0.053 },
  { id: '66', name: '6×6 中画幅', size: '56 × 56', coc: 0.06 },
  { id: '67', name: '6×7 中画幅', size: '56 × 68', coc: 0.06 },
  { id: '69', name: '6×9 中画幅', size: '56 × 84', coc: 0.075 },
  { id: '4x5', name: '4×5 大画幅', size: '102 × 127', coc: 0.15 },
  { id: '8x10', name: '8×10 大画幅', size: '203 × 254', coc: 0.3 },
];

/** 镜头焦距预设 (mm); hint 为中文提示词条, 界面按 locale 翻译 */
export const FOCAL_LENGTHS: { value: number; hint?: string }[] = [
  { value: 14, hint: '超广角' },
  { value: 16, hint: '超广角' },
  { value: 17 },
  { value: 18 },
  { value: 20 },
  { value: 21 },
  { value: 24, hint: '广角' },
  { value: 28 },
  { value: 35 },
  { value: 40 },
  { value: 50, hint: '标准' },
  { value: 55 },
  { value: 58 },
  { value: 60, hint: '微距' },
  { value: 70 },
  { value: 75 },
  { value: 80 },
  { value: 85, hint: '人像' },
  { value: 90 },
  { value: 100, hint: '微距' },
  { value: 105 },
  { value: 120 },
  { value: 135 },
  { value: 150 },
  { value: 180 },
  { value: 200 },
  { value: 210 },
  { value: 250 },
  { value: 300 },
  { value: 350 },
  { value: 400 },
  { value: 500, hint: '超长焦' },
  { value: 600, hint: '超长焦' },
];

/** 光圈预设 (f 值) */
export const APERTURES: { value: number; label: string }[] = [
  { value: 1.4, label: 'f/1.4' },
  { value: 2, label: 'f/2' },
  { value: 2.8, label: 'f/2.8' },
  { value: 3.5, label: 'f/3.5' },
  { value: 4, label: 'f/4' },
  { value: 5.6, label: 'f/5.6' },
  { value: 8, label: 'f/8' },
  { value: 11, label: 'f/11' },
  { value: 16, label: 'f/16' },
  { value: 22, label: 'f/22' },
  { value: 32, label: 'f/32' },
];

export interface DofInput {
  /** 画幅 id (FILM_FORMATS) */
  formatId: string;
  /** 焦距 (mm) */
  focalLength: number;
  /** 光圈 f 值 */
  aperture: number;
  /** 对焦距离 (米) */
  focusDistance: number;
}

export interface DofResult {
  /** 超焦距 (米) */
  hyperfocal: number;
  /** 近景深点 (米) */
  nearLimit: number;
  /** 远景深点 (米), 超过超焦距时为 Infinity */
  farLimit: number;
  /** 总景深 (米), 远景深为无穷时也是 Infinity */
  totalDof: number;
  /** 使用的弥散圆 (mm) */
  coc: number;
  /** 画幅尺寸文本 */
  sensor: string;
}

export const formatOf = (id: string): FilmFormat | undefined => FILM_FORMATS.find((f) => f.id === id);

/** 计算景深; 输入非法返回 null */
export function calcDof(input: DofInput): DofResult | null {
  const fmt = formatOf(input.formatId);
  const f = input.focalLength;
  const n = input.aperture;
  const d = input.focusDistance;
  if (!fmt || !(f > 0) || !(n > 0) || !(d > 0)) return null;
  const c = fmt.coc;

  // 超焦距 (mm)
  const h = f * f / (n * c) + f;
  // 对焦距离换算成 mm
  const a = d * 1000;

  // 近景深点 (mm)
  const u = a * (h - f) / (h + a - 2 * f);
  // 远景深点 (mm): 对焦距离超过超焦距则到无穷远
  const t = a < h - f ? a * (h - f) / (h - a) : Infinity;
  const total = Number.isFinite(t) ? t - u : Infinity;

  return {
    hyperfocal: h / 1000,
    nearLimit: u / 1000,
    farLimit: Number.isFinite(t) ? t / 1000 : Infinity,
    totalDof: Number.isFinite(total) ? total / 1000 : Infinity,
    coc: c,
    sensor: fmt.size,
  };
}

/** 距离格式化 (米): ≥1000 m 用 km, ≥1 m 用 m, ≥1 cm 用 cm, 更小用 mm; Infinity 返回 infText */
export function formatDistance(m: number, infText = '无穷远'): string {
  if (!Number.isFinite(m)) return infText;
  const v = Math.max(0, m);
  if (v >= 1000) return `${(v / 1000).toFixed(2)} km`;
  if (v >= 1) return `${v.toFixed(2)} m`;
  if (v >= 0.01) return `${(v * 100).toFixed(1)} cm`;
  return `${(v * 1000).toFixed(1)} mm`;
}

/** 总景深文案: 有限时给总长度, 无穷时给「近点 — 无穷远」 */
export function dofRangeText(res: DofResult, infText = '无穷远'): string {
  if (Number.isFinite(res.totalDof)) return formatDistance(res.totalDof, infText);
  return `${formatDistance(res.nearLimit, infText)} — ${infText}`;
}
