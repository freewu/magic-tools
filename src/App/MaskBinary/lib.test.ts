import { buildMaskBinary, prefixForBit } from './lib';

describe('MaskBinary', () => {
  test('生成 32 位信息', () => {
    const r = buildMaskBinary('192.168.1.10/24');
    expect(r).not.toBeNull();
    expect(r!.bits).toHaveLength(32);
    expect(r!.network).toBe('192.168.1.0');
    expect(r!.broadcast).toBe('192.168.1.255');
    expect(r!.maskBinary).toBe('1'.repeat(24) + '0'.repeat(8));
    expect(r!.bits[0].isNetwork).toBe(true);
    expect(r!.bits[23].isNetwork).toBe(true);
    expect(r!.bits[24].isNetwork).toBe(false);
    expect(r!.bits[24].maskBit).toBe('0');
    expect(r!.bits[24].ipBit).toBe('0');
    expect(r!.bits[28].ipBit).toBe('1');
  });

  test('非法输入与前缀映射', () => {
    expect(buildMaskBinary('bad')).toBeNull();
    expect(buildMaskBinary('192.168.1.1/40')).toBeNull();
    expect(prefixForBit(0)).toBe(1);
    expect(prefixForBit(31)).toBe(32);
    expect(prefixForBit(-5)).toBe(0);
  });
});
