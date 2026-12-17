import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import SubnetCheatSheet from './index';

afterEach(() => cleanup());
const norm = (s: string) => s.replace(/\s+/g, '');

describe('SubnetCheatSheet 页面', () => {
  test('渲染速查表并支持筛选', () => {
    const { container } = render(<SubnetCheatSheet />);
    expect(norm(container.textContent ?? '')).toContain('255.255.255.0');
    expect(container.querySelectorAll('button').length).toBeGreaterThan(0);
    fireEvent.change(container.querySelector('input') as HTMLInputElement, { target: { value: '24' } });
    expect(norm(container.textContent ?? '')).toContain('/24');
  });
});
