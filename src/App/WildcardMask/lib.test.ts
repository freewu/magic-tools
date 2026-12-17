import { convertMaskInput, isContiguousMask, MASK_PRESETS } from './lib';

describe('WildcardMask', () => {
  test('前缀 -> 掩码 / 通配符', () => {
    const r = convertMaskInput('/24');
    expect(r).toMatchObject({ kind: 'prefix', prefix: 24, subnetMask: '255.255.255.0', wildcard: '0.0.0.255' });
  });

  test('子网掩码识别', () => {
    const r = convertMaskInput('255.255.255.0');
    expect(r).toMatchObject({ kind: 'mask', prefix: 24 });
  });

  test('通配符识别', () => {
    const r = convertMaskInput('0.0.0.255');
    expect(r).toMatchObject({ kind: 'wildcard', prefix: 24, subnetMask: '255.255.255.0' });
  });

  test('非连续掩码非法', () => {
    expect(convertMaskInput('255.0.255.0')).toBeNull();
    expect(isContiguousMask('255.0.255.0')).toEqual({ valid: false, kind: null });
    expect(isContiguousMask('255.255.0.0')).toEqual({ valid: true, kind: 'mask' });
    expect(convertMaskInput('')).toBeNull();
    expect(convertMaskInput('999.0.0.1')).toBeNull();
    expect(MASK_PRESETS.length).toBeGreaterThan(0);
  });
});
