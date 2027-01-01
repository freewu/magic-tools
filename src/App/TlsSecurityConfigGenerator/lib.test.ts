import {
  DEFAULT_TLS_INPUT, TLS_PRESETS, buildApacheConfig, buildNginxConfig, buildVerifyCommands,
  checkTlsRisks, isValidIp, overallTlsRisk, parseDomains, parseResolvers, validateTls,
} from './lib';
import type { TlsInput } from './lib';

const cfg = (patch: Partial<TlsInput> = {}): TlsInput => ({ ...DEFAULT_TLS_INPUT, ...patch });

describe('TlsSecurityConfigGenerator 解析与校验', () => {
  test('域名解析与 IP 校验', () => {
    expect(parseDomains('example.com, www.example.com')).toEqual({
      domains: [ 'example.com', 'www.example.com' ], invalid: [],
    });
    expect(parseDomains('*.example.com api.internal.example').domains).toEqual([ '*.example.com', 'api.internal.example' ]);
    expect(parseDomains('bad_domain example..com')).toEqual({
      domains: [], invalid: [ 'bad_domain', 'example..com' ],
    });
    expect(parseDomains('   ')).toEqual({ domains: [], invalid: [] });
    expect(isValidIp('223.5.5.5')).toBe(true);
    expect(isValidIp('256.1.1.1')).toBe(false);
    expect(isValidIp('2400:3200::1')).toBe(true);
    expect(parseResolvers('223.5.5.5 119.29.29.29').ips).toEqual([ '223.5.5.5', '119.29.29.29' ]);
    expect(parseResolvers('1.1.1.1 bad').invalid).toEqual([ 'bad' ]);
  });

  test('默认输入通过校验', () => {
    expect(validateTls(DEFAULT_TLS_INPUT)).toEqual([]);
  });

  test('域名、端口与路径错误', () => {
    expect(validateTls(cfg({ domains: '' })).join(' ')).toContain('不能为空');
    expect(validateTls(cfg({ domains: 'bad_domain' })).join(' ')).toContain('域名格式无效');
    expect(validateTls(cfg({ port: '0' })).join(' ')).toContain('1-65535');
    expect(validateTls(cfg({ port: '70000' })).join(' ')).toContain('1-65535');
    expect(validateTls(cfg({ port: 'abc' })).join(' ')).toContain('1-65535');
    expect(validateTls(cfg({ certPath: 'certs/fullchain.pem' })).join(' ')).toContain('证书链文件路径');
    expect(validateTls(cfg({ keyPath: '/etc/ssl/private/priv key.pem' })).join(' ')).toContain('私钥文件路径');
    expect(validateTls(cfg({ certPath: '/etc/ssl/certs/a.pem', keyPath: '/etc/ssl/certs/a.pem' })).join(' ')).toContain('不能相同');
    expect(validateTls(cfg({ chainPath: 'chain.pem' })).join(' ')).toContain('OCSP 信任链路径');
  });

  test('OCSP resolver、HSTS 与 mTLS 错误', () => {
    expect(validateTls(cfg({ resolver: '' })).join(' ')).toContain('不能为空');
    expect(validateTls(cfg({ resolver: 'dns.google' })).join(' ')).toContain('resolver 格式无效');
    expect(validateTls(cfg({ hstsMaxAge: '0' })).join(' ')).toContain('正整数');
    expect(validateTls(cfg({ hstsMaxAge: 'abc' })).join(' ')).toContain('正整数');
    expect(validateTls(cfg({ hstsPreload: true })).join(' ')).toContain('preload');
    expect(validateTls(cfg({ hstsPreload: true, hstsSubdomains: true, hstsMaxAge: '15552000' })).join(' ')).toContain('preload');
    expect(validateTls(cfg({ hstsPreload: true, hstsSubdomains: true, hstsMaxAge: '31536000' }))).toEqual([]);
    expect(validateTls(cfg({ mtls: true, mtlsCa: 'client-ca.pem' })).join(' ')).toContain('mTLS 客户端 CA');
    expect(validateTls(cfg({ mtls: true, mtlsCa: '/etc/ssl/certs/client-ca.pem' }))).toEqual([]);
    expect(validateTls(cfg({ ocsp: false, resolver: '', chainPath: '' }))).toEqual([]);
  });
});

