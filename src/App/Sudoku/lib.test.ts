import {
  BEST_STORAGE_KEY,
  DEFAULTS_STORAGE_KEY,
  DIFFICULTIES,
  SIZE,
  STATE_STORAGE_KEY,
  TARGET_CLUES,
} from './data';
import {
  DEFAULT_OPTIONS,
  canPlace,
  clearBestTimes,
  clearState,
  cloneGrid,
  conflictSet,
  countSolutions,
  countValue,
  createRng,
  createState,
  digHoles,
  emptyCount,
  emptyGrid,
  emptyNotes,
  eraseCell,
  fillCell,
  formatBest,
  formatTime,
  generatePuzzle,
  generateSolution,
  getBestTime,
  getDefaultOptions,
  hintCell,
  isGiven,
  isSolvedGrid,
  isValidSolution,
  loadState,
  normalizeBest,
  normalizeOptions,
  normalizeState,
  noteValues,
  patchDefaultOptions,
  peerIndices,
  saveState,
  setBestTime,
  toggleNote,
} from './lib';

beforeEach(() => {
  localStorage.clear();
});

const shuffle = (rng: () => number) => createRng(12345);

describe('数独生成', () => {
  test('随机回溯生成的完整解合法', () => {
    for (const seed of [ 1, 2, 3 ]) {
      const sol = generateSolution(createRng(seed));
      expect(isValidSolution(sol)).toBe(true);
      expect(isSolvedGrid(sol)).toBe(true);
    }
  });

  test('同一种子生成同一道题, 不同种子不同题', () => {
    const a = generatePuzzle('easy', 42);
    const b = generatePuzzle('easy', 42);
    const c = generatePuzzle('easy', 43);
    expect(a).toEqual(b);
    expect(a.puzzle).not.toEqual(c.puzzle);
  });

  test('各难度题目唯一解且提示数达到目标', () => {
    for (const d of DIFFICULTIES) {
      const p = generatePuzzle(d, 777);
      expect(countSolutions(p.puzzle, 2)).toBe(1);
      expect(p.clues).toBeGreaterThanOrEqual(TARGET_CLUES[d]);
      expect(p.clues).toBeLessThanOrEqual(SIZE * SIZE);
      // 题面数字与原解一致
      for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
          if (p.puzzle[r][c] !== 0) expect(p.puzzle[r][c]).toBe(p.solution[r][c]);
        }
      }
    }
  }, 30000);

  test('挖空不会破坏唯一解', () => {
    const rng = createRng(9);
    const sol = generateSolution(rng);
    const { puzzle, clues } = digHoles(sol, 40, rng);
    expect(countSolutions(puzzle, 2)).toBe(1);
    expect(clues).toBeGreaterThanOrEqual(40);
  });

  test('fillCell 填入数字并清除关联候选数', () => {
    const st = createState(generatePuzzle('easy', 5));
    const empty: Array<[number, number]> = [];
    for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) if (st.grid[r][c] === 0) empty.push([ r, c ]);
    const [ r, c ] = empty[0];
    const v = st.solution[r][c];
    let next = toggleNote(st, r, c, v);
    next = toggleNote(next, r, c, v === 9 ? 1 : v + 1);
    expect(noteValues(next.notes[r][c])).toEqual([ v, v === 9 ? 1 : v + 1 ]);
    next = fillCell(next, r, c, v);
    expect(next.grid[r][c]).toBe(v);
    expect(next.notes[r][c]).toBe(0);
    // 关联格中同一数字的候选被移除
    for (const idx of peerIndices(r, c)) {
      const pr = Math.floor(idx / SIZE);
      const pc = idx % SIZE;
      expect(next.notes[pr][pc] & (1 << (v - 1))).toBe(0);
    }
  });

  test('题面格不可填写 / 擦除 / 标记候选', () => {
    const st = createState(generatePuzzle('easy', 6));
    let gr: [number, number] | null = null;
    for (let r = 0; r < SIZE && !gr; r++) {
      for (let c = 0; c < SIZE && !gr; c++) if (st.grid[r][c] !== 0) gr = [ r, c ];
    }
    const [ r, c ] = gr!;
    expect(isGiven(st, r, c)).toBe(true);
    const original = st.grid[r][c];
    expect(fillCell(st, r, c, original === 9 ? 1 : original + 1)).toBe(st);
    expect(eraseCell(st, r, c)).toBe(st);
    expect(toggleNote(st, r, c, 1)).toBe(st);
  });

  test('eraseCell 清空玩家数字, 空白格/非法值无操作', () => {
    const st = createState(generatePuzzle('easy', 7));
    let spot: [number, number] | null = null;
    for (let r = 0; r < SIZE && !spot; r++) for (let c = 0; c < SIZE && !spot; c++) if (st.grid[r][c] === 0) spot = [ r, c ];
    const [ r, c ] = spot!;
    const v = st.solution[r][c];
    const filled = fillCell(st, r, c, v);
    expect(filled.grid[r][c]).toBe(v);
    const erased = eraseCell(filled, r, c);
    expect(erased.grid[r][c]).toBe(0);
    expect(eraseCell(erased, r, c)).toBe(erased);
  });

  test('toggleNote 在已填数字格无效, 可反复切换', () => {
    const st = createState(generatePuzzle('easy', 8));
    let spot: [number, number] | null = null;
    for (let r = 0; r < SIZE && !spot; r++) for (let c = 0; c < SIZE && !spot; c++) if (st.grid[r][c] === 0) spot = [ r, c ];
    const [ r, c ] = spot!;
    let a = toggleNote(st, r, c, 5);
    expect(noteValues(a.notes[r][c])).toEqual([ 5 ]);
    let b = toggleNote(a, r, c, 5);
    expect(b.notes[r][c]).toBe(0);
    const filled = fillCell(st, r, c, 1);
    expect(toggleNote(filled, r, c, 5)).toBe(filled);
  });

  test('conflictSet 标记同行 / 列 / 宫的重复数字', () => {
    const grid = emptyGrid();
    grid[0][0] = 5;
    grid[0][3] = 5; // 同行冲突
    grid[4][4] = 7;
    expect(Array.from(conflictSet(grid)).sort()).toEqual([ 0, 3 ].map((c) => c).sort((a, b) => a - b));
    const cs = conflictSet(grid);
    expect(cs.has(0 * SIZE + 0)).toBe(true);
    expect(cs.has(0 * SIZE + 3)).toBe(true);
    expect(cs.has(4 * SIZE + 4)).toBe(false);
  });

  test('hintCell 填入正确数字并返回坐标, 解开后为空', () => {
    const p = generatePuzzle('easy', 11);
    let st = createState(p);
    const res = hintCell(st, () => 0);
    expect(res.cell).not.toBeNull();
    const [ r, c ] = res.cell!;
    expect(res.state.grid[r][c]).toBe(p.solution[r][c]);
    // 用解填满 -> 判定完成
    for (let r2 = 0; r2 < SIZE; r2++) for (let c2 = 0; c2 < SIZE; c2++) st = fillCell(st, r2, c2, p.solution[r2][c2]);
    expect(st.solved).toBe(true);
    expect(hintCell(st, () => 0).cell).toBeNull();
  });

  test('填满正确解后 solved 为 true, 填错则不会解开', () => {
    const p = generatePuzzle('easy', 12);
    let st = createState(p);
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (st.grid[r][c] === 0) st = fillCell(st, r, c, p.solution[r][c]);
      }
    }
    expect(st.solved).toBe(true);
    expect(emptyCount(st)).toBe(0);
    // 空格填错数字
    const p2 = generatePuzzle('easy', 13);
    let st2 = createState(p2);
    let spot: [number, number] | null = null;
    for (let r = 0; r < SIZE && !spot; r++) for (let c = 0; c < SIZE && !spot; c++) if (st2.grid[r][c] === 0) spot = [ r, c ];
    const [ r, c ] = spot!;
    const wrong = (p2.solution[r][c] % 9) + 1;
    st2 = fillCell(st2, r, c, wrong);
    expect(st2.solved).toBe(false);
  });

  test('辅助函数: emptyGrid / cloneGrid / canPlace / countValue / noteValues', () => {
    const g = emptyGrid();
    expect(g).toHaveLength(SIZE);
    expect(g.every((row) => row.length === SIZE && row.every((v) => v === 0))).toBe(true);
    const c = cloneGrid(g);
    c[0][0] = 1;
    expect(g[0][0]).toBe(0);
    expect(canPlace(g, 0, 0, 1)).toBe(true);
    g[0][1] = 1;
    expect(canPlace(g, 0, 0, 1)).toBe(false);
    expect(countValue(c, 1)).toBe(1);
    expect(countValue(c, 9)).toBe(0);
    expect(noteValues(0)).toEqual([]);
    expect(noteValues(0b10101)).toEqual([ 1, 3, 5 ]);
    expect(emptyNotes()).toHaveLength(SIZE);
  });
});

