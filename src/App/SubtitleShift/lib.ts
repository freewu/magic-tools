// 字幕时间轴偏移 纯逻辑层
//
// 每一条字幕的起点和终点都加上同一个偏移量, 其余内容原样保留:
//   SRT  : 时间码 HH:MM:SS,mmm (毫秒)
//   VTT  : 时间码 [HH:]MM:SS.mmm (毫秒), 保留原来是否带小时
//   ASS/SSA: [Events] 里 Format 定义的 Start / End 字段, H:MM:SS.cc (厘秒)
// 偏移到 0 之前: 起点 < 0 截到 0 (clamped), 整条终点 <= 0 则删除 (dropped)。

export type SubFormat = 'srt' | 'vtt' | 'ass';

/** 一次偏移的统计与结果 */
export interface ShiftResult {
  /** 识别出的字幕格式 */
  format: SubFormat;
  /** 偏移后的完整文本 */
  text: string;
  /** 字幕条数 (含被删除的) */
  total: number;
  /** 起点被截到 0 的条数 */
  clamped: number;
  /** 整条落到 0 之前被删除的条数 */
  dropped: number;
  /** 偏移后最早起点 (毫秒), 无字幕时为 null */
  firstStartMs: number | null;
  /** 偏移后最晚终点 (毫秒), 无字幕时为 null */
  lastEndMs: number | null;
}

/** 解码后的字幕文本与编码信息 */
export interface DecodedSubtitle {
  text: string;
  /** 编码标签 (展示用) */
  encoding: string;
  /** 是否带 BOM (输出时保留) */
  bom: boolean;
}

const pad2 = (n: number): string => String(n).padStart(2, '0');
const pad3 = (n: number): string => String(n).padStart(3, '0');

/** 毫秒 → SRT 时间码 (HH:MM:SS,mmm) */
export const formatSrtTime = (ms: number): string => {
  const t = Math.max(0, Math.round(ms));
  const s = Math.floor(t / 1000);
  return `${pad2(Math.floor(s / 3600))}:${pad2(Math.floor(s / 60) % 60)}:${pad2(s % 60)},${pad3(t % 1000)}`;
};

/** 毫秒 → VTT 时间码 (HH:MM:SS.mmm 或 MM:SS.mmm) */
export const formatVttTime = (ms: number, withHours = true): string => {
  const t = Math.max(0, Math.round(ms));
  const s = Math.floor(t / 1000);
  const mmss = `${pad2(Math.floor(s / 60) % 60)}:${pad2(s % 60)}.${pad3(t % 1000)}`;
  if (!withHours) {
    const totalMin = Math.floor(s / 60);
    return `${pad2(totalMin)}:${pad2(s % 60)}.${pad3(t % 1000)}`;
  }
  return `${pad2(Math.floor(s / 3600))}:${mmss}`;
};

/** 毫秒 → ASS 时间码 (H:MM:SS.cc), 厘秒精度 */
export const formatAssTime = (ms: number): string => {
  const cs = Math.max(0, Math.round(ms / 10));
  const totalSec = Math.floor(cs / 100);
  return `${Math.floor(totalSec / 3600)}:${pad2(Math.floor(totalSec / 60) % 60)}:${pad2(totalSec % 60)}.${pad2(cs % 100)}`;
};

/** 范围展示用时间 (统一 HH:MM:SS.mmm) */
export const formatRangeTime = (ms: number): string => {
  const t = Math.max(0, Math.round(ms));
  const s = Math.floor(t / 1000);
  return `${pad2(Math.floor(s / 3600))}:${pad2(Math.floor(s / 60) % 60)}:${pad2(s % 60)}.${pad3(t % 1000)}`;
};

/** 解析 SRT 时间码行为毫秒 */
export const parseSrtTime = (str: string): number | null => {
  const m = /^\s*(\d+):(\d{2}):(\d{2})[,.](\d{1,3})\s*$/.exec(str);
  if (!m) return null;
  return Number(m[1]) * 3600000 + Number(m[2]) * 60000 + Number(m[3]) * 1000 + Number(m[4].padEnd(3, '0'));
};

/** 解析 VTT 时间码 (可无小时) */
export const parseVttTime = (str: string): { ms: number; withHours: boolean } | null => {
  const m = /^\s*(?:(\d+):)?(\d{2}):(\d{2})\.(\d{3})\s*$/.exec(str);
  if (!m) return null;
  const ms = (m[1] ? Number(m[1]) * 3600000 : 0) + Number(m[2]) * 60000 + Number(m[3]) * 1000 + Number(m[4]);
  return { ms, withHours: Boolean(m[1]) };
};

/** 解析 ASS 时间码 (H:MM:SS.cc) */
export const parseAssTime = (str: string): number | null => {
  const m = /^\s*(\d+):(\d{2}):(\d{2})[.:](\d{1,2})\s*$/.exec(str);
  if (!m) return null;
  return Number(m[1]) * 3600000 + Number(m[2]) * 60000 + Number(m[3]) * 1000 + Number(m[4].padEnd(2, '0')) * 10;
};

