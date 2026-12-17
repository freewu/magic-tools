import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import CidrVisualizer from './index';

afterEach(() => cleanup());
const norm = (s: string) => s.replace(/\s+/g, '');

describe('CidrVisualizer 页面', () => {
  test('默认示例展示色块与重叠明细', () => {
    const { container } = render(<CidrVisualizer />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('192.168.0.128/25');
    expect(text).toContain('重叠明细');
    expect(container.querySelectorAll('textarea').length).toBe(1);
  });

  test('无重叠输入提示', () => {
    const { container } = render(<CidrVisualizer />);
    fireEvent.change(container.querySelector('textarea') as HTMLTextAreaElement, { target: { value: '10.0.0.0/25\n10.0.0.128/25' } });
    expect(norm(container.textContent ?? '')).toContain('未发现重叠');
  });
});
