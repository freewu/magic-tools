// 舒尔特方格: 随机排列 / 目标序列 / 最佳成绩持久化 / A4 打印练习纸
import { PRINT_BASE_CSS, escapeHtml } from '../../lib/print';
import {
  DEFAULT_CONFIG, DEFAULT_ORDER, DEFAULT_SIZE, LETTER_MAX_SIZE, SIZES,
  type GridConfig, type GridContent, type GridOrder, type GridSize, type PrintPerPage,
} from './data';
import { sg, sgT } from './lang';

// ==================== 配置归一化 ====================

export const normalizeSize = (v: unknown): GridSize => {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
  return (SIZES as number[]).includes(n) ? n as GridSize : DEFAULT_SIZE;
};

export const normalizeContent = (v: unknown, size: GridSize): GridContent =>
  v === 'letter' && size <= LETTER_MAX_SIZE ? 'letter' : 'number';

export const normalizeOrder = (v: unknown): GridOrder => (v === 'desc' ? 'desc' : DEFAULT_ORDER);

/** 把任意输入整理成合法的方格配置 (字母模式超出 5×5 时回退数字) */
export function normalizeConfig(c: Partial<GridConfig> | null | undefined): GridConfig {
  const src = c ?? {};
  const size = normalizeSize(src.size);
  return {
    size,
    content: normalizeContent(src.content, size),
    order: normalizeOrder(src.order),
  };
}

export const cellCount = (size: number): number => size * size;

// ==================== 符号 / 排列 ====================

/** 该规格可用的符号列表 (数字 1–N 或字母 A 起连续字母; 字母最大 5×5 = A–Y) */
export function symbolsFor(config: Pick<GridConfig, 'size' | 'content'>): string[] {
  const size = normalizeSize(config.size);
  const count = cellCount(size);
  if (config.content === 'letter' && size <= LETTER_MAX_SIZE) {
    return Array.from({ length: count }, (_, i) => String.fromCharCode(65 + i));
  }
  return Array.from({ length: count }, (_, i) => String(i + 1));
}

/** 需要依次点击的目标顺序 (正序: 1→N / A→Y; 倒序反向) */
export function targetSequence(config: Partial<GridConfig>): string[] {
  const normalized = normalizeConfig(config);
  const symbols = symbolsFor(normalized);
  return normalized.order === 'desc' ? symbols.slice().reverse() : symbols;
}

/** Fisher–Yates 洗牌: 返回新数组, 不修改输入; rng 可注入用于测试 */
export function shuffle<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [ out[i], out[j] ] = [ out[j], out[i] ];
  }
  return out;
}

/** 生成随机排列的方格内容 */
export function generateGrid(config: Partial<GridConfig>, rng: () => number = Math.random): string[] {
  return shuffle(symbolsFor(normalizeConfig(config)), rng);
}

export const formatTime = (ms: number): string =>
  (Math.max(0, Number.isFinite(ms) ? ms : 0) / 1000).toFixed(2);

// ==================== 最佳成绩 (localStorage) ====================

export const BEST_KEY = 'schulte-grid.best';

export const bestKey = (config: Pick<GridConfig, 'size' | 'content' | 'order'>): string =>
  `${config.size}/${config.content}/${config.order}`;

/** 读取全部最佳成绩 (损坏或不可用时返回空对象) */
export function loadBestScores(): Record<string, number> {
  try {
    const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(BEST_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Record<string, number> = {};
    for (const [ k, v ] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) out[k] = v;
    }
    return out;
  } catch {
    return {};
  }
}

/** 查询某配置组合的最佳成绩; 没有记录返回 null */
export function getBestScore(config: Partial<GridConfig>): number | null {
  const normalized = normalizeConfig(config);
  const hit = loadBestScores()[bestKey(normalized)];
  return typeof hit === 'number' ? hit : null;
}

/** 保存成绩: 仅当更快时更新; 返回更新后的完整成绩表 */
export function saveBestScore(config: Partial<GridConfig>, ms: number): Record<string, number> {
  const normalized = normalizeConfig(config);
  const key = bestKey(normalized);
  const map = loadBestScores();
  const prev = map[key];
  const value = Math.max(0, Number.isFinite(ms) ? ms : 0);
  if (prev === undefined || value < prev) {
    map[key] = value;
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(BEST_KEY, JSON.stringify(map));
    } catch {
      /* 存储被禁用时忽略, 内存中的返回值仍可用于当前会话 */
    }
  }
  return map;
}

// ==================== A4 打印练习纸 ====================

/** 每页 1 / 2 / 4 格时，打印方格边长 (mm) */
export const PRINT_GRID_MM: Record<PrintPerPage, number> = { 1: 150, 2: 105, 4: 82 };

