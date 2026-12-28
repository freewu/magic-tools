import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import SudoersGenerator from './index';

afterEach(() => cleanup());

const norm = (s: string) => s.replace(/\s+/g, '');

describe('SudoersGen 页面', () => {
  test('渲染默认配置与说明', () => {
    const { container } = render(<SudoersGenerator />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('sudoers配置生成器');
    expect(text).toContain('生成的sudoers配置（/etc/sudoers.d/app-ops）');
    expect(text).toContain('Host_AliasAPP_OPS_HOSTS=web01,web02');
    expect(text).toContain('deployAPP_OPS_HOSTS=(root)APP_OPS_CMDS');
    expect(text).toContain('未发现明显风险');
    const pres = Array.from(container.querySelectorAll('pre'));
    expect(pres.some((p) => p.textContent?.includes('visudo -cf ./app-ops.sudoers'))).toBe(true);
    expect(pres.some((p) => p.textContent?.includes('sudo -l -U deploy'))).toBe(true);
  });

  test('切换预设与勾选 SETENV', () => {
    const { container, getByText } = render(<SudoersGenerator />);
    fireEvent.click(getByText('应用重启（免密）'));
    let text = norm(container.textContent ?? '');
    expect(text).toContain('/etc/sudoers.d/app-restart');
    expect(text).toContain('deployALL=(root)NOPASSWD:APP_RESTART_CMDS');
    expect(text).toContain('已启用NOPASSWD');
    expect(text).toContain('生效主机为ALL');

    fireEvent.click(getByText('允许保留环境变量（SETENV）'));
    text = norm(container.textContent ?? '');
    expect(text).toContain('SETENV允许保留环境变量');
    expect(text).toContain('高');
    const pres = Array.from(container.querySelectorAll('pre'));
    expect(pres.some((p) => p.textContent?.includes('NOPASSWD: SETENV:'))).toBe(true);
  });

  test('非法输入显示错误且不渲染配置', () => {
    const { container, getByDisplayValue, queryByText } = render(<SudoersGenerator />);
    fireEvent.change(getByDisplayValue('deploy'), { target: { value: '' } });
    const text = norm(container.textContent ?? '');
    expect(text).toContain('授权对象不能为空');
    expect(queryByText('安全风险检查')).toBeNull();
  });
});
