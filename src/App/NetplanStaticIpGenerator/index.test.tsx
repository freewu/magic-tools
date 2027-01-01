import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import NetplanStaticIpGenerator from './index';

jest.mock('../../lib', () => ({
  ...(jest.requireActual('../../lib') as Record<string, unknown>),
  copyTextToClipboard: jest.fn().mockResolvedValue(undefined),
}));

afterEach(() => cleanup());

const norm = (s: string) => s.replace(/\s+/g, '');
const pres = (c: HTMLElement) => Array.from(c.querySelectorAll('pre')).map((p) => p.textContent ?? '');

describe('NetplanStaticIpGenerator 页面', () => {
  test('渲染默认结果与说明', () => {
    const { container } = render(<NetplanStaticIpGenerator />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('netplan静态IP配置生成器');
    expect(text).toContain('场景预设');
    expect(text).toContain('配置校验通过');
    expect(text).toContain('配置说明与安全建议');
    const all = pres(container).join('\n');
    expect(all).toContain('network:');
    expect(all).toContain('version: 2');
    expect(all).toContain('eth0:');
    expect(all).toContain('dhcp4: false');
    expect(all).toContain('- 192.168.1.10/24');
    expect(all).toContain('- to: default');
    expect(all).toContain('via: 192.168.1.1');
    expect(all).toContain('- 223.5.5.5');
    expect(all).toContain('- 119.29.29.29');
    expect(all).toContain('sudo netplan try');
    expect(all).toContain('sudo netplan generate');
  });

  test('切换预设后结果变化', () => {
    const { container, getByText } = render(<NetplanStaticIpGenerator />);
    fireEvent.click(getByText('双网卡（业务 + 内网）'));
    let yaml = pres(container).join('\n');
    expect(yaml).toContain('eth1:');
    expect(yaml).toContain('- 10.0.1.10/24');
    expect(yaml).toContain('- 192.168.100.10/24');
    expect(norm(container.textContent ?? '')).toContain('2个网卡');

    fireEvent.click(getByText('IPv4 + IPv6 双栈'));
    yaml = pres(container).join('\n');
    expect(yaml).toContain('- 2001:db8::10/64');
    expect(yaml).toContain('- to: "::/0"');
    expect(yaml).toContain('via: 2001:db8::1');

    fireEvent.click(getByText('静态 IP + 多条路由'));
    yaml = pres(container).join('\n');
    expect(yaml).toContain('- to: 10.10.0.0/16');
    expect(yaml).toContain('metric: 100');
    expect(norm(container.textContent ?? '')).toContain('2条附加路由');
  });

  test('非法输入显示错误并隐藏结果', () => {
    const { container, getByDisplayValue, queryByText } = render(<NetplanStaticIpGenerator />);
    fireEvent.change(getByDisplayValue('192.168.1.10/24'), { target: { value: 'bad-ip' } });
    const text = norm(container.textContent ?? '');
    expect(text).toContain('参数有误');
    expect(text).toContain('IP/CIDR格式无效');
    expect(queryByText('netplan YAML')).toBeNull();
  });

  test('添加路由后提示附加路由校验错误', () => {
    const { container, getByText } = render(<NetplanStaticIpGenerator />);
    fireEvent.click(getByText('添加路由'));
    const text = norm(container.textContent ?? '');
    expect(text).toContain('附加静态路由（可选，共1条）');
    expect(text).toContain('附加路由目标网段格式无效');
    expect(text).toContain('附加路由下一跳格式无效');
  });

  test('修改 MAC、MTU 与 optional 后 YAML 更新', () => {
    const { container, getByPlaceholderText, getByText } = render(<NetplanStaticIpGenerator />);
    fireEvent.change(getByPlaceholderText('aa:bb:cc:dd:ee:ff'), { target: { value: 'aa:bb:cc:dd:ee:ff' } });
    fireEvent.change(getByPlaceholderText('1500'), { target: { value: '9000' } });
    fireEvent.click(getByText('optional（未插网线也允许启动）'));
    const yaml = pres(container).join('\n');
    expect(yaml).toContain('match:');
    expect(yaml).toContain('macaddress: "aa:bb:cc:dd:ee:ff"');
    expect(yaml).toContain('mtu: 9000');
    expect(yaml).toContain('optional: true');
  });
});
