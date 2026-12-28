import '@testing-library/jest-dom';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import Sudoku from './index';
import { BEST_STORAGE_KEY, DEFAULT_SIZE, STATE_STORAGE_KEY } from './data';

// app-context 依赖 App/index.tsx 的顶层 await + import.meta.glob (jest commonjs 不支持), 故打桩
jest.mock('../../hook/app-context', () => ({
  AppContext: require('react').createContext(null),
}));

// 经典 9×9 数独题面与解 (固定夹具, 保证断言可复现)
const PUZZLE: number[][] = [
  [ 5, 3, 0, 0, 7, 0, 0, 0, 0 ],
  [ 6, 0, 0, 1, 9, 5, 0, 0, 0 ],
  [ 0, 9, 8, 0, 0, 0, 0, 6, 0 ],
  [ 8, 0, 0, 0, 6, 0, 0, 0, 3 ],
  [ 4, 0, 0, 8, 0, 3, 0, 0, 1 ],
  [ 7, 0, 0, 0, 2, 0, 0, 0, 6 ],
  [ 0, 6, 0, 0, 0, 0, 2, 8, 0 ],
  [ 0, 0, 0, 4, 1, 9, 0, 0, 5 ],
  [ 0, 0, 0, 0, 8, 0, 0, 7, 9 ],
];

const SOLUTION: number[][] = [
  [ 5, 3, 4, 6, 7, 8, 9, 1, 2 ],
  [ 6, 7, 2, 1, 9, 5, 3, 4, 8 ],
  [ 1, 9, 8, 3, 4, 2, 5, 6, 7 ],
  [ 8, 5, 9, 7, 6, 1, 4, 2, 3 ],
  [ 4, 2, 6, 8, 5, 3, 7, 9, 1 ],
  [ 7, 1, 3, 9, 2, 4, 8, 5, 6 ],
  [ 9, 6, 1, 5, 3, 7, 2, 8, 4 ],
  [ 2, 8, 7, 4, 1, 9, 6, 3, 5 ],
  [ 3, 4, 5, 2, 8, 6, 1, 7, 9 ],
];

// 4×4 数独夹具 (唯一解)
const PUZZLE4: number[][] = [
  [ 1, 0, 3, 0 ],
  [ 0, 4, 0, 2 ],
  [ 0, 1, 0, 3 ],
  [ 4, 0, 2, 0 ],
];
const SOLUTION4: number[][] = [
  [ 1, 2, 3, 4 ],
  [ 3, 4, 1, 2 ],
  [ 2, 1, 4, 3 ],
  [ 4, 3, 2, 1 ],
];

const zeroNotes = (n: number = DEFAULT_SIZE) => Array.from({ length: n }, () => new Array<number>(n).fill(0));

/** 预置对局存档 (省去随机出题) */
const seed = (
  grid: number[][] = PUZZLE,
  extra: Partial<Record<string, unknown>> = {}
) => {
  localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify({
    puzzle: PUZZLE,
    solution: SOLUTION,
    grid,
    notes: zeroNotes(),
    difficulty: 'easy',
    elapsed: 0,
    solved: false,
    ...extra,
  }));
};

const cell = (container: HTMLElement, idx: number) =>
  container.querySelector(`[data-cell="${idx}"]`) as HTMLElement;
const pad = (container: HTMLElement, v: number) =>
  container.querySelector(`[data-digit="${v}"]`) as HTMLElement;

const press = (key: string, init: KeyboardEventInit = {}) =>
  fireEvent.keyDown(window, { key, ...init });

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => cleanup());

