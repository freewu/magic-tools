import {
  BEST_STORAGE_KEY,
  DEFAULT_SIZE,
  DEFAULTS_STORAGE_KEY,
  DIFFICULTIES,
  GRID_SIZES,
  STATE_STORAGE_KEY,
  TARGET_CLUES,
  type GridSize,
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

describe('数独生成', () => {
  test('随机回溯生成的完整解合法 (4×4 / 6×6 / 9×9)', () => {
    for (const size of GRID_SIZES) {
      for (const seed of [ 1, 2, 3 ]) {
        const sol = generateSolution(size, createRng(seed));
        expect(sol).toHaveLength(size);
        expect(isValidSolution(sol)).toBe(true);
        expect(isSolvedGrid(sol)).toBe(true);
      }
    }
  });

  test('同一种子生成同一道题, 不同种子不同题', () => {
    const a = generatePuzzle('easy', 9, 42);
    const b = generatePuzzle('easy', 9, 42);
    const c = generatePuzzle('easy', 9, 43);
    expect(a).toEqual(b);
    expect(a.puzzle).not.toEqual(c.puzzle);
  });

  test('9×9 各难度题目唯一解且提示数达到目标', () => {
    for (const d of DIFFICULTIES) {
      const p = generatePuzzle(d, 9, 777);
      expect(p.size).toBe(9);
      expect(countSolutions(p.puzzle, 2)).toBe(1);
      expect(p.clues).toBeGreaterThanOrEqual(TARGET_CLUES[9][d]);
      expect(p.clues).toBeLessThanOrEqual(9 * 9);
      // 题面数字与原解一致
      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
          if (p.puzzle[r][c] !== 0) expect(p.puzzle[r][c]).toBe(p.solution[r][c]);
        }
      }
    }
  }, 30000);

  test('4×4 / 6×6 各难度题目唯一解且提示数达到目标', () => {
    for (const size of [ 4, 6 ] as GridSize[]) {
      for (const d of DIFFICULTIES) {
        const p = generatePuzzle(d, size, 300 + size);
        expect(p.size).toBe(size);
        expect(p.puzzle).toHaveLength(size);
        expect(p.puzzle.every((row) => row.length === size)).toBe(true);
        expect(isValidSolution(p.solution)).toBe(true);
        expect(countSolutions(p.puzzle, 2)).toBe(1);
        expect(p.clues).toBeGreaterThanOrEqual(TARGET_CLUES[size][d]);
        expect(p.clues).toBeLessThanOrEqual(size * size);
        for (let r = 0; r < size; r++) {
          for (let c = 0; c < size; c++) {
            if (p.puzzle[r][c] !== 0) expect(p.puzzle[r][c]).toBe(p.solution[r][c]);
            expect(p.puzzle[r][c]).toBeLessThanOrEqual(size);
          }
        }
      }
    }
  }, 30000);

  test('挖空不会破坏唯一解', () => {
    const rng = createRng(9);
    const sol = generateSolution(9, rng);
    const { puzzle, clues } = digHoles(sol, 40, rng);
    expect(countSolutions(puzzle, 2)).toBe(1);
    expect(clues).toBeGreaterThanOrEqual(40);
  });

  test('fillCell 填入数字并清除关联候选数', () => {
    const st = createState(generatePuzzle('easy', 9, 5));
    const empty: Array<[number, number]> = [];
    for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) if (st.grid[r][c] === 0) empty.push([ r, c ]);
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
      const pr = Math.floor(idx / 9);
      const pc = idx % 9;
      expect(next.notes[pr][pc] & (1 << (v - 1))).toBe(0);
    }
  });

  test('题面格不可填写 / 擦除 / 标记候选', () => {
    const st = createState(generatePuzzle('easy', 9, 6));
    let gr: [number, number] | null = null;
    for (let r = 0; r < 9 && !gr; r++) {
      for (let c = 0; c < 9 && !gr; c++) if (st.grid[r][c] !== 0) gr = [ r, c ];
    }
    const [ r, c ] = gr!;
    expect(isGiven(st, r, c)).toBe(true);
    const original = st.grid[r][c];
    expect(fillCell(st, r, c, original === 9 ? 1 : original + 1)).toBe(st);
    expect(eraseCell(st, r, c)).toBe(st);
    expect(toggleNote(st, r, c, 1)).toBe(st);
  });

  test('eraseCell 清空玩家数字, 空白格/非法值无操作', () => {
    const st = createState(generatePuzzle('easy', 9, 7));
    let spot: [number, number] | null = null;
    for (let r = 0; r < 9 && !spot; r++) for (let c = 0; c < 9 && !spot; c++) if (st.grid[r][c] === 0) spot = [ r, c ];
    const [ r, c ] = spot!;
    const v = st.solution[r][c];
    const filled = fillCell(st, r, c, v);
    expect(filled.grid[r][c]).toBe(v);
    const erased = eraseCell(filled, r, c);
    expect(erased.grid[r][c]).toBe(0);
    expect(eraseCell(erased, r, c)).toBe(erased);
  });

  test('toggleNote 在已填数字格无效, 可反复切换', () => {
    const st = createState(generatePuzzle('easy', 9, 8));
    let spot: [number, number] | null = null;
    for (let r = 0; r < 9 && !spot; r++) for (let c = 0; c < 9 && !spot; c++) if (st.grid[r][c] === 0) spot = [ r, c ];
    const [ r, c ] = spot!;
    let a = toggleNote(st, r, c, 5);
    expect(noteValues(a.notes[r][c])).toEqual([ 5 ]);
    let b = toggleNote(a, r, c, 5);
    expect(b.notes[r][c]).toBe(0);
    const filled = fillCell(st, r, c, 1);
    expect(toggleNote(filled, r, c, 5)).toBe(filled);
  });

  test('4×4 / 6×6 只接受当前规格范围内的数字与候选数', () => {
    for (const size of [ 4, 6 ] as GridSize[]) {
      const p = generatePuzzle('easy', size, 88);
      let st = createState(p);
      expect(st.size).toBe(size);
      expect(st.notes).toHaveLength(size);
      expect(st.notes.every((row) => row.length === size)).toBe(true);
      let spot: [number, number] | null = null;
      for (let r = 0; r < size && !spot; r++) {
        for (let c = 0; c < size && !spot; c++) if (st.grid[r][c] === 0) spot = [ r, c ];
      }
      const [ r, c ] = spot!;
      // 超出规格的数字无效
      expect(fillCell(st, r, c, size + 1)).toBe(st);
      expect(toggleNote(st, r, c, size + 1)).toBe(st);
      // 规格内候选有效, 且掩码只使用前 size 位
      let noted = st;
      for (let v = 1; v <= size; v++) noted = toggleNote(noted, r, c, v);
      expect(noted.notes[r][c]).toBe((1 << size) - 1);
      expect(noteValues(noted.notes[r][c], size)).toEqual(Array.from({ length: size }, (_, i) => i + 1));
      // 超出规格的位不会被 noteValues 列出
      expect(noteValues(0x1ff, size)).toEqual(Array.from({ length: size }, (_, i) => i + 1));
      st = fillCell(st, r, c, p.solution[r][c]);
      expect(st.grid[r][c]).toBe(p.solution[r][c]);
    }
  });

  test('conflictSet 标记同行 / 列 / 宫的重复数字 (9×9)', () => {
    const grid = emptyGrid();
    grid[0][0] = 5;
    grid[0][3] = 5; // 同行冲突
    grid[4][4] = 7;
    const cs = conflictSet(grid);
    expect(Array.from(cs).sort()).toEqual([ 0, 3 ]);
    expect(cs.has(0 * 9 + 0)).toBe(true);
    expect(cs.has(0 * 9 + 3)).toBe(true);
    expect(cs.has(4 * 9 + 4)).toBe(false);
  });

  test('conflictSet 按规格的宫形状判断 (4×4 / 6×6)', () => {
    // 4×4: 2×2 宫, (0,0) 与 (1,1) 同宫冲突; (2,2) 不同宫 / 行列无冲突
    const g4 = emptyGrid(4);
    g4[0][0] = 2;
    g4[1][1] = 2;
    g4[2][2] = 2;
    expect(Array.from(conflictSet(g4)).sort()).toEqual([ 0, 5 ]);
    // 6×6: 2 行 3 列宫, (0,0) 与 (1,2) 同宫冲突; (2,3) 不同宫且行列均不同, 不算冲突
    const g6 = emptyGrid(6);
    g6[0][0] = 1;
    g6[1][2] = 1;
    g6[2][3] = 1;
    expect(Array.from(conflictSet(g6)).sort()).toEqual([ 0, 8 ]);
    // 6×6 同行 / 同列冲突
    const g6b = emptyGrid(6);
    g6b[0][0] = 3;
    g6b[0][5] = 3;
    expect(Array.from(conflictSet(g6b)).sort()).toEqual([ 0, 5 ]);
  });

  test('peerIndices 按规格的宫形状计算关联格', () => {
    expect(peerIndices(0, 0, 4)).toHaveLength(7); // 同行 3 + 同列 3 + 宫内新格 1
    expect(peerIndices(0, 0, 4)).not.toContain(2 * 4 + 2);
    const p6 = peerIndices(0, 0, 6);
    expect(p6).toHaveLength(12); // 同行 5 + 同列 5 + 2×3 宫内的其它 2 格
    expect(p6).toContain(1 * 6 + 2); // 宫内
    expect(p6).not.toContain(2 * 6 + 3);
    expect(peerIndices(0, 0, 9)).toHaveLength(20);
  });

  test('hintCell 填入正确数字并返回坐标, 解开后为空', () => {
    const p = generatePuzzle('easy', 9, 11);
    let st = createState(p);
    const res = hintCell(st, () => 0);
    expect(res.cell).not.toBeNull();
    const [ r, c ] = res.cell!;
    expect(res.state.grid[r][c]).toBe(p.solution[r][c]);
    // 用解填满 -> 判定完成
    for (let r2 = 0; r2 < 9; r2++) for (let c2 = 0; c2 < 9; c2++) st = fillCell(st, r2, c2, p.solution[r2][c2]);
    expect(st.solved).toBe(true);
    expect(hintCell(st, () => 0).cell).toBeNull();
  });

  test('填满正确解后 solved 为 true, 填错则不会解开', () => {
    const p = generatePuzzle('easy', 9, 12);
    let st = createState(p);
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (st.grid[r][c] === 0) st = fillCell(st, r, c, p.solution[r][c]);
      }
    }
    expect(st.solved).toBe(true);
    expect(emptyCount(st)).toBe(0);
    // 空格填错数字
    const p2 = generatePuzzle('easy', 9, 13);
    let st2 = createState(p2);
    let spot: [number, number] | null = null;
    for (let r = 0; r < 9 && !spot; r++) for (let c = 0; c < 9 && !spot; c++) if (st2.grid[r][c] === 0) spot = [ r, c ];
    const [ r, c ] = spot!;
    const wrong = (p2.solution[r][c] % 9) + 1;
    st2 = fillCell(st2, r, c, wrong);
    expect(st2.solved).toBe(false);
  });

  test('4×4 一局可完整解出', () => {
    const p = generatePuzzle('medium', 4, 21);
    let st = createState(p);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (st.grid[r][c] === 0) st = fillCell(st, r, c, p.solution[r][c]);
      }
    }
    expect(st.solved).toBe(true);
    expect(emptyCount(st)).toBe(0);
  });

  test('辅助函数: emptyGrid / emptyNotes / cloneGrid / canPlace / countValue / noteValues', () => {
    const g = emptyGrid();
    expect(g).toHaveLength(9);
    expect(g.every((row) => row.length === 9 && row.every((v) => v === 0))).toBe(true);
    const g6 = emptyGrid(6);
    expect(g6).toHaveLength(6);
    expect(emptyNotes(4)).toHaveLength(4);
    expect(emptyNotes(4).every((row) => row.length === 4 && row.every((v) => v === 0))).toBe(true);
    const c = cloneGrid(g);
    c[0][0] = 1;
    expect(g[0][0]).toBe(0);
    expect(canPlace(g, 0, 0, 1)).toBe(true);
    g[0][1] = 1;
    expect(canPlace(g, 0, 0, 1)).toBe(false);
    // 6×6 宫形状校验: (0,0) 与 (1,2) 同宫, 与 (2,3) 不同宫
    const g6p = emptyGrid(6);
    g6p[0][0] = 2;
    expect(canPlace(g6p, 1, 2, 2)).toBe(false);
    expect(canPlace(g6p, 2, 3, 2)).toBe(true);
    expect(canPlace(g6p, 0, 1, 7)).toBe(false);
    expect(countValue(c, 1)).toBe(1);
    expect(countValue(c, 9)).toBe(0);
    expect(noteValues(0)).toEqual([]);
    expect(noteValues(0b10101)).toEqual([ 1, 3, 5 ]);
    expect(emptyNotes()).toHaveLength(9);
  });
});

