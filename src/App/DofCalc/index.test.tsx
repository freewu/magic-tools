import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import DofCalcPage from './index';

afterEach(() => cleanup());

const norm = (s: string) => s.replace(/\s+/g, '');

const clickText = (container: HTMLElement, text: string) => {
  const el = Array.from(container.querySelectorAll('*')).find(
    (node) => node.children.length === 0 && node.textContent?.trim() === text,
  );
  expect(el).toBeTruthy();
  fireEvent.click(el as Element);
};

describe('DofCalc 页面', () => {
  test('初始渲染: 35mm / 50mm / f8 / 5m 的结果', () => {
    const { container } = render(<DofCalcPage />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('景深计算器');
    expect(text).toContain('超焦距距离');
    expect(text).toContain('10.47m');
    expect(text).toContain('3.39m');
    expect(text).toContain('9.53m');
    expect(text).toContain('6.14m');
    expect(text).toContain('常用画幅参数');
    expect(text).toContain('公式与说明');
  });

  test('点 20 m 快捷按钮: 远景深到无穷远', () => {
    const { container } = render(<DofCalcPage />);
    clickText(container, '20 m');
    const text = norm(container.textContent ?? '');
    expect(text).toContain('无穷远');
    expect(text).toContain('6.86m—无穷远');
  });

  test('点表格里的 8×10 大画幅行: 切换画幅并立即重算', () => {
    const { container } = render(<DofCalcPage />);
    clickText(container, '8×10 大画幅');
    const text = norm(container.textContent ?? '');
    expect(text).toContain('c=0.3mm');
    expect(text).toContain('86.9cm—无穷远');
  });
});
