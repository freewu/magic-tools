// 媒体轨道信息 纯逻辑层
//
// 只读容器索引 (不解析任何媒体数据, 也不读画面):
//   MP4 / MOV (ISO BMFF): 遍历顶层 box 定位 moov, 读取 mvhd / trak (tkhd / mdhd / hdlr /
//     stsd / stts / stsz / colr / btrt), 由样本表算单轨码率与帧率。
//   MKV / WebM (EBML): 读取 EBML 头与 Segment 下的 Info / Tracks (TrackEntry / Video / Audio / Colour)。
// 读取通过 MediaSource 分片进行 (浏览器里对应 File.slice), 40 GB 的文件也只读索引附近的数据。

/** 轨道类型 */
export type TrackKind = 'video' | 'audio' | 'subtitle' | 'other';

/** 单条轨道信息 */
export interface TrackInfo {
  /** 轨道类型 */
  kind: TrackKind;
  /** 展示用编码名 (H.264/AVC 等) */
  codec: string;
  /** 容器内原始编码标识 (四字符码 / CodecID) */
  codecId: string;
  /** 参数 (分辨率 / 帧率 / 采样率 / 声道 / 色彩等) */
  params: string[];
  /** 单轨码率 (Mbps), 仅 MP4/MOV 的采样表可算 */
  bitrateMbps?: number;
  /** 语言代码 */
  language?: string;
  /** 是否声明了 HDR 色彩 (PQ / HLG) */
  hdr?: boolean;
}

/** 媒体文件索引解析结果 */
export interface MediaInfo {
  /** 容器: MP4 / MOV / MKV / WebM */
  container: string;
  /** 文件大小 (字节) */
  fileSize: number;
  /** 总时长 (秒) */
  durationSec: number;
  /** 总码率 (Mbps) */
  totalBitrateMbps: number;
  /** 轨道列表 */
  tracks: TrackInfo[];
}

/** 可随机读取的数据源 (浏览器里由 File 包装) */
export interface MediaSource {
  /** 总字节数 */
  size: number;
  /** 读取 [offset, offset + length) 区间, 超出文件末尾时返回较短数组 */
  read(offset: number, length: number): Promise<Uint8Array>;
}

/** 把浏览器 File / Blob 包装为 MediaSource (只按需 slice 读取) */
export function blobToSource(blob: Blob): MediaSource {
  return {
    size: blob.size,
    async read(offset: number, length: number): Promise<Uint8Array> {
      const end = Math.min(blob.size, offset + length);
      if (end <= offset) return new Uint8Array(0);
      const part = blob.slice(offset, end);
      if (typeof part.arrayBuffer === 'function') {
        return new Uint8Array(await part.arrayBuffer());
      }
      return new Promise((resolve, reject) => {
        const fr = new FileReader();
        fr.onload = () => resolve(new Uint8Array(fr.result as ArrayBuffer));
        fr.onerror = () => reject(fr.error ?? new Error('读取文件失败'));
        fr.readAsArrayBuffer(part);
      });
    },
  };
}

// ---------------------------------------------------------------------------
// 通用工具
// ---------------------------------------------------------------------------

const fourcc = (buf: Uint8Array, off: number): string =>
  String.fromCharCode(buf[off], buf[off + 1], buf[off + 2], buf[off + 3]);

const viewOf = (buf: Uint8Array): DataView => new DataView(buf.buffer, buf.byteOffset, buf.byteLength);

const decodeText = (bytes: Uint8Array): string => {
  const raw = new TextDecoder('utf-8').decode(bytes);
  return raw.replace(/\0+$/, '');
};

/** 去掉小数末尾多余的 0 */
const trimNum = (n: number, digits: number): string => String(Number(n.toFixed(digits)));

/** 字节数显示 (十进制) */
export const formatBytes = (n: number): string => {
  if (!Number.isFinite(n) || n <= 0) return '0 B';
  if (n >= 1e12) return `${trimNum(n / 1e12, 2)} TB`;
  if (n >= 1e9) return `${trimNum(n / 1e9, 2)} GB`;
  if (n >= 1e6) return `${trimNum(n / 1e6, 2)} MB`;
  if (n >= 1e3) return `${trimNum(n / 1e3, 1)} KB`;
  return `${Math.round(n)} B`;
};

