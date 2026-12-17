import '@testing-library/jest-dom';
import { cleanup, render } from '@testing-library/react';
import PortDuplex from './index';

afterEach(() => cleanup());
const norm = (s: string) => s.replace(/\s+/g, '');

describe('PortDuplex 页面', () => {
  test('默认示例展示告警统计与表格', () => {
    const { container } = render(<PortDuplex />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('共5个端口，正常2，半双工2，速率不匹配2');
    expect(text).toContain('Gi0/3');
    expect(text).toContain('速率不匹配');
  });
});
