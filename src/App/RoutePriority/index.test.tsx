import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import RoutePriority from './index';

afterEach(() => cleanup());
const norm = (s: string) => s.replace(/\s+/g, '');

describe('RoutePriority 页面', () => {
  test('渲染对比表与排序按钮', () => {
    const { container } = render(<RoutePriority />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('直连路由');
    expect(text).toContain('OSPF');
    expect(container.querySelectorAll('button').length).toBeGreaterThanOrEqual(3);
  });

  test('点击按华为优先级排序', () => {
    const { container } = render(<RoutePriority />);
    const btns = Array.from(container.querySelectorAll('button'));
    const huaweiBtn = btns.find((b) => (b.textContent ?? '').includes('华为优先级')) as HTMLButtonElement;
    fireEvent.click(huaweiBtn);
    const firstRow = container.querySelector('tbody tr.ant-table-row');
    expect(firstRow?.textContent ?? '').toContain('直连路由');
  });
});