describe('数独页面', () => {
  test('渲染题面 / 统计 / 棋盘', () => {
    seed();
    const { container } = render(<Sudoku />);
    expect(screen.getByTestId('sd-board')).toBeInTheDocument();
    expect(container.querySelectorAll('[data-cell]')).toHaveLength(DEFAULT_SIZE * DEFAULT_SIZE);
    // 题面数字保留, 空格为 0
    expect(cell(container, 0)).toHaveTextContent('5');
    expect(cell(container, 0)).toHaveAttribute('data-given', '1');
    expect(cell(container, 2)).toHaveTextContent('');
    expect(cell(container, 2)).toHaveAttribute('data-given', '0');
    // 51 个空格
    expect(screen.getByTestId('sd-stat-empty')).toHaveTextContent('剩余空格51');
    expect(screen.getByTestId('sd-stat-time')).toHaveTextContent('用时00:00');
  });

  test('点击空格 + 数字按钮填入, 可撤销', () => {
    seed();
    const { container } = render(<Sudoku />);
    fireEvent.click(cell(container, 2));
    expect(cell(container, 2).className).toContain('sd-selected');
    fireEvent.click(pad(container, 4));
    expect(cell(container, 2)).toHaveTextContent('4');
    expect(cell(container, 2)).toHaveAttribute('data-value', '4');
    expect(screen.getByTestId('sd-stat-empty')).toHaveTextContent('剩余空格50');
    // 撤销
    fireEvent.click(screen.getByRole('button', { name: /撤\s*销/ }));
    expect(cell(container, 2)).toHaveTextContent('');
    expect(cell(container, 2)).toHaveAttribute('data-value', '0');
  });

  test('键盘输入数字 / 擦除 / Ctrl+Z 撤销 / 方向键移动选中', () => {
    seed();
    const { container } = render(<Sudoku />);
    fireEvent.click(cell(container, 2));
    press('4');
    expect(cell(container, 2)).toHaveTextContent('4');
    press('Backspace');
    expect(cell(container, 2)).toHaveTextContent('');
    press('4');
    press('z', { ctrlKey: true });
    expect(cell(container, 2)).toHaveTextContent('');
    // 方向键移动: 从 (0,2) 向右到 (0,3)
    fireEvent.click(cell(container, 2));
    press('ArrowRight');
    expect(cell(container, 3).className).toContain('sd-selected');
    expect(cell(container, 2).className).not.toContain('sd-selected');
  });

  test('右击已填数字清除所填数字, 题面数字不受影响, 可撤销', () => {
    seed();
    const { container } = render(<Sudoku />);
    fireEvent.click(cell(container, 2));
    fireEvent.click(pad(container, 4));
    expect(cell(container, 2)).toHaveTextContent('4');
    expect(screen.getByTestId('sd-stat-empty')).toHaveTextContent('剩余空格50');
    // 右击玩家填入的数字: 清除该数字并阻止浏览器右键菜单
    const notCancelled = fireEvent.contextMenu(cell(container, 2));
    expect(notCancelled).toBe(false);
    expect(cell(container, 2)).toHaveTextContent('');
    expect(cell(container, 2)).toHaveAttribute('data-value', '0');
    expect(screen.getByTestId('sd-stat-empty')).toHaveTextContent('剩余空格51');
    // 右击题面数字: 不清除
    fireEvent.contextMenu(cell(container, 0));
    expect(cell(container, 0)).toHaveTextContent('5');
    expect(cell(container, 0)).toHaveAttribute('data-given', '1');
    // 清空操作可撤销
    fireEvent.click(screen.getByRole('button', { name: /撤\s*销/ }));
    expect(cell(container, 2)).toHaveTextContent('4');
  });

  test('候选模式: 填入候选数字, 正式填入后清空本格候选并移除关联候选', () => {
    seed();
    const { container } = render(<Sudoku />);
    fireEvent.click(cell(container, 2));
    fireEvent.click(screen.getByRole('button', { name: /候\s*选/ }));
    expect(screen.getByText('候选模式')).toBeInTheDocument();
    press('1');
    press('4');
    expect(cell(container, 2)).toHaveAttribute('data-value', '0');
    expect(cell(container, 2)).toHaveAttribute('data-notes', String((1 << 0) | (1 << 3)));
    // 关闭候选模式, 正式填入
    press('n');
    press('4');
    expect(cell(container, 2)).toHaveTextContent('4');
    expect(cell(container, 2)).toHaveAttribute('data-notes', '0');
  });

  test('冲突数字标红提示, 改回后消失', () => {
    seed();
    const { container } = render(<Sudoku />);
    fireEvent.click(cell(container, 2));
    fireEvent.click(pad(container, 5));
    expect(cell(container, 2)).toHaveAttribute('data-conflict', '1');
    expect(cell(container, 0)).toHaveAttribute('data-conflict', '1');
    // 擦除后冲突消失
    fireEvent.click(screen.getByRole('button', { name: /擦\s*除/ }));
    expect(cell(container, 2)).toHaveAttribute('data-conflict', '0');
  });

  test('提示按钮填入正确数字', () => {
    seed();
    const { container } = render(<Sudoku />);
    fireEvent.click(screen.getByRole('button', { name: /提\s*示/ }));
    const filled = Array.from(container.querySelectorAll('[data-cell]'))
      .filter((el) => el.getAttribute('data-value') !== '0');
    // 原来题面有 30 个已知数, 提示后应多 1 个正确数字
    expect(filled.length).toBeGreaterThan(30);
    for (const el of filled) {
      const idx = Number(el.getAttribute('data-cell'));
      const r = Math.floor(idx / DEFAULT_SIZE);
      const c = idx % DEFAULT_SIZE;
      expect(Number(el.getAttribute('data-value'))).toBe(SOLUTION[r][c]);
    }
  });

  test('完成最后空格后通关并记录最佳用时', () => {
    const grid = PUZZLE.map((row) => row.slice());
    // 除 (0,2) 外全部填成正确解
    for (let r = 0; r < DEFAULT_SIZE; r++) for (let c = 0; c < DEFAULT_SIZE; c++) {
      if (r === 0 && c === 2) grid[r][c] = 0;
      else grid[r][c] = SOLUTION[r][c];
    }
    seed(grid);
    const { container } = render(<Sudoku />);
    fireEvent.click(cell(container, 2));
    press('4');
    expect(screen.getByText('恭喜完成!')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /再来一局/ })).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(BEST_STORAGE_KEY) ?? '{}')).toEqual({ easy: 1 });
  });

  test('切换难度开始新一局并保存难度', () => {
    seed();
    render(<Sudoku />);
    fireEvent.click(within(screen.getByTestId('sd-difficulty')).getByText('困难'));
    const saved = JSON.parse(localStorage.getItem(STATE_STORAGE_KEY) ?? '{}');
    expect(saved.difficulty).toBe('hard');
    expect(saved.elapsed).toBe(0);
    expect(saved.solved).toBe(false);
    // 新局没有可撤销历史
    expect(screen.getByRole('button', { name: /撤\s*销/ })).toBeDisabled();
  });

  test('恢复存档并显示已用时间', () => {
    const grid = PUZZLE.map((row) => row.slice());
    grid[0][2] = 4;
    seed(grid, { elapsed: 65 });
    const { container } = render(<Sudoku />);
    expect(cell(container, 2)).toHaveTextContent('4');
    expect(screen.getByTestId('sd-stat-time')).toHaveTextContent('用时01:05');
  });

  test('切换棋盘规格 4×4 / 6×6 并保存规格', () => {
    seed();
    const { container } = render(<Sudoku />);
    fireEvent.click(within(screen.getByTestId('sd-size')).getByText('4×4'));
    let saved = JSON.parse(localStorage.getItem(STATE_STORAGE_KEY) ?? '{}');
    expect(saved.size).toBe(4);
    expect(saved.puzzle).toHaveLength(4);
    expect(container.querySelectorAll('[data-cell]')).toHaveLength(16);
    expect(container.querySelectorAll('[data-digit]')).toHaveLength(4);
    // 4×4 = 2×2 宫边线
    expect(cell(container, 1).className).toContain('sd-rbox');
    expect(cell(container, 5).className).toContain('sd-bbox');
    expect(cell(container, 0).className).not.toContain('sd-rbox');
    expect(cell(container, 3).className).toContain('sd-edge-r');
    // 4×4 下超出规格的数字键被忽略, 规格内数字正常填入
    const firstEmpty = container.querySelector('[data-cell][data-value="0"]') as HTMLElement;
    fireEvent.click(firstEmpty);
    press('5');
    expect(firstEmpty).toHaveAttribute('data-value', '0');
    press('1');
    expect(firstEmpty).toHaveAttribute('data-value', '1');
    // 切到 6×6
    fireEvent.click(within(screen.getByTestId('sd-size')).getByText('6×6'));
    saved = JSON.parse(localStorage.getItem(STATE_STORAGE_KEY) ?? '{}');
    expect(saved.size).toBe(6);
    expect(saved.puzzle).toHaveLength(6);
    expect(container.querySelectorAll('[data-cell]')).toHaveLength(36);
    expect(container.querySelectorAll('[data-digit]')).toHaveLength(6);
    // 6×6 = 2 行 3 列宫: 第 3 列右边框, 第 2 行下边框
    expect(cell(container, 2).className).toContain('sd-rbox');
    expect(cell(container, 1).className).not.toContain('sd-rbox');
    expect(cell(container, 6).className).toContain('sd-bbox');
    expect(cell(container, 0).className).not.toContain('sd-bbox');
    expect(screen.getByTestId('sd-stat-empty')).not.toHaveTextContent('剩余空格0');
  });

  test('恢复 4×4 存档, 通关时按 4×4 记录最佳用时', () => {
    const grid = SOLUTION4.map((row) => row.slice());
    grid[0][1] = 0;
    localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify({
      size: 4,
      puzzle: PUZZLE4,
      solution: SOLUTION4,
      grid,
      notes: zeroNotes(4),
      difficulty: 'easy',
      elapsed: 0,
      solved: false,
    }));
    const { container } = render(<Sudoku />);
    expect(container.querySelectorAll('[data-cell]')).toHaveLength(16);
    expect(container.querySelectorAll('[data-digit]')).toHaveLength(4);
    expect(cell(container, 1)).toHaveAttribute('data-value', '0');
    fireEvent.click(cell(container, 1));
    press('2');
    expect(screen.getByText('恭喜完成!')).toBeInTheDocument();
    expect(screen.getByTestId('sd-stat-best')).toHaveTextContent('00:01');
    expect(JSON.parse(localStorage.getItem(BEST_STORAGE_KEY) ?? '{}')).toEqual({ '4-easy': 1 });
    expect(screen.getByText(/4×4 简单/)).toBeInTheDocument();
  });

  test('全屏进入与退出', () => {
    seed();
    render(<Sudoku />);
    fireEvent.click(screen.getByRole('button', { name: /全屏/ }));
    expect(screen.getByTestId('sd-full')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /退出全屏/ }));
    expect(screen.queryByTestId('sd-full')).not.toBeInTheDocument();
  });
});
