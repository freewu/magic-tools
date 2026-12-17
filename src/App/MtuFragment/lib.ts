// MTU 分片可视化: 设 MTU 与报文大小, 演示 IPv4 分片与 DF 置位
export interface FragmentRow {
  index: number;
  offsetBytes: number;
  offsetUnits: number;
  payloadSize: number;
  totalLength: number;
  mf: boolean;
  df: boolean;
  rangeStart: number;
  rangeEnd: number;
}

export type MtuError = 'invalidPacket' | 'invalidMtu' | 'tooLarge';

export interface MtuFragmentResult {
  mtu: number;
  packetSize: number;
  headerSize: number;
  payloadSize: number;
  maxPayloadPerFragment: number;
  df: boolean;
  fragmented: boolean;
  dropped: boolean;
  icmpMessage: string | null;
  fragments: FragmentRow[];
  error?: MtuError;
}

export const IPV4_HEADER_SIZE = 20;
export const IPV4_MAX_PACKET = 65535;

/** 计算 IPv4 分片结果 */
export function fragmentPacket(packetSize: number, mtu: number, df: boolean, headerSize = IPV4_HEADER_SIZE): MtuFragmentResult {
  const base: MtuFragmentResult = {
    mtu,
    packetSize,
    headerSize,
    payloadSize: 0,
    maxPayloadPerFragment: 0,
    df,
    fragmented: false,
    dropped: false,
    icmpMessage: null,
    fragments: [],
  };
  if (!Number.isInteger(packetSize) || packetSize <= headerSize || packetSize > IPV4_MAX_PACKET) {
    return { ...base, error: 'invalidPacket' };
  }
  if (!Number.isInteger(mtu) || mtu <= headerSize || mtu > IPV4_MAX_PACKET) {
    return { ...base, error: 'invalidMtu' };
  }
  const payloadSize = packetSize - headerSize;
  if (packetSize <= mtu) {
    return {
      ...base,
      payloadSize,
      maxPayloadPerFragment: payloadSize,
      fragments: [{
        index: 0,
        offsetBytes: 0,
        offsetUnits: 0,
        payloadSize,
        totalLength: packetSize,
        mf: false,
        df,
        rangeStart: 0,
        rangeEnd: payloadSize - 1,
      }],
    };
  }
  if (df) {
    return {
      ...base,
      payloadSize,
      dropped: true,
      icmpMessage: 'ICMP Type 3 Code 4: Fragmentation Needed and DF Set',
    };
  }
  const maxPayload = Math.floor((mtu - headerSize) / 8) * 8;
  const fragments: FragmentRow[] = [];
  let offset = 0;
  let index = 0;
  while (offset < payloadSize) {
    const remaining = payloadSize - offset;
    const chunk = Math.min(remaining, maxPayload);
    const isLast = offset + chunk >= payloadSize;
    fragments.push({
      index,
      offsetBytes: offset,
      offsetUnits: offset / 8,
      payloadSize: chunk,
      totalLength: headerSize + chunk,
      mf: !isLast,
      df,
      rangeStart: offset,
      rangeEnd: offset + chunk - 1,
    });
    offset += chunk;
    index += 1;
  }
  return {
    ...base,
    payloadSize,
    maxPayloadPerFragment: maxPayload,
    fragmented: fragments.length > 1,
    fragments,
  };
}

export const MTU_PRESETS = [ 1500, 1492, 1400, 1280, 576, 68 ];
