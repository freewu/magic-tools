import {
  onesComplementChecksum, verifyPacketChecksum, buildIpv4Header, buildTcpHeader, buildUdpHeader,
  toHex, textToBytes, PACKET_SAMPLE,
} from './lib';

function hexBytes(hex: string): number[] {
  return hex.split(/\s+/).map((h) => parseInt(h, 16));
}

describe('PacketHeader', () => {
  test('经典 IPv4 首部校验和', () => {
    // RFC 1071 经典示例首部 (校验和字段 b861 置零后重新计算)
    const bytes = hexBytes('45 00 00 73 00 00 40 00 40 11 00 00 C0 A8 00 01 C0 A8 00 C7');
    expect(onesComplementChecksum(bytes)).toBe(0xb861);
    const built = buildIpv4Header({ src: '192.168.0.1', dst: '192.168.0.199', protocol: 17, payloadLength: 0x73 - 20, ttl: 64, id: 0 });
    expect(built.checksumHex).toBe('0xB861');
    expect(built.totalLength).toBe(0x73);
    expect(built.bytes).toHaveLength(20);
    expect(built.fields.find((f) => f.name === '首部校验和')?.value).toBe('0xB861');
    expect(verifyPacketChecksum(hexBytes('45 00 00 73 00 00 40 00 40 11 B8 61 C0 A8 00 01 C0 A8 00 C7'))).toBe(true);
  });

  test('TCP 首部字段与校验和', () => {
    const payload = textToBytes('hello');
    const r = buildTcpHeader({ srcIp: '192.168.1.10', dstIp: '93.184.216.34', srcPort: 50000, dstPort: 80, payload });
    expect(r.error).toBeUndefined();
    expect(r.bytes).toHaveLength(20);
    expect(r.totalLength).toBe(25);
    expect(r.fields.map((f) => f.name)).toEqual([ '源端口', '目的端口', '序号', '确认号', '数据偏移', '保留', '标志位', '窗口', '校验和', '紧急指针' ]);
    expect(r.bytes[0]).toBe(0xc3);
    expect(r.bytes[1]).toBe(0x50);
    expect(r.bytes[2]).toBe(0x00);
    expect(r.bytes[3]).toBe(0x50);
    expect(r.hex.startsWith('C3 50 00 50')).toBe(true);
    const changed = buildTcpHeader({ srcIp: '192.168.1.10', dstIp: '93.184.216.34', srcPort: 50001, dstPort: 80, payload });
    expect(changed.checksum).not.toBe(r.checksum);
    expect(buildTcpHeader({ srcIp: '192.168.1.10', dstIp: '93.184.216.34', srcPort: 50000, dstPort: 80, flags: [ 'SYN' ] }).checksum)
      .not.toBe(buildTcpHeader({ srcIp: '192.168.1.10', dstIp: '93.184.216.34', srcPort: 50000, dstPort: 80, flags: [ 'ACK' ] }).checksum);
  });

  test('UDP 首部与校验和', () => {
    const payload = textToBytes('ping');
    const r = buildUdpHeader({ srcIp: '10.0.0.1', dstIp: '10.0.0.2', srcPort: 12345, dstPort: 53, payload });
    expect(r.bytes).toHaveLength(8);
    expect(r.totalLength).toBe(12);
    expect(r.bytes[4]).toBe(0);
    expect(r.bytes[5]).toBe(12);
    expect(r.checksum).not.toBe(0);
    expect(r.fields.map((f) => f.name)).toEqual([ '源端口', '目的端口', '长度', '校验和' ]);
    const empty = buildUdpHeader({ srcIp: '10.0.0.1', dstIp: '10.0.0.2', srcPort: 1, dstPort: 2 });
    expect(empty.totalLength).toBe(8);
    expect(empty.checksum).not.toBe(0);
  });

  test('非法输入与辅助函数', () => {
    expect(buildIpv4Header({ src: 'bad', dst: '1.1.1.1', protocol: 6, payloadLength: 0 }).error).toBe('invalidIp');
    expect(buildIpv4Header({ src: '1.1.1.1', dst: '2.2.2.2', protocol: 6, payloadLength: 70000 }).error).toBe('tooLong');
    expect(buildTcpHeader({ srcIp: '1.1.1.1', dstIp: '2.2.2.2', srcPort: 70000, dstPort: 80 }).error).toBe('invalidPort');
    expect(buildUdpHeader({ srcIp: '1.1.1.1', dstIp: '2.2.2.2', srcPort: 1, dstPort: -1 }).error).toBe('invalidPort');
    expect(toHex([ 0, 15, 255 ])).toBe('00 0F FF');
    expect(textToBytes('A')).toEqual([ 65 ]);
    expect(PACKET_SAMPLE.payload).toBe('hello');
  });
});
