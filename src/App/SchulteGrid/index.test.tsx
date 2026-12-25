import '@testing-library/jest-dom';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import SchulteGrid from './index';
import { BEST_KEY } from './lib';

/** 打印在 jsdom 下不可用, mock printHtml */
const mockPrintHtml = jest.fn((_body: string, _opts?: unknown) => true);
jest.mock('../../lib/print', () => {
  const actual = jest.requireActual('../../lib/print');
  return {
    ...actual,
    printHtml: (body: string, opts?: unknown) => mockPrintHtml(body, opts),
  };
});

afterEach(() => {
  cleanup();
  jest.clearAllMocks();
  jest.restoreAllMocks();
  localStorage.clear();
});

const flat = (s: string | null | undefined): string => (s ?? '').replace(/\s+/g, '');

const clickButton = (label: string) => {
  const btn = Array.from(document.querySelectorAll('button'))
    .find((b) => flat(b.textContent) === flat(label));
  expect(btn ? true : `按钮未找到: ${label}`).toBe(true);
  fireEvent.click(btn as HTMLButtonElement);
};

const clickOption = (text: string) => {
  const el = Array.from(document.querySelectorAll('.ant-segmented-item-label'))
    .find((e) => flat(e.textContent) === flat(text));
  if (!el) throw new Error(`分段选项未找到: ${text}`);
  fireEvent.click(el);
};

const grid = (): HTMLElement => screen.getByTestId('schulte-grid');
const cells = (): HTMLButtonElement[] =>
  Array.from(grid().querySelectorAll('button[data-testid^="schulte-cell-"]')) as HTMLButtonElement[];
const cellByValue = (value: string): HTMLButtonElement => {
  const el = cells().find((c) => c.dataset.value === value);
  if (!el) throw new Error(`方格未找到: ${value}`);
  return el;
};
const values = (): string[] => cells().map((c) => c.dataset.value ?? '');
const clickCell = (value: string) => fireEvent.click(cellByValue(value));
const textOf = (testId: string): string => flat(screen.getByTestId(testId).textContent);

