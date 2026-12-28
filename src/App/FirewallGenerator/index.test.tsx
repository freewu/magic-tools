import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import FirewallGen from './index';

afterEach(() => cleanup());

const norm = (s: string) => s.replace(/\s+/g, '');

describe('FirewallGenerator 页面', () => {
  test('渲染默认 iptables 脚本与风险检查', () => {
    const { container } = render(<FirewallGen />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('防火墙规则生成器（iptables/nftables）');
    expect(text).toContain('复制脚本');
    expect(text).toContain('规则风险检查');
    expect(text).toContain('未发现明显风险。');
    const areas = Array.from(container.querySelectorAll('textarea'));
    expect(areas.some((a) => a.value.includes('iptables -P INPUT DROP') && a.value.includes('--dport 443 -j ACCEPT'))).toBe(true);
    expect(areas.some((a) => a.value.includes('netfilter-persistent save'))).toBe(true);
  });

  test('切换 nftables 后端与预设', () => {
    const { container, getByText } = render(<FirewallGen />);
    fireEvent.click(getByText('nftables'));
    let areas = Array.from(container.querySelectorAll('textarea'));
    expect(areas.some((a) => a.value.includes('table inet filter') && a.value.includes('policy drop;'))).toBe(true);
    fireEvent.click(getByText('数据库服务器（仅内网访问）'));
    areas = Array.from(container.querySelectorAll('textarea'));
    expect(areas.some((a) => a.value.includes('ip saddr 10.0.0.0/8 tcp dport 3306 accept'))).toBe(true);
    expect(norm(container.textContent ?? '')).toContain('3306');
  });

  test('新增与删除规则', () => {
    const { container, getByText, getAllByText } = render(<FirewallGen />);
    const before = container.querySelectorAll('tbody tr').length;
    fireEvent.click(getByText('新增规则'));
    expect(container.querySelectorAll('tbody tr').length).toBe(before + 1);
    const delButtons = getAllByText(/删\s*除/);
    fireEvent.click(delButtons[delButtons.length - 1]);
    expect(container.querySelectorAll('tbody tr').length).toBe(before);
  });
});
