// 数独游戏: 题目生成 (随机回溯 + 唯一解挖空) / 规则与状态纯函数 / 本地存储
// 说明: 全部逻辑为纯函数 (除存储读写外), 便于单测; 页面只做渲染与交互
import {
  BEST_STORAGE_KEY, BOX, DEFAULTS_STORAGE_KEY, DIFFICULTIES, SIZE, STATE_STORAGE_KEY, TARGET_CLUES,
  type Difficulty,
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

/** 9×9 数字网格: 0 = 空格, 1..9 = 数字 */
export type Grid = number[][];

export function emptyGrid(): Grid {
  return Array.from({ length: SIZE }, () => new Array<number>(SIZE).fill(0));
}

export function cloneGrid(grid: Grid): Grid {
  return grid.map((row) => row.slice());
}

/** 空候选数表 (每格一个位掩码) */
export function emptyNotes(): number[][] {
  return Array.from({ length: SIZE }, () => new Array<number>(SIZE).fill(0));
}

/** 1..9 的洗牌数组 */
export function shuffledValues(rng: () => number): number[] {
  const arr = Array.from({ length: SIZE }, (_, i) => i + 1);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [ arr[i], arr[j] ] = [ arr[j], arr[i] ];
  }
  return arr;
}

/** (r, c) 放 v 是否合法: 同行 / 同列 / 同宫都不重复 */
export function canPlace(grid: Grid, r: number, c: number, v: number): boolean {
  for (let i = 0; i < SIZE; i++) {
    if (grid[r][i] === v || grid[i][c] === v) return false;
  }
  const r0 = Math.floor(r / BOX) * BOX;
  const c0 = Math.floor(c / BOX) * BOX;
  for (let i = 0; i < BOX; i++) {
    for (let j = 0; j < BOX; j++) {
      if (grid[r0 + i][c0 + j] === v) return false;
    }
  }
  return true;
}