/** 偏移量展示: +1 / -0.5 / 0 */
export const formatOffset = (sec: number): string => {
  if (!Number.isFinite(sec) || sec === 0) return '0';
  const sign = sec > 0 ? '+' : '-';
  return `${sign}${Number(Math.abs(sec).toFixed(3))}`;
};

/** 由内容 + 文件名判断格式 */
export const detectFormat = (text: string, fileName?: string): SubFormat => {
  const ext = (fileName ?? '').toLowerCase().match(/\.(srt|vtt|ass|ssa)$/)?.[1];
  if (ext === 'ass' || ext === 'ssa') return 'ass';
  if (ext === 'vtt') return 'vtt';
  if (ext === 'srt') return 'srt';
  const head = text.slice(0, 4096);
  if (/^\uFEFF?WEBVTT/.test(head)) return 'vtt';
  if (/\[Script Info\]|\[Events\]|^\s*Dialogue:/m.test(head)) return 'ass';
  if (/-->/.test(head)) {
    // SRT 用逗号毫秒, VTT 用点
    return /\d{2}:\d{2}:\d{2}\.\d{3}\s*-->/.test(head) ? 'vtt' : 'srt';
  }
  return 'srt';
};

// ---------------------------------------------------------------------------
// SRT / VTT
// ---------------------------------------------------------------------------

interface CueLine {
  startMs: number;
  endMs: number;
  hadHours: boolean;
  rest: string;
}

const parseCueLine = (line: string, format: 'srt' | 'vtt'): CueLine | null => {
  if (format === 'srt') {
    const m = /^\s*(\d+):(\d{2}):(\d{2})[,.](\d{1,3})\s*-->\s*(\d+):(\d{2}):(\d{2})[,.](\d{1,3})(.*)$/.exec(line);
    if (!m) return null;
    return {
      startMs: Number(m[1]) * 3600000 + Number(m[2]) * 60000 + Number(m[3]) * 1000 + Number(m[4].padEnd(3, '0')),
      endMs: Number(m[5]) * 3600000 + Number(m[6]) * 60000 + Number(m[7]) * 1000 + Number(m[8].padEnd(3, '0')),
      hadHours: true,
      rest: m[9] ?? '',
    };
  }
  const m = /^\s*(?:(\d+):)?(\d{2}):(\d{2})\.(\d{3})\s*-->\s*(?:(\d+):)?(\d{2}):(\d{2})\.(\d{3})(.*)$/.exec(line);
  if (!m) return null;
  return {
    startMs: (m[1] ? Number(m[1]) * 3600000 : 0) + Number(m[2]) * 60000 + Number(m[3]) * 1000 + Number(m[4]),
    endMs: (m[5] ? Number(m[5]) * 3600000 : 0) + Number(m[6]) * 60000 + Number(m[7]) * 1000 + Number(m[8]),
    hadHours: Boolean(m[1] || m[5]),
    rest: m[9] ?? '',
  };
};

const buildCueLine = (cue: CueLine, startMs: number, endMs: number, format: 'srt' | 'vtt'): string => {
  if (format === 'srt') {
    return `${formatSrtTime(startMs)} --> ${formatSrtTime(endMs)}${cue.rest}`;
  }
  return `${formatVttTime(startMs, cue.hadHours)} --> ${formatVttTime(endMs, cue.hadHours)}${cue.rest}`;
};

/** 处理 SRT / VTT 的 cue 块 */
function shiftCueText(text: string, offsetMs: number, format: 'srt' | 'vtt') {
  const normalized = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const blocks = normalized.split(/\n[ \t]*\n/);
  const outBlocks: string[] = [];
  let total = 0;
  let clamped = 0;
  let dropped = 0;
  let firstStartMs: number | null = null;
  let lastEndMs: number | null = null;

  for (const block of blocks) {
    const lines = block.split('\n');
    const newLines: string[] = [];
    let blockDropped = false;
    for (const line of lines) {
      const cue = parseCueLine(line, format);
      if (!cue) {
        newLines.push(line);
        continue;
      }
      total++;
      const ns = cue.startMs + offsetMs;
      const ne = cue.endMs + offsetMs;
      if (ne <= 0) {
        dropped++;
        blockDropped = true;
        continue;
      }
      let start = ns;
      if (start < 0) {
        start = 0;
        clamped++;
      }
      const end = Math.max(start, ne);
      if (firstStartMs === null || start < firstStartMs) firstStartMs = start;
      if (lastEndMs === null || end > lastEndMs) lastEndMs = end;
      newLines.push(buildCueLine(cue, start, end, format));
    }
    if (!blockDropped) outBlocks.push(newLines.join('\n'));
  }

  return {
    text: outBlocks.join('\n\n').replace(/\n*$/, '') + '\n',
    total,
    clamped,
    dropped,
    firstStartMs,
    lastEndMs,
  };
}

// ---------------------------------------------------------------------------
// ASS / SSA
// ---------------------------------------------------------------------------

/** 按逗号切分, 只切前 n-1 个, 剩余留给最后一个字段 */
const splitLimit = (s: string, n: number): string[] => {
  if (n <= 1) return [ s ];
  const parts: string[] = [];
  let from = 0;
  for (let i = 0; i < n - 1; i++) {
    const idx = s.indexOf(',', from);
    if (idx < 0) break;
    parts.push(s.slice(from, idx));
    from = idx + 1;
  }
  parts.push(s.slice(from));
  return parts;
};

