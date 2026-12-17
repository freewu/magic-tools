import { fragmentPacket, MTU_PRESETS, IPV4_HEADER_SIZE } from './lib';

describe('MtuFragment', () => {
  test('1500 字节报文在 MTU 576 下分片', () => {
    const r = fragmentPacket(1500, 576, false);
    expect(r.error).toBeUndefined();
    expect(r.fragmented).toBe(true);
    expect(r.dropped).toBe(false);
    expect(r.payloadSize).toBe(1480);
    expect(r.maxPayloadPerFragment).toBe(552);
    expect(r.fragments).toHaveLength(3);
    expect(r.fragments[0]).toMatchObject({ index: 0, offsetBytes: 0, offsetUnits: 0, payloadSize: 552, totalLength: 572, mf: true, rangeStart: 0, rangeEnd: 551 });
    expect(r.fragments[1]).toMatchObject({ index: 1, offsetBytes: 552, offsetUnits: 69, payloadSize: 552, mf: true });
    expect(r.fragments[2]).toMatchObject({ index: 2, offsetBytes: 1104, offsetUnits: 138, payloadSize: 376, totalLength: 396, mf: false, rangeEnd: 1479 });
  });

  test('DF 置位且超过 MTU 时丢弃', () => {
    const r = fragmentPacket(1500, 576, true);
    expect(r.dropped).toBe(true);
    expect(r.fragments).toHaveLength(0);
    expect(r.icmpMessage).toContain('Fragmentation Needed');
  });

  test('无需分片与错误校验', () => {
    const ok = fragmentPacket(400, 1500, true);
    expect(ok.fragmented).toBe(false);
    expect(ok.fragments).toHaveLength(1);
    expect(ok.fragments[0].payloadSize).toBe(380);
    expect(fragmentPacket(20, 1500, false).error).toBe('invalidPacket');
    expect(fragmentPacket(1500, 20, false).error).toBe('invalidMtu');
    expect(fragmentPacket(70000, 1500, false).error).toBe('invalidPacket');
    expect(IPV4_HEADER_SIZE).toBe(20);
    expect(MTU_PRESETS).toContain(1500);
  });
});
