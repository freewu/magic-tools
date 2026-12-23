import '@testing-library/jest-dom';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import SubtitleShiftPage from './index';

afterEach(() => cleanup());

const norm = (s: string) => s.replace(/\s+/g, '');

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

const makeFile = (name: string, content: string, type = 'text/plain') => {
  const bytes = new TextEncoder().encode(content);
  const file = new File([ bytes as unknown as BlobPart ], name, { type });
  if (typeof (file as unknown as { arrayBuffer?: unknown }).arrayBuffer !== 'function') {
    (file as unknown as { arrayBuffer: () => Promise<ArrayBuffer> }).arrayBuffer = () =>
      Promise.resolve(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
  }
  return file;
};

describe('SubtitleShift 页面', () => {
  test('初始渲染: 选择文件与偏移量输入', () => {
    const { container } = render(<SubtitleShiftPage />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('字幕时间轴偏移');
    expect(text).toContain('还没有选择文件');
    expect(text).toContain('偏移量（秒）');
    expect(container.querySelector('input[type="file"]')).toBeTruthy();
  });

  test('选择 SRT 文件后显示结果与预览, 点快捷按钮切换偏移', async () => {
    const file = makeFile('demo.srt', SRT);
    const { container } = render(<SubtitleShiftPage />);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [ file ] } });

    await waitFor(() => {
      expect(norm(container.textContent ?? '')).toContain('偏移后范围');
    });
    let text = norm(container.textContent ?? '');
    expect(text).toContain('SRT');
    expect(text).toContain('00:00:01.000–00:00:07.000');
    expect(text).toContain('没有字幕被截断或删除');
    expect(container.querySelector('pre')?.textContent).toContain('00:00:01,000 --> 00:00:03,500');

    // 点 +1 快捷按钮
    const plusOne = Array.from(container.querySelectorAll('button')).find((b) => b.textContent === '+1');
    expect(plusOne).toBeTruthy();
    fireEvent.click(plusOne as HTMLButtonElement);

    await waitFor(() => {
      expect(norm(container.textContent ?? '')).toContain('00:00:02.000–00:00:08.000');
    });
    expect(container.querySelector('pre')?.textContent).toContain('00:00:02,000 --> 00:00:04,500');

    // 点 -5 快捷按钮: 第一条整条删除, 第二条起点截到 0
    const minusFive = Array.from(container.querySelectorAll('button')).find((b) => b.textContent === '-5');
    fireEvent.click(minusFive as HTMLButtonElement);
    await waitFor(() => {
      expect(norm(container.textContent ?? '')).toContain('删除1条(整条落到0之前)');
    });
  });

  test('ASS 文件识别格式并显示原编码', async () => {
    const ass = [
      '[Script Info]',
      'Title: t',
      '[Events]',
      'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
      'Dialogue: 0,0:00:01.00,0:00:03.00,Default,,0,0,0,,你好',
      '',
    ].join('\n');
    const file = makeFile('demo.ass', ass);
    const { container } = render(<SubtitleShiftPage />);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [ file ] } });

    await waitFor(() => {
      expect(norm(container.textContent ?? '')).toContain('ASS/SSA');
    });
    expect(norm(container.textContent ?? '')).toContain('原编码:UTF-8');
    expect(container.querySelector('pre')?.textContent).toContain('0:00:01.00,0:00:03.00');
  });
});
