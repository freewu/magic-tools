import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import QuotaPlanner from './index';
import { copyTextToClipboard } from '../../lib';

jest.mock('../../lib', () => ({
  ...(jest.requireActual('../../lib') as Record<string, unknown>),
  copyTextToClipboard: jest.fn().mockResolvedValue(undefined),
}));

afterEach(() => {
  cleanup();
  jest.clearAllMocks();
});
const areas = (c: HTMLElement) => Array.from(c.querySelectorAll('textarea')).map((a) => (a as HTMLTextAreaElement).value);

describe('QuotaPlanner 页面', () => {
  test('渲染默认估算结果与 ext4 命令', () => {
    const { container } = render(<QuotaPlanner />);
    const text = container.textContent || '';
    expect(text).toContain('容量与 inode 都够用');
    expect(text).toContain('1.07 TB');
    expect(text).toContain('1000 GB');
    expect(text).toContain('100 万');
    expect(text).toContain('7208.96 万');
    expect(text).toContain('容量侧最多容纳 204.8 万个文件'.replace('个', ' 个'));
    expect(areas(container)[0]).toContain('setquota -u <用户> 20G 22G 20000 22000 /data');
  });

  test('切到 xfs 更新命令', () => {
    const { container } = render(<QuotaPlanner />);
    const selector = container.querySelector('.ant-select-selector')!;
    fireEvent.mouseDown(selector);
    const option = document.querySelector('.ant-select-item-option[title="xfs"]')!;
    fireEvent.click(option);
    expect(areas(container)[0]).toContain('mkfs.xfs');
    expect(areas(container)[0]).toContain('bsoft=20G');
  });

  test('挂载点非法时显示错误', () => {
    const { container } = render(<QuotaPlanner />);
    const mp = Array.from(container.querySelectorAll('input')).find((i) => (i as HTMLInputElement).value === '/data')!;
    fireEvent.change(mp, { target: { value: 'data' } });
    expect(container.textContent).toContain('挂载点必须以 / 开头');
  });

  test('复制命令', () => {
    const { getByText } = render(<QuotaPlanner />);
    fireEvent.click(getByText('复制命令'));
    expect(copyTextToClipboard).toHaveBeenCalledWith(expect.stringContaining('mkfs.ext4'));
  });
});