const normalizePerPage = (v: unknown): PrintPerPage => (v === 2 || v === 4 ? v : 1);

export function buildPrintCss(perPage: PrintPerPage): string {
  const per = normalizePerPage(perPage);
  const layout = per === 4
    ? 'display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; gap: 5mm 4mm;'
    : 'display: flex; flex-direction: column; gap: 4mm;';
  const gridMm = PRINT_GRID_MM[per];
  return `${PRINT_BASE_CSS}
.pg { padding: 10mm 12mm; ${layout} }
.sheet { display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 0; }
.sheet-head { width: var(--sheet-w); display: flex; flex-direction: column; gap: 1.1mm; margin-bottom: 2.2mm; }
.sheet-title { font-size: 4.2mm; font-weight: 700; line-height: 1.2; }
.sheet-meta { font-size: 3.2mm; color: #222; line-height: 1.3; }
.sheet-sub { font-size: 3mm; color: #555; line-height: 1.3; }
.sheet-grid { display: grid; grid-template-columns: repeat(var(--n), 1fr); width: var(--sheet-w); height: var(--sheet-w); border: 0.5mm solid #111; background: #fff; }
.sheet-cell { display: flex; align-items: center; justify-content: center; border: 0.2mm solid #777; font-family: Arial, Helvetica, sans-serif; font-weight: 700; line-height: 1; color: #111; font-size: inherit; }
.sheet-tip { width: var(--sheet-w); margin-top: 1.6mm; font-size: 3mm; color: #444; line-height: 1.4; }
/* 每页 ${per} 格: 网格边长 ${gridMm}mm */
`;
}

/**
 * 生成一页 A4 练习纸 HTML: 每张表格独立随机排列, 带姓名 / 用时 / 错误与训练说明栏。
 * rng 可注入用于测试, 每次调用默认 Math.random。
 */
export function buildPrintHtml(
  rawConfig: Partial<GridConfig>,
  perPage: PrintPerPage,
  locale: string,
  rng: () => number = Math.random,
): string {
  const config = normalizeConfig(rawConfig);
  const per = normalizePerPage(perPage);
  const gridMm = PRINT_GRID_MM[per];
  const targets = targetSequence(config);
  const from = targets[0];
  const to = targets[targets.length - 1];
  const orderText = sg(locale, config.order === 'asc' ? '正序' : '倒序');
  const contentText = sg(locale, config.content === 'number' ? '数字' : '字母');
  const sheetTitle = `${sg(locale, '舒尔特方格练习纸')} · ${config.size} × ${config.size}`;
  const meta = sg(locale, '姓名：__________　用时：__________　错误：__________');
  const sub = sgT(locale, '网格：{size} × {size} · {content} · {order}', {
    size: config.size, content: contentText, order: orderText,
  });
  const tip = sgT(locale, '按{order}依次找出 {from} → {to}，记录完成用时。', {
    order: orderText, from, to,
  });
  const fontMm = Math.round((gridMm / config.size) * 0.44 * 100) / 100;

  const sheets: string[] = [];
  for (let i = 0; i < per; i++) {
    const values = generateGrid(config, rng);
    const cells = values.map((v) => `<div class="sheet-cell">${escapeHtml(v)}</div>`).join('');
    sheets.push(
      `<section class="sheet" data-sheet="${i + 1}">`
      + `<div class="sheet-head">`
      + `<div class="sheet-title">${escapeHtml(sheetTitle)}</div>`
      + `<div class="sheet-meta">${escapeHtml(meta)}</div>`
      + `<div class="sheet-sub">${escapeHtml(sub)}</div>`
      + `</div>`
      + `<div class="sheet-grid" style="--sheet-w:${gridMm}mm;--n:${config.size};font-size:${fontMm}mm" data-values="${escapeHtml(values.join(','))}">${cells}</div>`
      + `<div class="sheet-tip">${escapeHtml(tip)}</div>`
      + `</section>`,
    );
  }

  return `<div class="pg" data-per-page="${per}" data-size="${config.size}" data-content="${config.content}" data-order="${config.order}">`
    + sheets.join('')
    + `</div>`;
}

/** 打印任务名, 如「舒尔特方格练习纸 5×5」 */
export function printDocumentTitle(rawConfig: Partial<GridConfig>, locale: string): string {
  const config = normalizeConfig(rawConfig);
  return `${sg(locale, '舒尔特方格练习纸')} ${config.size}×${config.size}`;
}

/** 默认配置 (供组件初始化) */
export const defaultGridConfig = (): GridConfig => ({ ...DEFAULT_CONFIG });
