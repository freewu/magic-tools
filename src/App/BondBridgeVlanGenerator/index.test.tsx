import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import BondBridgeVlanGenerator from './index';

jest.mock('../../lib', () => ({
  ...(jest.requireActual('../../lib') as Record<string, unknown>),
  copyTextToClipboard: jest.fn().mockResolvedValue(undefined),
}));

afterEach(() => cleanup());

const norm = (s: string) => s.replace(/\s+/g, '');

describe('BondBridgeVlanGenerator 页面', () => {
  test('渲染默认配置与默认 nmcli 结果', () => {
    const { container } = render(<BondBridgeVlanGenerator />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('网卡Bond/Bridge/VLAN配置生成器');
    expect(text).toContain('场景预设');
    expect(text).toContain('物理网卡');
    expect(text).toContain('Bond网卡绑定');
    expect(text).toContain('Bridge网桥');
    expect(text).toContain('VLAN虚拟局域网');
    expect(text).toContain('配置校验通过');
    expect(text).toContain('生成结果');
    expect(text).toContain('nmcli命令');
    expect(text).toContain('802.3ad（LACP动态聚合）');
    const pres = Array.from(container.querySelectorAll('pre'));
    expect(pres.some((p) => p.textContent?.includes('nmcli connection add type bond con-name "bond0"'))).toBe(true);
    expect(pres.some((p) => p.textContent?.includes('mode=802.3ad,miimon=100,lacp_rate=fast,xmit_hash_policy=layer3+4'))).toBe(true);
    expect(pres.some((p) => p.textContent?.includes('ipv4.addresses 192.168.10.10/24 ipv4.gateway 192.168.10.1'))).toBe(true);
    expect(pres.some((p) => p.textContent?.includes('bond-slave-eth1'))).toBe(true);
  });

  test('点击预设切换结果并支持复制与标签页', () => {
    const { container, getByText, getByRole } = render(<BondBridgeVlanGenerator />);
    fireEvent.click(getByText('主备 Bond 模式'));
    let text = norm(container.textContent ?? '');
    expect(text).toContain('mode=active-backup,miimon=100');
    expect(text).toContain('ipv4.methodauto');
    expect(text).toContain('active-backup主备模式交换机无需聚合配置');

    fireEvent.click(getByText('Bond + 多 VLAN'));
    text = norm(container.textContent ?? '');
    expect(text).toContain('共2个');
    expect(text).toContain('bond0.100');
    expect(text).toContain('192.168.100.10/24');

    fireEvent.click(getByText('netplan'));
    const pres = Array.from(container.querySelectorAll('pre'));
    expect(pres.some((p) => p.textContent?.includes('renderer: networkd') && p.textContent?.includes('link: bond0'))).toBe(true);

    const copyBtn = getByRole('button', { name: /复\s*制/ });
    fireEvent.click(copyBtn);
    expect(norm(document.body.textContent ?? '')).toContain('已复制');
  });

  test('修改输入后结果变化', () => {
    const { container, getByDisplayValue } = render(<BondBridgeVlanGenerator />);
    fireEvent.change(getByDisplayValue('eth0, eth1'), { target: { value: 'ens33, ens34' } });
    const text = norm(container.textContent ?? '');
    expect(text).toContain('ens33');
    expect(text).toContain('ens34');
    expect(text).toContain('Bond从网卡必须在物理网卡列表中');
    expect(text).not.toContain('生成结果');
  });

  test('非法输入显示错误且不渲染生成结果', () => {
    const { container, getByDisplayValue, queryByText } = render(<BondBridgeVlanGenerator />);
    fireEvent.change(getByDisplayValue('bond0'), { target: { value: '' } });
    const text = norm(container.textContent ?? '');
    expect(text).toContain('参数有误');
    expect(text).toContain('Bond接口名不能为空');
    expect(queryByText('生成结果')).toBeNull();
    expect(queryByText('配置提示与风险')).toBeNull();
  });
});