/** 时长显示: H:MM:SS (不足 1 小时显示 MM:SS, 带毫秒可选) */
export const formatDuration = (sec: number): string => {
  if (!Number.isFinite(sec) || sec <= 0) return '—';
  const totalMs = Math.round(sec * 1000);
  const ms = totalMs % 1000;
  const totalSec = Math.floor(totalMs / 1000);
  const s = totalSec % 60;
  const m = Math.floor(totalSec / 60) % 60;
  const h = Math.floor(totalSec / 3600);
  const pad = (v: number) => String(v).padStart(2, '0');
  const base = h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
  return ms > 0 ? `${base}.${String(ms).padStart(3, '0')}` : base;
};

/** 码率显示 (Mbps) */
export const formatBitrate = (mbps: number): string => {
  if (!Number.isFinite(mbps) || mbps <= 0) return '—';
  return `${trimNum(mbps, 3)} Mbps`;
};

/** 帧率显示 */
export const formatFps = (fps: number): string => {
  if (!Number.isFinite(fps) || fps <= 0) return '';
  return `${trimNum(fps, 3)} fps`;
};

// ---------------------------------------------------------------------------
// 色彩标记 (HDR 判断)
// ---------------------------------------------------------------------------

const PRIMARIES: Record<number, string> = {
  1: 'BT.709', 4: 'BT.470M', 5: 'BT.601-625', 6: 'BT.601-525', 7: 'SMPTE 240M', 8: 'Film', 9: 'BT.2020',
};
const TRANSFER: Record<number, string> = {
  1: 'BT.709', 4: 'Gamma 2.2', 5: 'Gamma 2.8', 6: 'BT.601', 7: 'SMPTE 240M',
  8: 'Linear', 13: 'sRGB', 14: 'BT.2020 10-bit', 15: 'BT.2020 12-bit', 16: 'PQ (ST 2084)', 18: 'HLG',
};
const MATRIX: Record<number, string> = {
  0: 'Identity', 1: 'BT.709', 4: 'FCC', 5: 'BT.601', 6: 'BT.601', 7: 'SMPTE 240M',
  8: 'YCgCo', 9: 'BT.2020 NCL', 10: 'BT.2020 CL', 11: 'SMPTE 2085',
};

/** 由色彩三要素给出展示文本与 HDR 标记 */
export const describeColor = (
  primaries: number, transfer: number, matrix: number,
): { color: string; hdr: boolean } => {
  const parts: string[] = [];
  if (primaries > 0 && PRIMARIES[primaries]) parts.push(PRIMARIES[primaries]);
  if (transfer > 0 && TRANSFER[transfer]) parts.push(TRANSFER[transfer]);
  if (matrix > 0 && MATRIX[matrix]) parts.push(MATRIX[matrix]);
  const hdr = transfer === 16 || transfer === 18;
  return { color: parts.join(' / '), hdr };
};

// ---------------------------------------------------------------------------
// MP4 / MOV (ISO BMFF)
// ---------------------------------------------------------------------------

interface Box {
  type: string;
  contentStart: number;
  end: number;
}

/** 遍历 [start, end) 区间内的同级 box (损坏/越界时提前结束) */
function* boxes(buf: Uint8Array, start: number, end: number): Generator<Box> {
  const dv = viewOf(buf);
  let off = start;
  while (off + 8 <= end) {
    const size32 = dv.getUint32(off);
    const type = fourcc(buf, off + 4);
    let size = size32;
    let header = 8;
    if (size32 === 1) {
      if (off + 16 > end) break;
      size = Number(dv.getBigUint64(off + 8));
      header = 16;
    } else if (size32 === 0) {
      size = end - off;
    }
    if (size < header || off + size > end) break;
    yield { type, contentStart: off + header, end: off + size };
    off += size;
  }
}

/** 在指定区间里找第一个指定类型的 box */
const findBox = (buf: Uint8Array, start: number, end: number, type: string): Box | null => {
  for (const b of boxes(buf, start, end)) {
    if (b.type === type) return b;
  }
  return null;
};

