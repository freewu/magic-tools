import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import PortPlanningGenerator from './index';

jest.mock('../../lib', () => ({
  ...(jest.requireActual('../../lib') as Record<string, unknown>),
  copyTextToClipboard: jest.fn().mockResolvedValue(undefined),
}));

afterEach(() => cleanup());

const norm = (s: string) => s.replace(/\s+/g, '');

describe('PortPlanningGenerator 页面', () => {
  test('默认渲染关键标题与默认结果', () => {
    const { container } = render(<PortPlanningGenerator />);
    const raw = container.textContent ?? '';
    expect(raw).toContain('端口规划表生成器');
    expect(raw).toContain('端口规划明细');
    expect(raw).toContain('规划概览与校验');
    expect(raw).toContain('导出与核对');
    expect(raw).toContain('包含 1–1023 特权端口：Nginx HTTP（80）、Nginx HTTPS（443）、SSH（22）');
    const pres = Array.from(container.querySelectorAll('pre')).map((p) => p.textContent ?? '');
    expect(pres.some((p) => p.includes('# 端口规划表'))).toBe(true);
    expect(pres.some((p) => p.includes('| Nginx HTTP | TCP | 80 | * | 公网 | 对外 Web 访问，可跳转 HTTPS |'))).toBe(true);
    expect(pres.some((p) => p.includes('| SSH | TCP | 22 | * | 内网 | 运维登录，建议限制堡垒机/办公网 |'))).toBe(true);
  });

  test('切换预设与导出标签后结果变化', () => {
    const { container, getByText } = render(<PortPlanningGenerator />);
    fireEvent.click(getByText('数据库服务器'));
    let raw = container.textContent ?? '';
    expect(raw).toContain('共 5 条');
    let pres = Array.from(container.querySelectorAll('pre')).map((p) => p.textContent ?? '');
    expect(pres.some((p) => p.includes('| MySQL | TCP | 3306 | db-* | 内网 |'))).toBe(true);
    expect(raw).not.toContain('Nginx HTTP');

    fireEvent.click(getByText('CSV'));
    pres = Array.from(container.querySelectorAll('pre')).map((p) => p.textContent ?? '');
    expect(pres.some((p) => p.includes('服务 / 组件,协议,端口 / 范围,节点 / 主机,暴露范围,用途说明'))).toBe(true);
    expect(pres.some((p) => p.includes('MySQL,TCP,3306,db-*,内网,'))).toBe(true);

    fireEvent.click(getByText('核对命令'));
    pres = Array.from(container.querySelectorAll('pre')).map((p) => p.textContent ?? '');
    expect(pres.some((p) => p.includes('lsof -nP -iTCP:3306 -sTCP:LISTEN'))).toBe(true);
    expect(pres.some((p) => p.includes('firewall-cmd --list-all'))).toBe(true);
  });

  test('修改端口为冲突值时显示错误且不渲染结果', () => {
    const { container, getByDisplayValue, queryByText } = render(<PortPlanningGenerator />);
    fireEvent.change(getByDisplayValue('80'), { target: { value: '443' } });
    const raw = container.textContent ?? '';
    expect(raw).toContain('参数有误');
    expect(raw).toContain('端口冲突');
    expect(norm(raw)).toContain('NginxHTTP与NginxHTTPS');
    expect(queryByText('导出与核对')).toBeNull();
    expect(queryByText('规划概览与校验')).toBeNull();
  });

  test('非法端口格式与清空服务名均显示错误', () => {
    const { container, getByDisplayValue } = render(<PortPlanningGenerator />);
    fireEvent.change(getByDisplayValue('80'), { target: { value: '99999' } });
    expect(container.textContent ?? '').toContain('端口范围必须在 1–65535 之间');
    fireEvent.change(getByDisplayValue('99999'), { target: { value: 'abc' } });
    expect(container.textContent ?? '').toContain('端口格式无效');
    fireEvent.change(getByDisplayValue('Nginx HTTP'), { target: { value: '' } });
    expect(norm(container.textContent ?? '')).toContain('服务/组件名称不能为空');
    expect(container.textContent ?? '').not.toContain('规划概览与校验');
  });

  test('添加与删除端口行', () => {
    const { container, getByText } = render(<PortPlanningGenerator />);
    fireEvent.click(getByText('添加端口'));
    expect(container.textContent ?? '').toContain('共 6 条');
    expect(container.textContent ?? '').toContain('端口不能为空');
    const deleteBtns = Array.from(container.querySelectorAll('button')).filter((b) => b.textContent === '删除');
    fireEvent.click(deleteBtns[deleteBtns.length - 1]);
    expect(container.textContent ?? '').toContain('共 5 条');
    expect(container.textContent ?? '').not.toContain('端口不能为空');
  });
});
