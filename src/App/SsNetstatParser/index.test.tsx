import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import SsNetstatParser from './index';

jest.mock('../../lib', () => ({
  ...(jest.requireActual('../../lib') as Record<string, unknown>),
  copyTextToClipboard: jest.fn().mockResolvedValue(undefined),
}));

afterEach(() => cleanup());

const norm = (s: string) => s.replace(/\s+/g, '');
const areas = (c: HTMLElement) => Array.from(c.querySelectorAll('textarea')).map((a) => (a as HTMLTextAreaElement).value);

describe('SsNetstatParser 页面', () => {
  test('默认渲染解析概览、风险与排查命令', () => {
    const { container } = render(<SsNetstatParser />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('ss/netstat输出解析');
    expect(text).toContain('解析概览');
    expect(text).toContain('总连接数:12');
    expect(text).toContain('监听端口数:6');
    expect(text).toContain('已建立连接数:2');
    expect(text).toContain('独立进程数:8');
    expect(text).toContain('ss格式');
    expect(text).toContain('端口6379（Redis）监听在通配地址0.0.0.0');
    expect(text).toContain('端口2375（DockerAPI）监听在通配地址0.0.0.0');
    expect(text).toContain('检测到2个CLOSE-WAIT连接');
    expect(text).toContain('连接明细');
    expect(text).toContain('解析说明与安全建议');
    const pres = Array.from(container.querySelectorAll('pre'));
    expect(pres.some((p) => p.textContent?.includes("ss -lntp 'sport = :22'"))).toBe(true);
    expect(pres.some((p) => p.textContent?.includes('lsof -i :22 -nP'))).toBe(true);
  });

  test('切换 netstat 示例后结果变化', () => {
    const { container, getByText } = render(<SsNetstatParser />);
    fireEvent.click(getByText('netstat 示例'));
    const text = norm(container.textContent ?? '');
    expect(text).toContain('netstat格式');
    expect(text).toContain('总连接数:8');
    expect(text).toContain('已建立连接数:1');
    expect(text).toContain('检测到1个CLOSE-WAIT连接');
    expect(text).toContain('avahi-daemon:running[web01.local]');
    expect(areas(container)[0]).toContain('901/systemd-resolve');
  });

  test('搜索过滤与点击行切换排查命令', () => {
    const { container, getByPlaceholderText, getByText } = render(<SsNetstatParser />);
    const input = getByPlaceholderText('按端口、IP、进程名、PID 搜索');
    fireEvent.change(input, { target: { value: '6379' } });
    expect(norm(container.textContent ?? '')).toContain('共1条连接');
    expect(container.textContent).toContain('redis-server');

    fireEvent.change(input, { target: { value: '' } });
    fireEvent.click(getByText('redis-server'));
    const pres = Array.from(container.querySelectorAll('pre'));
    expect(pres.some((p) => p.textContent?.includes("ss -lntp 'sport = :6379'"))).toBe(true);
    expect(pres.some((p) => p.textContent?.includes('lsof -i :6379 -nP'))).toBe(true);
    expect(pres.some((p) => p.textContent?.includes("pgrep -a 'redis-server'"))).toBe(true);
  });

  test('清空与非法输入显示错误且不渲染结果', () => {
    const { container, getByText, queryByText } = render(<SsNetstatParser />);
    fireEvent.click(getByText(/清\s*空/));
    expect(norm(container.textContent ?? '')).toContain('请粘贴ss或netstat输出');
    expect(queryByText('解析概览')).toBeNull();
    expect(queryByText('连接明细')).toBeNull();

    const area = container.querySelector('textarea')!;
    fireEvent.change(area, { target: { value: 'hello world this is not output' } });
    expect(norm(container.textContent ?? '')).toContain('未识别到有效的连接记录');
    expect(queryByText('连接明细')).toBeNull();
  });
});