const MP4_CODECS: Record<string, string> = {
  avc1: 'H.264/AVC', avc3: 'H.264/AVC',
  hvc1: 'H.265/HEVC', hev1: 'H.265/HEVC',
  av01: 'AV1', vp09: 'VP9', vp08: 'VP8', mp4v: 'MPEG-4 Visual', mjp2: 'Motion JPEG 2000',
  mp4a: 'AAC', 'ac-3': 'AC-3', 'ec-3': 'E-AC-3', Opus: 'Opus', opus: 'Opus',
  alac: 'ALAC', fLaC: 'FLAC', dtsc: 'DTS', dtsh: 'DTS-HD', dtsl: 'DTS-HD MA',
  sowt: 'PCM', twos: 'PCM', lpcm: 'PCM', in24: 'PCM', in32: 'PCM', ulaw: 'PCM', alaw: 'PCM',
  tx3g: '字幕 (tx3g)', wvtt: 'WebVTT', stpp: 'TTML', subp: 'VobSub',
};

const mp4CodecName = (id: string): string => MP4_CODECS[id] ?? id;

const mdhdLanguage = (langBits: number): string | undefined => {
  if (langBits === 0) return undefined;
  const chars = [ (langBits >> 10) & 0x1f, (langBits >> 5) & 0x1f, langBits & 0x1f ]
    .map((c) => String.fromCharCode(c + 0x60)).join('');
  return chars === 'und' ? undefined : chars;
};

