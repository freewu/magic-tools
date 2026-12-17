import '@testing-library/jest-dom';
import { cleanup, render } from '@testing-library/react';
import IpCheck from './index';

afterEach(() => cleanup());
const norm = (s: string) => s.replace(/\s+/g, '');

describe('IpCheck 页面', () => {
  test('默认示例展示分类与汇总', () => {
    const { container } = render(<IpCheck />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('共12个地址');
    expect(text).toContain('CGNAT');
    expect(text).toContain('文档示例段');
    expect(text).toContain('999.1.1.1');
  });
});