describe('设置 / 存档 / 最佳用时', () => {
  test('默认设置与更新 (含棋盘规格)', () => {
    expect(getDefaultOptions()).toEqual(DEFAULT_OPTIONS);
    expect(DEFAULT_OPTIONS.size).toBe(DEFAULT_SIZE);
    expect(normalizeOptions(null)).toEqual(DEFAULT_OPTIONS);
    expect(normalizeOptions({ size: 5 })).toEqual(DEFAULT_OPTIONS);
    expect(normalizeOptions({ size: 6 }).size).toBe(6);
    const next = patchDefaultOptions({ size: 4, difficulty: 'hard', highlightSame: false });
    expect(next).toEqual({ size: 4, difficulty: 'hard', highlightSame: false, highlightPeers: true });
    expect(getDefaultOptions()).toEqual(next);
    expect(JSON.parse(localStorage.getItem(DEFAULTS_STORAGE_KEY) ?? '{}')).toMatchObject({ size: 4, difficulty: 'hard' });
  });

  test('对局存档保存与恢复 (含棋盘规格); 非法数据忽略', () => {
    const st = createState(generatePuzzle('medium', 9, 21));
    st.elapsed = 65;
    st.grid[0][0] = 1;
    saveState(st);
    const loaded = loadState();
    expect(loaded).toEqual(st);
    // 4×4 / 6×6 存档
    for (const size of [ 4, 6 ] as GridSize[]) {
      const small = createState(generatePuzzle('easy', size, 33));
      small.elapsed = 12;
      saveState(small);
      expect(loadState()).toEqual(small);
    }
    // 非法存档 -> null
    localStorage.setItem(STATE_STORAGE_KEY, '{"puzzle":[]}');
    expect(loadState()).toBeNull();
    expect(normalizeState({ puzzle: [], solution: [], grid: [], notes: [] })).toBeNull();
    clearState();
    expect(localStorage.getItem(STATE_STORAGE_KEY)).toBeNull();
    expect(loadState()).toBeNull();
  });

  test('旧存档缺少 size 时按棋盘尺寸推断; 规格不匹配则忽略', () => {
    const st = createState(generatePuzzle('easy', 6, 51));
    const { size: _omit, ...legacy } = st;
    const restored = normalizeState(legacy);
    expect(restored).not.toBeNull();
    expect(restored!.size).toBe(6);
    expect(restored!.puzzle).toEqual(st.puzzle);
    // 声明 4×4 但网格是 6×6 -> 拒绝
    expect(normalizeState({ ...st, size: 4 })).toBeNull();
    // 候选数超出 4×4 允许的 4 位 -> 拒绝
    const s4 = createState(generatePuzzle('easy', 4, 52));
    const badNotes = s4.notes.map((row) => row.slice());
    badNotes[0][0] = 0x1ff;
    expect(normalizeState({ ...s4, notes: badNotes })).toBeNull();
  });

  test('最佳用时按棋盘规格 + 难度分别记录, 只在更快时刷新', () => {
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
    // 不同棋盘规格互相独立
    expect(setBestTime('easy', 35, 4)).toBe(true);
    expect(getBestTime('easy', 4)).toBe(35);
    expect(getBestTime('easy', 9)).toBe(90);
    expect(getBestTime('easy', 6)).toBeNull();
    expect(setBestTime('easy', 20, 6)).toBe(true);
    expect(getBestTime('easy', 6)).toBe(20);
    expect(getBestTime('easy', 4)).toBe(35);
    clearBestTimes();
    expect(localStorage.getItem(BEST_STORAGE_KEY)).toBeNull();
    expect(normalizeBest('x')).toEqual({});
    expect(normalizeBest({ easy: 10, medium: -1, hard: 'abc', expert: 30.9 })).toEqual({ easy: 10, expert: 30 });
    expect(normalizeBest({ easy: 10, '4-easy': 20, '6-medium': 33 })).toEqual({
      easy: 10, '4-easy': 20, '6-medium': 33,
    });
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