/** 解析一条 trak */
function parseTrak(buf: Uint8Array, trak: Box): TrackInfo | null {
  const dv = viewOf(buf);
  let tkWidth = 0;
  let tkHeight = 0;
  let handler = '';
  let mdTimescale = 0;
  let mdDuration = 0;
  let language: string | undefined;
  let codecId = '';
  let width = 0;
  let height = 0;
  let channels = 0;
  let sampleRate = 0;
  let totalSamples = 0;
  let totalDelta = 0;
  let totalBytes = 0;
  let avgBitrateBps = 0;
  let primaries = 0;
  let transfer = 0;
  let matrix = 0;

  for (const b of boxes(buf, trak.contentStart, trak.end)) {
    if (b.type === 'tkhd') {
      const v = buf[b.contentStart];
      const off = b.contentStart + (v === 1 ? 84 : 76);
      if (off + 8 <= b.end) {
        tkWidth = dv.getUint32(off) / 65536;
        tkHeight = dv.getUint32(off + 4) / 65536;
      }
    } else if (b.type === 'mdia') {
      for (const m of boxes(buf, b.contentStart, b.end)) {
        if (m.type === 'mdhd') {
          const v = buf[m.contentStart];
          if (v === 1) {
            if (m.contentStart + 34 > m.end) continue;
            mdTimescale = dv.getUint32(m.contentStart + 20);
            mdDuration = Number(dv.getBigUint64(m.contentStart + 24));
            language = mdhdLanguage(dv.getUint16(m.contentStart + 32));
          } else {
            if (m.contentStart + 22 > m.end) continue;
            mdTimescale = dv.getUint32(m.contentStart + 12);
            mdDuration = dv.getUint32(m.contentStart + 16);
            language = mdhdLanguage(dv.getUint16(m.contentStart + 20));
          }
        } else if (m.type === 'hdlr') {
          if (m.contentStart + 12 <= m.end) handler = fourcc(buf, m.contentStart + 8);
        } else if (m.type === 'minf') {
          const stbl = findBox(buf, m.contentStart, m.end, 'stbl');
          if (!stbl) continue;
          for (const st of boxes(buf, stbl.contentStart, stbl.end)) {
            if (st.type === 'stsd') {
              const c = st.contentStart;
              if (c + 8 > st.end) continue;
              const count = dv.getUint32(c + 4);
              const e = c + 8;
              if (count === 0 || e + 8 > st.end) continue;
              const entrySize = dv.getUint32(e);
              const entryEnd = Math.min(e + entrySize, st.end);
              codecId = fourcc(buf, e + 4);
              let childStart = e + 16;
              if (handler === 'vide') {
                if (e + 86 <= entryEnd) {
                  width = dv.getUint16(e + 32);
                  height = dv.getUint16(e + 34);
                }
                childStart = e + 86;
              } else if (handler === 'soun') {
                if (e + 36 <= entryEnd) {
                  channels = dv.getUint16(e + 24);
                  sampleRate = dv.getUint32(e + 32) / 65536;
                }
                childStart = e + 36;
              }
              if (childStart < entryEnd) {
                for (const ch of boxes(buf, childStart, entryEnd)) {
                  if (ch.type === 'colr' && ch.contentStart + 10 <= ch.end) {
                    const ct = fourcc(buf, ch.contentStart);
                    if (ct === 'nclx' || ct === 'nclc') {
                      primaries = dv.getUint16(ch.contentStart + 4);
                      transfer = dv.getUint16(ch.contentStart + 6);
                      matrix = dv.getUint16(ch.contentStart + 8);
                    }
                  } else if (ch.type === 'btrt' && ch.contentStart + 12 <= ch.end) {
                    avgBitrateBps = dv.getUint32(ch.contentStart + 8);
                  }
                }
              }
            } else if (st.type === 'stts') {
              const c = st.contentStart;
              if (c + 8 > st.end) continue;
              const n = dv.getUint32(c + 4);
              for (let i = 0; i < n; i++) {
                const off = c + 8 + i * 8;
                if (off + 8 > st.end) break;
                const cnt = dv.getUint32(off);
                totalSamples += cnt;
                totalDelta += cnt * dv.getUint32(off + 4);
              }
            } else if (st.type === 'stsz') {
              const c = st.contentStart;
              if (c + 12 > st.end) continue;
              const fixed = dv.getUint32(c + 4);
              const cnt = dv.getUint32(c + 8);
              if (fixed > 0) {
                totalBytes = fixed * cnt;
              } else {
                const max = Math.min(cnt, Math.floor((st.end - (c + 12)) / 4));
                for (let i = 0; i < max; i++) totalBytes += dv.getUint32(c + 12 + i * 4);
              }
            }
          }
        }
      }
    }
  }

  if (!codecId) return null;

  const kind: TrackKind =
    handler === 'vide' ? 'video'
      : handler === 'soun' ? 'audio'
        : handler === 'subt' || handler === 'text' || handler === 'sbtl' ? 'subtitle' : 'other';

  const trackDuration = mdTimescale > 0 && mdDuration > 0 ? mdDuration / mdTimescale : 0;
  const params: string[] = [];
  let hdr = false;

  if (kind === 'video') {
    const w = width || Math.round(tkWidth);
    const h = height || Math.round(tkHeight);
    if (w > 0 && h > 0) params.push(`${w}×${h}`);
    if (totalSamples > 0 && totalDelta > 0 && mdTimescale > 0) {
      const fps = totalSamples * mdTimescale / totalDelta;
      const fpsText = formatFps(fps);
      if (fpsText) params.push(fpsText);
    }
    const { color, hdr: isHdr } = describeColor(primaries, transfer, matrix);
    if (color) params.push(color);
    hdr = isHdr;
  } else if (kind === 'audio') {
    if (sampleRate > 0) params.push(`${Math.round(sampleRate)} Hz`);
    if (channels > 0) params.push(`${channels} 声道`);
  }

  let bitrateMbps: number | undefined;
  if (trackDuration > 0 && totalBytes > 0) {
    bitrateMbps = totalBytes / trackDuration * 8 / 1e6;
  } else if (avgBitrateBps > 0) {
    bitrateMbps = avgBitrateBps / 1e6;
  }

  return {
    kind,
    codec: mp4CodecName(codecId),
    codecId,
    params,
    bitrateMbps,
    language,
    hdr,
  };
}

/** 解析 moov box 内容 */
export function parseMoov(moov: Uint8Array, container: string, fileSize: number): MediaInfo {
  const dv = viewOf(moov);
  let timescale = 0;
  let duration = 0;
  const tracks: TrackInfo[] = [];

  for (const b of boxes(moov, 0, moov.length)) {
    if (b.type === 'mvhd') {
      const v = moov[b.contentStart];
      if (v === 1 && b.contentStart + 32 <= b.end) {
        timescale = dv.getUint32(b.contentStart + 20);
        duration = Number(dv.getBigUint64(b.contentStart + 24));
      } else if (b.contentStart + 20 <= b.end) {
        timescale = dv.getUint32(b.contentStart + 12);
        duration = dv.getUint32(b.contentStart + 16);
      }
    } else if (b.type === 'trak') {
      const tr = parseTrak(moov, b);
      if (tr) tracks.push(tr);
    }
  }

  const durationSec = timescale > 0 && duration > 0 ? duration / timescale : 0;
  const totalBitrateMbps = durationSec > 0 ? fileSize * 8 / durationSec / 1e6 : 0;
  return { container, fileSize, durationSec, totalBitrateMbps, tracks };
}

