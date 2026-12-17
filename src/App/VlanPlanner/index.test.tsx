import '@testing-library/jest-dom';
import { cleanup, render } from '@testing-library/react';
import VlanPlanner from './index';

jest.mock('../../lib', () => ({
  copyTextToClipboard: jest.fn().mockResolvedValue(undefined),
}));

afterEach(() => cleanup());
const norm = (s: string) => s.replace(/\s+/g, '');

describe('VlanPlanner 页面', () => {
  test('渲染默认规划结果与配置', () => {
    const { container } = render(<VlanPlanner />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('192.168.0.0/18');
    expect(text).toContain('interfaceVlan10');
    expect(container.querySelectorAll('button').length).toBeGreaterThan(0);
    expect(container.querySelectorAll('input').length).toBeGreaterThan(0);
  });
});
