import '@testing-library/jest-dom';
import { cleanup, render } from '@testing-library/react';
import DhcpPool from './index';

afterEach(() => cleanup());
const norm = (s: string) => s.replace(/\s+/g, '');

describe('DhcpPool 页面', () => {
  test('默认示例展示可用地址数', () => {
    const { container } = render(<DhcpPool />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('192.168.10.0/24');
    expect(text).toContain('地址池总大小101');
    expect(text).toContain('池内保留地址6');
    expect(text).toContain('可用地址数95');
    expect(text).toContain('192.168.10.160/30');
  });
});