/** 解析 MP4 / MOV 文件 (只读 moov 索引) */
async function parseMp4File(src: MediaSource): Promise<MediaInfo> {
  let offset = 0;
  let brand = '';
  let moov: Uint8Array | null = null;
  let sawMoof = false;

  while (offset + 8 <= src.size) {
    const head = await src.read(offset, Math.min(16, src.size - offset));
    if (head.length < 8) break;
    const dv = viewOf(head);
    const size32 = dv.getUint32(0);
    const type = fourcc(head, 4);
    let size = size32;
    let header = 8;
    if (size32 === 1) {
      if (head.length < 16) break;
      size = Number(dv.getBigUint64(8));
      header = 16;
    } else if (size32 === 0) {
      size = src.size - offset;
    }
    if (size < header || offset + size > src.size) {
      throw new Error('文件不完整或索引损坏 (box 尺寸超出文件末尾)');
    }
    if (type === 'ftyp' && size <= 4096) {
      const body = await src.read(offset + header, size - header);
      if (body.length >= 4) brand = fourcc(body, 0);
    } else if (type === 'moov') {
      if (size > 256 * 1024 * 1024) throw new Error('moov 索引过大, 无法解析');
      moov = await src.read(offset + header, size - header);
      break;
    } else if (type === 'moof') {
      sawMoof = true;
    }
    offset += size;
  }

  if (!moov) {
    if (sawMoof) throw new Error('分片 MP4 (moof) 的索引里没有完整轨道表, 暂不支持');
    throw new Error('未找到 moov 索引 (文件可能未下载完整, 或 moov 已损坏)');
  }

  const container = brand === 'qt  ' ? 'MOV' : 'MP4';
  return parseMoov(moov, container, src.size);
}

// ---------------------------------------------------------------------------
// MKV / WebM (EBML)
// ---------------------------------------------------------------------------

const ID = {
  EBML: 0x1A45DFA3,
  DocType: 0x4282,
  Segment: 0x18538067,
  Info: 0x1549A966,
  TimecodeScale: 0x2AD7B1,
  Duration: 0x4489,
  Tracks: 0x1654AE6B,
  TrackEntry: 0xAE,
  TrackNumber: 0xD7,
  TrackType: 0x83,
  CodecID: 0x86,
  Language: 0x22B59C,
  LanguageBCP47: 0x22B59D,
  DefaultDuration: 0x23E383,
  Video: 0xE0,
  PixelWidth: 0xB0,
  PixelHeight: 0xBA,
  DisplayWidth: 0x54B0,
  DisplayHeight: 0x54BA,
  Colour: 0x55B0,
  MatrixCoefficients: 0x55B1,
  Primaries: 0x55B2,
  TransferCharacteristics: 0x55B3,
  Audio: 0xE1,
  SamplingFrequency: 0xB5,
  Channels: 0x9F,
  BitDepth: 0x6264,
  Cluster: 0x1F43B675,
  Cues: 0x1C53BB6B,
  Tags: 0x1254C367,
  Chapters: 0x1043A770,
  Attachments: 0x1941A469,
  SeekHead: 0x114D9B74,
} as const;

interface EbmlHeader {
  id: number;
  size: number;
  unknown: boolean;
  headerLen: number;
}

/** 读取 EBML 元素头 (ID 保留标记位; 尺寸去掉标记位) */
function readElementHeader(buf: Uint8Array, pos: number, end: number): EbmlHeader | null {
  if (pos >= end) return null;
  const first = buf[pos];
  if (first === 0) return null;
  let idLen = 1;
  let mask = 0x80;
  while (idLen <= 4 && !(first & mask)) {
    mask >>= 1;
    idLen++;
  }
  if (idLen > 4 || pos + idLen > end) return null;
  let id = 0;
  for (let i = 0; i < idLen; i++) id = id * 256 + buf[pos + i];

  const sp = pos + idLen;
  if (sp >= end) return null;
  const sf = buf[sp];
  if (sf === 0) return null;
  let sizeLen = 1;
  let smask = 0x80;
  while (sizeLen <= 8 && !(sf & smask)) {
    smask >>= 1;
    sizeLen++;
  }
  if (sizeLen > 8 || sp + sizeLen > end) return null;
  let size = sf & (smask - 1);
  let unknown = size === smask - 1;
  for (let i = 1; i < sizeLen; i++) {
    size = size * 256 + buf[sp + i];
    if (buf[sp + i] !== 0xFF) unknown = false;
  }
  return { id, size, unknown, headerLen: idLen + sizeLen };
}

