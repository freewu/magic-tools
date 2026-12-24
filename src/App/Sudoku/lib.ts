// 数独游戏: 题目生成 (随机回溯 + 唯一解挖空) / 规则与状态纯函数 / 本地存储
// 说明: 支持 4×4 (2×2 宫) / 6×6 (2 行 3 列宫) / 9×9 (3×3 宫); 全部逻辑为纯函数 (除存储读写外), 便于单测
import {
  BEST_STORAGE_KEY, BOX_SHAPE, DEFAULT_SIZE, DEFAULTS_STORAGE_KEY, DIFFICULTIES, GRID_SIZES,
  STATE_STORAGE_KEY, TARGET_CLUES, type Difficulty, type GridSize,
} from './data';

// ==================== 随机数 ====================

/** mulberry32 伪随机数生成器: 同一种子 -> 同一套题目, 便于复现与测试 */
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 新种子 */
export const randomSeed = (): number => Math.floor(Math.random() * 0xffffffff) >>> 0;

// ==================== 网格基础 ====================

/** 数字网格: 0 = 空格, 1..size = 数字 */
export type Grid = number[][];

/** 是否为支持的棋盘规格 */
export const isGridSize = (v: unknown): v is GridSize => v === 4 || v === 6 || v === 9;

export function emptyGrid(size: GridSize = DEFAULT_SIZE): Grid {
  return Array.from({ length: size }, () => new Array<number>(size).fill(0));
}

export function cloneGrid(grid: Grid): Grid {
  return grid.map((row) => row.slice());
}

/** 空候选数表 (每格一个位掩码) */
export function emptyNotes(size: GridSize = DEFAULT_SIZE): number[][] {
  return Array.from({ length: size }, () => new Array<number>(size).fill(0));
}

/** 1..size 的洗牌数组 */
export function shuffledValues(size: GridSize, rng: () => number): number[] {
  const arr = Array.from({ length: size }, (_, i) => i + 1);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [ arr[i], arr[j] ] = [ arr[j], arr[i] ];
  }
  return arr;
}

/** (r, c) 放 v 是否合法: 同行 / 同列 / 同宫都不重复 (规格由 grid 尺寸推导) */
export function canPlace(grid: Grid, r: number, c: number, v: number): boolean {
  const size = grid.length;
  if (!isGridSize(size) || v < 1 || v > size) return false;
  for (let i = 0; i < size; i++) {
    if (grid[r][i] === v || grid[i][c] === v) return false;
  }
  const { rows: boxRows, cols: boxCols } = BOX_SHAPE[size];
  const r0 = Math.floor(r / boxRows) * boxRows;
  const c0 = Math.floor(c / boxCols) * boxCols;
  for (let i = 0; i < boxRows; i++) {
    for (let j = 0; j < boxCols; j++) {
      if (grid[r0 + i][c0 + j] === v) return false;
    }
  }
  return true;
}

/** 完整解校验: 每行 / 每列 / 每宫都是 1..size 的一个排列 */
export function isValidSolution(grid: Grid): boolean {
  const size = grid.length;
  if (!isGridSize(size)) return false;
  if (grid.some((row) => row.length !== size)) return false;
  const want = Array.from({ length: size }, (_, i) => i + 1).join(',');
  for (const row of grid) {
    if (row.slice().sort((a, b) => a - b).join(',') !== want) return false;
  }
  for (let c = 0; c < size; c++) {
    if (grid.map((row) => row[c]).sort((a, b) => a - b).join(',') !== want) return false;
  }
  const { rows: boxRows, cols: boxCols } = BOX_SHAPE[size];
  for (let r0 = 0; r0 < size; r0 += boxRows) {
    for (let c0 = 0; c0 < size; c0 += boxCols) {
      const box: number[] = [];
      for (let i = 0; i < boxRows; i++) {
        for (let j = 0; j < boxCols; j++) box.push(grid[r0 + i][c0 + j]);
      }
      if (box.sort((a, b) => a - b).join(',') !== want) return false;
    }
  }
  return true;
}

/** 棋盘是否完成: 全部填满且各行 / 列 / 宫无冲突 */
export function isSolvedGrid(grid: Grid): boolean {
  for (const row of grid) {
    if (row.some((v) => v === 0)) return false;
  }
  return isValidSolution(grid);
}

// ==================== 生成 ====================

