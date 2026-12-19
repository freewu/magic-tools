import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import ConfigGenerator from './index';

jest.mock('../../lib', () => ({
  ...(jest.requireActual('../../lib') as Record<string, unknown>),
  copyTextToClipboard: jest.fn().mockResolvedValue(undefined),
}));

afterEach(() => cleanup());
const norm = (s: string) => s.replace(/\s+/g, '');

describe('ConfigGenerator 页面', () => {
  test('渲染默认配置并包含主机名与厂商命令', () => {
    const { container } = render(<ConfigGenerator />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('hostnameR1');
    expect(text).toContain('interfaceGigabitEthernet0/0');
    expect(container.querySelectorAll('textarea').length).toBe(1);
  });

  test('修改主机名后配置同步更新', () => {
    const { container } = render(<ConfigGenerator />);
    const input = container.querySelector('input:not([readonly])') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'edge-01' } });
    const ta = container.querySelector('textarea') as HTMLTextAreaElement;
    expect(ta.value).toContain('hostname edge-01');
  });
});
