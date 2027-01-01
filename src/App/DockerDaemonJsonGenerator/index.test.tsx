import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import DockerDaemonJsonGenerator from './index';

jest.mock('../../lib', () => ({
  ...(jest.requireActual('../../lib') as Record<string, unknown>),
  copyTextToClipboard: jest.fn().mockResolvedValue(undefined),
}));

afterEach(() => cleanup());

const norm = (s: string) => s.replace(/\s+/g, '');
const pres = (c: HTMLElement) => Array.from(c.querySelectorAll('pre')).map((p) => p.textContent ?? '');

describe('DockerDaemonJsonGenerator 页面', () => {
  test('渲染默认配置与说明', () => {
    const { container } = render(<DockerDaemonJsonGenerator />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('Dockerdaemon.json生成器');
    expect(text).toContain('生成结果');
    expect(text).toContain('配置校验通过');
    expect(text).toContain('"data-root":"/var/lib/docker"');
    expect(text).toContain('"storage-driver":"overlay2"');
    expect(text).toContain('"log-driver":"json-file"');
    expect(text).toContain('"max-size":"100m"');
    expect(text).toContain('"max-file":"3"');
    expect(text).toContain('"live-restore":true');
    expect(text).toContain('已启用live-restore');
    const all = pres(container).join('\n');
    expect(all).toContain('"data-root": "/var/lib/docker"');
    expect(all).toContain('"max-size": "100m"');
  });

  test('切换预设后生成配置与风险变化', () => {
    const { container, getByText } = render(<DockerDaemonJsonGenerator />);
    fireEvent.click(getByText('K8s 节点'));
    let text = norm(container.textContent ?? '');
    expect(text).toContain('"exec-opts":["native.cgroupdriver=systemd"]');
    expect(text).toContain('"userland-proxy":false');
    expect(text).toContain('"base":"10.20.0.0/16"');
    expect(text).toContain('"size":24');
    expect(text).toContain('关闭userland-proxy');

    fireEvent.click(getByText('日志轮转与磁盘保护'));
    text = norm(container.textContent ?? '');
    expect(text).toContain('"max-file":"5"');

    fireEvent.click(getByText('安全加固'));
    text = norm(container.textContent ?? '');
    expect(text).toContain('"log-driver":"local"');
    expect(text).toContain('"no-new-privileges":true');
    expect(text).toContain('"metrics-addr":"127.0.0.1:9323"');
    expect(text).toContain('"experimental":true');
    expect(text).toContain('"default-ulimits"');
    expect(text).toContain('已开启metrics-addr');

    fireEvent.click(getByText('镜像加速与日志轮转'));
    text = norm(container.textContent ?? '');
    expect(text).toContain('"registry-mirrors":["https://docker.m.daocloud.io","https://dockerproxy.com"]');
    expect(text).toContain('"dns":["223.5.5.5","119.29.29.29"]');
  });

  test('部署步骤与校验排查标签页内容', () => {
    const { container, getByText } = render(<DockerDaemonJsonGenerator />);
    fireEvent.click(getByText('部署步骤'));
    let all = pres(container).join('\n');
    expect(all).toContain('sudo dockerd --validate --config-file /etc/docker/daemon.json');
    expect(all).toContain('sudo systemctl daemon-reload && sudo systemctl restart docker');
    expect(all).toContain('docker info --format');

    fireEvent.click(getByText('校验与排查'));
    all = pres(container).join('\n');
    expect(all).toContain('sudo du -sh /var/lib/docker');
    expect(all).toContain('grep -R "ExecStart" /etc/systemd/system/docker.service.d/');
    expect(all).toContain('journalctl -u docker -n 100 --no-pager');
  });

  test('非法输入显示错误且不渲染结果', () => {
    const { container, getByDisplayValue, queryByText } = render(<DockerDaemonJsonGenerator />);
    fireEvent.change(getByDisplayValue('/var/lib/docker'), { target: { value: '' } });
    expect(norm(container.textContent ?? '')).toContain('数据目录（data-root）不能为空');
    expect(queryByText('生成结果')).toBeNull();

    fireEvent.change(getByDisplayValue('100m'), { target: { value: '100' } });
    const text = norm(container.textContent ?? '');
    expect(text).toContain('日志单文件上限max-size格式无效');
    expect(queryByText('生成结果')).toBeNull();
  });

  test('地址池 size 超出范围时提示错误', () => {
    const { container, getByDisplayValue, getByText, queryByText } = render(<DockerDaemonJsonGenerator />);
    fireEvent.click(getByText('K8s 节点'));
    expect(queryByText('生成结果')).toBeTruthy();
    fireEvent.change(getByDisplayValue('24'), { target: { value: '12' } });
    expect(norm(container.textContent ?? '')).toContain('默认地址池子网大小size必须为16到32之间的整数');
    expect(queryByText('生成结果')).toBeNull();
  });
});