/** 随机回溯生成一个完整解 */
export function generateSolution(size: GridSize, rng: () => number): Grid {
  const grid = emptyGrid(size);
  const fill = (): boolean => {
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (grid[r][c] !== 0) continue;
        for (const v of shuffledValues(size, rng)) {
          if (!canPlace(grid, r, c, v)) continue;
          grid[r][c] = v;
          if (fill()) return true;
          grid[r][c] = 0;
        }
        return false; // 1..size 都放不下 -> 回溯
      }
    }
    return true;
  };
  fill();
  return grid;
}

/** 解的个数 (最多数到 limit 个即返回, 用于唯一解判定) */
export function countSolutions(grid: Grid, limit = 2): number {
  const g = cloneGrid(grid);
  const size = g.length;
  if (!isGridSize(size)) return 0;
  let found = 0;
  const walk = (): boolean => { // 返回 true = 已达 limit, 提前结束
    let r = -1;
    let c = -1;
    for (let i = 0; i < size && r < 0; i++) {
      for (let j = 0; j < size; j++) {
        if (g[i][j] === 0) { r = i; c = j; break; }
      }
    }
    if (r < 0) { found++; return found >= limit; }
    for (let v = 1; v <= size; v++) {
      if (!canPlace(g, r, c, v)) continue;
      g[r][c] = v;
      const stop = walk();
      g[r][c] = 0;
      if (stop) return true;
    }
    return false;
  };
  walk();
  return found;
}

/** 全部格子坐标 (洗牌后) */
function shuffledCells(size: GridSize, rng: () => number): Array<[number, number]> {
  const cells: Array<[number, number]> = [];
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) cells.push([ r, c ]);
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [ cells[i], cells[j] ] = [ cells[j], cells[i] ];
  }
  return cells;
}

/**
 * 挖空: 从完整解出发逐格尝试挖去 (优先中心对称成对挖, 版面更美观),
 * 每次挖空后校验仍是唯一解才保留; 提示数降到 target 即停止。
 */
export function digHoles(
  solution: Grid,
  target: number,
  rng: () => number
): { puzzle: Grid; clues: number } {
  const size = solution.length as GridSize;
  const puzzle = cloneGrid(solution);
  let clues = size * size;
  for (const [ r, c ] of shuffledCells(size, rng)) {
    if (clues <= target) break;
    if (puzzle[r][c] === 0) continue;
    const sr = size - 1 - r;
    const sc = size - 1 - c;
    const pair = (sr !== r || sc !== c) && puzzle[sr][sc] !== 0 && clues - 2 >= target;
    const backup: Array<[number, number, number]> = [ [ r, c, puzzle[r][c] ] ];
    puzzle[r][c] = 0;
    if (pair) {
      backup.push([ sr, sc, puzzle[sr][sc] ]);
      puzzle[sr][sc] = 0;
    }
    if (countSolutions(puzzle, 2) === 1) {
      clues -= backup.length;
      continue;
    }
    for (const [ br, bc, bv ] of backup) puzzle[br][bc] = bv; // 破坏唯一解 -> 回滚
  }
  return { puzzle, clues };
}

export interface Puzzle {
  size: GridSize;
  puzzle: Grid;
  solution: Grid;
  clues: number;
  difficulty: Difficulty;
}

/** 生成一道指定棋盘规格与难度的唯一解数独题 */
export function generatePuzzle(
  difficulty: Difficulty,
  size: GridSize = DEFAULT_SIZE,
  seed: number = randomSeed()
): Puzzle {
  const rng = createRng(seed);
  const target = TARGET_CLUES[size][difficulty];
  const solution = generateSolution(size, rng);
  const { puzzle, clues } = digHoles(solution, target, rng);
  return { size, puzzle, solution, clues, difficulty };
}

// ==================== 对局状态 ====================

export interface GameState {
  /** 棋盘规格: 4 / 6 / 9 */
  size: GridSize;
  /** 原始题面 (0 = 玩家可填格) */
  puzzle: Grid;
  /** 完整解 */
  solution: Grid;
  /** 当前填入的数字 (含题面) */
  grid: Grid;
  /** 每格候选数位掩码 (bit(v-1)) */
  notes: number[][];
  difficulty: Difficulty;
  /** 已用秒数 */
  elapsed: number;
  solved: boolean;
}

