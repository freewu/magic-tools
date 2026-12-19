import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import DmesgFilter from './index';

jest.mock('../../lib', () => ({
  ...(jest.requireActual('../../lib') as Record<string, unknown>),
  copyTextToClipboard: jest.fn().mockResolvedValue(undefined),
}));

afterEach(() => cleanup());
const areas = (c: HTMLElement) => Array.from(c.querySelectorAll('textarea')).map((a) => (a as HTMLTextAreaElement).value);

describe('DmesgFilter 页面', () => {
  test('初始渲染 23 个关键字与过滤命令', () => {
    const { container, getByText } = render(<DmesgFilter />);
    expect(container.textContent).toContain('23 个关键字');
    expect(getByText('内存与 OOM')).toBeInTheDocument();
    expect(getByText('USB 与热插拔')).toBeInTheDocument();
    expect(getByText('Out of memory')).toBeInTheDocument();
    const cmd = areas(container).find((v) => v.includes('grep -Ei'))!;
    expect(cmd).toContain('dmesg -T | grep -Ei');
    expect(cmd).toContain("awk '!seen[$0]++'");
  });

  test('填入示例过滤、去重与高亮', () => {
    const { container, getByText } = render(<DmesgFilter />);
    fireEvent.click(getByText('填入示例'));
    const text = container.textContent || '';
    expect(text).toContain('匹配 9');
    expect(text).toContain('去重后 8');
    expect(text).toContain('去掉重复 1');
    expect(text).toContain('×2');
    expect(text).toContain('EXT4-fs error');
    expect(text).toContain('NIC Link is Down');
    expect(container.querySelectorAll('mark').length).toBeGreaterThan(0);
    fireEvent.click(getByText('相同内容去重'));
    expect(container.textContent).toContain('去重后 9');
    expect(container.textContent).toContain('去掉重复 0');
  });

  test('级别过滤 warn 与 err', () => {
    const { container, getByText } = render(<DmesgFilter />);
    fireEvent.click(getByText('填入示例'));
    fireEvent.click(getByText('warn 及以上'));
    expect(container.textContent).toContain('匹配 4');
    fireEvent.click(getByText('err 及以上'));
    expect(container.textContent).toContain('匹配 2');
    fireEvent.click(getByText('全部级别'));
    expect(container.textContent).toContain('匹配 9');
  });

  test('自定义正则关键字配合全部取消分组', () => {
    const { container, getByText } = render(<DmesgFilter />);
    fireEvent.click(getByText('填入示例'));
    const custom = container.querySelector('textarea')!;
    fireEvent.change(custom, { target: { value: 'NIC Link is (Down|Up)' } });
    fireEvent.click(getByText('全部取消'));
    expect(container.textContent).toContain('匹配 0');
    fireEvent.click(getByText('正则模式'));
    expect(container.textContent).toContain('匹配 1');
    expect(container.textContent).toContain('1 个关键字');
  });

  test('清空日志隐藏结果', () => {
    const { container, getByText } = render(<DmesgFilter />);
    fireEvent.click(getByText('填入示例'));
    expect(container.textContent).toContain('过滤结果');
    fireEvent.click(getByText('清空日志'));
    expect(container.textContent).not.toContain('过滤结果');
  });
});
