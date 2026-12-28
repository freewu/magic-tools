import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import BackupWindowCalc from './index';

afterEach(() => cleanup());

const norm = (s: string) => s.replace(/\s+/g, '');

describe('BackupWindowCalc 页面', () => {
  test('渲染默认结果 (RPO / RTO / 窗口 / 保留容量)', () => {
    const { container } = render(<BackupWindowCalc />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('实际RPO');
    expect(text).toContain('24小时');
    expect(text).toContain('59分钟');
    expect(text).toContain('2.50TB');
    expect(text).toContain('备份模式对照');
  });

  test('点击场景预设切换输入并更新结果', () => {
    const { container, getByText } = render(<BackupWindowCalc />);
    fireEvent.click(getByText('500GB 高频业务 每4小时备份'));
    const text = norm(container.textContent ?? '');
    expect(text).toContain('4小时');
    expect(text).toContain('7天');
    expect(text).toContain('2小时');
  });

  test('3-2-1 自查勾选影响结果区', () => {
    const { container } = render(<BackupWindowCalc />);
    expect(norm(container.textContent ?? '')).toContain('待补齐');
    const boxes = container.querySelectorAll('input[type="checkbox"]');
    expect(boxes.length).toBe(3);
    fireEvent.click(boxes[2]);
    expect(norm(container.textContent ?? '')).not.toContain('待补齐');
  });
});
