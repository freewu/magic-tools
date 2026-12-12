import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import NVRCalc from './index';

afterEach(() => cleanup());

const norm = (s: string) => s.replace(/\s+/g, '');
const buttons = (c: HTMLElement) => Array.from(c.querySelectorAll('button'));

describe('NVRCalc 页面', () => {
  test('渲染参数控件与操作区 (按钮 + 输入/选择)', () => {
    const { container } = render(<NVRCalc />);
    expect(norm(container.textContent ?? '')).not.toBe('');
    expect(container.querySelectorAll('button').length).toBeGreaterThan(0);
    expect(container.querySelectorAll('input, .ant-select').length).toBeGreaterThan(0);
  });

  test('默认参数 (4 路 4Mbps 24h 30 天) 即时给出容量与硬盘数量', () => {
    const { container } = render(<NVRCalc />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('43.2GB');       // 单路每天 43.2 GB
    expect(text).toContain('5.7TB');        // 总容量 5184 GB + 10% 冗余
    expect(text).toContain('2块×4TB');      // 5702.4 / 4000 向上取整 → 2 块
  });

  test('点击快速示例按钮可刷新参数与结果', () => {
    const { container } = render(<NVRCalc />);
    const preset = buttons(container).find((b) => norm(b.textContent ?? '').includes('移动侦测'));
    expect(preset).toBeTruthy();
    expect(() => fireEvent.click(preset as HTMLButtonElement)).not.toThrow();
    // 16 路 × 4 Mbps × 6h/天 = 172.8 GB/天 (不含冗余)
    expect(norm(container.textContent ?? '')).toContain('172.8GB');
  });

  test('码率参考表的码率可点击套用', () => {
    const { container } = render(<NVRCalc />);
    const apply4k = buttons(container).find((b) => norm(b.textContent ?? '') === '16');
    expect(apply4k).toBeTruthy();
    expect(() => fireEvent.click(apply4k as HTMLButtonElement)).not.toThrow();
    // 4 路 × 16 Mbps × 24h × 30 天 = 20736 GB ≈ 20.74 TB
    expect(norm(container.textContent ?? '')).toContain('20.74TB');
  });

  test('清空后给出参数非法提示', () => {
    const { container } = render(<NVRCalc />);
    const clear = buttons(container).find((b) => norm(b.textContent ?? '').includes('清空'));
    expect(clear).toBeTruthy();
    fireEvent.click(clear as HTMLButtonElement);
    expect(norm(container.textContent ?? '')).toContain('参数非法');
  });
});
