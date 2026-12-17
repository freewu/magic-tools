import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import AclTool from './index';

jest.mock('../../lib', () => ({
  copyTextToClipboard: jest.fn().mockResolvedValue(undefined),
}));

afterEach(() => cleanup());
const norm = (s: string) => s.replace(/\s+/g, '');

describe('AclTool 页面', () => {
  test('解析示例并检测冲突', () => {
    const { container } = render(<AclTool />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('192.168.1.0/24');
    expect(text).toContain('解析错误');
    expect(container.querySelectorAll('button').length).toBeGreaterThan(0);
    expect(container.querySelectorAll('textarea').length).toBeGreaterThan(0);
  });

  test('清空输入不报错', () => {
    const { container } = render(<AclTool />);
    fireEvent.change(container.querySelector('textarea') as HTMLTextAreaElement, { target: { value: '' } });
    expect(norm(container.textContent ?? '')).toContain('未发现规则冲突');
  });
});
