import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import SshdGen from './index';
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

describe('SshdGen 页面', () => {
  test('渲染默认安全配置与命令', () => {
    const { container } = render(<SshdGen />);
    const [ cfg, cmds ] = areas(container);
    expect(cfg).toContain('PermitRootLogin prohibit-password');
    expect(cfg).toContain('PasswordAuthentication no');
    expect(cmds).toContain('sshd -t');
    expect(container.textContent).not.toContain('安全建议');
  });

  test('应用内网宽松预设显示风险建议', () => {
    const { container, getByText } = render(<SshdGen />);
    fireEvent.click(getByText('内网宽松'));
    expect(areas(container)[0]).toContain('PasswordAuthentication yes');
    expect(areas(container)[0]).toContain('AllowTcpForwarding yes');
    expect(container.textContent).toContain('安全建议');
    expect(container.textContent).toContain('允许 root 密码登录风险很高');
  });

  test('复制配置调用剪贴板', () => {
    const { getByText } = render(<SshdGen />);
    fireEvent.click(getByText('复制配置'));
    expect(copyTextToClipboard).toHaveBeenCalledWith(expect.stringContaining('Port 22'));
  });
});
