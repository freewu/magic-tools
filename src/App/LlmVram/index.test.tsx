import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import LlmVramPage from './index';

beforeEach(() => localStorage.clear());
afterEach(() => cleanup());

const norm = (s: string) => s.replace(/\s+/g, '');

const clickText = (container: HTMLElement, text: string) => {
  const el = Array.from(container.querySelectorAll('*')).find(
    (node) => node.children.length === 0 && node.textContent?.trim() === text,
  );
  expect(el).toBeTruthy();
  fireEvent.click(el as Element);
};

describe('LlmVram 页面', () => {
  test('初始渲染: 默认 Qwen2.5 7B 推理约 17.2 GB', () => {
    const { container } = render(<LlmVramPage />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('大模型显存估算');
    expect(text).toContain('预计总显存');
    expect(text).toContain('17.2GB');
    expect(text).toContain('单卡运行');
    expect(text).toContain('消费级单卡可行');
    expect(text).toContain('113路并发');
    expect(text).toContain('公式');
  });

  test('切到训练显存: 出现梯度 / 优化器 / 激活占权重', () => {
    const { container } = render(<LlmVramPage />);
    clickText(container, '训练显存');
    const text = norm(container.textContent ?? '');
    expect(text).toContain('136.9GB');
    expect(text).toContain('梯度');
    expect(text).toContain('优化器状态(AdamW)');
    expect(text).toContain('激活占权重%');
    expect(text).toContain('需多卡切分');
  });

  test('点预设 Llama 3.1 70B + 切 FP8 KV + 4 卡 TP', () => {
    const { container } = render(<LlmVramPage />);
    clickText(container, 'Llama 3.1 70B');
    expect(norm(container.textContent ?? '')).toContain('需多卡切分');
    // 权重 70B × 2 = 140 GB
    expect(norm(container.textContent ?? '')).toContain('140.0GB');

    clickText(container, 'FP8');
    const afterKv = container.textContent ?? '';
    // 权重占比后面的 KV 变小: 170 GB 左右
    expect(norm(afterKv)).toContain('单卡显存档位');

    clickText(container, '4 卡');
    const text = norm(container.textContent ?? '');
    expect(text).toContain('TP4卡·单卡约');
    expect(text).toContain('单卡需');
  });
});
