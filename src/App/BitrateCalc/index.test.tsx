import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import BitrateCalc from './index';

afterEach(() => cleanup());

const norm = (s: string) => s.replace(/\s+/g, '');
const buttons = (c: HTMLElement) => Array.from(c.querySelectorAll('button'));

describe('BitrateCalc 页面', () => {
  test('渲染参数控件与操作区 (按钮 + 输入/单选)', () => {
    const { container } = render(<BitrateCalc />);
    expect(norm(container.textContent ?? '')).not.toBe('');
    expect(container.querySelectorAll('button').length).toBeGreaterThan(0);
    expect(container.querySelectorAll('input').length).toBeGreaterThan(0);
  });

  test('默认 4K H.265 档位 2 小时即时给出约 14.08 GB', () => {
    const { container } = render(<BitrateCalc />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('14.08GB');
    expect(text).toContain('7.04GB');     // 每小时
    expect(text).toContain('15.64Mbps');  // 总码率
  });

  test('切换档位按钮后按新码率重算', () => {
    const { container } = render(<BitrateCalc />);
    const radios = Array.from(container.querySelectorAll('input[type="radio"]'));
    // 第 1 个档位: 1080p H.264 (8 Mbps + 192 kbps), 2 小时 = 7.3728 GB
    expect(radios.length).toBeGreaterThanOrEqual(6);
    fireEvent.click(radios[0]);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('7.37GB');
    expect(text).toContain('8.192Mbps');
  });

  test('反算区默认 20 GB / 120 分钟 / 640 kbps / 5% 给出可用视频码率', () => {
    const { container } = render(<BitrateCalc />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('20.524Mbps');
    expect(text).toContain('21.164Mbps');
  });

  test('档位参考表的码率可点击套用', () => {
    const { container } = render(<BitrateCalc />);
    const apply8 = buttons(container).find((b) => norm(b.textContent ?? '') === '8Mbps');
    expect(apply8).toBeTruthy();
    expect(() => fireEvent.click(apply8 as HTMLButtonElement)).not.toThrow();
    // 视频 8 Mbps + 音频 640 kbps, 120 分钟 = (8.64)/8*7200/1000 = 7.776 GB
    expect(norm(container.textContent ?? '')).toContain('7.78GB');
  });

  test('清空后提示参数非法', () => {
    const { container } = render(<BitrateCalc />);
    const clearBtn = buttons(container).find((b) => norm(b.textContent ?? '') === '清空');
    expect(clearBtn).toBeTruthy();
    fireEvent.click(clearBtn as HTMLButtonElement);
    expect(norm(container.textContent ?? '')).toContain('参数非法');
  });
});
