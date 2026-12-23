import {
  decodeSubtitleBytes,
  detectFormat,
  encodeSubtitleText,
  formatAssTime,
  formatOffset,
  formatRangeTime,
  formatSrtTime,
  formatVttTime,
  parseAssTime,
  parseSrtTime,
  parseVttTime,
  shiftSubtitle,
  suggestFileName,
} from './lib';

const SRT = [
  '1',
  '00:00:01,000 --> 00:00:03,500',
  '你好',
  '',
  '2',
  '00:00:05,000 --> 00:00:07,000',
  '再见',
  '',
].join('\n');

const VTT = [
  'WEBVTT',
  '',
  '00:01.000 --> 00:02.500',
  'Hi',
  '',
  '00:00:10.000 --> 00:00:11.000',
  'Later',
  '',
].join('\n');

const ASS = [
  '[Script Info]',
  'Title: test',
  '',
  '[Events]',
  'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
  'Dialogue: 0,0:00:01.00,0:00:03.50,Default,,0,0,0,,第一句',
  'Dialogue: 0,0:00:05.00,0:00:07.00,Default,,0,0,0,,第二句, 带逗号',
  'Comment: 0,0:00:02.00,0:00:02.50,Default,,0,0,0,,注释',
  '',
].join('\n');

describe('SubtitleShift lib', () => {
  test('formatSrtTime / formatVttTime / formatAssTime / formatRangeTime', () => {
    expect(formatSrtTime(0)).toBe('00:00:00,000');
    expect(formatSrtTime(3723456)).toBe('01:02:03,456');
    expect(formatVttTime(1500, true)).toBe('00:00:01.500');
    expect(formatVttTime(1500, false)).toBe('00:01.500');
    expect(formatVttTime(65000, false)).toBe('01:05.000');
    expect(formatAssTime(0)).toBe('0:00:00.00');
    expect(formatAssTime(3723456)).toBe('1:02:03.46');
    expect(formatRangeTime(1234)).toBe('00:00:01.234');
    expect(formatOffset(0)).toBe('0');
    expect(formatOffset(1.5)).toBe('+1.5');
    expect(formatOffset(-0.5)).toBe('-0.5');
  });

  test('parseSrtTime / parseVttTime / parseAssTime', () => {
    expect(parseSrtTime('00:00:01,500')).toBe(1500);
    expect(parseSrtTime('01:02:03,456')).toBe(3723456);
    expect(parseSrtTime('bad')).toBeNull();
    expect(parseVttTime('01:02.500')).toEqual({ ms: 62500, withHours: false });
    expect(parseVttTime('00:01:02.500')).toEqual({ ms: 62500, withHours: true });
    expect(parseAssTime('0:00:01.50')).toBe(1500);
    expect(parseAssTime('1:02:03.46')).toBe(3723460);
    expect(parseAssTime('x')).toBeNull();
  });

  test('detectFormat 按扩展名与内容识别', () => {
    expect(detectFormat(SRT, 'a.srt')).toBe('srt');
    expect(detectFormat(VTT, 'a.vtt')).toBe('vtt');
    expect(detectFormat(ASS, 'a.ass')).toBe('ass');
    expect(detectFormat(ASS, 'a.ssa')).toBe('ass');
    // 无扩展名时看内容
    expect(detectFormat(VTT)).toBe('vtt');
    expect(detectFormat(ASS)).toBe('ass');
    expect(detectFormat(SRT)).toBe('srt');
  });

  test('SRT: 整体延后 2 秒', () => {
    const res = shiftSubtitle(SRT, 2);
    expect(res.format).toBe('srt');
    expect(res.total).toBe(2);
    expect(res.clamped).toBe(0);
    expect(res.dropped).toBe(0);
    expect(res.firstStartMs).toBe(3000);
    expect(res.lastEndMs).toBe(9000);
    expect(res.text).toContain('00:00:03,000 --> 00:00:05,500');
    expect(res.text).toContain('00:00:07,000 --> 00:00:09,000');
    expect(res.text).toContain('你好');
    expect(res.text).toContain('再见');
  });

  test('SRT: 提前 2 秒 (起点截到 0)', () => {
    const res = shiftSubtitle(SRT, -2);
    expect(res.total).toBe(2);
    expect(res.clamped).toBe(1);
    expect(res.dropped).toBe(0);
    expect(res.firstStartMs).toBe(0);
    expect(res.lastEndMs).toBe(5000);
    expect(res.text).toContain('00:00:00,000 --> 00:00:01,500');
    expect(res.text).toContain('00:00:03,000 --> 00:00:05,000');
  });

  test('SRT: 提前 4 秒 (第一条整条删除)', () => {
    const res = shiftSubtitle(SRT, -4);
    expect(res.total).toBe(2);
    expect(res.clamped).toBe(0);
    expect(res.dropped).toBe(1);
    expect(res.firstStartMs).toBe(1000);
    expect(res.lastEndMs).toBe(3000);
    expect(res.text).not.toContain('你好');
    expect(res.text).toContain('再见');
    // 被删的整块 (含序号 1) 一起移除
    expect(res.text.trimStart().startsWith('2')).toBe(true);
  });

  test('SRT: 偏移 0 内容不变', () => {
    const res = shiftSubtitle(SRT, 0);
    expect(res.text).toContain('00:00:01,000 --> 00:00:03,500');
    expect(res.text).toContain('00:00:05,000 --> 00:00:07,000');
    expect(res.total).toBe(2);
  });

  test('VTT: 保留是否带小时 + 保留 cue 设置', () => {
    const src = VTT.replace('00:02.500', '00:02.500 align:start');
    const res = shiftSubtitle(src, 1.5, 'demo.vtt');
    expect(res.format).toBe('vtt');
    expect(res.total).toBe(2);
    expect(res.text).toContain('00:02.500 --> 00:04.000 align:start');
    expect(res.text).toContain('00:00:11.500 --> 00:00:12.500');
    expect(res.text).toMatch(/^WEBVTT/);
  });

  test('VTT: 负偏移删除落到 0 之前的 cue', () => {
    const res = shiftSubtitle(VTT, -1.5);
    expect(res.total).toBe(2);
    expect(res.clamped).toBe(1);
    expect(res.dropped).toBe(0);
    expect(res.text).toContain('00:00.000 --> 00:01.000');
    expect(res.text).toContain('Hi');
    expect(res.text).toContain('Later');

    const res2 = shiftSubtitle(VTT, -3);
    expect(res2.total).toBe(2);
    expect(res2.clamped).toBe(0);
    expect(res2.dropped).toBe(1);
    expect(res2.text).not.toContain('00:02.500');
    expect(res2.text).toContain('00:00:07.000 --> 00:00:08.000');
  });

  test('ASS: 只改 Dialogue 的 Start / End, 样式与注释不动', () => {
    const res = shiftSubtitle(ASS, 1, 'demo.ass');
    expect(res.format).toBe('ass');
    expect(res.total).toBe(2);
    expect(res.clamped).toBe(0);
    expect(res.dropped).toBe(0);
    expect(res.text).toContain('Dialogue: 0,0:00:02.00,0:00:04.50,Default,,0,0,0,,第一句');
    expect(res.text).toContain('Dialogue: 0,0:00:06.00,0:00:08.00,Default,,0,0,0,,第二句, 带逗号');
    expect(res.text).toContain('Comment: 0,0:00:02.00,0:00:02.50,Default,,0,0,0,,注释');
    expect(res.text).toContain('[Script Info]');
    expect(res.text).toContain('Title: test');
  });

  test('ASS: 负偏移截断与删除', () => {
    const res = shiftSubtitle(ASS, -4);
    expect(res.total).toBe(2);
    expect(res.dropped).toBe(1);
    expect(res.text).not.toContain('第一句');
    expect(res.text).toContain('Dialogue: 0,0:00:01.00,0:00:03.00,Default,,0,0,0,,第二句, 带逗号');

    const res2 = shiftSubtitle(ASS, -2);
    expect(res2.clamped).toBe(1);
    expect(res2.dropped).toBe(0);
    expect(res2.text).toContain('Dialogue: 0,0:00:00.00,0:00:01.50,Default,,0,0,0,,第一句');
  });

  test('ASS: 自定义 Format 字段顺序也能定位 Start / End', () => {
    const src = [
      '[Events]',
      'Format: Start, End, Style, Text',
      'Dialogue: 0:00:01.00,0:00:02.00,Default,Hi',
      '',
    ].join('\n');
    const res = shiftSubtitle(src, 2);
    expect(res.text).toContain('Dialogue: 0:00:03.00,0:00:04.00,Default,Hi');
  });

  test('decodeSubtitleBytes: UTF-8 / BOM / UTF-16 / GBK', () => {
    const utf8 = decodeSubtitleBytes(new TextEncoder().encode('你好'));
    expect(utf8.text).toBe('你好');
    expect(utf8.encoding).toBe('UTF-8');
    expect(utf8.bom).toBe(false);

    const withBom = new Uint8Array([ 0xef, 0xbb, 0xbf, ...new TextEncoder().encode('abc') ]);
    const b = decodeSubtitleBytes(withBom);
    expect(b.text).toBe('abc');
    expect(b.bom).toBe(true);
    expect(b.encoding).toBe('UTF-8 (BOM)');

    const utf16 = new Uint8Array([ 0xff, 0xfe, 0x60, 0x4f, 0x7d, 0x59 ]); // LE '你好'
    const u = decodeSubtitleBytes(utf16);
    expect(u.text).toBe('你好');
    expect(u.encoding).toBe('UTF-16 LE');

    const gbk = new Uint8Array([ 0xc4, 0xe3, 0xba, 0xc3 ]); // GBK '你好'
    const g = decodeSubtitleBytes(gbk);
    expect(g.text).toBe('你好');
    expect(g.encoding).toBe('GBK');
  });

  test('encodeSubtitleText 保留 BOM', () => {
    const noBom = encodeSubtitleText('hi', false);
    expect(Array.from(noBom)).toEqual([ 104, 105 ]);
    const bom = encodeSubtitleText('hi', true);
    expect(Array.from(bom.slice(0, 3))).toEqual([ 0xef, 0xbb, 0xbf ]);
    expect(new TextDecoder('utf-8').decode(bom.subarray(3))).toBe('hi');
  });

  test('suggestFileName', () => {
    expect(suggestFileName('demo.srt', 1.5)).toBe('demo.shift+1.5s.srt');
    expect(suggestFileName('movie.zh.ass', -0.5)).toBe('movie.zh.shift-0.5s.ass');
    expect(suggestFileName('noext', 0)).toBe('noext.shift0s');
  });
});
