import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import SystemdGen from './index';

jest.mock('../../lib', () => ({
  ...(jest.requireActual('../../lib') as Record<string, unknown>),
  copyTextToClipboard: jest.fn().mockResolvedValue(undefined),
}));

afterEach(() => cleanup());
const norm = (s: string) => s.replace(/\s+/g, '');

const areaValues = (container: HTMLElement) => Array.from(container.querySelectorAll('textarea')).map((a) => (a as HTMLTextAreaElement).value);

describe('SystemdGen 页面', () => {
  test('渲染默认 unit 文件与表单', () => {
    const { container } = render(<SystemdGen />);
    expect(areaValues(container).some((v) => v.includes('[Unit]'))).toBe(true);
    expect(areaValues(container).some((v) => v.includes('ExecStart=/usr/local/bin/myapp'))).toBe(true);
    expect(container.querySelectorAll('input').length).toBeGreaterThan(5);
  });

  test('切换模板后内容更新, 切换到安装命令 Tab', () => {
    const { container, getByText } = render(<SystemdGen />);
    fireEvent.click(getByText('一次性任务'));
    expect(areaValues(container).some((v) => v.includes('Type=oneshot'))).toBe(true);
    fireEvent.click(getByText('安装命令'));
    expect(areaValues(container).some((v) => v.includes('systemctl enable --now init-data.service'))).toBe(true);
  });
});
