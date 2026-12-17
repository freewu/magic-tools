import '@testing-library/jest-dom';
import { cleanup, render } from '@testing-library/react';
import VlanVisualizer from './index';

afterEach(() => cleanup());
const norm = (s: string) => s.replace(/\s+/g, '');

describe('VlanVisualizer 页面', () => {
  test('默认示例展示 3 个广播域', () => {
    const { container } = render(<VlanVisualizer />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('广播域数量:3');
    expect(text).toContain('广播域10');
    expect(text).toContain('Gi0/24');
    expect(text).toContain('Trunk承载VLAN:10,20,30');
  });
});
