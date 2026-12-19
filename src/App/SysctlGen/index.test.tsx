import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import SysctlGen from './index';

jest.mock('../../lib', () => ({
  ...(jest.requireActual('../../lib') as Record<string, unknown>),
  copyTextToClipboard: jest.fn().mockResolvedValue(undefined),
}));

afterEach(() => cleanup());

const areas = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('textarea')).map((a) => (a as HTMLTextAreaElement).value);

describe('SysctlGen 页面', () => {
  test('渲染场景预设与空配置', () => {
    const { container, getByText } = render(<SysctlGen />);
    expect(getByText('高并发 Web')).toBeInTheDocument();
    expect(areas(container)[0]).toContain('尚未选择任何参数');
    expect(areas(container)[1]).toBe('sysctl -w');
  });

  test('点击预设叠加后生成配置与命令', () => {
    const { container, getByText } = render(<SysctlGen />);
    fireEvent.click(getByText('高并发 Web'));
    fireEvent.click(getByText('安全加固'));
    const [ cfg, cmd ] = areas(container);
    expect(cfg).toContain('net.core.somaxconn = 8192');
    expect(cfg).toContain('net.ipv4.tcp_syncookies = 1');
    expect(cmd).toContain('net.core.somaxconn="8192"');
    expect(container.textContent).toContain('已选 19 项');
  });

  test('清空全部恢复空配置', () => {
    const { container, getByText } = render(<SysctlGen />);
    fireEvent.click(getByText('基础通用'));
    expect(areas(container)[0]).toContain('vm.swappiness = 10');
    fireEvent.click(getByText('清空全部'));
    expect(areas(container)[0]).toContain('尚未选择任何参数');
  });
});
