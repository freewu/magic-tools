import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import VlanCheck from './index';

afterEach(() => cleanup());
const norm = (s: string) => s.replace(/\s+/g, '');

describe('VlanCheck 页面', () => {
  test('展示示例结果', () => {
    const { container } = render(<VlanCheck />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('保留范围');
    expect(text).toContain('重复');
    expect(container.querySelectorAll('textarea').length).toBe(1);
  });

  test('输入单个 VLAN 不报错', () => {
    const { container } = render(<VlanCheck />);
    fireEvent.change(container.querySelector('textarea') as HTMLTextAreaElement, { target: { value: '100' } });
    expect(norm(container.textContent ?? '')).toContain('有效1');
  });
});
