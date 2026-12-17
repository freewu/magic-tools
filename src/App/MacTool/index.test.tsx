import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import MacTool from './index';

afterEach(() => cleanup());
const norm = (s: string) => s.replace(/\s+/g, '');

describe('MacTool 页面', () => {
  test('展示示例转换与统计', () => {
    const { container } = render(<MacTool />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('001a.2b3c.4d5e');
    expect(text).toContain('有效5条');
    expect(container.querySelectorAll('textarea').length).toBe(1);
  });

  test('输入单条 MAC 不报错', () => {
    const { container } = render(<MacTool />);
    fireEvent.change(container.querySelector('textarea') as HTMLTextAreaElement, { target: { value: '0011.2233.4455' } });
    expect(norm(container.textContent ?? '')).toContain('00:11:22:33:44:55');
  });
});
