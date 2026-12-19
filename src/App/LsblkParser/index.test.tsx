import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import LsblkParser from './index';

jest.mock('../../lib', () => ({
  ...(jest.requireActual('../../lib') as Record<string, unknown>),
  copyTextToClipboard: jest.fn().mockResolvedValue(undefined),
}));

afterEach(() => cleanup());
const areas = (c: HTMLElement) => Array.from(c.querySelectorAll('textarea')).map((a) => (a as HTMLTextAreaElement).value);

describe('LsblkParser 页面', () => {
  test('填入示例后显示统计、问题与设备表', () => {
    const { container, getByText } = render(<LsblkParser />);
    fireEvent.click(getByText('填入示例'));
    const text = container.textContent || '';
    expect(text).toContain('设备总数 5');
    expect(text).toContain('磁盘 2');
    expect(text).toContain('已挂载 1');
    expect(text).toContain('未挂载 1');
    expect(text).toContain('没有文件系统');
    expect(text).toContain('没有任何子设备');
    expect(text).toContain('点击上方任意设备行');
    expect(areas(container)[0]).toContain('sda1');
  });

  test('点击设备行显示针对性命令', () => {
    const { container, getByText, getAllByText } = render(<LsblkParser />);
    fireEvent.click(getByText('填入示例'));
    fireEvent.click(getAllByText('sda3')[0]);
    let vals = areas(container);
    expect(vals[vals.length - 1]).toContain('sudo mkfs.ext4 /dev/sda3');
    expect(container.textContent).toContain('针对性命令：sda3');
    fireEvent.click(getAllByText('sda1')[0]);
    vals = areas(container);
    expect(vals[vals.length - 1]).toContain('sudo fsck -n /dev/sda1');
    fireEvent.click(getAllByText('sdb')[0]);
    vals = areas(container);
    expect(vals[vals.length - 1]).toContain('sudo fdisk -l /dev/sdb');
    expect(vals[vals.length - 1]).toContain('sudo parted /dev/sdb print');
  });

  test('清空输入恢复初始状态', () => {
    const { container, getByText } = render(<LsblkParser />);
    fireEvent.click(getByText('填入示例'));
    fireEvent.click(getByText('清空输入'));
    expect(container.textContent).not.toContain('发现的问题');
    expect(areas(container)[0]).toBe('');
  });
});
