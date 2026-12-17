import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import Ipv6Subnet from './index';

afterEach(() => cleanup());
const norm = (s: string) => s.replace(/\s+/g, '');

describe('Ipv6Subnet 页面', () => {
  test('默认 /32 -> /48 展示子网列表', () => {
    const { container } = render(<Ipv6Subnet />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('2001:db8::/32');
    expect(text).toContain('65536');
    expect(text).toContain('2001:db8:1::/48');
    expect(container.querySelectorAll('button').length).toBeGreaterThan(0);
  });

  test('非法 IPv6 提示', () => {
    const { container } = render(<Ipv6Subnet />);
    fireEvent.change(container.querySelector('input') as HTMLInputElement, { target: { value: 'zzz' } });
    expect(norm(container.textContent ?? '')).toContain('无法解析IPv6前缀');
  });
});
