import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import IpProtocol from './index';

afterEach(() => cleanup());
const norm = (s: string) => s.replace(/\s+/g, '');

describe('IpProtocol 页面', () => {
  test('渲染协议表并支持查询', () => {
    const { container } = render(<IpProtocol />);
    expect(norm(container.textContent ?? '')).toContain('TransmissionControlProtocol');
    fireEvent.change(container.querySelector('input') as HTMLInputElement, { target: { value: '47' } });
    const text = norm(container.textContent ?? '');
    expect(text).toContain('GRE');
    expect(text).toContain('匹配1条');
  });
});
