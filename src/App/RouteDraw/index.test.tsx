import '@testing-library/jest-dom';
import { cleanup, render } from '@testing-library/react';
import RouteDraw from './index';

afterEach(() => cleanup());
const norm = (s: string) => s.replace(/\s+/g, '');

describe('RouteDraw 页面', () => {
  test('默认目标命中 10.1.2.0/24 并展示路径', () => {
    const { container } = render(<RouteDraw />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('最佳匹配:10.1.2.0/24');
    expect(text).toContain('转发路径');
    expect(text).toContain('下一跳10.1.2.254');
    expect(text).toContain('最长前缀');
  });
});
