import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import WildcardMask from './index';

afterEach(() => cleanup());
const norm = (s: string) => s.replace(/\s+/g, '');

describe('WildcardMask 页面', () => {
  test('默认 /24 转换出掩码与通配符', () => {
    const { container } = render(<WildcardMask />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('255.255.255.0');
    expect(text).toContain('0.0.0.255');
    expect(container.querySelectorAll('button').length).toBeGreaterThan(0);
  });

  test('非连续掩码给出错误', () => {
    const { container } = render(<WildcardMask />);
    fireEvent.change(container.querySelector('input') as HTMLInputElement, { target: { value: '255.0.255.0' } });
    expect(norm(container.textContent ?? '')).toContain('无法识别该掩码');
  });
});
