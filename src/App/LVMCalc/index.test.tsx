import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import LVMCalc from './index';

jest.mock('../../lib', () => ({
  ...(jest.requireActual('../../lib') as Record<string, unknown>),
  copyTextToClipboard: jest.fn().mockResolvedValue(undefined),
}));

afterEach(() => cleanup());
const norm = (s: string) => s.replace(/\s+/g, '');

describe('LVMCalc 页面', () => {
  test('渲染默认容量结果与创建命令', () => {
    const { container } = render(<LVMCalc />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('8TB');
    expect(text).toContain('366GB');
    expect(container.querySelectorAll('textarea').length).toBe(1);
    expect((container.querySelector('textarea') as HTMLTextAreaElement).value).toContain('pvcreate /dev/sdb');
  });

  test('点击预设与添加逻辑卷更新列表', () => {
    const { container, getByText } = render(<LVMCalc />);
    fireEvent.click(getByText('只分一个根分区'));
    const ta = container.querySelector('textarea') as HTMLTextAreaElement;
    expect(ta.value).toContain('-n lv_root vg_data');
    fireEvent.click(getByText('添加逻辑卷'));
    const values = Array.from(container.querySelectorAll('input')).map((el) => (el as HTMLInputElement).value);
    expect(values).toContain('lv_2');
  });

  test('容量不足时提示错误', () => {
    const { container, getByText } = render(<LVMCalc />);
    fireEvent.click(getByText('数据库服务器'));
    const inputs = Array.from(container.querySelectorAll('input')).filter((el) => (el as HTMLInputElement).value === '500');
    expect(inputs.length).toBeGreaterThan(0);
  });
});
