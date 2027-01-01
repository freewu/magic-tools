import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import SwapUlimitPlanner from './index';

jest.mock('../../lib', () => ({
  ...(jest.requireActual('../../lib') as Record<string, unknown>),
  copyTextToClipboard: jest.fn().mockResolvedValue(undefined),
}));

afterEach(() => cleanup());

const norm = (s: string) => s.replace(/\s+/g, '');

describe('SwapUlimitPlanner 页面', () => {
  test('默认渲染标题、默认结果与生成配置', () => {
    const { container } = render(<SwapUlimitPlanner />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('Swap/ulimit规划器');
    expect(text).toContain('场景预设');
    expect(text).toContain('内存与Swap规划');
    expect(text).toContain('文件句柄与进程数（ulimit）规划');
    expect(text).toContain('规划结果');
    expect(text).toContain('推荐Swap（场景）8GB');
    expect(text).toContain('nofilesoft/hard32,768/65,535');
    expect(text).toContain('nprocsoft/hard4,096/8,192');
    expect(text).toContain('25,024');
    expect(text).toContain('按当前规划创建8GBSwap，swappiness设为10');
    expect(text).toContain('未填写/不需要');
    const pres = Array.from(container.querySelectorAll('pre'));
    expect(pres.some((p) => p.textContent?.includes('sudo fallocate -l 8192M "/swapfile"'))).toBe(true);
    expect(pres.some((p) => p.textContent?.includes('sudo sysctl -w vm.swappiness=10'))).toBe(true);
  });

  test('点击 Kubernetes 预设后结果与脚本变化', () => {
    const { container, getByText } = render(<SwapUlimitPlanner />);
    fireEvent.click(getByText('Kubernetes 节点'));
    const text = norm(container.textContent ?? '');
    expect(text).toContain('当前场景规划为禁用Swap');
    expect(text).toContain('规划Swap（启用/自定义）0GB');
    const pres = Array.from(container.querySelectorAll('pre'));
    expect(pres.some((p) => p.textContent?.includes('sudo swapoff -a'))).toBe(true);
    expect(pres.some((p) => p.textContent?.includes('fallocate'))).toBe(false);
  });

  test('修改并发连接数后 nofile 档位变化', () => {
    const { container, getByDisplayValue } = render(<SwapUlimitPlanner />);
    fireEvent.change(getByDisplayValue('10000'), { target: { value: '20000' } });
    const text = norm(container.textContent ?? '');
    expect(text).toContain('40,000');
    expect(text).toContain('49,024');
    expect(text).toContain('65,535/131,072');
  });

  test('点击数据库预设切换到 LVM 与 swappiness 1', () => {
    const { container, getByText } = render(<SwapUlimitPlanner />);
    fireEvent.click(getByText('数据库服务器'));
    const text = norm(container.textContent ?? '');
    expect(text).toContain('swappiness设为1');
    const pres = Array.from(container.querySelectorAll('pre'));
    expect(pres.some((p) => p.textContent?.includes('sudo lvcreate -L 8192M -n swap_lv vg0'))).toBe(true);
  });

  test('非法输入显示错误提示且不渲染结果', () => {
    const { container, getByDisplayValue, queryByText } = render(<SwapUlimitPlanner />);
    fireEvent.change(getByDisplayValue('16'), { target: { value: '' } });
    const text = norm(container.textContent ?? '');
    expect(text).toContain('参数有误');
    expect(text).toContain('物理内存必须为大于0的数值');
    expect(queryByText('规划结果')).toBeNull();
    expect(queryByText('生成结果')).toBeNull();
    expect(queryByText('规划说明')).not.toBeNull();
  });
});
