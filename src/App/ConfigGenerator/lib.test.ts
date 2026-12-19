import {
  CONFIG_TYPE_LIST, DEVICE_LIST, generateConfig, isSwitch, sanitizeHostname, vendorOf,
} from './lib';
import type { ConfigType, DeviceKey } from './lib';

describe('ConfigGenerator', () => {
  test('厂商与设备类型识别', () => {
    expect(vendorOf('cisco-router')).toBe('cisco');
    expect(vendorOf('huawei-switch')).toBe('huawei');
    expect(vendorOf('h3c-switch')).toBe('h3c');
    expect(isSwitch('cisco-switch')).toBe(true);
    expect(isSwitch('huawei-router')).toBe(false);
  });

  test('主机名清洗与默认值', () => {
    expect(sanitizeHostname(' in-put#1 ')).toBe('in-put1');
    expect(sanitizeHostname('   ', 'cisco-switch')).toBe('SW1');
    expect(sanitizeHostname('', 'cisco-router')).toBe('R1');
  });

  test('所有设备 × 配置类型组合都能生成有效配置', () => {
    const devices = DEVICE_LIST.map((d) => d.key);
    const types = CONFIG_TYPE_LIST.map((c) => c.key);
    expect(devices).toHaveLength(5);
    expect(types).toHaveLength(6);
    for (const d of devices as DeviceKey[]) {
      for (const tp of types as ConfigType[]) {
        const out = generateConfig(d, tp, 'SW-Core');
        expect(out).toContain('SW-Core');
        expect(out.length).toBeGreaterThan(40);
        if (vendorOf(d) === 'cisco') expect(out.startsWith('hostname SW-Core')).toBe(true);
        else expect(out.startsWith('sysname SW-Core')).toBe(true);
      }
    }
  });

  test('典型片段: 华为交换机基础/VLAN 与 Cisco NAT', () => {
    const hw = generateConfig('huawei-switch', 'basic', 'SW1');
    expect(hw).toContain('port link-type trunk');
    expect(hw).toContain('interface Vlanif99');
    const hwVlan = generateConfig('huawei-switch', 'vlan', 'SW1');
    expect(hwVlan).toContain('vlan batch 10 20 99');
    const nat = generateConfig('cisco-router', 'nat', 'R1');
    expect(nat).toContain('ip nat inside source list NAT-INSIDE');
    expect(nat).toContain('ip nat outside');
  });
});
