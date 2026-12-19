import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import UmaskCalc from './index';

jest.mock('../../lib', () => ({
  ...(jest.requireActual('../../lib') as Record<string, unknown>),
  copyTextToClipboard: jest.fn().mockResolvedValue(undefined),
}));

afterEach(() => cleanup());
const norm = (s: string) => s.replace(/\s+/g, '');

describe('UmaskCalc 页面', () => {
  test('渲染默认结果 (022 → 644 / 755)', () => {
    const { container } = render(<UmaskCalc />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('644');
    expect(text).toContain('755');
    expect(text).toContain('rw-r--r--');
    expect(container.querySelectorAll('input').length).toBeGreaterThan(0);
  });

  test('输入非法 umask 提示错误, 输入 077 更新结果', () => {
    const { container } = render(<UmaskCalc />);
    const input = container.querySelector('input') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '999' } });
    expect(norm(container.textContent ?? '')).toContain('格式不正确');
    fireEvent.change(input, { target: { value: '077' } });
    expect(norm(container.textContent ?? '')).toContain('600');
    expect(norm(container.textContent ?? '')).toContain('700');
  });
});