export function createState(puzzle: Puzzle): GameState {
  return {
    size: puzzle.size,
    puzzle: cloneGrid(puzzle.puzzle),
    solution: cloneGrid(puzzle.solution),
    grid: cloneGrid(puzzle.puzzle),
    notes: emptyNotes(puzzle.size),
    difficulty: puzzle.difficulty,
    elapsed: 0,
    solved: false,
  };
}

/** 是否为题目给定的提示格 (不可修改) */
export function isGiven(state: Pick<GameState, 'puzzle'>, r: number, c: number): boolean {
  return state.puzzle[r][c] !== 0;
}

/** 候选数掩码 -> 数字数组 (升序) */
export function noteValues(mask: number, size: GridSize = DEFAULT_SIZE): number[] {
  const out: number[] = [];
  for (let v = 1; v <= size; v++) if (mask & (1 << (v - 1))) out.push(v);
  return out;
}

/** 同一行 / 同一列 / 同一宫的其它格子下标 (不含自身) */
export function peerIndices(r: number, c: number, size: GridSize = DEFAULT_SIZE): number[] {
  const out = new Set<number>();
  for (let i = 0; i < size; i++) {
    if (i !== c) out.add(r * size + i);
    if (i !== r) out.add(i * size + c);
  }
  const { rows: boxRows, cols: boxCols } = BOX_SHAPE[size];
  const r0 = Math.floor(r / boxRows) * boxRows;
  const c0 = Math.floor(c / boxCols) * boxCols;
  for (let i = 0; i < boxRows; i++) {
    for (let j = 0; j < boxCols; j++) {
      const rr = r0 + i;
      const cc = c0 + j;
      if (rr !== r || cc !== c) out.add(rr * size + cc);
    }
  }
  return Array.from(out);
}

/** 所有冲突格的下标集合 (同行 / 同列 / 同宫出现重复数字的格子) */
export function conflictSet(grid: Grid): Set<number> {
  const size = grid.length;
  const out = new Set<number>();
  if (!isGridSize(size)) return out;
  const { rows: boxRows, cols: boxCols } = BOX_SHAPE[size];
  const mark = (cells: number[]): void => {
    const seen = new Map<number, number[]>();
    for (const idx of cells) {
      const r = Math.floor(idx / size);
      const c = idx % size;
      const v = grid[r][c];
      if (v === 0) continue;
      const list = seen.get(v) ?? [];
      list.push(idx);
      seen.set(v, list);
    }
    for (const list of seen.values()) {
      if (list.length > 1) for (const idx of list) out.add(idx);
    }
  };
  for (let r = 0; r < size; r++) mark(Array.from({ length: size }, (_, c) => r * size + c));
  for (let c = 0; c < size; c++) mark(Array.from({ length: size }, (_, r) => r * size + c));
  for (let r0 = 0; r0 < size; r0 += boxRows) {
    for (let c0 = 0; c0 < size; c0 += boxCols) {
      const cells: number[] = [];
      for (let i = 0; i < boxRows; i++) {
        for (let j = 0; j < boxCols; j++) cells.push((r0 + i) * size + c0 + j);
      }
      mark(cells);
    }
  }
  return out;
}

/** 填入数字: 题面格忽略; 填入时清本格候选数并移除关联格中同一数字的候选 */
export function fillCell(state: GameState, r: number, c: number, v: number): GameState {
  if (v < 1 || v > state.size) return state;
  if (isGiven(state, r, c)) return state;
  if (state.grid[r][c] === v) return state;
  const grid = cloneGrid(state.grid);
  const notes = state.notes.map((row) => row.slice());
  grid[r][c] = v;
  notes[r][c] = 0;
  const bit = 1 << (v - 1);
  for (const idx of peerIndices(r, c, state.size)) {
    const pr = Math.floor(idx / state.size);
    const pc = idx % state.size;
    notes[pr][pc] &= ~bit;
  }
  return { ...state, grid, notes, solved: isSolvedGrid(grid) };
}

/** 清除本格候选数 (题面格 / 已有数字或本无候选则忽略) */
export function clearCellNotes(state: GameState, r: number, c: number): GameState {
  if (isGiven(state, r, c)) return state;
  if (state.notes[r][c] === 0) return state;
  const notes = state.notes.map((row) => row.slice());
  notes[r][c] = 0;
  return { ...state, notes };
}