describe('设置 / 存档 / 最佳用时', () => {
  test('默认设置与更新', () => {
    expect(getDefaultOptions()).toEqual(DEFAULT_OPTIONS);
    expect(normalizeOptions(null)).toEqual(DEFAULT_OPTIONS);
    const next = patchDefaultOptions({ difficulty: 'hard', highlightSame: false });
    expect(next).toEqual({ difficulty: 'hard', highlightSame: false, highlightPeers: true });
    expect(getDefaultOptions()).toEqual(next);
    expect(JSON.parse(localStorage.getItem(DEFAULTS_STORAGE_KEY) ?? '{}')).toMatchObject({ difficulty: 'hard' });
  });

  test('对局存档保存与恢复; 非法数据忽略', () => {
    const st = createState(generatePuzzle('medium', 21));
    st.elapsed = 65;
    st.grid[0][0] = 1;
    saveState(st);
    const loaded = loadState();
    expect(loaded).toEqual(st);
    // 非法存档 -> null
    localStorage.setItem(STATE_STORAGE_KEY, '{"puzzle":[]}');
    expect(loadState()).toBeNull();
    expect(normalizeState({ puzzle: [], solution: [], grid: [], notes: [] })).toBeNull();
    clearState();
    expect(localStorage.getItem(STATE_STORAGE_KEY)).toBeNull();
    expect(loadState()).toBeNull();
  });

  test('最佳用时按难度记录, 只在更快时刷新', () => {
    expect(getBestTime('easy')).toBeNull();
    expect(setBestTime('easy', 120)).toBe(true);
    expect(getBestTime('easy')).toBe(120);
    expect(setBestTime('easy', 150)).toBe(false);
    expect(getBestTime('easy')).toBe(120);
    expect(setBestTime('easy', 90)).toBe(true);
    expect(getBestTime('easy')).toBe(90);
    expect(setBestTime('hard', 200)).toBe(true);
    expect(getBestTime('hard')).toBe(200);
    expect(getBestTime('medium')).toBeNull();
    clearBestTimes();
    expect(localStorage.getItem(BEST_STORAGE_KEY)).toBeNull();
    expect(normalizeBest('x')).toEqual({});
    expect(normalizeBest({ easy: 10, medium: -1, hard: 'abc', expert: 30.9 })).toEqual({ easy: 10, expert: 30 });
  });

  test('时间格式化', () => {
    expect(formatTime(0)).toBe('00:00');
    expect(formatTime(65)).toBe('01:05');
    expect(formatTime(3661)).toBe('1:01:01');
    expect(formatTime(-5)).toBe('00:00');
    expect(formatBest(null)).toBe('--:--');
    expect(formatBest(75)).toBe('01:15');
  });
});
