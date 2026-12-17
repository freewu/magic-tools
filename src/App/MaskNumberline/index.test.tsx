import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import MaskNumberline from './index';

afterEach(() => cleanup());
const norm = (s: string) => s.replace(/\s+/g, '');

describe('MaskNumberline 页面', () => {
  test('默认 /25 展示切分后的两个子网', () => {
    const { container } = render(<MaskNumberline />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('192.168.1.128');
    expect(text).toContain('192.168.1.0~192.168.1.127');
    expect(container.querySelectorAll('button').length).toBeGreaterThan(0);
  });

  test('非法 IP 提示', () => {
    const { container } = render(<MaskNumberline />);
    fireEvent.change(container.querySelector('input') as HTMLInputElement, { target: { value: 'bad' } });
    expect(norm(container.textContent ?? '')).toContain('无法解析IP地址或前缀');
  });
});
