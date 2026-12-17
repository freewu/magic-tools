import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import MaskBinary from './index';

afterEach(() => cleanup());
const norm = (s: string) => s.replace(/\s+/g, '');

describe('MaskBinary 页面', () => {
  test('展示 32 个位块并可点击切换前缀', () => {
    const { container } = render(<MaskBinary />);
    expect(container.querySelectorAll('button')).toHaveLength(32);
    expect(norm(container.textContent ?? '')).toContain('192.168.1.0');
    fireEvent.click(container.querySelectorAll('button')[15]);
    expect(container.querySelectorAll('button')[15].textContent).toBe('1');
    expect(container.querySelectorAll('button')[16].textContent).toBe('0');
  });

  test('非法 CIDR 提示', () => {
    const { container } = render(<MaskBinary />);
    fireEvent.change(container.querySelector('input') as HTMLInputElement, { target: { value: 'bad' } });
    expect(norm(container.textContent ?? '')).toContain('无法解析CIDR');
  });
});
