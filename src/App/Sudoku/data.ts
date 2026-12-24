// 数独游戏: 难度 / 棋盘规格 / 提示数 / 配色 / localStorage key 等常量
// 说明: 数值与样式集中在此, 规则与计算逻辑全在 lib.ts (纯函数, 便于单测), 页面只做渲染

/** 难度四级: 简单 / 中等 / 困难 / 专家 */
export type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';
export const DIFFICULTIES: readonly Difficulty[] = [ 'easy', 'medium', 'hard', 'expert' ];

/** 难度显示名 (zh 原文, 页面按 locale 翻译) */
export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: '简单',
  medium: '中等',
  hard: '困难',
  expert: '专家',
};

/** 支持的棋盘规格: 4×4 / 6×6 / 9×9 */
export type GridSize = 4 | 6 | 9;
export const GRID_SIZES: readonly GridSize[] = [ 4, 6, 9 ];
export const DEFAULT_SIZE: GridSize = 9;

/** 棋盘规格显示名 */
export const SIZE_LABEL: Record<GridSize, string> = {
  4: '4×4',
  6: '6×6',
  9: '9×9',
};

/** 每宫的行列数: 4×4 = 2×2 宫, 6×6 = 2 行 3 列宫, 9×9 = 3×3 宫 */
export const BOX_SHAPE: Record<GridSize, { rows: number; cols: number }> = {
  4: { rows: 2, cols: 2 },
  6: { rows: 2, cols: 3 },
  9: { rows: 3, cols: 3 },
};

/**
 * 难度对应的目标提示数 (题目里保留的已知数字个数), 按棋盘规格分别设置。
 * 挖空到该数量即停; 因需保证唯一解, 实际提示数可能略多。
 */
export const TARGET_CLUES: Record<GridSize, Record<Difficulty, number>> = {
  4: { easy: 10, medium: 8, hard: 7, expert: 5 },
  6: { easy: 22, medium: 17, hard: 14, expert: 11 },
  9: { easy: 42, medium: 36, hard: 30, expert: 25 },
};

/** 候选数标记的位掩码上限 (9 个数字): 数字 v 对应 bit (v - 1) */
export const ALL_NOTES_MASK = 0x1ff;

/** 撤销历史上限 (内存中保存, 刷新页面即失效) */
export const UNDO_LIMIT = 200;

/** 计时器间隔 (ms) */
export const CLOCK_TICK_MS = 250;

/** 基础格子尺寸 (CSS 长度), 按棋盘规格分别设置: 盘面越小格子越大 */
export const CELL_SIZE_CSS: Record<GridSize, string> = {
  4: 'min(17vw, 88px)',
  6: 'min(11.5vw, 66px)',
  9: 'min(9.6vw, 52px)',
};
export const CELL_SIZE_CSS_FULL: Record<GridSize, string> = {
  4: 'min(12vh, 88px)',
  6: 'min(9.5vh, 68px)',
  9: 'min(8.4vh, 64px)',
};

// ---- localStorage ----
/** 设置中心「默认设置」 */
export const DEFAULTS_STORAGE_KEY = 'magic-tools-sudoku-defaults';
/** 对局存档 (刷新 / 切页后继续) */
export const STATE_STORAGE_KEY = 'magic-tools-sudoku-state';
/** 最佳用时 (按棋盘规格 + 难度分别记录) */
export const BEST_STORAGE_KEY = 'magic-tools-sudoku-best';

/** 棋盘 / 页面样式 (只做视觉, 不影响逻辑) */
export const SUDOKU_CSS = `
.sd-stage { box-sizing: border-box; }
.sd-stage.sd-full { position: fixed; inset: 0; z-index: 1000; display: flex; flex-direction: column;
  align-items: center; justify-content: center; gap: 10px; padding: 12px; overflow: auto;
  background: var(--sd-bg, #f8fafc); }
.sd-bar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: center; }
.sd-scroll { max-width: 100%; overflow: auto; }
.sd-board { display: grid; grid-template-columns: repeat(var(--sd-cols, 9), var(--sd-cell)); width: max-content;
  border: 2px solid #334155; border-radius: 4px; overflow: hidden; background: #fff;
  touch-action: manipulation; user-select: none; -webkit-user-select: none; }
.sd-cell { position: relative; width: var(--sd-cell); height: var(--sd-cell); box-sizing: border-box;
  padding: 0; margin: 0; border: 0; border-right: 1px solid #cbd5e1; border-bottom: 1px solid #cbd5e1;
  display: flex; align-items: center; justify-content: center; cursor: pointer; background: #fff;
  font-weight: 400; font-size: calc(var(--sd-cell) * 0.54); line-height: 1; font-variant-numeric: tabular-nums;
  color: #2563eb; }
.sd-cell.sd-rbox { border-right: 2px solid #475569; }
.sd-cell.sd-bbox { border-bottom: 2px solid #475569; }
.sd-cell.sd-edge-r { border-right: 0; }
.sd-cell.sd-edge-b { border-bottom: 0; }
.sd-cell.sd-given { color: #0f172a; font-weight: 700; }
.sd-cell.sd-peer { background: #f1f5f9; }
.sd-cell.sd-same { background: #dbeafe; }
.sd-cell.sd-selected { background: #bfdbfe; box-shadow: inset 0 0 0 2px #2563eb; }
.sd-cell.sd-conflict { color: #dc2626; background: #fee2e2; }
.sd-cell.sd-selected.sd-conflict { box-shadow: inset 0 0 0 2px #dc2626; }
.sd-cell.sd-hint { animation: sd-flash 600ms ease-out; }
@keyframes sd-flash { 0% { background: #fde68a; } 100% { background: transparent; } }
.sd-notes { display: grid; grid-template-columns: repeat(3, 1fr); grid-template-rows: repeat(3, 1fr);
  width: 100%; height: 100%; padding: 1px; box-sizing: border-box; }
.sd-note { display: flex; align-items: center; justify-content: center; font-size: calc(var(--sd-cell) * 0.23);
  line-height: 1; color: #64748b; font-weight: 500; }
.sd-note.sd-note-hit { color: #2563eb; font-weight: 700; }
.sd-pad { display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; align-items: center; max-width: 520px; }
.sd-pad-btn { min-width: 44px; height: 40px; font-size: 18px; font-weight: 600; padding: 0 10px; }
.sd-pad-btn.sd-pad-hit { background: #dbeafe; }
.sd-pad-btn.sd-pad-done { opacity: 0.45; }
@media (prefers-reduced-motion: reduce) {
  .sd-cell.sd-hint { animation: none; }
}
`;
