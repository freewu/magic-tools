import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import VlsmCalc from './index';

jest.mock('../../lib', () => ({
  copyTextToClipboard: jest.fn().mockResolvedValue(undefined),
}));

afterEach(() => cleanup());
const norm = (s: string) => s.replace(/\s+/g, '');

describe('VlsmCalc 页面', () => {
  test('默认示例分配结果', () => {
    const { container } = render(<VlsmCalc />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('192.168.1.0/25');
    expect(text).toContain('192.168.1.224/27');
    expect(container.querySelectorAll('button').length).toBeGreaterThan(0);
  });

  test('容量不足提示', () => {
    const { container } = render(<VlsmCalc />);
    fireEvent.change(container.querySelector('textarea') as HTMLTextAreaElement, { target: { value: '大子网 300' } });
    expect(norm(container.textContent ?? '')).toContain('所需容量超出基础网段');
  });
});
