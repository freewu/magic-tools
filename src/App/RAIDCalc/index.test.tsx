import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import RAIDCalc from './index';

afterEach(() => cleanup());

const norm = (s: string) => s.replace(/\s+/g, '');
const buttons = (c: HTMLElement) => Array.from(c.querySelectorAll('button'));

describe('RAIDCalc 页面', () => {
  test('渲染参数控件与操作区 (按钮 + 输入/选择)', () => {
    const { container } = render(<RAIDCalc />);
    expect(norm(container.textContent ?? '')).not.toBe('');
    expect(container.querySelectorAll('button').length).toBeGreaterThan(0);
    expect(container.querySelectorAll('input, .ant-select').length).toBeGreaterThan(0);
  });

  test('默认参数 (4 盘 × 4TB RAID5) 即时给出可用容量与容错', () => {
    const { container } = render(<RAIDCalc />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('12TB');       // (4-1) × 4TB
    expect(text).toContain('75%');        // 12/16
    expect(text).toContain('可坏1块');     // RAID5 可坏 1 块
    expect(text).toContain('10.91TiB');   // 12000 GB 折算系统内显示
  });

  test('点击快速示例可切换到 RAID60 方案', () => {
    const { container } = render(<RAIDCalc />);
    const preset = buttons(container).find((b) => norm(b.textContent ?? '').includes('RAID60'));
    expect(preset).toBeTruthy();
    expect(() => fireEvent.click(preset as HTMLButtonElement)).not.toThrow();
    // 24 盘 16TB, 热备 2 → 阵列 22 盘, 每组 6 → 3 组 × (6-2) = 12 数据盘 → 192 TB
    expect(norm(container.textContent ?? '')).toContain('192TB');
    expect(norm(container.textContent ?? '')).toContain('4块盘未能加入阵列');
  });

  test('同级对比表包含全部 RAID 级别', () => {
    const { container } = render(<RAIDCalc />);
    const text = norm(container.textContent ?? '');
    [ 'RAID0', 'RAID1', 'RAID5', 'RAID6', 'RAID10', 'RAID50', 'RAID60', 'JBOD' ].forEach((lv) => {
      expect(text).toContain(lv);
    });
    expect(text).toContain('当前方案');
  });

  test('清空后给出错误提示', () => {
    const { container } = render(<RAIDCalc />);
    const clear = buttons(container).find((b) => norm(b.textContent ?? '').includes('清空'));
    expect(clear).toBeTruthy();
    fireEvent.click(clear as HTMLButtonElement);
    expect(norm(container.textContent ?? '')).toContain('磁盘数量必须大于0');
  });

});
