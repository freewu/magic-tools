import '@testing-library/jest-dom';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import MediaInfoPage from './index';

afterEach(() => cleanup());

const norm = (s: string) => s.replace(/\s+/g, '');
const buttons = (c: HTMLElement) => Array.from(c.querySelectorAll('button'));

// --- 最小 MKV 夹具 (EBML 手写, 仅用于页面测试) ---
const ascii = (s: string) => Array.from(new TextEncoder().encode(s));
const el = (id: number[], body: number[]) => [ ...id, 0x80 | body.length, ...body ];
const EID_EBML = [ 0x1a, 0x45, 0xdf, 0xa3 ];
const EID_DOCTYPE = [ 0x42, 0x82 ];
const EID_SEGMENT = [ 0x18, 0x53, 0x80, 0x67 ];
const EID_INFO = [ 0x15, 0x49, 0xa9, 0x66 ];
const EID_TIMECODESCALE = [ 0x2a, 0xd7, 0xb1 ];
const EID_DURATION = [ 0x44, 0x89 ];
const EID_TRACKS = [ 0x16, 0x54, 0xae, 0x6b ];
const EID_TRACKENTRY = [ 0xae ];
const EID_TRACKTYPE = [ 0x83 ];
const EID_CODECID = [ 0x86 ];
const EID_VIDEO = [ 0xe0 ];
const EID_PIXW = [ 0xb0 ];
const EID_PIXH = [ 0xba ];
const EID_CLUSTER = [ 0x1f, 0x43, 0xb6, 0x75 ];

const buildMkv = (): Uint8Array => {
  const header = el(EID_EBML, el(EID_DOCTYPE, ascii('matroska')));
  const dur = new ArrayBuffer(8);
  new DataView(dur).setFloat64(0, 60000, false); // 60s (TimecodeScale = 1ms)
  const info = el(EID_INFO, [ ...el(EID_TIMECODESCALE, [ 0x0f, 0x42, 0x40 ]), ...el(EID_DURATION, Array.from(new Uint8Array(dur))) ]);
  const videoEntry = el(EID_TRACKENTRY, [
    ...el(EID_TRACKTYPE, [ 1 ]),
    ...el(EID_CODECID, ascii('V_MPEG4/ISO/AVC')),
    ...el(EID_VIDEO, [ ...el(EID_PIXW, [ 0x07, 0x80 ]), ...el(EID_PIXH, [ 0x04, 0x38 ]) ]),
  ]);
  const tracks = el(EID_TRACKS, videoEntry);
  const cluster = el(EID_CLUSTER, new Array(16).fill(0));
  const segment = el(EID_SEGMENT, [ ...info, ...tracks, ...cluster ]);
  return Uint8Array.from([ ...header, ...segment ]);
};

describe('MediaInfo 页面', () => {
  test('初始渲染: 选择文件按钮与提示文案', () => {
    const { container } = render(<MediaInfoPage />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('还没有选择文件');
    expect(text).toContain('媒体轨道信息');
    expect(container.querySelector('input[type="file"]')).toBeTruthy();
    expect(buttons(container).length).toBeGreaterThan(0);
  });

  test('选择 MKV 文件后展示概览与轨道', async () => {
    const bytes = buildMkv();
    const file = new File([ bytes as unknown as BlobPart ], 'demo.mkv', { type: 'video/x-matroska' });
    // jsdom 的 File 可能没有 arrayBuffer, 补一个 (与浏览器一致)
    if (typeof (file as unknown as { arrayBuffer?: unknown }).arrayBuffer !== 'function') {
      (file as unknown as { arrayBuffer: () => Promise<ArrayBuffer> }).arrayBuffer = () =>
        Promise.resolve(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
    }
    const { container } = render(<MediaInfoPage />);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [ file ] } });

    await waitFor(() => {
      const text = norm(container.textContent ?? '');
      expect(text).toContain('概览');
      expect(text).toContain('轨道列表');
    });

    const text = norm(container.textContent ?? '');
    expect(text).toContain('demo.mkv');
    expect(text).toContain('MKV');
    expect(text).toContain('H.264/AVC');
    expect(text).toContain('1920×1080');
    expect(text).toContain('01:00');
    expect(text).toContain('1');
  });

  test('不支持的格式展示错误提示', async () => {
    const file = new File([ new Uint8Array(64) ], 'bad.txt', { type: 'text/plain' });
    if (typeof (file as unknown as { arrayBuffer?: unknown }).arrayBuffer !== 'function') {
      (file as unknown as { arrayBuffer: () => Promise<ArrayBuffer> }).arrayBuffer = () => Promise.resolve(new ArrayBuffer(64));
    }
    const { container } = render(<MediaInfoPage />);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [ file ] } });

    await waitFor(() => {
      expect(norm(container.textContent ?? '')).toContain('不支持的容器格式');
    });
    expect(norm(container.textContent ?? '')).toContain('读不出来');
  });
});