/** 清除本格填入的数字 (题面格 / 已空忽略); 候选数保留 */
export function eraseCell(state: GameState, r: number, c: number): GameState {
  if (isGiven(state, r, c)) return state;
  if (state.grid[r][c] === 0) return state;
  const grid = cloneGrid(state.grid);
  grid[r][c] = 0;
  return { ...state, grid, solved: false };
}

/** 切换本格候选数 (仅空白且非题面格) */
export function toggleNote(state: GameState, r: number, c: number, v: number): GameState {
  if (v < 1 || v > state.size) return state;
  if (isGiven(state, r, c)) return state;
  if (state.grid[r][c] !== 0) return state;
  const notes = state.notes.map((row) => row.slice());
  notes[r][c] ^= 1 << (v - 1);
  return { ...state, notes };
}

/**
 * 提示: 从空格中随机挑一个, 填入正确解的数字。
 * 若没有空格 (或已解开) 则返回 cell = null。
 */
export function hintCell(
  state: GameState,
  rng: () => number = Math.random
): { state: GameState; cell: [number, number] | null } {
  if (state.solved) return { state, cell: null };
  const empties: Array<[number, number]> = [];
  for (let r = 0; r < state.size; r++) {
    for (let c = 0; c < state.size; c++) {
      if (state.grid[r][c] === 0) empties.push([ r, c ]);
    }
  }
  if (empties.length === 0) return { state, cell: null };
  const pick = Math.min(empties.length - 1, Math.floor(rng() * empties.length));
  const [ r, c ] = empties[pick];
  const v = state.solution[r][c];
  return { state: fillCell(state, r, c, v), cell: [ r, c ] };
}

/** 空格数量 */
export function emptyCount(state: Pick<GameState, 'grid'>): number {
  let n = 0;
  for (const row of state.grid) for (const v of row) if (v === 0) n++;
  return n;
}

/** 当前已放置的数字个数 (用于按键剩余计数) */
export function countValue(grid: Grid, v: number): number {
  let n = 0;
  for (const row of grid) for (const x of row) if (x === v) n++;
  return n;
}

// ==================== 校验 / 序列化 ====================

const isGridOfSize = (v: unknown, size: GridSize): v is Grid => (
  Array.isArray(v)
  && v.length === size
  && v.every((row) => Array.isArray(row) && row.length === size
    && row.every((x) => typeof x === 'number' && Number.isInteger(x) && x >= 0 && x <= size))
);

const isNotesOfSize = (v: unknown, size: GridSize): v is number[][] => {
  const maxMask = (1 << size) - 1;
  return Array.isArray(v)
    && v.length === size
    && v.every((row) => Array.isArray(row) && row.length === size
      && row.every((x) => typeof x === 'number' && Number.isInteger(x) && x >= 0 && x <= maxMask));
};

/** 从任意值恢复合法对局状态 (非法返回 null; 旧存档缺少 size 时按棋盘尺寸推断) */
export function normalizeState(raw: unknown): GameState | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const size = isGridSize(o.size)
    ? o.size
    : Array.isArray(o.puzzle) && isGridSize(o.puzzle.length)
      ? o.puzzle.length
      : null;
  if (!size) return null;
  if (!isGridOfSize(o.puzzle, size) || !isGridOfSize(o.solution, size) || !isGridOfSize(o.grid, size)) {
    return null;
  }
  if (!isNotesOfSize(o.notes, size)) return null;
  const difficulty = (DIFFICULTIES as readonly string[]).includes(String(o.difficulty))
    ? (o.difficulty as Difficulty)
    : 'medium';
  const elapsedRaw = Number(o.elapsed);
  const elapsed = Number.isFinite(elapsedRaw) ? Math.max(0, Math.floor(elapsedRaw)) : 0;
  return {
    size,
    puzzle: cloneGrid(o.puzzle),
    solution: cloneGrid(o.solution),
    grid: cloneGrid(o.grid),
    notes: o.notes.map((row) => row.slice()),
    difficulty,
    elapsed,
    solved: o.solved === true,
  };
}

const readJson = (key: string): unknown => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
};

const writeJson = (key: string, value: unknown): void => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    /* 隐私模式 / 配额不足等场景忽略 */
  }
};

