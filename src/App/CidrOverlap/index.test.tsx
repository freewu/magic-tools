import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import CidrOverlap from './index';

afterEach(() => cleanup());
const norm = (s: string) => s.replace(/\s+/g, '');

describe('CidrOverlap 页面', () => {
  test('默认示例检测重叠与冲突组', () => {
    const { container } = render(<CidrOverlap />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('冲突组');
    expect(text).toContain('192.168.0.0/25');
    expect(container.querySelectorAll('button').length).toBeGreaterThan(0);
  });

  test('无重叠输入提示', () => {
    const { container } = render(<CidrOverlap />);
    fireEvent.change(container.querySelector('textarea') as HTMLTextAreaElement, { target: { value: '10.0.0.0/25\n10.0.0.128/25' } });
    expect(norm(container.textContent ?? '')).toContain('未发现网段重叠');
  });
});
