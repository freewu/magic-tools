import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import IpSort from './index';

jest.mock('../../lib', () => ({
  copyTextToClipboard: jest.fn().mockResolvedValue(undefined),
}));

afterEach(() => cleanup());
const norm = (s: string) => s.replace(/\s+/g, '');

describe('IpSort 页面', () => {
  test('默认排序与警告', () => {
    const { container } = render(<IpSort />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('8.8.8.8');
    expect(text).toContain('无效输入');
    expect(container.querySelectorAll('textarea').length).toBe(1);
    expect(container.querySelectorAll('input').length).toBeGreaterThan(0);
  });

  test('输入两个 IP 时按数值排序', () => {
    const { container } = render(<IpSort />);
    fireEvent.change(container.querySelector('textarea') as HTMLTextAreaElement, { target: { value: '10.0.0.10\n10.0.0.2' } });
    const cells = Array.from(container.querySelectorAll('td')).map((td) => td.textContent).filter(Boolean);
    expect(cells.indexOf('10.0.0.2')).toBeLessThan(cells.indexOf('10.0.0.10'));
  });
});
