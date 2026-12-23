import {
  blobToSource,
  detectContainer,
  describeColor,
  formatBitrate,
  formatBytes,
  formatDuration,
  formatFps,
  parseMediaFile,
  parseMoov,
} from './lib';
import type { MediaSource } from './lib';

// ---------------------------------------------------------------------------
// 造测试用容器: MP4 (ISO BMFF) 与 MKV (EBML) 最小索引
// ---------------------------------------------------------------------------

const b16 = (n: number): number[] => [ (n >> 8) & 0xff, n & 0xff ];
const b32 = (n: number): number[] => [ (n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff ];
const ascii = (s: string): number[] => Array.from(new TextEncoder().encode(s));
const zeros = (n: number): number[] => new Array(n).fill(0);
const f64 = (n: number): number[] => {
  const buf = new ArrayBuffer(8);
  new DataView(buf).setFloat64(0, n, false);
  return Array.from(new Uint8Array(buf));
};
const uintBytes = (n: number): number[] => {
  const out: number[] = [];
  let v = n;
  while (v > 0) {
    out.unshift(v & 0xff);
    v = Math.floor(v / 256);
  }
  return out.length > 0 ? out : [ 0 ];
};

const mkBox = (type: string, body: number[]): number[] => [ ...b32(8 + body.length), ...ascii(type), ...body ];
const fullBox = (body: number[]): number[] => [ 0, 0, 0, 0, ...body ];

/** 在 content 的指定偏移处写入 16.16 定点数 / 32 位整数 */
const setU32 = (arr: number[], off: number, v: number): void => {
  const b = b32(v);
  for (let i = 0; i < 4; i++) arr[off + i] = b[i];
};
const setU16 = (arr: number[], off: number, v: number): void => {
  arr[off] = (v >> 8) & 0xff;
  arr[off + 1] = v & 0xff;
};

/** 造一个通用的 track box 骨架 */
const buildTrak = (opts: {
  handler: 'vide' | 'soun';
  width?: number;
  height?: number;
  mdTimescale: number;
  mdDuration: number;
  languageBits: number;
  stsdEntry: number[];
  sttsEntries: Array<[number, number]>;
  stszFixed?: number;
  stszCount?: number;
}): number[] => {
  const tkhd = fullBox([
    ...zeros(20), // creation / modification / trackId / reserved / duration
    ...zeros(16), // reserved / layer / alt group / volume / reserved
    ...zeros(36), // matrix
    ...b32((opts.width ?? 0) * 65536),
    ...b32((opts.height ?? 0) * 65536),
  ]);
  // tkhd body 需 84 字节: 上面只给了 4+20+16+36+4+4 = 84? 4(fullbox)+20+16+36+8 = 84 ✓

  const mdhd = mkBox('mdhd', fullBox([
    ...zeros(8), // creation / modification
    ...b32(opts.mdTimescale),
    ...b32(opts.mdDuration),
    ...b16(opts.languageBits),
    ...b16(0x55c4), // pre_defined
  ]));
  const hdlr = mkBox('hdlr', fullBox([ ...zeros(4), ...ascii(opts.handler), ...zeros(12), 0 ]));
  const sttsBody = [ ...b32(opts.sttsEntries.length) ];
  for (const [ count, delta ] of opts.sttsEntries) sttsBody.push(...b32(count), ...b32(delta));
  const stts = mkBox('stts', fullBox(sttsBody));
  const stszParts: number[] = [];
  if (opts.stszFixed !== undefined && opts.stszCount !== undefined) {
    stszParts.push(...fullBox([ ...b32(opts.stszFixed), ...b32(opts.stszCount) ]));
  }
  const stblChildren: number[] = [
    ...mkBox('stsd', fullBox([ ...b32(1), ...opts.stsdEntry ])),
    ...stts,
  ];
  if (stszParts.length > 0) stblChildren.push(...mkBox('stsz', stszParts));
  const stbl = mkBox('stbl', stblChildren);
  const minf = mkBox('minf', stbl);
  const mdia = mkBox('mdia', [ ...mdhd, ...hdlr, ...minf ]);
  return mkBox('trak', [ ...mkBox('tkhd', tkhd), ...mdia ]);
};

/** 造视频样本表入口 (avc1 / hev1 ...), 带 colr 与 btrt */
const buildVideoEntry = (format: string, width: number, height: number, prim: number, transfer: number, matrix: number): number[] => {
  const entryBody: number[] = [
    ...zeros(24), // reserved(6) + data_ref(2) + predefined(2) + reserved(2) + predefined(12)
    ...b16(width),
    ...b16(height),
    ...zeros(4), ...zeros(4), ...zeros(4),
    ...b16(1), // frame_count
    ...zeros(32), // compressorname
    ...b16(24), // depth
    ...b16(0xffff),
  ];
  const colr = mkBox('colr', [ ...ascii('nclx'), ...b16(prim), ...b16(transfer), ...b16(matrix), 0x80 ]);
  const btrt = mkBox('btrt', [ ...b32(0), ...b32(0), ...b32(8_000_000) ]);
  return mkBox(format, [ ...entryBody, ...colr, ...btrt ]);
};

/** 造音频样本表入口 (mp4a), 带 btrt */
const buildAudioEntry = (channels: number, sampleRate: number, avgBitrate: number): number[] => {
  const entryBody: number[] = [
    ...zeros(6), // reserved
    ...b16(1), // data_reference_index
    ...b16(0), // version
    ...b16(0), // revision
    ...b32(0), // vendor
    ...b16(channels),
    ...b16(16),
    ...b16(0),
    ...b16(0),
    ...b32(sampleRate * 65536),
  ];
  const btrt = mkBox('btrt', [ ...b32(0), ...b32(0), ...b32(avgBitrate) ]);
  return mkBox('mp4a', [ ...entryBody, ...btrt ]);
};

/** 造完整 MP4 文件字节 (ftyp + mdat + moov, moov 放在末尾以覆盖跨 box 查找) */
const buildMp4 = (brand = 'isom'): Uint8Array => {
  const ftyp = mkBox('ftyp', [ ...ascii(brand), ...b32(512), ...ascii(brand), ...ascii('mp42') ]);
  const mdat = mkBox('mdat', zeros(64));

  const mvhdBody = zeros(92);
  setU32(mvhdBody, 8, 1000); // timescale
  setU32(mvhdBody, 12, 120000); // duration (120s)
  const mvhd = mkBox('mvhd', fullBox([ ...mvhdBody ]));

  const videoTrak = buildTrak({
    handler: 'vide',
    width: 1920,
    height: 1080,
    mdTimescale: 24000,
    mdDuration: 120 * 24000,
    languageBits: (5 << 10) | (14 << 5) | 7, // eng
    stsdEntry: buildVideoEntry('hvc1', 1920, 1080, 9, 16, 9),
    sttsEntries: [ [ 2880, 1000 ] ], // 24 fps
    stszFixed: 41667, // ≈ 8 Mbps @ 120s
    stszCount: 2880,
  });
  const audioTrak = buildTrak({
    handler: 'soun',
    mdTimescale: 48000,
    mdDuration: 120 * 48000,
    languageBits: (10 << 10) | (14 << 5) | 4, // jpn
    stsdEntry: buildAudioEntry(2, 48000, 192000),
    sttsEntries: [ [ 5625, 1024 ] ],
  });

  const moov = mkBox('moov', [ ...mvhd, ...videoTrak, ...audioTrak ]);
  return Uint8Array.from([ ...ftyp, ...mdat, ...moov ]);
};

const ebmlSize = (n: number): number[] => {
  if (n < 0x7f) return [ 0x80 | n ];
  if (n < 0x3fff) return [ 0x40 | (n >> 8), n & 0xff ];
  if (n < 0x1fffff) return [ 0x20 | (n >> 16), (n >> 8) & 0xff, n & 0xff ];
  return [ 0x10 | (n >> 24), (n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff ];
};
const ebmlId = (id: number): number[] => {
  const b = [ (id >>> 24) & 0xff, (id >>> 16) & 0xff, (id >>> 8) & 0xff, id & 0xff ];
  let i = 0;
  while (i < 3 && b[i] === 0) i++;
  return b.slice(i);
};
const el = (id: number, body: number[]): number[] => [ ...ebmlId(id), ...ebmlSize(body.length), ...body ];

/** 造完整 MKV / WebM 文件字节 */
const buildMkv = (docType = 'matroska'): Uint8Array => {
  const ebmlHeader = el(0x1a45dfa3, el(0x4282, ascii(docType)));
  const info = el(0x1549a966, [
    ...el(0x2ad7b1, [ 0x0f, 0x42, 0x40 ]), // TimecodeScale = 1000000 (1ms)
    ...el(0x4489, f64(120000)), // Duration 120000 ms = 120s
  ]);
  const videoEntry = el(0xae, [
    ...el(0x83, [ 1 ]),
    ...el(0x86, ascii('V_MPEGH/ISO/HEVC')),
    ...el(0x22b59c, ascii('jpn')),
    ...el(0x23e383, uintBytes(41666667)), // ≈ 24 fps
    ...el(0xe0, [
      ...el(0xb0, uintBytes(1920)),
      ...el(0xba, uintBytes(1080)),
      ...el(0x55b0, [
        ...el(0x55b2, [ 9 ]),
        ...el(0x55b3, [ 16 ]),
        ...el(0x55b1, [ 9 ]),
      ]),
    ]),
  ]);
  const audioEntry = el(0xae, [
    ...el(0x83, [ 2 ]),
    ...el(0x86, ascii('A_AAC')),
    ...el(0xe1, [
      ...el(0xb5, f64(48000)),
      ...el(0x9f, [ 2 ]),
    ]),
  ]);
  const tracks = el(0x1654ae6b, [ ...videoEntry, ...audioEntry ]);
  const cluster = el(0x1f43b675, zeros(32));
  const segment = el(0x18538067, [ ...info, ...tracks, ...cluster ]);
  return Uint8Array.from([ ...ebmlHeader, ...segment ]);
};

const sourceOf = (bytes: Uint8Array): MediaSource => ({
  size: bytes.length,
  read: async (offset, length) => bytes.slice(offset, Math.min(bytes.length, offset + length)),
});

describe('MediaInfo lib', () => {
  test('detectContainer 识别 MKV / MP4 魔数', () => {
    expect(detectContainer(Uint8Array.from([ 0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0 ]))).toBe('mkv');
    expect(detectContainer(Uint8Array.from([ 0, 0, 0, 0x20, ...ascii('ftyp') ]))).toBe('mp4');
    expect(detectContainer(Uint8Array.from(ascii('RIFFxxxx')))).toBeNull();
  });

  test('MP4: 解析容器概览与视频 / 音频轨道 (moov 在文件末尾也能找到)', async () => {
    const bytes = buildMp4();
    const info = await parseMediaFile(sourceOf(bytes));
    expect(info.container).toBe('MP4');
    expect(info.fileSize).toBe(bytes.length);
    expect(info.durationSec).toBeCloseTo(120, 6);
    expect(info.totalBitrateMbps).toBeCloseTo(bytes.length * 8 / 120 / 1e6, 6);
    expect(info.tracks.length).toBe(2);

    const [ v, a ] = info.tracks;
    expect(v.kind).toBe('video');
    expect(v.codec).toBe('H.265/HEVC');
    expect(v.codecId).toBe('hvc1');
    expect(v.params).toEqual([ '1920×1080', '24 fps', 'BT.2020 / PQ (ST 2084) / BT.2020 NCL' ]);
    expect(v.hdr).toBe(true);
    expect(v.language).toBe('eng');
    expect(v.bitrateMbps).toBeCloseTo(8.000064, 4);

    expect(a.kind).toBe('audio');
    expect(a.codec).toBe('AAC');
    expect(a.params).toEqual([ '48000 Hz', '2 声道' ]);
    expect(a.bitrateMbps).toBeCloseTo(0.192, 6);
  });

  test('MOV (qt 品牌) 识别为 MOV 容器', async () => {
    const info = await parseMediaFile(sourceOf(buildMp4('qt  ')));
    expect(info.container).toBe('MOV');
  });

  test('MKV: 解析 Info / Tracks (编码 / 分辨率 / 帧率 / 色彩 / 采样率)', async () => {
    const bytes = buildMkv('matroska');
    const info = await parseMediaFile(sourceOf(bytes));
    expect(info.container).toBe('MKV');
    expect(info.durationSec).toBeCloseTo(120, 6);
    expect(info.totalBitrateMbps).toBeCloseTo(bytes.length * 8 / 120 / 1e6, 6);
    expect(info.tracks.length).toBe(2);

    const [ v, a ] = info.tracks;
    expect(v.kind).toBe('video');
    expect(v.codec).toBe('H.265/HEVC');
    expect(v.params[0]).toBe('1920×1080');
    expect(v.params[1]).toBe('24 fps');
    expect(v.params[2]).toBe('BT.2020 / PQ (ST 2084) / BT.2020 NCL');
    expect(v.hdr).toBe(true);
    expect(v.language).toBe('jpn');
    // MKV 不给单轨码率
    expect(v.bitrateMbps).toBeUndefined();

    expect(a.kind).toBe('audio');
    expect(a.codec).toBe('AAC');
    expect(a.params).toEqual([ '48000 Hz', '2 声道' ]);
  });

  test('WebM: DocType webm 识别为 WebM 容器', async () => {
    const info = await parseMediaFile(sourceOf(buildMkv('webm')));
    expect(info.container).toBe('WebM');
  });

  test('不支持的格式报错', async () => {
    await expect(parseMediaFile(sourceOf(Uint8Array.from(ascii('RIFF....WAVE'))))).rejects.toThrow('不支持的容器格式');
    await expect(parseMediaFile(sourceOf(Uint8Array.from([ 1, 2, 3 ])))).rejects.toThrow();
  });

  test('MP4 缺少 moov 或 box 越界时报错', async () => {
    const ftyp = mkBox('ftyp', [ ...ascii('isom'), ...b32(0) ]);
    const mdat = mkBox('mdat', zeros(16));
    await expect(parseMediaFile(sourceOf(Uint8Array.from([ ...ftyp, ...mdat ]))))
      .rejects.toThrow('未找到 moov');

    // 声明了超大 mdat 导致越界
    const broken = [ ...ftyp, ...b32(99999), ...ascii('mdat'), ...zeros(8) ];
    await expect(parseMediaFile(sourceOf(Uint8Array.from(broken)))).rejects.toThrow('索引损坏');
  });

  test('MKV 没有 Tracks 时报错', async () => {
    const ebmlHeader = el(0x1a45dfa3, el(0x4282, ascii('matroska')));
    const info = el(0x1549a966, el(0x2ad7b1, [ 0x0f, 0x42, 0x40 ]));
    const cluster = el(0x1f43b675, zeros(8));
    const bytes = Uint8Array.from([ ...ebmlHeader, ...el(0x18538067, [ ...info, ...cluster ]) ]);
    await expect(parseMediaFile(sourceOf(bytes))).rejects.toThrow('未找到 Tracks');
  });

  test('parseMoov 直接解析 moov 内容', () => {
    const full = buildMp4();
    // moov 在文件末尾: 定位 moov box
    const dv = new DataView(full.buffer, full.byteOffset, full.byteLength);
    let off = 0;
    let moovBody: Uint8Array | null = null;
    while (off + 8 <= full.length) {
      const size = dv.getUint32(off);
      const type = String.fromCharCode(full[off + 4], full[off + 5], full[off + 6], full[off + 7]);
      if (type === 'moov') moovBody = full.slice(off + 8, off + size);
      off += size;
    }
    expect(moovBody).not.toBeNull();
    const info = parseMoov(moovBody as Uint8Array, 'MP4', full.length);
    expect(info.tracks.length).toBe(2);
    expect(info.durationSec).toBeCloseTo(120, 6);
  });

  test('describeColor 标记 PQ / HLG 为 HDR', () => {
    expect(describeColor(9, 16, 9)).toEqual({ color: 'BT.2020 / PQ (ST 2084) / BT.2020 NCL', hdr: true });
    expect(describeColor(9, 18, 9).hdr).toBe(true);
    expect(describeColor(1, 1, 1)).toEqual({ color: 'BT.709 / BT.709 / BT.709', hdr: false });
    expect(describeColor(0, 0, 0)).toEqual({ color: '', hdr: false });
  });

  test('格式化辅助函数', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(14_076_000_000)).toBe('14.08 GB');
    expect(formatBytes(2_000_000_000_000)).toBe('2 TB');
    expect(formatDuration(0)).toBe('—');
    expect(formatDuration(75)).toBe('01:15');
    expect(formatDuration(3725)).toBe('1:02:05');
    expect(formatDuration(75.5)).toBe('01:15.500');
    expect(formatBitrate(0)).toBe('—');
    expect(formatBitrate(8.000064)).toBe('8 Mbps');
    expect(formatBitrate(15.64)).toBe('15.64 Mbps');
    expect(formatFps(23.976)).toBe('23.976 fps');
    expect(formatFps(0)).toBe('');
  });

  test('blobToSource 分片读取 Blob', async () => {
    const bytes = buildMkv('matroska');
    const src = blobToSource(new Blob([ bytes as unknown as BlobPart ]));
    expect(src.size).toBe(bytes.length);
    const head = await src.read(0, 8);
    expect(Array.from(head)).toEqual(Array.from(bytes.slice(0, 8)));
    const tail = await src.read(bytes.length - 4, 100);
    expect(Array.from(tail)).toEqual(Array.from(bytes.slice(bytes.length - 4)));
    expect((await src.read(bytes.length, 10)).length).toBe(0);
  });
});