describe('TlsSecurityConfigGenerator 配置生成', () => {
  test('默认 Nginx 配置关键内容', () => {
    const out = buildNginxConfig(DEFAULT_TLS_INPUT);
    expect(out).toContain('# /etc/nginx/conf.d/example.com.conf');
    expect(out).toContain('# 配置档案：现代（推荐）：TLS 1.2 + TLS 1.3');
    expect(out).toContain('listen 443 ssl;');
    expect(out).toContain('http2 on;');
    expect(out).toContain('server_name example.com;');
    expect(out).toContain('ssl_certificate /etc/ssl/certs/fullchain.pem;');
    expect(out).toContain('ssl_certificate_key /etc/ssl/private/privkey.pem;');
    expect(out).toContain('ssl_protocols TLSv1.2 TLSv1.3;');
    expect(out).toContain("ssl_ciphers 'ECDHE-ECDSA-AES128-GCM-SHA256:");
    expect(out).toContain('ssl_prefer_server_ciphers off;');
    expect(out).toContain('ssl_ecdh_curve X25519:prime256v1:secp384r1;');
    expect(out).toContain('ssl_dhparam /etc/ssl/certs/dhparam.pem;');
    expect(out).toContain('ssl_session_tickets off;');
    expect(out).toContain('ssl_stapling on;');
    expect(out).toContain('ssl_trusted_certificate /etc/ssl/certs/chain.pem;');
    expect(out).toContain('resolver 223.5.5.5 119.29.29.29 valid=300s;');
    expect(out).toContain('add_header Strict-Transport-Security "max-age=31536000" always;');
    expect(out).toContain('return 301 https://$host$request_uri;');
    expect(out).not.toContain('ssl_verify_client');
  });

  test('端口、HSTS 选项与 mTLS 变化', () => {
    const out = buildNginxConfig(cfg({
      domains: '*.example.com www.example.com', port: '8443', profile: 'strict',
      hstsMaxAge: '63072000', hstsSubdomains: true, hstsPreload: true,
      mtls: true, mtlsCa: '/etc/ssl/certs/client-ca.pem',
    }));
    expect(out).toContain('# /etc/nginx/conf.d/wildcard.example.com.conf');
    expect(out).toContain('listen 8443 ssl;');
    expect(out).toContain('return 301 https://$host:8443$request_uri;');
    expect(out).toContain('ssl_protocols TLSv1.3;');
    expect(out).not.toContain('ssl_ciphers');
    expect(out).toContain('add_header Strict-Transport-Security "max-age=63072000; includeSubDomains; preload" always;');
    expect(out).toContain('ssl_client_certificate /etc/ssl/certs/client-ca.pem;');
    expect(out).toContain('ssl_verify_client on;');
    expect(out).toContain('server_name *.example.com www.example.com;');

    const off = buildNginxConfig(cfg({
      redirect80: false, http2: false, hstsEnabled: false, ocsp: false,
    }));
    expect(off).not.toContain('listen 80;');
    expect(off).not.toContain('http2 on;');
    expect(off).toContain('# HSTS 已关闭');
    expect(off).toContain('# OCSP Stapling 已关闭');
  });

  test('兼容档包含 CBC 套件且仅 TLS 1.2 档限制协议', () => {
    const compat = buildNginxConfig(cfg({ profile: 'compat' }));
    expect(compat).toContain('ECDHE-RSA-AES128-SHA256');
    expect(compat).toContain('ssl_prefer_server_ciphers on;');
    const tls12 = buildNginxConfig(cfg({ profile: 'tls12' }));
    expect(tls12).toContain('ssl_protocols TLSv1.2;');
    expect(tls12).not.toContain('TLSv1.3;');
  });

  test('Apache 配置', () => {
    const out = buildApacheConfig(cfg({ domains: 'example.com, www.example.com' }));
    expect(out).toContain('<VirtualHost *:80>');
    expect(out).toContain('ServerAlias www.example.com');
    expect(out).toContain('Redirect permanent / https://example.com$request_uri');
    expect(out).toContain('<VirtualHost *:443>');
    expect(out).toContain('SSLEngine on');
    expect(out).toContain('SSLProtocol all -SSLv3 -TLSv1 -TLSv1.1');
    expect(out).toContain('Protocols h2 http/1.1');
    expect(out).toContain('SSLUseStapling on');
    expect(out).toContain('Header always set Strict-Transport-Security "max-age=31536000"');
    const mtls = buildApacheConfig(cfg({ mtls: true }));
    expect(mtls).toContain('SSLVerifyClient require');
    expect(mtls).toContain('SSLCACertificateFile /etc/ssl/certs/client-ca.pem');
  });

  test('生成与验证命令', () => {
    const cmds = buildVerifyCommands(DEFAULT_TLS_INPUT);
    expect(cmds).toContain('openssl dhparam -out /etc/ssl/certs/dhparam.pem 2048');
    expect(cmds).toContain('sudo nginx -t && sudo systemctl reload nginx');
    expect(cmds).toContain('sudo apachectl configtest');
    expect(cmds).toContain('openssl s_client -connect example.com:443 -servername example.com -tls1_2');
    expect(cmds).toContain('openssl s_client -connect example.com:443 -servername example.com -tls1_3');
    expect(cmds).toContain('-alpn h2');
    expect(cmds).toContain('nmap --script ssl-enum-ciphers -p 443 example.com');
    expect(cmds).toContain('./testssl.sh example.com:443');
    expect(cmds).toContain('sslscan example.com:443');
    expect(cmds).toContain('grep -i strict-transport-security');
    expect(cmds).toContain('curl -sI http://example.com/');
    expect(cmds).toContain('openssl x509 -noout -enddate');
    expect(buildVerifyCommands(cfg({ profile: 'strict' }))).toContain('仅 TLS 1.3 档案，应失败');
  });
});

