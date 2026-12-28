import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import Fail2banGenerator from './index';

afterEach(() => cleanup());

const norm = (s: string) => s.replace(/\s+/g, '');

describe('Fail2banGenerator 页面', () => {
  test('渲染默认 jail.local 与命令', () => {
    const { container } = render(<Fail2banGenerator />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('fail2ban配置生成器');
    expect(text).toContain('复制配置');
    expect(text).toContain('配置风险检查');
    expect(text).toContain('部署、验证与解封命令');
    expect(text).toContain('内置Jail参考');
    // 默认配置内容渲染在 textarea 中
    const areas = Array.from(container.querySelectorAll('textarea'));
    expect(areas.some((a) => a.value.includes('[DEFAULT]') && a.value.includes('logpath = /var/log/auth.log'))).toBe(true);
    expect(areas.some((a) => a.value.includes('sudo fail2ban-client -t'))).toBe(true);
  });

  test('点击场景预设切换启用 Jail', () => {
    const { container, getByText } = render(<Fail2banGenerator />);
    fireEvent.click(getByText('SSH + Nginx 全防护'));
    const areas = Array.from(container.querySelectorAll('textarea'));
    expect(areas.some((a) => a.value.includes('[nginx-http-auth]') && a.value.includes('[nginx-botsearch]'))).toBe(true);
    expect(norm(container.textContent ?? '')).toContain('启用Jail4个');
  });

  test('关闭 sshd 和清空自定义后提示校验错误', () => {
    const { container } = render(<Fail2banGenerator />);
    const sshdLabel = Array.from(container.querySelectorAll('label')).find((l) => l.textContent?.includes('[sshd]'));
    const sshdBox = sshdLabel?.querySelector('input[type="checkbox"]');
    expect(sshdBox).toBeTruthy();
    fireEvent.click(sshdBox as HTMLInputElement);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('至少需要启用一个Jail');
    expect(text).toContain('配置有误');
  });
});