interface Elem {
  id: number;
  dataStart: number;
  dataEnd: number;
}

/** 读取 [start, end) 区间内的同级元素; 数据不完整时 truncated = true */
function readChildren(buf: Uint8Array, start: number, end: number): { elems: Elem[]; truncated: boolean } {
  const elems: Elem[] = [];
  let pos = start;
  while (pos < end) {
    const h = readElementHeader(buf, pos, end);
    if (!h) return { elems, truncated: true };
    const dataStart = pos + h.headerLen;
    const dataEnd = h.unknown ? end : dataStart + h.size;
    if (dataEnd > end) return { elems, truncated: true };
    elems.push({ id: h.id, dataStart, dataEnd });
    pos = dataEnd;
  }
  return { elems, truncated: false };
}

const uintOf = (buf: Uint8Array, e: Elem): number => {
  let v = 0;
  for (let i = e.dataStart; i < e.dataEnd; i++) v = v * 256 + buf[i];
  return v;
};

const floatOf = (buf: Uint8Array, e: Elem): number => {
  const len = e.dataEnd - e.dataStart;
  const dv = new DataView(buf.buffer, buf.byteOffset + e.dataStart, len);
  if (len === 4) return dv.getFloat32(0, false);
  if (len === 8) return dv.getFloat64(0, false);
  return 0;
};

const strOf = (buf: Uint8Array, e: Elem): string => decodeText(buf.subarray(e.dataStart, e.dataEnd));

const MKV_CODECS: Record<string, string> = {
  'V_MPEG4/ISO/AVC': 'H.264/AVC',
  'V_MPEGH/ISO/HEVC': 'H.265/HEVC',
  'V_AV1': 'AV1',
  'V_VP9': 'VP9',
  'V_VP8': 'VP8',
  'V_MPEG4/ISO/ASP': 'MPEG-4 ASP',
  'V_MPEG2': 'MPEG-2',
  'V_MPEG1': 'MPEG-1',
  'V_MJPEG': 'Motion JPEG',
  'V_FFV1': 'FFV1',
  'A_AAC': 'AAC',
  'A_OPUS': 'Opus',
  'A_VORBIS': 'Vorbis',
  'A_FLAC': 'FLAC',
  'A_AC3': 'AC-3',
  'A_EAC3': 'E-AC-3',
  'A_DTS': 'DTS',
  'A_TRUEHD': 'TrueHD',
  'A_MLP': 'MLP',
  'A_ALAC': 'ALAC',
  'A_MPEG/L3': 'MP3',
  'A_PCM/INT/LIT': 'PCM',
  'A_PCM/INT/BIG': 'PCM',
  'A_PCM/FLOAT/IEEE': 'PCM (float)',
  'S_TEXT/UTF8': 'SRT',
  'S_TEXT/ASCII': 'SRT',
  'S_TEXT/SSA': 'ASS/SSA',
  'S_TEXT/ASS': 'ASS/SSA',
  'S_TEXT/WEBVTT': 'WebVTT',
  'S_HDMV/PGS': 'PGS 图形字幕',
  'S_VOBSUB': 'VobSub',
};

const mkvCodecName = (id: string): string => {
  if (MKV_CODECS[id]) return MKV_CODECS[id];
  // A_AAC/MPEG4/LC 等前缀归一
  if (id.startsWith('A_AAC/')) return 'AAC';
  if (id.startsWith('V_MPEG4/ISO/')) return id.replace('V_MPEG4/ISO/', 'MPEG-4 ');
  return id;
};

interface MkvState {
  docType: string;
  timecodeScale: number;
  duration: number;
  tracks: TrackInfo[];
  sawInfo: boolean;
  sawTracks: boolean;
}