describe('TlsSecurityConfigGenerator 风险与预设', () => {
  test('默认无明显风险', () => {
    expect(checkTlsRisks(DEFAULT_TLS_INPUT)).toEqual([]);
    expect(overallTlsRisk([])).toBe('low');
  });

  test('档案与 HSTS 风险', () => {
    expect(checkTlsRisks(cfg({ profile: 'strict' })).some((x) => x.text.includes('仅启用 TLS 1.3'))).toBe(true);
    expect(checkTlsRisks(cfg({ profile: 'compat' })).some((x) => x.text.includes('CBC'))).toBe(true);
    expect(checkTlsRisks(cfg({ profile: 'tls12' })).some((x) => x.text.includes('仅启用 TLS 1.2'))).toBe(true);
    expect(checkTlsRisks(cfg({ hstsEnabled: false })).some((x) => x.text.includes('未启用 HSTS'))).toBe(true);
    expect(checkTlsRisks(cfg({ hstsMaxAge: '86400' })).some((x) => x.text.includes('少于 180 天'))).toBe(true);
    const pre = checkTlsRisks(cfg({ hstsSubdomains: true, hstsPreload: true, hstsMaxAge: '63072000' }));
    expect(pre.some((x) => x.text.includes('preload'))).toBe(true);
    expect(pre.some((x) => x.text.includes('includeSubDomains'))).toBe(true);
    expect(overallTlsRisk(pre)).toBe('medium');
  });

  test('其他开关风险与总体等级', () => {
    const risks = checkTlsRisks(cfg({ mtls: true, ocsp: false, redirect80: false }));
    expect(risks.some((x) => x.text.includes('双向 TLS'))).toBe(true);
    expect(risks.some((x) => x.text.includes('OCSP Stapling'))).toBe(true);
    expect(risks.some((x) => x.text.includes('80 端口跳转'))).toBe(true);
    expect(overallTlsRisk(risks)).toBe('low');
    expect(overallTlsRisk([ { level: 'high', text: 'h' }, { level: 'low', text: 'l' } ])).toBe('high');
  });

  test('全部预设合法', () => {
    expect(TLS_PRESETS.length).toBe(5);
    for (const p of TLS_PRESETS) {
      expect(validateTls(cfg(p.patch))).toEqual([]);
    }
    const mtls = checkTlsRisks(cfg(TLS_PRESETS[2].patch));
    expect(mtls.some((x) => x.text.includes('双向 TLS'))).toBe(true);
    expect(buildNginxConfig(cfg(TLS_PRESETS[1].patch))).toContain('/etc/letsencrypt/live/example.com/fullchain.pem');
    expect(buildNginxConfig(cfg(TLS_PRESETS[3].patch))).toContain('max-age=63072000; includeSubDomains');
  });
});
