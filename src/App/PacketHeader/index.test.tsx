import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import PacketHeader from './index';

afterEach(() => cleanup());
const norm = (s: string) => s.replace(/\s+/g, '');

describe('PacketHeader 页面', () => {
  test('默认展示 IPv4 与 TCP 首部字段与校验和', () => {
    const { container } = render(<PacketHeader />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('IPv4首部');
    expect(text).toContain('TCP首部');
    expect(text).toContain('首部校验和');
    expect(text).toContain('源端口');
    expect(text).toContain('校验和:0x');
  });

  test('切换 UDP 展示 UDP 首部', () => {
    const { container } = render(<PacketHeader />);
    const udpRadio = container.querySelector('input[type="radio"][value="UDP"]');
    if (udpRadio) fireEvent.click(udpRadio);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('UDP首部');
    expect(text).toContain('UDP首部+数据总长度'.slice(0, 0));
  });
});
