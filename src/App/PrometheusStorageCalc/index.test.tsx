import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import PrometheusStorageCalc from './index';

jest.mock('../../lib', () => ({
  ...(jest.requireActual('../../lib') as Record<string, unknown>),
  copyTextToClipboard: jest.fn().mockResolvedValue(undefined),
}));

afterEach(() => cleanup());

const norm = (s: string) => s.replace(/\s+/g, '');

describe('PrometheusStorageCalc 页面', () => {
  test('渲染默认估算结果与说明', () => {
    const { container } = render(<PrometheusStorageCalc />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('Prometheus存储容量估算器');
    expect(text).toContain('估算结果');
    expect(text).toContain('6,666.7samples/s');
    expect(text).toContain('884.7MB/天');
    expect(text).toContain('12.96GB');
    expect(text).toContain('16.2GB/200GB');
    expect(text).toContain('185.2天');
    expect(text).toContain('170GB');
    expect(text).toContain('576,000,000');
    expect(text).toContain('25.92GB/315.36GB');
    expect(text).toContain('307.2MB');
    expect(text).toContain('当前按1个Prometheus实例估算');
    const pres = Array.from(container.querySelectorAll('pre'));
    expect(pres.some((p) => p.textContent?.includes('--storage.tsdb.retention.time=15d'))).toBe(true);
    expect(pres.some((p) => p.textContent?.includes('--storage.tsdb.retention.size=170GB'))).toBe(true);
  });

  test('切换高频采集预设后结果变化', () => {
    const { container, getByText } = render(<PrometheusStorageCalc />);
    fireEvent.click(getByText('高频采集（5s）'));
    const text = norm(container.textContent ?? '');
    expect(text).toContain('100,000.0samples/s');
    expect(text).toContain('12.96GB/天');
    expect(text).toContain('243.0GB/1000GB');
    expect(text).toContain('采集间隔仅5秒');
    const pres = Array.from(container.querySelectorAll('pre'));
    expect(pres.some((p) => p.textContent?.includes('--storage.tsdb.retention.time=15d'))).toBe(true);
    expect(pres.some((p) => p.textContent?.includes('--storage.tsdb.retention.size=850GB'))).toBe(true);
  });

  test('切换到告警规则与分析命令标签页', () => {
    const { container, getByText } = render(<PrometheusStorageCalc />);
    fireEvent.click(getByText('告警规则'));
    let pres = Array.from(container.querySelectorAll('pre'));
    expect(pres.some((p) => p.textContent?.includes('predict_linear'))).toBe(true);
    expect(pres.some((p) => p.textContent?.includes('PrometheusTSDBCompactionFailed'))).toBe(true);

    fireEvent.click(getByText('分析命令'));
    pres = Array.from(container.querySelectorAll('pre'));
    expect(pres.some((p) => p.textContent?.includes('promtool tsdb analyze /var/lib/prometheus'))).toBe(true);
    expect(pres.some((p) => p.textContent?.includes('prometheus_tsdb_head_series'))).toBe(true);
  });

  test('非法输入显示错误且不渲染结果', () => {
    const { container, getByDisplayValue, queryByText } = render(<PrometheusStorageCalc />);
    fireEvent.change(getByDisplayValue('100000'), { target: { value: '0' } });
    const text = norm(container.textContent ?? '');
    expect(text).toContain('活跃时间序列数必须大于0');
    expect(queryByText('估算结果')).toBeNull();
    expect(queryByText('配置与排查命令')).toBeNull();

    fireEvent.change(getByDisplayValue('200'), { target: { value: '0' } });
    expect(norm(container.textContent ?? '')).toContain('单节点可用磁盘容量必须大于0');
  });

  test('非法数据目录显示错误', () => {
    const { container, getByDisplayValue, queryByText } = render(<PrometheusStorageCalc />);
    fireEvent.change(getByDisplayValue('/var/lib/prometheus'), { target: { value: 'relative/path' } });
    const text = norm(container.textContent ?? '');
    expect(text).toContain('TSDB数据目录必须为绝对路径');
    expect(queryByText('估算结果')).toBeNull();
  });
});
