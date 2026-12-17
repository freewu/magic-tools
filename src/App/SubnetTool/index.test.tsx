import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import SubnetTool from './index';

afterEach(() => cleanup());
const norm = (s: string) => s.replace(/\s+/g, '');

describe('SubnetTool 页面', () => {
  test('默认划分 4 个 /26 子网', () => {
    const { container } = render(<SubnetTool />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('192.168.1.64');
    expect(text).toContain('192.168.1.128');
    expect(container.querySelectorAll('button').length).toBeGreaterThan(0);
    expect(container.querySelectorAll('input').length).toBeGreaterThan(0);
  });

  test('输入非法网段给出提示', () => {
    const { container } = render(<SubnetTool />);
    fireEvent.change(container.querySelector('input') as HTMLInputElement, { target: { value: 'bad' } });
    expect(norm(container.textContent ?? '')).toContain('无法解析网段');
  });
});
