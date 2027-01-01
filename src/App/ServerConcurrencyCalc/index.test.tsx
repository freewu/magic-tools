import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import ServerConcurrencyCalc from './index';

jest.mock('../../lib', () => ({
  ...(jest.requireActual('../../lib') as Record<string, unknown>),
  copyTextToClipboard: jest.fn().mockResolvedValue(undefined),
}));

afterEach(() => cleanup());

const norm = (s: string) => s.replace(/\s+/g, '');

describe('ServerConcurrencyCalc 页面', () => {
  test('渲染默认输入、估算结果与 Nginx 配置', () => {
    const { container, getByText } = render(<ServerConcurrencyCalc />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('服务器并发与带宽估算器');
    expect(text).toContain('场景预设');
    expect(text).toContain('中小型Web站点');
    expect(text).toContain('估算结果');
    expect(text).toContain('峰值QPS');
    expect(text).toContain('34.7');
    expect(text).toContain('平均11.6QPS');
    expect(text).toContain('活跃请求并发');
    expect(text).toContain('6.9');
    expect(text).toContain('峰值总连接数');
    expect(text).toContain('24');
    expect(text).toContain('空闲Keep-Alive17');
    expect(text).toContain('峰值带宽（双向）');
    expect(text).toContain('29Mbps');
    expect(text).toContain('出28.4/入0.6');
    expect(text).toContain('推荐服务器台数');
    expect(text).toContain('计算最少1台·瓶颈：并发与带宽均衡');
    expect(text).toContain('单机分摊连接/带宽');
    expect(text).toContain('16/18.9Mbps');
    expect(text).toContain('单机可承载QPS');
    expect(text).toContain('10,000');
    expect(text).toContain('月流量估算');
    expect(text).toContain('3.13TB');
    expect(text).toContain('日流量约104.4GB');
    expect(text).toContain('Keep-Alive空闲连接约17');
    expect(text).toContain('活跃请求并发7');
    expect(text).toContain('按当前流量计算最少1台');
    expect(text).toContain('Nginx建议');
    const pres = Array.from(container.querySelectorAll('pre'));
    expect(pres.some((p) => p.textContent?.includes('worker_connections 1024;'))).toBe(true);
    expect(pres.some((p) => p.textContent?.includes('keepalive_timeout 5s;'))).toBe(true);

    fireEvent.click(getByText('压测与观测命令'));
    const allPre = Array.from(container.querySelectorAll('pre')).map((p) => p.textContent ?? '').join('\n');
    expect(allPre).toContain('wrk -t8 -c64 -d60s --latency');
    expect(allPre).toContain('iftop -i eth0');

    fireEvent.click(getByText('复制估算结果'));
    expect(getByText('已复制')).toBeInTheDocument();
  });

  test('切换预设与修改输入后结果变化', () => {
    const { container, getByText } = render(<ServerConcurrencyCalc />);
    fireEvent.click(getByText('高并发电商 / 秒杀'));
    let text = norm(container.textContent ?? '');
    expect(text).toContain('计算最少2台·瓶颈：带宽');
    expect(text).toContain('5787');

    fireEvent.click(getByText('视频 / 文件下载服务'));
    text = norm(container.textContent ?? '');
    expect(text).toContain('推荐服务器台数');
    expect(text).toContain('当前瓶颈为带宽');
    expect(text).toContain('单请求响应大小约5120KB');

    fireEvent.click(getByText('中小型 Web 站点'));
    const active = container.querySelector('input[value="200"]');
    expect(active).not.toBeNull();
    fireEvent.change(active!, { target: { value: '100' } });
    text = norm(container.textContent ?? '');
    expect(text).toContain('活跃请求并发3.5');
  });

  test('非法输入显示错误提示且不渲染结果', () => {
    const { container, queryByText } = render(<ServerConcurrencyCalc />);
    const pv = container.querySelector('input[value="1000000"]');
    expect(pv).not.toBeNull();
    fireEvent.change(pv!, { target: { value: '0' } });
    const text = norm(container.textContent ?? '');
    expect(text).toContain('参数有误');
    expect(text).toContain('日均请求量（PV/天）必须大于0');
    expect(queryByText('估算结果')).toBeNull();
    expect(queryByText('计算过程摘要')).toBeNull();
  });

  test('关闭 Keep-Alive 隐藏空闲连接并更新配置', () => {
    const { container, getByText } = render(<ServerConcurrencyCalc />);
    fireEvent.click(getByText('启用 Keep-Alive 并计入空闲连接'));
    const text = norm(container.textContent ?? '');
    expect(text).toContain('空闲Keep-Alive0');
    const pres = Array.from(container.querySelectorAll('pre')).map((p) => p.textContent ?? '').join('\n');
    expect(pres).toContain('keepalive_timeout 0s;');
    expect(text).toContain('未启用Keep-Alive');
  });
});