/** 读取对局存档 */
export function loadState(): GameState | null {
  const state = normalizeState(readJson(STATE_STORAGE_KEY));
  if (!state) return null;
  return state;
}

/** 保存对局存档 */
export function saveState(state: GameState): void {
  writeJson(STATE_STORAGE_KEY, state);
}

/** 清除对局存档 */
export function clearState(): void {
  try {
    localStorage.removeItem(STATE_STORAGE_KEY);
  } catch (e) {
    /* ignore */
  }
}

// ==================== 设置 / 最佳用时 ====================

export interface SudokuOptions {
  /** 默认棋盘规格 */
  size: GridSize;
  /** 默认难度 */
  difficulty: Difficulty;
  /** 高亮相同数字 */
  highlightSame: boolean;
  /** 高亮关联格 (同行 / 同列 / 同宫) */
  highlightPeers: boolean;
}

export const DEFAULT_OPTIONS: SudokuOptions = {
  size: DEFAULT_SIZE,
  difficulty: 'easy',
  highlightSame: true,
  highlightPeers: true,
};

export function normalizeOptions(raw: unknown): SudokuOptions {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_OPTIONS };
  const o = raw as Record<string, unknown>;
  return {
    size: isGridSize(o.size) ? o.size : DEFAULT_OPTIONS.size,
    difficulty: (DIFFICULTIES as readonly string[]).includes(String(o.difficulty))
      ? (o.difficulty as Difficulty)
      : DEFAULT_OPTIONS.difficulty,
    highlightSame: o.highlightSame !== false,
    highlightPeers: o.highlightPeers !== false,
  };
}

export function getDefaultOptions(): SudokuOptions {
  return normalizeOptions(readJson(DEFAULTS_STORAGE_KEY));
}

/** 读取 / 写入设置: 返回合并后的最新设置 */
export function patchDefaultOptions(patch: Partial<SudokuOptions>): SudokuOptions {
  const next = normalizeOptions({ ...getDefaultOptions(), ...patch });
  writeJson(DEFAULTS_STORAGE_KEY, next);
  return next;
}

/** 最佳用时存储 key: 9×9 沿用旧格式 (仅难度), 4×4 / 6×6 加规格前缀 */
const bestKey = (size: GridSize, difficulty: Difficulty): string => (
  size === DEFAULT_SIZE ? difficulty : `${size}-${difficulty}`
);

export function normalizeBest(raw: unknown): Partial<Record<string, number>> {
  const out: Partial<Record<string, number>> = {};
  if (!raw || typeof raw !== 'object') return out;
  const o = raw as Record<string, unknown>;
  for (const size of GRID_SIZES) {
    for (const d of DIFFICULTIES) {
      const key = bestKey(size, d);
      const n = Number(o[key]);
      if (Number.isFinite(n) && n > 0) out[key] = Math.floor(n);
    }
  }
  return out;
}

/** 读取指定棋盘规格与难度的最佳用时 (秒); 未记录返回 null */
export function getBestTime(difficulty: Difficulty, size: GridSize = DEFAULT_SIZE): number | null {
  const best = normalizeBest(readJson(BEST_STORAGE_KEY));
  return best[bestKey(size, difficulty)] ?? null;
}

/** 写入最佳用时 (仅当更快或尚无记录时更新); 返回是否刷新纪录 */
export function setBestTime(
  difficulty: Difficulty,
  seconds: number,
  size: GridSize = DEFAULT_SIZE
): boolean {
  const sec = Math.max(1, Math.floor(seconds));
  const best = normalizeBest(readJson(BEST_STORAGE_KEY));
  const key = bestKey(size, difficulty);
  const old = best[key];
  if (old !== undefined && old <= sec) return false;
  best[key] = sec;
  writeJson(BEST_STORAGE_KEY, best);
  return true;
}

/** 清空全部最佳用时 */
export function clearBestTimes(): void {
  try {
    localStorage.removeItem(BEST_STORAGE_KEY);
  } catch (e) {
    /* ignore */
  }
}

/** 秒数格式化: mm:ss (超过 1 小时显示 h:mm:ss) */
export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  const p = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${p(m)}:${p(r)}` : `${p(m)}:${p(r)}`;
}

/** 最佳用时显示: 无记录显示 --:-- */
export function formatBest(seconds: number | null): string {
  return seconds === null ? '--:--' : formatTime(seconds);
}
