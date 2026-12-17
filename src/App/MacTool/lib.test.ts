import { normalizeMac, analyzeMac, analyzeMacBatch, MAC_SAMPLE } from './lib';

describe('MacTool', () => {
  test('规范化与四种格式', () => {
    expect(normalizeMac('00:1A:2B:3C:4D:5E')).toBe('001a2b3c4d5e');
    expect(normalizeMac('001a.2b3c.4d5e')).toBe('001a2b3c4d5e');
    expect(normalizeMac('001a2b3c4d5e')).toBe('001a2b3c4d5e');
    const r = analyzeMac('00:1A:2B:3C:4D:5E');
    expect(r.valid).toBe(true);
    expect(r.colon).toBe('00:1a:2b:3c:4d:5e');
    expect(r.hyphen).toBe('00-1a-2b-3c-4d-5e');
    expect(r.cisco).toBe('001a.2b3c.4d5e');
    expect(r.plain).toBe('001a2b3c4d5e');
    expect(r.oui).toBe('001A2B');
    expect(r.isMulticast).toBe(false);
    expect(r.isLocal).toBe(false);
  });

  test('识别组播 / 本地管理 / 广播 / 全零', () => {
    expect(analyzeMac('01:00:5e:00:00:01').isMulticast).toBe(true);
    expect(analyzeMac('02:00:00:00:00:01').isLocal).toBe(true);
    expect(analyzeMac('ff:ff:ff:ff:ff:ff').isBroadcast).toBe(true);
    expect(analyzeMac('00:00:00:00:00:00').isZero).toBe(true);
  });

  test('非法输入与批量解析', () => {
    expect(normalizeMac('zz:11:22:33:44:55')).toBeNull();
    expect(normalizeMac('00:11:22')).toBeNull();
    expect(analyzeMac('bad').valid).toBe(false);
    const rows = analyzeMacBatch(MAC_SAMPLE);
    expect(rows).toHaveLength(6);
    expect(rows.filter((r) => r.valid)).toHaveLength(5);
  });
});
