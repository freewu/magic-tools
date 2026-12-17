import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import AsCheck from './index';

jest.mock('../../lib', () => ({
  copyTextToClipboard: jest.fn().mockResolvedValue(undefined),
}));

afterEach(() => cleanup());
const norm = (s: string) => s.replace(/\s+/g, '');

describe('AsCheck 页面', () => {
  test('展示示例分类与 BGP 配置', () => {
    const { container } = render(<AsCheck />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('routerbgp65001');
    expect(text).toContain('1.10');
    expect(container.querySelectorAll('button').length).toBeGreaterThan(0);
  });

  test('清空输入不报错', () => {
    const { container } = render(<AsCheck />);
    fireEvent.change(container.querySelector('textarea') as HTMLTextAreaElement, { target: { value: '' } });
    expect(norm(container.textContent ?? '')).toContain('共0个');
  });
});