describe('舒尔特方格 页面', () => {
  test('默认渲染: 5×5 数字正序, 统计/开关/按钮俱全', () => {
    const { container } = render(<SchulteGrid />);
    expect(grid().dataset.size).toBe('5');
    expect(grid().dataset.content).toBe('number');
    expect(grid().dataset.order).toBe('asc');
    expect(cells()).toHaveLength(25);
    expect(values().slice().sort((a, b) => Number(a) - Number(b)))
      .toEqual(Array.from({ length: 25 }, (_, i) => String(i + 1)));
    // 统计区
    expect(textOf('schulte-target')).toBe('1');
    expect(textOf('schulte-timer')).toBe('0.00秒');
    expect(textOf('schulte-best')).toBe('—');
    expect(textOf('schulte-errors')).toBe('0');
    expect(textOf('schulte-progress')).toBe('0/25');
    expect(screen.getByTestId('schulte-progress-bar')).toHaveStyle({ width: '0%' });
    expect(screen.getByTestId('schulte-status')).toHaveTextContent('准备好后直接点击方格开始，首次点击即开始计时。');
    expect(container.textContent).toContain('点击顺序：1 → 25');
    expect(container.textContent).toContain('5 × 5');
    // 两个辅助开关
    expect(screen.getByRole('switch', { name: '隐藏已点击' })).not.toBeChecked();
    expect(screen.getByRole('switch', { name: '中央注视点' })).not.toBeChecked();
    // 按钮与打印区
    for (const label of [ '生成新方格', '重新开始', '打印练习纸' ]) {
      expect(Array.from(container.querySelectorAll('button')).some((b) => flat(b.textContent) === flat(label))).toBe(true);
    }
    for (const opt of [ '3×3', '4×4', '5×5', '6×6', '7×7', '1 格', '2 格', '4 格' ]) {
      expect(Array.from(document.querySelectorAll('.ant-segmented-item-label')).some((e) => flat(e.textContent) === flat(opt))).toBe(true);
    }
  });

  test('点击流程: 错点计错闪红, 首次点击开始计时, 按顺序完成并刷新最佳成绩', () => {
    localStorage.setItem(BEST_KEY, JSON.stringify({ '5/number/asc': 9000 }));
    let now = 1_000_000;
    const nowSpy = jest.spyOn(Date, 'now').mockImplementation(() => now);
    render(<SchulteGrid />);
    expect(textOf('schulte-best')).toBe('9.00秒');

    // 起始点错: 计入错误次数并开始计时, 目标仍是 1
    clickCell('2');
    expect(textOf('schulte-errors')).toBe('1');
    expect(textOf('schulte-target')).toBe('1');
    expect(cellByValue('2').dataset.state).toBe('wrong');
    expect(cellByValue('2')).toHaveStyle({ background: '#fff1f0' });
    expect(screen.getByTestId('schulte-status')).toHaveTextContent('正在训练：已找到 0 个，下一个目标是 1');

    // 找到 1
    now += 1000;
    clickCell('1');
    expect(textOf('schulte-target')).toBe('2');
    expect(textOf('schulte-progress')).toBe('1/25');
    expect(cellByValue('1').dataset.state).toBe('found');
    expect(screen.getByTestId('schulte-status')).toHaveTextContent('正在训练：已找到 1 个，下一个目标是 2');

    // 依次找到剩余目标, 总用时 5s
    now += 4000;
    for (let v = 2; v <= 25; v++) clickCell(String(v));

    expect(nowSpy).toHaveBeenCalled();
    expect(textOf('schulte-timer')).toBe('5.00秒');
    expect(textOf('schulte-target')).toBe('25');
    expect(textOf('schulte-progress')).toBe('25/25');
    expect(textOf('schulte-best')).toBe('5.00秒');
    expect(textOf('schulte-errors')).toBe('1');
    expect(screen.getByTestId('schulte-progress-bar')).toHaveStyle({ width: '100%' });
    expect(screen.getByTestId('schulte-status'))
      .toHaveTextContent('完成！用时 5.00 秒，错误 1 次');
    expect(screen.getByTestId('schulte-status')).toHaveTextContent('刷新最佳成绩！');
    expect(JSON.parse(localStorage.getItem(BEST_KEY) ?? '{}')['5/number/asc']).toBe(5000);
    // 完成后全部禁用
    expect(cells().every((c) => c.disabled)).toBe(true);

    // 重新开始: 保留最佳成绩, 重置进度
    clickButton('重新开始');
    expect(textOf('schulte-progress')).toBe('0/25');
    expect(textOf('schulte-target')).toBe('1');
    expect(textOf('schulte-timer')).toBe('0.00秒');
    expect(textOf('schulte-errors')).toBe('0');
    expect(textOf('schulte-best')).toBe('5.00秒');
    expect(screen.getByTestId('schulte-status')).toHaveTextContent('准备好后直接点击方格开始');
    expect(cells().every((c) => !c.disabled)).toBe(true);

    // 生成新方格: 仍为 5×5 数字 1–25 的随机排列
    clickButton('生成新方格');
    expect(cells()).toHaveLength(25);
    expect(values().slice().sort((a, b) => Number(a) - Number(b)))
      .toEqual(Array.from({ length: 25 }, (_, i) => String(i + 1)));
  });

  test('切换顺序保留当前排列并重置进度, 目标数列反转', () => {
    render(<SchulteGrid />);
    const before = values();
    clickCell('1');
    expect(textOf('schulte-progress')).toBe('1/25');

    clickOption('倒序');
    expect(grid().dataset.order).toBe('desc');
    expect(values()).toEqual(before);
    expect(textOf('schulte-progress')).toBe('0/25');
    expect(textOf('schulte-target')).toBe('25');
    expect(textOf('schulte-timer')).toBe('0.00秒');
    expect(document.body.textContent).toContain('点击顺序：25 → 1');

    clickCell('25');
    expect(textOf('schulte-progress')).toBe('1/25');
    expect(textOf('schulte-target')).toBe('24');

    clickOption('正序');
    expect(grid().dataset.order).toBe('asc');
    expect(values()).toEqual(before);
    expect(textOf('schulte-progress')).toBe('0/25');
    expect(textOf('schulte-target')).toBe('1');
  });

  test('切换大小与内容: 重新排列, 字母模式最大 5×5 且 6×6 回退数字', () => {
    render(<SchulteGrid />);
    clickOption('字母 A–Z');
    expect(grid().dataset.content).toBe('letter');
    expect(grid().dataset.size).toBe('5');
    expect(cells()).toHaveLength(25);
    expect(values().slice().sort()).toEqual(
      Array.from({ length: 25 }, (_, i) => String.fromCharCode(65 + i)),
    );
    expect(textOf('schulte-target')).toBe('A');
    clickCell('A');
    expect(textOf('schulte-target')).toBe('B');
    expect(textOf('schulte-progress')).toBe('1/25');

    // 切到 6×6 时字母模式不可用, 自动回退数字
    clickOption('6×6');
    expect(grid().dataset.size).toBe('6');
    expect(grid().dataset.content).toBe('number');
    expect(cells()).toHaveLength(36);
    expect(values()).toContain('36');
    expect(textOf('schulte-target')).toBe('1');
    expect(textOf('schulte-progress')).toBe('0/36');
    expect(textOf('schulte-best')).toBe('—');
    const letterOpt = Array.from(document.querySelectorAll('.ant-segmented-item'))
      .find((e) => flat(e.textContent) === flat('字母 A–Z'));
    expect(letterOpt).toHaveClass('ant-segmented-item-disabled');
    clickOption('字母 A–Z');
    expect(grid().dataset.content).toBe('number');

    // 回到 4×4 后可继续选择字母
    clickOption('4×4');
    expect(grid().dataset.size).toBe('4');
    expect(cells()).toHaveLength(16);
    clickOption('字母 A–Z');
    expect(grid().dataset.content).toBe('letter');
    expect(values().slice().sort()).toEqual(
      Array.from({ length: 16 }, (_, i) => String.fromCharCode(65 + i)),
    );
    expect(textOf('schulte-target')).toBe('A');

    // 3×3 保留字母模式
    clickOption('3×3');
    expect(grid().dataset.size).toBe('3');
    expect(grid().dataset.content).toBe('letter');
    expect(cells()).toHaveLength(9);
    expect(textOf('schulte-target')).toBe('A');
  });

  test('辅助选项: 隐藏已点击淡化格子, 中央注视点显示红点', () => {
    render(<SchulteGrid />);
    expect(screen.queryByTestId('schulte-center-dot')).toBeNull();
    clickCell('1');
    expect(cellByValue('1').dataset.state).toBe('found');
    expect(cellByValue('1').dataset.hidden).toBe('0');
    expect(cellByValue('1')).toHaveStyle({ opacity: '1' });

    fireEvent.click(screen.getByRole('switch', { name: '隐藏已点击' }));
    expect(screen.getByRole('switch', { name: '隐藏已点击' })).toBeChecked();
    expect(cellByValue('1').dataset.hidden).toBe('1');
    expect(cellByValue('1')).toHaveStyle({ opacity: '0.2' });
    // 未找到的格不受影响
    expect(cellByValue('2').dataset.hidden).toBe('0');
    expect(cellByValue('2')).toHaveStyle({ opacity: '1' });

    fireEvent.click(screen.getByRole('switch', { name: '中央注视点' }));
    const dot = screen.getByTestId('schulte-center-dot');
    expect(dot).toBeInTheDocument();
    expect(dot).toHaveStyle({ background: '#ef4444' });

    fireEvent.click(screen.getByRole('switch', { name: '中央注视点' }));
    expect(screen.queryByTestId('schulte-center-dot')).toBeNull();
    fireEvent.click(screen.getByRole('switch', { name: '隐藏已点击' }));
    expect(cellByValue('1').dataset.hidden).toBe('0');
    expect(cellByValue('1')).toHaveStyle({ opacity: '1' });
  });

  test('按组合读取最佳成绩: 顺序 / 内容切换后显示对应记录', () => {
    localStorage.setItem(BEST_KEY, JSON.stringify({
      '5/number/asc': 3456,
      '5/number/desc': 2100,
      '5/letter/desc': 4200,
    }));
    render(<SchulteGrid />);
    expect(textOf('schulte-best')).toBe('3.46秒');
    clickOption('倒序');
    expect(textOf('schulte-best')).toBe('2.10秒');
    clickOption('字母 A–Z');
    expect(textOf('schulte-best')).toBe('4.20秒');
    clickOption('正序');
    expect(textOf('schulte-best')).toBe('—');
  });

  test('打印练习纸: 按每页 1 / 2 / 4 格生成独立随机 A4 排版', () => {
    render(<SchulteGrid />);
    clickButton('打印练习纸');
    expect(mockPrintHtml).toHaveBeenCalledTimes(1);
    let [ body, opts ] = mockPrintHtml.mock.calls[0] as [ string, { title: string; css: string } ];
    expect(body).toContain('data-per-page="1"');
    expect(body.split('class="sheet"').length - 1).toBe(1);
    expect(body.split('class="sheet-cell"').length - 1).toBe(25);
    expect(opts.title).toBe('舒尔特方格练习纸 5×5');
    expect(opts.css).toContain('每页 1 格');

    clickOption('2 格');
    clickButton('打印练习纸');
    [ body, opts ] = mockPrintHtml.mock.calls[1] as [ string, { title: string; css: string } ];
    expect(body).toContain('data-per-page="2"');
    expect(body.split('class="sheet"').length - 1).toBe(2);
    expect(body.split('class="sheet-cell"').length - 1).toBe(50);
    expect(opts.css).toContain('每页 2 格');

    clickOption('4 格');
    clickButton('打印练习纸');
    [ body, opts ] = mockPrintHtml.mock.calls[2] as [ string, { title: string; css: string } ];
    expect(body).toContain('data-per-page="4"');
    expect(body.split('class="sheet-cell"').length - 1).toBe(100);
    expect(opts.css).toContain('每页 4 格');
  });
});
