import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import AuditdRulesGenerator from './index';
import { copyTextToClipboard } from '../../lib';

jest.mock('../../lib', () => ({
  ...(jest.requireActual('../../lib') as Record<string, unknown>),
  copyTextToClipboard: jest.fn().mockResolvedValue(undefined),
}));

afterEach(() => {
  cleanup();
  jest.clearAllMocks();
});

const norm = (s: string) => s.replace(/\s+/g, '');

describe('AuditdRulesGenerator 页面', () => {
  test('渲染默认标题、计数与审计规则', () => {
    const { container } = render(<AuditdRulesGenerator />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('auditd审计规则生成器');
    expect(text).toContain('场景预设');
    expect(text).toContain('已选17/24');
    expect(text).toContain('已选8/9组');
    expect(text).toContain('共1条（错误0/警告1）');
    expect(text).toContain('特权命令执行规则通过path+perm=x监控');
    const pres = Array.from(container.querySelectorAll('pre'));
    const rulesText = pres.map((p) => p.textContent ?? '').join('\n');
    expect(rulesText).toContain('# /etc/audit/rules.d/audit.rules');
    expect(rulesText).toContain('-b 8192');
    expect(rulesText).toContain('-w /etc/passwd -p wa -k identity');
    expect(rulesText).toContain('-a always,exit -F arch=b64 -S adjtimex -S settimeofday -S clock_settime -k time-change');
    expect(rulesText).toContain('-a always,exit -F path=/usr/bin/sudo -F perm=x -F auid>=1000 -F auid!=4294967295 -k privileged');
    expect(rulesText).not.toContain('-S ptrace');
  });

  test('切换预设与查看部署/查询标签页', () => {
    const { container, getByText } = render(<AuditdRulesGenerator />);
    fireEvent.click(getByText('等保 / OSPP 合规加固'));
    let text = norm(container.textContent ?? '');
    expect(text).toContain('已选20/24');
    expect(text).toContain('已选9/9组');
    expect(text).toContain('已启用-e2锁定规则');
    const rulesText = Array.from(container.querySelectorAll('pre')).map((p) => p.textContent ?? '').join('\n');
    expect(rulesText).toContain('-b 32768');
    expect(rulesText).toContain('-S ptrace');
    expect(rulesText).toContain('-e 2');

    fireEvent.click(getByText('部署与验证'));
    text = norm(container.textContent ?? '');
    expect(text).toContain('forpin/etc/passwd');
    expect(text).toContain('sudoaugenrules--load');
    expect(text).toContain('已启用-e2锁定规则');

    fireEvent.click(getByText('查询命令'));
    text = norm(container.textContent ?? '');
    expect(text).toContain('sudoausearch-kprivileged');
    expect(text).toContain('sudoausearch-ktime-change');
  });

  test('取消特权命令组与添加自定义 watch', () => {
    const { container, getByText, getByPlaceholderText } = render(<AuditdRulesGenerator />);
    fireEvent.click(getByText('特权命令执行'));
    let rulesText = Array.from(container.querySelectorAll('pre')).map((p) => p.textContent ?? '').join('\n');
    expect(rulesText).not.toContain('-k privileged');
    expect(norm(container.textContent ?? '')).toContain('共0条（错误0/警告0）');

    fireEvent.change(getByPlaceholderText('/etc/myapp/config'), { target: { value: '/etc/myapp/' } });
    fireEvent.click(getByText('添加路径'));
    rulesText = Array.from(container.querySelectorAll('pre')).map((p) => p.textContent ?? '').join('\n');
    expect(rulesText).toContain('-w /etc/myapp/ -p wa -k custom');
    expect(norm(container.textContent ?? '')).toContain('已选17/24');
  });

  test('复制按钮调用剪贴板', () => {
    const { container, getByText } = render(<AuditdRulesGenerator />);
    fireEvent.click(getByText(/复\s*制/));
    expect(copyTextToClipboard).toHaveBeenCalledTimes(1);
    const copied = (copyTextToClipboard as jest.Mock).mock.calls[0][0] as string;
    expect(copied).toContain('-w /etc/passwd -p wa -k identity');
    expect(document.body.textContent).toContain('已复制');
  });

  test('非法自定义规则显示错误并隐藏生成结果', () => {
    const { container, getByText, queryByText } = render(<AuditdRulesGenerator />);
    const areas = Array.from(container.querySelectorAll('textarea')) as HTMLTextAreaElement[];
    const customRules = areas[areas.length - 1];
    fireEvent.change(customRules, { target: { value: '-D' } });
    const text = norm(container.textContent ?? '');
    expect(text).toContain('自定义规则不要重复添加-D或-e2');
    expect(text).toContain('共2条（错误1/警告1）');
    expect(queryByText('生成结果')).toBeNull();

    fireEvent.change(customRules, { target: { value: '-w /etc/myapp/conf -p wa -k myapp' } });
    expect(getByText('生成结果')).toBeInTheDocument();
    const rulesText = Array.from(container.querySelectorAll('pre')).map((p) => p.textContent ?? '').join('\n');
    expect(rulesText).toContain('-w /etc/myapp/conf -p wa -k myapp');
  });
});
