import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import MaskBatch from './index';

afterEach(() => cleanup());
const norm = (s: string) => s.replace(/\s+/g, '');

describe('MaskBatch 页面', () => {
  test('展示示例转换', () => {
    const { container } = render(<MaskBatch />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('255.255.255.192');
    expect(text).toContain('有效5');
    expect(container.querySelectorAll('textarea').length).toBe(1);
  });

  test('输入前缀不报错', () => {
    const { container } = render(<MaskBatch />);
    fireEvent.change(container.querySelector('textarea') as HTMLTextAreaElement, { target: { value: '/16' } });
    expect(norm(container.textContent ?? '')).toContain('255.255.0.0');
  });
});
