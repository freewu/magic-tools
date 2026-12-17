import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import SubnetBits from './index';

afterEach(() => cleanup());
const norm = (s: string) => s.replace(/\s+/g, '');

describe('SubnetBits 页面', () => {
  test('默认 IPv4 展示 32 位', () => {
    const { container } = render(<SubnetBits />);
    expect(container.querySelectorAll('[data-bit]')).toHaveLength(32);
    expect(norm(container.textContent ?? '')).toContain('192.168.1.0/24');
  });

  test('切换 IPv6 展示 128 位', () => {
    const { container } = render(<SubnetBits />);
    fireEvent.change(container.querySelector('input') as HTMLInputElement, { target: { value: '2001:db8::1/64' } });
    expect(container.querySelectorAll('[data-bit]')).toHaveLength(128);
    expect(norm(container.textContent ?? '')).toContain('2001:db8::/64');
  });
});
