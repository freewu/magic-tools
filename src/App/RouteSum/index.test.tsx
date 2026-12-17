import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import RouteSum from './index';

afterEach(() => cleanup());
const norm = (s: string) => s.replace(/\s+/g, '');

describe('RouteSum 页面', () => {
  test('默认示例汇总结果', () => {
    const { container } = render(<RouteSum />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('192.168.0.0/22');
    expect(text).toContain('10.0.0.0/24');
  });

  test('非法输入提示', () => {
    const { container } = render(<RouteSum />);
    fireEvent.change(container.querySelector('textarea') as HTMLTextAreaElement, { target: { value: 'bad' } });
    expect(norm(container.textContent ?? '')).toContain('无效输入');
  });
});
