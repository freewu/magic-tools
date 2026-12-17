import '@testing-library/jest-dom';
import { cleanup, render } from '@testing-library/react';
import DnsRecordCheck from './index';

afterEach(() => cleanup());
const norm = (s: string) => s.replace(/\s+/g, '');

describe('DnsRecordCheck 页面', () => {
  test('默认示例展示冲突与重复问题', () => {
    const { container } = render(<DnsRecordCheck />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('共10条记录');
    expect(text).toContain('CNAME不能与其他记录共存');
    expect(text).toContain('记录重复');
    expect(text).toContain('IPv4地址非法');
  });
});
