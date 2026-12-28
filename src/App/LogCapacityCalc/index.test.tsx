import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import LogCapacityCalc from './index';

afterEach(() => cleanup());

const norm = (s: string) => s.replace(/\s+/g, '');

describe('LogCapacityCalc 页面', () => {
  test('渲染默认结果与三类配置模板', () => {
    const { container } = render(<LogCapacityCalc />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('日志容量与保留估算器');
    expect(text).toContain('825GB');
    expect(text).toContain('1.5TB');
    expect(text).toContain('27.5GB');
    expect(text).toContain('0.58MB/s');
    expect(text).toContain('ES/Loki容量建议');
    expect(text).toContain('ElasticsearchILM策略');
    const areas = Array.from(container.querySelectorAll('textarea'));
    expect(areas.some((a) => a.value.includes('PUT _ilm/policy/app-logs'))).toBe(true);
    expect(areas.some((a) => a.value.includes('rotate 42') && a.value.includes('maxsize 1000M'))).toBe(true);
    expect(areas.some((a) => a.value.includes('retention_period: 720h'))).toBe(true);
  });

  test('切换预设更新结果', () => {
    const { container, getByText } = render(<LogCapacityCalc />);
    fireEvent.click(getByText('100 台 × 50GB/天 保留 7 天'));
    const text = norm(container.textContent ?? '');
    expect(text).toContain('19.25TB');
    const areas = Array.from(container.querySelectorAll('textarea'));
    expect(areas.some((a) => a.value.includes('"min_age": "7d"'))).toBe(true);
  });
});
