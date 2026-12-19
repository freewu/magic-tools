import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import FstabGen from './index';

jest.mock('../../lib', () => ({
  ...(jest.requireActual('../../lib') as Record<string, unknown>),
  copyTextToClipboard: jest.fn().mockResolvedValue(undefined),
}));

afterEach(() => cleanup());
const areas = (c: HTMLElement) => Array.from(c.querySelectorAll('textarea')).map((a) => (a as HTMLTextAreaElement).value);

describe('FstabGen 页面', () => {
  test('默认模板渲染与无错误提示', () => {
    const { container, getByText } = render(<FstabGen />);
    expect(getByText('系统盘（ext4）')).toBeInTheDocument();
    expect(areas(container)[0]).toContain('/etc/fstab');
    expect(areas(container)[0]).toContain('UUID=xxxxxxxx');
    expect(areas(container)[1]).toContain('sudo mount -a');
    expect(container.textContent).not.toContain('个错误');
  });

  test('切换 NFS 模板与清空列表', () => {
    const { container, getByText } = render(<FstabGen />);
    fireEvent.click(getByText('NFS 挂载'));
    expect(areas(container)[0]).toContain('nfs4');
    expect(container.textContent).toContain('共 1 条');
    fireEvent.click(getByText('清空列表'));
    expect(container.textContent).toContain('共 0 条');
    expect(areas(container)[0]).toContain('# <file system>');
  });

  test('错误条目实时提示', () => {
    const { container, getByText } = render(<FstabGen />);
    fireEvent.click(getByText('NFS 挂载'));
    const optInputs = Array.from(container.querySelectorAll('input')).filter((i) => (i as HTMLInputElement).value === 'defaults,_netdev');
    fireEvent.change(optInputs[0], { target: { value: 'defaults' } });
    expect(container.textContent).toContain('_netdev');
  });
});
