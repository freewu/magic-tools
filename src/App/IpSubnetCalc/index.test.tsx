import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import IpSubnetCalc from './index';

afterEach(() => cleanup());
const norm = (s: string) => s.replace(/\s+/g, '');

describe('IpSubnetCalc 页面', () => {
  test('渲染控件与默认计算结果', () => {
    const { container } = render(<IpSubnetCalc />);
    expect(norm(container.textContent ?? '')).toContain('192.168.1.0');
    expect(norm(container.textContent ?? '')).toContain('192.168.1.255');
    expect(container.querySelectorAll('button').length).toBeGreaterThan(0);
    expect(container.querySelectorAll('input').length).toBeGreaterThan(0);
  });

  test('输入非法内容给出错误提示', () => {
    const { container } = render(<IpSubnetCalc />);
    const input = container.querySelector('input') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '999.1.1.1' } });
    expect(norm(container.textContent ?? '')).toContain('无法解析该IP/掩码');
  });
});