/** 解析一个 TrackEntry */
function parseTrackEntry(buf: Uint8Array, entry: Elem): TrackInfo | null {
  const children = readChildren(buf, entry.dataStart, entry.dataEnd).elems;
  let trackType = 0;
  let codecId = '';
  let language = '';
  let languageBcp = '';
  let defaultDuration = 0;
  let width = 0;
  let height = 0;
  let displayWidth = 0;
  let displayHeight = 0;
  let sampleRate = 0;
  let channels = 0;
  let bitDepth = 0;
  let primaries = 0;
  let transfer = 0;
  let matrix = 0;

  for (const c of children) {
    switch (c.id) {
      case ID.TrackType: trackType = uintOf(buf, c); break;
      case ID.CodecID: codecId = strOf(buf, c); break;
      case ID.Language: language = strOf(buf, c); break;
      case ID.LanguageBCP47: languageBcp = strOf(buf, c); break;
      case ID.DefaultDuration: defaultDuration = uintOf(buf, c); break;
      case ID.Video: {
        for (const v of readChildren(buf, c.dataStart, c.dataEnd).elems) {
          if (v.id === ID.PixelWidth) width = uintOf(buf, v);
          else if (v.id === ID.PixelHeight) height = uintOf(buf, v);
          else if (v.id === ID.DisplayWidth) displayWidth = uintOf(buf, v);
          else if (v.id === ID.DisplayHeight) displayHeight = uintOf(buf, v);
          else if (v.id === ID.Colour) {
            for (const co of readChildren(buf, v.dataStart, v.dataEnd).elems) {
              if (co.id === ID.Primaries) primaries = uintOf(buf, co);
              else if (co.id === ID.TransferCharacteristics) transfer = uintOf(buf, co);
              else if (co.id === ID.MatrixCoefficients) matrix = uintOf(buf, co);
            }
          }
        }
        break;
      }
      case ID.Audio: {
        for (const a of readChildren(buf, c.dataStart, c.dataEnd).elems) {
          if (a.id === ID.SamplingFrequency) sampleRate = floatOf(buf, a);
          else if (a.id === ID.Channels) channels = uintOf(buf, a);
          else if (a.id === ID.BitDepth) bitDepth = uintOf(buf, a);
        }
        break;
      }
      default: break;
    }
  }

  if (!codecId) return null;
  const kind: TrackKind =
    trackType === 1 ? 'video'
      : trackType === 2 ? 'audio'
        : trackType === 17 ? 'subtitle' : 'other';

  const params: string[] = [];
  let hdr = false;
  if (kind === 'video') {
    if (width > 0 && height > 0) params.push(`${width}×${height}`);
    if (displayWidth > 0 && displayHeight > 0 && (displayWidth !== width || displayHeight !== height)) {
      params.push(`显示 ${displayWidth}×${displayHeight}`);
    }
    if (defaultDuration > 0) {
      const fpsText = formatFps(1e9 / defaultDuration);
      if (fpsText) params.push(fpsText);
    }
    const { color, hdr: isHdr } = describeColor(primaries, transfer, matrix);
    if (color) params.push(color);
    hdr = isHdr;
  } else if (kind === 'audio') {
    if (sampleRate > 0) params.push(`${Math.round(sampleRate)} Hz`);
    if (channels > 0) params.push(`${channels} 声道`);
    if (bitDepth > 0) params.push(`${bitDepth} bit`);
  }

  const lang = languageBcp || (language && language !== 'und' ? language : '');
  return {
    kind,
    codec: mkvCodecName(codecId),
    codecId,
    params,
    language: lang || undefined,
    hdr,
  };
}

