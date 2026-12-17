import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import MtuFragment from './index';

afterEach(() => cleanup());
const norm = (s: string) => s.replace(/\s+/g, '');

describe('MtuFragment 页面', () => {
  test('默认 1500/576 展示 3 个分片', () => {
    const { container } = render(<MtuFragment />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('需要分片');
    expect(text).toContain('分片数:3');
    expect(text).toContain('#3');
  });

  test('勾选 DF 后丢弃报文', () => {
    const { container } = render(<MtuFragment />);
    fireEvent.click(container.querySelector('input[type="checkbox"]') as HTMLInputElement);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('已被丢弃');
    expect(text).toContain('FragmentationNeeded');
  });
});
