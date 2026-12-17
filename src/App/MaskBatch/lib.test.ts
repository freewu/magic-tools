import { convertMaskToken, convertMaskBatch, MASK_BATCH_SAMPLE } from './lib';

describe('MaskBatch', () => {
  test('转换前缀 / 掩码 / 通配符', () => {
    expect(convertMaskToken('/24')).toMatchObject({ valid: true, prefix: 24, subnetMask: '255.255.255.0', wildcard: '0.0.0.255' });
    expect(convertMaskToken('255.255.255.192')).toMatchObject({ valid: true, prefix: 26, wildcard: '0.0.0.63' });
    expect(convertMaskToken('0.0.255.255')).toMatchObject({ valid: true, prefix: 16, subnetMask: '255.255.0.0' });
    expect(convertMaskToken('255.0.255.0').valid).toBe(false);
    expect(convertMaskToken('').valid).toBe(false);
    expect(convertMaskToken('33').valid).toBe(false);
    expect(convertMaskToken('abc').valid).toBe(false);
  });

  test('批量转换统计', () => {
    const r = convertMaskBatch(MASK_BATCH_SAMPLE);
    expect(r.rows).toHaveLength(6);
    expect(r.valid).toBe(5);
    expect(r.invalid).toBe(1);
  });
});
