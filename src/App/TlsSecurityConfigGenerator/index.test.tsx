import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import TlsSecurityConfigGenerator from './index';

jest.mock('../../lib', () => ({
  ...(jest.requireActual('../../lib') as Record<string, unknown>),
  copyTextToClipboard: jest.fn().mockResolvedValue(undefined),
}));

afterEach(() => cleanup());

const norm = (s: string) => s.replace(/\s+/g, '');

describe('TlsSecurityConfigGenerator 页面', () => {
  test('渲染默认配置与说明', () => {
    const { container, getByText } = render(<TlsSecurityConfigGenerator />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('TLS安全配置生成器');
    expect(text).toContain('场景预设');
    expect(text).toContain('生成结果');
    expect(text).toContain('#/etc/nginx/conf.d/example.com.conf');
    expect(text).toContain('ssl_protocolsTLSv1.2TLSv1.3;');
    expect(text).toContain('Strict-Transport-Security"max-age=31536000"');
    expect(text).toContain('校验与提示');
    expect(text).toContain('配置检查通过');
    expect(text).toContain('配置说明');
    expect(getByText('Nginx 配置')).toBeInTheDocument();

    fireEvent.click(getByText('Apache 配置'));
    expect(container.textContent).toContain('<VirtualHost *:443>');
    expect(container.textContent).toContain('SSLProtocol all -SSLv3 -TLSv1 -TLSv1.1');

    fireEvent.click(getByText('生成与验证'));
    expect(container.textContent).toContain('openssl dhparam -out /etc/ssl/certs/dhparam.pem 2048');
    expect(container.textContent).toContain('nmap --script ssl-enum-ciphers');
  });

  test('切换预设与 HSTS 选项后结果变化', () => {
    const { container, getByText } = render(<TlsSecurityConfigGenerator />);
    fireEvent.click(getByText('严格安全（仅 TLS 1.3）'));
    let text = norm(container.textContent ?? '');
    expect(text).toContain('ssl_protocolsTLSv1.3;');
    expect(text).toContain('max-age=63072000;includeSubDomains');
    expect(text).toContain('仅启用TLS1.3');

    fireEvent.click(getByText('内部服务 mTLS'));
    text = norm(container.textContent ?? '');
    expect(text).toContain('ssl_verify_clienton;');
    expect(text).toContain('server_nameapi.internal.example;');
    expect(text).toContain('#HSTS已关闭');
    expect(text).toContain('已启用双向TLS');

    fireEvent.click(getByText('启用 HSTS（Strict-Transport-Security）'));
    text = norm(container.textContent ?? '');
    expect(text).toContain('add_headerStrict-Transport-Security');
  });

  test('非法输入显示错误且不渲染结果', () => {
    const { container, getByDisplayValue, queryByText } = render(<TlsSecurityConfigGenerator />);
    fireEvent.change(getByDisplayValue('example.com'), { target: { value: '' } });
    const text = norm(container.textContent ?? '');
    expect(text).toContain('域名/主机名不能为空');
    expect(text).toContain('参数有误');
    expect(queryByText('生成结果')).toBeNull();
    expect(queryByText('配置说明')).toBeInTheDocument();
  });

  test('端口非法提示错误', () => {
    const { container, getByDisplayValue } = render(<TlsSecurityConfigGenerator />);
    fireEvent.change(getByDisplayValue('443'), { target: { value: '99999' } });
    expect(norm(container.textContent ?? '')).toContain('HTTPS监听端口必须为1-65535的整数');
  });
});