/** 完整解校验: 每行 / 每列 / 每宫都是 1..9 的一个排列 */
export function isValidSolution(grid: Grid): boolean {
  const want = '1,2,3,4,5,6,7,8,9';
  if (grid.length !== SIZE || grid.some((row) => row.length !== SIZE)) return false;
  for (const row of grid) {
    if (row.slice().sort((a, b) => a - b).join(',') !== want) return false;
  }
  for (let c = 0; c < SIZE; c++) {
    if (grid.map((row) => row[c]).sort((a, b) => a - b).join(',') !== want) return false;
  }
  for (let r0 = 0; r0 < SIZE; r0 += BOX) {
    for (let c0 = 0; c0 < SIZE; c0 += BOX) {
      const box: number[] = [];
      for (let i = 0; i < BOX; i++) for (let j = 0; j < BOX; j++) box.push(grid[r0 + i][c0 + j]);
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
export function generateSolution(rng: () => number): Grid {
  const grid = emptyGrid();
  const fill = (): boolean => {
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (grid[r][c] !== 0) continue;
        for (const v of shuffledValues(rng)) {
          if (!canPlace(grid, r, c, v)) continue;
          grid[r][c] = v;
          if (fill()) return true;
          grid[r][c] = 0;
        }
        return false; // 1..9 都放不下 -> 回溯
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
  let found = 0;
  const walk = (): boolean => { // 返回 true = 已达 limit, 提前结束
    let r = -1;
    let c = -1;
    for (let i = 0; i < SIZE && r < 0; i++) {
      for (let j = 0; j < SIZE; j++) {
        if (g[i][j] === 0) { r = i; c = j; break; }
      }
    }
    if (r < 0) { found++; return found >= limit; }
    for (let v = 1; v <= SIZE; v++) {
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
function shuffledCells(rng: () => number): Array<[number, number]> {
  const cells: Array<[number, number]> = [];
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) cells.push([ r, c ]);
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
  const puzzle = cloneGrid(solution);
  let clues = SIZE * SIZE;
  for (const [ r, c ] of shuffledCells(rng)) {
    if (clues <= target) break;
    if (puzzle[r][c] === 0) continue;
    const sr = SIZE - 1 - r;
    const sc = SIZE - 1 - c;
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
  puzzle: Grid;
  solution: Grid;
  clues: number;
  difficulty: Difficulty;
}

/** 生成一道符合难度目标提示数且唯一解的数独题 */
export function generatePuzzle(difficulty: Difficulty, seed: number = randomSeed()): Puzzle {
  const rng = createRng(seed);
  const target = TARGET_CLUES[difficulty];
  const solution = generateSolution(rng);
  const { puzzle, clues } = digHoles(solution, target, rng);
  return { puzzle, solution, clues, difficulty };
}

// ==================== 对局状态 ====================

export interface GameState {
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
    puzzle: cloneGrid(puzzle.puzzle),
    solution: cloneGrid(puzzle.solution),
    grid: cloneGrid(puzzle.puzzle),
    notes: emptyNotes(),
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
export function noteValues(mask: number): number[] {
  const out: number[] = [];
  for (let v = 1; v <= SIZE; v++) if (mask & (1 << (v - 1))) out.push(v);
  return out;
}

/** 同一行 / 同一列 / 同一宫的其它格子下标 (不含自身) */
export function peerIndices(r: number, c: number): number[] {
  const out = new Set<number>();
  for (let i = 0; i < SIZE; i++) {
    if (i !== c) out.add(r * SIZE + i);
    if (i !== r) out.add(i * SIZE + c);
  }
  const r0 = Math.floor(r / BOX) * BOX;
  const c0 = Math.floor(c / BOX) * BOX;
  for (let i = 0; i < BOX; i++) {
    for (let j = 0; j < BOX; j++) {
      const rr = r0 + i;
      const cc = c0 + j;
      if (rr !== r || cc !== c) out.add(rr * SIZE + cc);
    }
  }
  return Array.from(out);
}

/** 所有冲突格的下标集合 (同行 / 同列 / 同宫出现重复数字的格子) */
export function conflictSet(grid: Grid): Set<number> {
  const out = new Set<number>();
  const mark = (cells: number[]): void => {
    const seen = new Map<number, number[]>();
    for (const idx of cells) {
      const r = Math.floor(idx / SIZE);
      const c = idx % SIZE;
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
  for (let r = 0; r < SIZE; r++) mark(Array.from({ length: SIZE }, (_, c) => r * SIZE + c));
  for (let c = 0; c < SIZE; c++) mark(Array.from({ length: SIZE }, (_, r) => r * SIZE + c));
  for (let r0 = 0; r0 < SIZE; r0 += BOX) {
    for (let c0 = 0; c0 < SIZE; c0 += BOX) {
      const cells: number[] = [];
      for (let i = 0; i < BOX; i++) for (let j = 0; j < BOX; j++) cells.push((r0 + i) * SIZE + c0 + j);
      mark(cells);
    }
  }
  return out;
}

/** 填入数字: 题面格忽略; 填入时清本格候选数并移除关联格中同一数字的候选 */
export function fillCell(state: GameState, r: number, c: number, v: number): GameState {
  if (v < 1 || v > SIZE) return state;
  if (isGiven(state, r, c)) return state;
  if (state.grid[r][c] === v) return state;
  const grid = cloneGrid(state.grid);
  const notes = state.notes.map((row) => row.slice());
  grid[r][c] = v;
  notes[r][c] = 0;
  const bit = 1 << (v - 1);
  for (const idx of peerIndices(r, c)) {
    const pr = Math.floor(idx / SIZE);
    const pc = idx % SIZE;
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
  if (v < 1 || v > SIZE) return state;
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
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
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

const isGrid = (v: unknown): v is Grid => (
  Array.isArray(v)
  && v.length === SIZE
  && v.every((row) => Array.isArray(row) && row.length === SIZE
    && row.every((x) => typeof x === 'number' && Number.isInteger(x) && x >= 0 && x <= SIZE))
);

const isNotes = (v: unknown): v is number[][] => (
  Array.isArray(v)
  && v.length === SIZE
  && v.every((row) => Array.isArray(row) && row.length === SIZE
    && row.every((x) => typeof x === 'number' && Number.isInteger(x) && x >= 0 && x <= 0x1ff))
);

/** 从任意值恢复合法对局状态 (非法返回 null) */
export function normalizeState(raw: unknown): GameState | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  if (!isGrid(o.puzzle) || !isGrid(o.solution) || !isGrid(o.grid)) return null;
  if (!o.notes || !isNotes(o.notes)) return null;
  const difficulty = (DIFFICULTIES as readonly string[]).includes(String(o.difficulty))
    ? (o.difficulty as Difficulty)
    : 'medium';
  const elapsedRaw = Number(o.elapsed);
  const elapsed = Number.isFinite(elapsedRaw) ? Math.max(0, Math.floor(elapsedRaw)) : 0;
  return {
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
  /** 默认难度 */
  difficulty: Difficulty;
  /** 高亮相同数字 */
  highlightSame: boolean;
  /** 高亮关联格 (同行 / 同列 / 同宫) */
  highlightPeers: boolean;
}

export const DEFAULT_OPTIONS: SudokuOptions = {
  difficulty: 'easy',
  highlightSame: true,
  highlightPeers: true,
};

export function normalizeOptions(raw: unknown): SudokuOptions {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_OPTIONS };
  const o = raw as Record<string, unknown>;
  return {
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

export function normalizeBest(raw: unknown): Partial<Record<Difficulty, number>> {
  const out: Partial<Record<Difficulty, number>> = {};
  if (!raw || typeof raw !== 'object') return out;
  const o = raw as Record<string, unknown>;
  for (const d of DIFFICULTIES) {
    const n = Number(o[d]);
    if (Number.isFinite(n) && n > 0) out[d] = Math.floor(n);
  }
  return out;
}

/** 读取某难度的最佳用时 (秒); 未记录返回 null */
export function getBestTime(difficulty: Difficulty): number | null {
  const best = normalizeBest(readJson(BEST_STORAGE_KEY));
  return best[difficulty] ?? null;
}

/** 写入最佳用时 (仅当更快或尚无记录时更新); 返回是否刷新纪录 */
export function setBestTime(difficulty: Difficulty, seconds: number): boolean {
  const sec = Math.max(1, Math.floor(seconds));
  const best = normalizeBest(readJson(BEST_STORAGE_KEY));
  const old = best[difficulty];
  if (old !== undefined && old <= sec) return false;
  best[difficulty] = sec;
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