/** 扫描已读入的 buffer: 返回 'ok' (扫完) / 'truncated' (需要更多数据) / 'stop' (已到 Cluster 等数据区) */
function scanMkv(buf: Uint8Array, st: MkvState): 'ok' | 'truncated' | 'stop' {
  let pos = 0;
  const end = buf.length;
  while (pos < end) {
    const h = readElementHeader(buf, pos, end);
    if (!h) return 'truncated';
    const dataStart = pos + h.headerLen;
    const dataEnd = h.unknown ? end : dataStart + h.size;
    if (dataEnd > end) return 'truncated';

    if (h.id === ID.EBML) {
      const { elems } = readChildren(buf, dataStart, dataEnd);
      for (const e of elems) {
        if (e.id === ID.DocType) st.docType = strOf(buf, e);
      }
    } else if (h.id === ID.Segment) {
      let p = dataStart;
      while (p < dataEnd) {
        const sh = readElementHeader(buf, p, dataEnd);
        if (!sh) return 'truncated';
        const sStart = p + sh.headerLen;
        const sEnd = sh.unknown ? dataEnd : sStart + sh.size;
        if (sEnd > dataEnd) return 'truncated';
        if (sh.id === ID.Info) {
          const { elems } = readChildren(buf, sStart, sEnd);
          for (const e of elems) {
            if (e.id === ID.TimecodeScale) st.timecodeScale = uintOf(buf, e);
            else if (e.id === ID.Duration) st.duration = floatOf(buf, e);
          }
          st.sawInfo = true;
        } else if (sh.id === ID.Tracks) {
          const { elems } = readChildren(buf, sStart, sEnd);
          for (const e of elems) {
            if (e.id === ID.TrackEntry) {
              const tr = parseTrackEntry(buf, e);
              if (tr) st.tracks.push(tr);
            }
          }
          st.sawTracks = true;
        } else if (
          sh.id === ID.Cluster || sh.id === ID.Cues || sh.id === ID.Tags
          || sh.id === ID.Chapters || sh.id === ID.Attachments
        ) {
          // 索引之后是媒体数据区, 不再需要继续读
          return st.sawTracks ? 'ok' : 'stop';
        }
        p = sEnd;
      }
    }
    pos = dataEnd;
  }
  return 'ok';
}

/** 由已解析的 EBML 状态组装结果 */
export function buildMkvInfo(st: MkvState, fileSize: number): MediaInfo {
  const scale = st.timecodeScale > 0 ? st.timecodeScale : 1000000;
  const durationSec = st.duration > 0 ? st.duration * scale / 1e9 : 0;
  const totalBitrateMbps = durationSec > 0 ? fileSize * 8 / durationSec / 1e6 : 0;
  const container = st.docType === 'webm' ? 'WebM' : 'MKV';
  return { container, fileSize, durationSec, totalBitrateMbps, tracks: st.tracks };
}

/** 解析 MKV / WebM 文件 (只读 EBML 索引, 逐步放大读取窗口) */
async function parseMkvFile(src: MediaSource): Promise<MediaInfo> {
  let chunk = 1 << 20; // 1 MB 起步
  const MAX = 64 << 20;
  for (let attempt = 0; attempt < 8; attempt++) {
    const len = Math.min(chunk, src.size);
    const buf = await src.read(0, len);
    const st: MkvState = {
      docType: '', timecodeScale: 1000000, duration: 0, tracks: [], sawInfo: false, sawTracks: false,
    };
    const r = scanMkv(buf, st);
    if (st.sawTracks && (r === 'ok' || r === 'stop')) return buildMkvInfo(st, src.size);
    if (r === 'stop' || len >= src.size || chunk >= MAX) break;
    chunk *= 4;
  }
  throw new Error('未找到 Tracks 轨道信息 (文件可能不完整, 或轨道索引不在文件开头)');
}

// ---------------------------------------------------------------------------
// 入口
// ---------------------------------------------------------------------------

/** 老旧 QuickTime 文件可能没有 ftyp, 首个 box 直接是 moov / mdat / wide 等 */
const MP4_TOP_BOXES = [ 'ftyp', 'moov', 'mdat', 'wide', 'free', 'skip', 'pnot', 'styp' ];

/** 是否为支持的容器魔数 */
export const detectContainer = (head: Uint8Array): 'mp4' | 'mkv' | null => {
  if (head.length >= 4 && head[0] === 0x1A && head[1] === 0x45 && head[2] === 0xDF && head[3] === 0xA3) return 'mkv';
  if (head.length >= 8 && MP4_TOP_BOXES.includes(fourcc(head, 4))) return 'mp4';
  return null;
};

/** 解析媒体文件索引 (只读容器索引, 不读画面) */
export async function parseMediaFile(src: MediaSource): Promise<MediaInfo> {
  if (src.size < 8) throw new Error('文件过小, 不是有效的视频文件');
  const head = await src.read(0, Math.min(64, src.size));
  const kind = detectContainer(head);
  if (kind === 'mkv') return parseMkvFile(src);
  if (kind === 'mp4') return parseMp4File(src);
  throw new Error('不支持的容器格式: 目前支持 MP4 / MOV / MKV / WebM');
}