const DEFAULT_ASS_FIELDS = [ 'Layer', 'Start', 'End', 'Style', 'Name', 'MarginL', 'MarginR', 'MarginV', 'Effect', 'Text' ];

function shiftAssText(text: string, offsetMs: number) {
  const normalized = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const lines = normalized.split('\n');
  const out: string[] = [];
  let section = '';
  let fields: string[] = DEFAULT_ASS_FIELDS;
  let total = 0;
  let clamped = 0;
  let dropped = 0;
  let firstStartMs: number | null = null;
  let lastEndMs: number | null = null;

  for (const line of lines) {
    const trimmed = line.trim();
    if (/^\[.*\]$/.test(trimmed)) {
      section = trimmed.toLowerCase();
      out.push(line);
      continue;
    }
    if (section === '[events]' && /^format\s*:/i.test(trimmed)) {
      fields = line.slice(line.indexOf(':') + 1).split(',').map((f) => f.trim());
      out.push(line);
      continue;
    }
    const m = /^(\s*dialogue\s*:\s*)(.*)$/i.exec(line);
    if (section === '[events]' && m) {
      const parts = splitLimit(m[2], fields.length);
      const si = fields.findIndex((f) => f.toLowerCase() === 'start');
      const ei = fields.findIndex((f) => f.toLowerCase() === 'end');
      if (si >= 0 && ei >= 0 && si < parts.length && ei < parts.length) {
        const sMs = parseAssTime(parts[si]);
        const eMs = parseAssTime(parts[ei]);
        if (sMs !== null && eMs !== null) {
          total++;
          const ns = sMs + offsetMs;
          const ne = eMs + offsetMs;
          if (ne <= 0) {
            dropped++;
            continue;
          }
          let start = ns;
          if (start < 0) {
            start = 0;
            clamped++;
          }
          const end = Math.max(start, ne);
          if (firstStartMs === null || start < firstStartMs) firstStartMs = start;
          if (lastEndMs === null || end > lastEndMs) lastEndMs = end;
          parts[si] = formatAssTime(start);
          parts[ei] = formatAssTime(end);
          out.push(m[1] + parts.join(','));
          continue;
        }
      }
    }
    out.push(line);
  }

  return {
    text: out.join('\n'),
    total,
    clamped,
    dropped,
    firstStartMs,
    lastEndMs,
  };
}

// ---------------------------------------------------------------------------
// 入口
// ---------------------------------------------------------------------------

/** 给整条字幕时间轴加上偏移量 (秒) */
export function shiftSubtitle(text: string, offsetSec: number, fileName?: string): ShiftResult {
  const format = detectFormat(text, fileName);
  const offsetMs = Math.round((Number.isFinite(offsetSec) ? offsetSec : 0) * 1000);
  const res = format === 'ass' ? shiftAssText(text, offsetMs) : shiftCueText(text, offsetMs, format);
  return { format, ...res };
}

/** 解码字幕文件字节: BOM (UTF-8 / UTF-16) → UTF-8 → GBK → 兜底 UTF-8 */
export function decodeSubtitleBytes(bytes: Uint8Array): DecodedSubtitle {
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    const text = new TextDecoder('utf-8').decode(bytes.subarray(3));
    return { text, encoding: 'UTF-8 (BOM)', bom: true };
  }
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    const text = new TextDecoder('utf-16le').decode(bytes.subarray(2));
    return { text, encoding: 'UTF-16 LE', bom: false };
  }
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    const text = new TextDecoder('utf-16be').decode(bytes.subarray(2));
    return { text, encoding: 'UTF-16 BE', bom: false };
  }
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return { text, encoding: 'UTF-8', bom: false };
  } catch {
    // 非 UTF-8: 常见为 GBK / GB18030
  }
  try {
    const text = new TextDecoder('gbk').decode(bytes);
    return { text, encoding: 'GBK', bom: false };
  } catch {
    // 运行环境不支持 GBK 解码: 退回非严格 UTF-8
  }
  return { text: new TextDecoder('utf-8').decode(bytes), encoding: 'UTF-8 (?)', bom: false };
}

/** 输出统一为 UTF-8, 有 BOM 的输入保留 BOM */
export function encodeSubtitleText(text: string, bom: boolean): Uint8Array {
  const body = new TextEncoder().encode(text);
  if (!bom) return body;
  const out = new Uint8Array(body.length + 3);
  out[0] = 0xef;
  out[1] = 0xbb;
  out[2] = 0xbf;
  out.set(body, 3);
  return out;
}

/** 建议的下载文件名: demo.srt → demo.shift+1.5s.srt */
export function suggestFileName(name: string, offsetSec: number): string {
  const m = /^(.*?)(\.[^.]+)?$/.exec(name || 'subtitle');
  const base = m?.[1] || 'subtitle';
  const ext = m?.[2] || '';
  return `${base}.shift${formatOffset(offsetSec)}s${ext}`;
}
