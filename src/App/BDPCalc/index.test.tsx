import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import BDPCalc from './index';

afterEach(() => cleanup());

const norm = (s: string) => s.replace(/\s+/g, '');
const buttons = (c: HTMLElement) => Array.from(c.querySelectorAll('button')).map((b) => norm(b.textContent ?? ''));

describe('BDPCalc 页面', () => {
  test('渲染参数控件与操作区 (按钮 + 输入/选择)', () => {
    const { container } = render(<BDPCalc />);
    expect(norm(container.textContent ?? '')).not.toBe('');
    expect(container.querySelectorAll('button').length).toBeGreaterThan(0);
    expect(container.querySelectorAll('input, .ant-select').length).toBeGreaterThan(0);
  });

  test('默认参数下即时给出 BDP 结果', () => {
    const { container } = render(<BDPCalc />);
    const text = norm(container.textContent ?? '');
    // 100 Mbit/s × 40 ms → 4,000,000 bit / 500,000 byte
    expect(text).toContain('4,000,000');
    expect(text).toContain('500,000');
  });

  test('点击快速示例按钮不抛异常且结果刷新', () => {
    const { container } = render(<BDPCalc />);
    const preset = Array.from(container.querySelectorAll('button')).find((b) => norm(b.textContent ?? '').includes('千兆局域网'));
    expect(preset).toBeTruthy();
    expect(() => fireEvent.click(preset as HTMLButtonElement)).not.toThrow();
    // 1 Gbit/s × 1 ms → 125,000 byte
    expect(norm(container.textContent ?? '')).toContain('125,000');
  });

  test('输入非法数值时给出提示', () => {
    const { container } = render(<BDPCalc />);
    const input = container.querySelector('input') as HTMLInputElement | null;
    expect(input).not.toBeNull();
    fireEvent.change(input as HTMLInputElement, { target: { value: '0' } });
    expect(norm(container.textContent ?? '')).toContain('请输入大于0的带宽与往返时延');
  });

  test('清空按钮可见且可点击', () => {
    const { container } = render(<BDPCalc />);
    expect(buttons(container).some((b) => b.includes('清空'))).toBe(true);
    const clear = Array.from(container.querySelectorAll('button')).find((b) => norm(b.textContent ?? '').includes('清空'));
    expect(() => fireEvent.click(clear as HTMLButtonElement)).not.toThrow();
  });
});
