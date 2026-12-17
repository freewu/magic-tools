import '@testing-library/jest-dom';
import { cleanup, render } from '@testing-library/react';
import Ipam from './index';

afterEach(() => cleanup());
const norm = (s: string) => s.replace(/\s+/g, '');

describe('Ipam 页面', () => {
  test('默认示例展示重叠与下一个可用子网', () => {
    const { container } = render(<Ipam />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('10.0.0.0/16');
    expect(text).toContain('下一个可用子网:10.0.3.0/24');
    expect(text).toContain('web-dr');
    expect(text).toContain('超出基础网段');
    expect(text).toContain('空闲范围');
  });
});
