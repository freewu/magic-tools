import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import DiskWatermark from './index';

jest.mock('../../lib', () => ({
  ...(jest.requireActual('../../lib') as Record<string, unknown>),
  copyTextToClipboard: jest.fn().mockResolvedValue(undefined),
}));

afterEach(() => cleanup());
const norm = (s: string) => s.replace(/\s+/g, '');

describe('DiskWatermark 页面', () => {
  test('渲染默认结果与命令区', () => {
    const { container } = render(<DiskWatermark />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('94');
    expect(text).toContain('778.24GB');
    const ta = container.querySelector('textarea') as HTMLTextAreaElement;
    expect(ta.value).toContain('df -hT');
  });

  test('修改基准日期显示推算日期', () => {
    const { container } = render(<DiskWatermark />);
    const input = container.querySelector('input[placeholder="2026-01-01"]') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '2026-01-01' } });
    expect(norm(container.textContent ?? '')).toContain('2026-');
  });
});
