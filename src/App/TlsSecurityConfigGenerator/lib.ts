// TLS 安全配置生成: 生成 Nginx / Apache 的现代 TLS 配置, 覆盖协议、套件、HSTS、OCSP、HTTP/2、mTLS 与验证命令
export type TlsProfile = 'modern' | 'strict' | 'compat' | 'tls12';
export type RiskLevel = 'high' | 'medium' | 'low';

export interface TlsInput {
  domains: string;
  port: string;
  profile: TlsProfile;
  certPath: string;
  keyPath: string;
  chainPath: string;
  redirect80: boolean;
  http2: boolean;
  hstsEnabled: boolean;
  hstsMaxAge: string;
  hstsSubdomains: boolean;
  hstsPreload: boolean;
  ocsp: boolean;
  resolver: string;
  mtls: boolean;
  mtlsCa: string;
}

export interface TlsRisk {
  level: RiskLevel;
  text: string;
  vars?: Record<string, string | number>;
}

export interface TlsPreset {
  key: string;
  label: string;
  desc: string;
  patch: Partial<TlsInput>;
}

export const TLS_PROFILE_LABEL: Record<TlsProfile, string> = {
  modern: '现代（推荐）：TLS 1.2 + TLS 1.3',
  strict: '严格：仅 TLS 1.3',
  compat: '兼容旧客户端：TLS 1.2 + TLS 1.3',
  tls12: '仅 TLS 1.2（极旧系统兼容）',
};

export const TLS_PROFILE_OPTIONS: TlsProfile[] = [ 'modern', 'strict', 'compat', 'tls12' ];

export const MODERN_CIPHERS = [
  'ECDHE-ECDSA-AES128-GCM-SHA256',
  'ECDHE-RSA-AES128-GCM-SHA256',
  'ECDHE-ECDSA-AES256-GCM-SHA384',
  'ECDHE-RSA-AES256-GCM-SHA384',
  'ECDHE-ECDSA-CHACHA20-POLY1305',
  'ECDHE-RSA-CHACHA20-POLY1305',
  'DHE-RSA-AES128-GCM-SHA256',
  'DHE-RSA-AES256-GCM-SHA384',
  'DHE-RSA-CHACHA20-POLY1305',
].join(':');

export const COMPAT_CBC_CIPHERS = [
  'ECDHE-ECDSA-AES128-SHA256',
  'ECDHE-RSA-AES128-SHA256',
  'ECDHE-ECDSA-AES256-SHA384',
  'ECDHE-RSA-AES256-SHA384',
  'DHE-RSA-AES128-SHA256',
  'DHE-RSA-AES256-SHA256',
  'ECDHE-RSA-AES128-SHA',
  'ECDHE-RSA-AES256-SHA',
].join(':');

export const TLS13_SUITES = 'TLS_AES_256_GCM_SHA384:TLS_CHACHA20_POLY1305_SHA256:TLS_AES_128_GCM_SHA256';

export const DEFAULT_TLS_INPUT: TlsInput = {
  domains: 'example.com',
  port: '443',
  profile: 'modern',
  certPath: '/etc/ssl/certs/fullchain.pem',
  keyPath: '/etc/ssl/private/privkey.pem',
  chainPath: '/etc/ssl/certs/chain.pem',
  redirect80: true,
  http2: true,
  hstsEnabled: true,
  hstsMaxAge: '31536000',
  hstsSubdomains: false,
  hstsPreload: false,
  ocsp: true,
  resolver: '223.5.5.5 119.29.29.29',
  mtls: false,
  mtlsCa: '/etc/ssl/certs/client-ca.pem',
};

export const TLS_PRESETS: TlsPreset[] = [
  {
    key: 'public',
    label: '公网 HTTPS 站点（推荐）',
    desc: 'TLS 1.2+1.3 · HSTS · OCSP · HTTP/2 · 80 跳转 HTTPS',
    patch: { ...DEFAULT_TLS_INPUT },
  },
  {
    key: 'letsencrypt',
    label: "Let's Encrypt 站点",
    desc: '使用 /etc/letsencrypt 证书路径 · 多域名',
    patch: {
      domains: 'example.com, www.example.com',
      port: '443',
      profile: 'modern',
      certPath: '/etc/letsencrypt/live/example.com/fullchain.pem',
      keyPath: '/etc/letsencrypt/live/example.com/privkey.pem',
      chainPath: '/etc/letsencrypt/live/example.com/chain.pem',
      redirect80: true, http2: true,
      hstsEnabled: true, hstsMaxAge: '31536000', hstsSubdomains: false, hstsPreload: false,
      ocsp: true, resolver: '223.5.5.5 119.29.29.29',
      mtls: false, mtlsCa: '/etc/ssl/certs/client-ca.pem',
    },
  },
  {
    key: 'mtls',
    label: '内部服务 mTLS',
    desc: '客户端证书双向校验 · 内网域名 · 关闭 OCSP/HSTS',
    patch: {
      domains: 'api.internal.example',
      port: '443',
      profile: 'modern',
      certPath: '/etc/ssl/certs/internal-fullchain.pem',
      keyPath: '/etc/ssl/private/internal-privkey.pem',
      chainPath: '/etc/ssl/certs/internal-chain.pem',
      redirect80: true, http2: true,
      hstsEnabled: false, hstsMaxAge: '31536000', hstsSubdomains: false, hstsPreload: false,
      ocsp: false, resolver: '223.5.5.5 119.29.29.29',
      mtls: true, mtlsCa: '/etc/ssl/certs/client-ca.pem',
    },
  },
  {
    key: 'strict',
    label: '严格安全（仅 TLS 1.3）',
    desc: 'TLS 1.3 only · HSTS 2 年 + includeSubDomains',
    patch: {
      domains: 'example.com',
      port: '443',
      profile: 'strict',
      certPath: '/etc/ssl/certs/fullchain.pem',
      keyPath: '/etc/ssl/private/privkey.pem',
      chainPath: '/etc/ssl/certs/chain.pem',
      redirect80: true, http2: true,
      hstsEnabled: true, hstsMaxAge: '63072000', hstsSubdomains: true, hstsPreload: false,
      ocsp: true, resolver: '223.5.5.5 119.29.29.29',
      mtls: false, mtlsCa: '/etc/ssl/certs/client-ca.pem',
    },
  },
  {
    key: 'compat',
    label: '旧客户端兼容',
    desc: '兼容部分 CBC 套件 · HSTS 180 天',
    patch: {
      domains: 'example.com',
      port: '443',
      profile: 'compat',
      certPath: '/etc/ssl/certs/fullchain.pem',
      keyPath: '/etc/ssl/private/privkey.pem',
      chainPath: '/etc/ssl/certs/chain.pem',
      redirect80: true, http2: true,
      hstsEnabled: true, hstsMaxAge: '15552000', hstsSubdomains: false, hstsPreload: false,
      ocsp: true, resolver: '223.5.5.5 119.29.29.29',
      mtls: false, mtlsCa: '/etc/ssl/certs/client-ca.pem',
    },
  },
];

const DOMAIN_RE = /^(\*\.)?([A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,}$/;

/** 解析域名列表, 支持逗号或空格分隔与 *. 通配符 */
export function parseDomains(raw: string): { domains: string[]; invalid: string[]; } {
  const parts = raw.trim().split(/[\s,]+/).filter(Boolean);
  const domains: string[] = [];
  const invalid: string[] = [];
  for (const p of parts) {
    if (DOMAIN_RE.test(p)) domains.push(p);
    else invalid.push(p);
  }
  return { domains, invalid };
}

function isValidIPv4(s: string): boolean {
  const parts = s.split('.');
  if (parts.length !== 4) return false;
  return parts.every((p) => /^\d{1,3}$/.test(p) && Number(p) >= 0 && Number(p) <= 255);
}

function isValidIPv6(s: string): boolean {
  if (!s.includes(':')) return false;
  return /^[0-9A-Fa-f:]+$/.test(s) && s.split('::').length <= 3;
}

export function isValidIp(s: string): boolean {
  return isValidIPv4(s) || isValidIPv6(s);
}

export function isAbsolutePath(p: string): boolean {
  return p.startsWith('/') && !/\s/.test(p) && p.length > 1;
}

export function parseResolvers(raw: string): { ips: string[]; invalid: string[]; } {
  const parts = raw.trim().split(/\s+/).filter(Boolean);
  const ips: string[] = [];
  const invalid: string[] = [];
  for (const p of parts) {
    if (isValidIp(p)) ips.push(p);
    else invalid.push(p);
  }
  return { ips, invalid };
}

/** 校验输入参数 */
export function validateTls(inp: TlsInput): string[] {
  const errors: string[] = [];
  const dom = parseDomains(inp.domains);
  if (dom.domains.length === 0 && dom.invalid.length === 0) {
    errors.push('域名 / 主机名不能为空');
  }
  if (dom.invalid.length > 0) {
    errors.push('域名格式无效（仅支持合规域名与 *.example.com 通配符，多个用逗号或空格分隔）');
  }
  const portNum = Number(inp.port);
  if (!/^\d+$/.test(inp.port.trim()) || !Number.isInteger(portNum) || portNum < 1 || portNum > 65535) {
    errors.push('HTTPS 监听端口必须为 1-65535 的整数');
  }
  if (!isAbsolutePath(inp.certPath.trim())) {
    errors.push('证书链文件路径必须以 / 开头的绝对路径（不能包含空白字符）');
  }
  if (!isAbsolutePath(inp.keyPath.trim())) {
    errors.push('私钥文件路径必须以 / 开头的绝对路径（不能包含空白字符）');
  }
  if (inp.certPath.trim() && inp.certPath.trim() === inp.keyPath.trim()) {
    errors.push('证书链与私钥文件路径不能相同');
  }
  if (inp.ocsp && !isAbsolutePath(inp.chainPath.trim())) {
    errors.push('OCSP 信任链路径必须以 / 开头的绝对路径');
  }
  if (inp.mtls && !isAbsolutePath(inp.mtlsCa.trim())) {
    errors.push('mTLS 客户端 CA 证书路径必须以 / 开头的绝对路径');
  }
  if (inp.ocsp) {
    const res = parseResolvers(inp.resolver);
    if (res.ips.length === 0 && res.invalid.length === 0) {
      errors.push('OCSP DNS resolver 不能为空');
    }
    if (res.invalid.length > 0) {
      errors.push('OCSP DNS resolver 格式无效（需为空格分隔的 IP 地址）');
    }
  }
  if (inp.hstsEnabled) {
    const age = inp.hstsMaxAge.trim();
    if (!/^\d+$/.test(age) || Number(age) <= 0) {
      errors.push('HSTS max-age 必须为正整数（秒）');
    } else if (inp.hstsPreload && (Number(age) < 31536000 || !inp.hstsSubdomains)) {
      errors.push('启用 preload 需要 max-age 不少于 31536000 秒并勾选 includeSubDomains');
    }
  }
  return errors;
}

function firstDomain(inp: TlsInput): string {
  const dom = parseDomains(inp.domains).domains;
  return dom[0] ?? 'example.com';
}

function allDomains(inp: TlsInput): string[] {
  const dom = parseDomains(inp.domains).domains;
  return dom.length > 0 ? dom : [ 'example.com' ];
}

function safePort(inp: TlsInput): string {
  const n = Number(inp.port);
  return Number.isInteger(n) && n >= 1 && n <= 65535 ? String(n) : '443';
}

function safeMaxAge(inp: TlsInput): string {
  return /^\d+$/.test(inp.hstsMaxAge.trim()) ? inp.hstsMaxAge.trim() : '31536000';
}

function hstsValue(inp: TlsInput): string {
  let v = `max-age=${safeMaxAge(inp)}`;
  if (inp.hstsSubdomains) v += '; includeSubDomains';
  if (inp.hstsPreload) v += '; preload';
  return v;
}

function cipherList(profile: TlsProfile): string {
  return profile === 'compat' ? `${MODERN_CIPHERS}:${COMPAT_CBC_CIPHERS}` : MODERN_CIPHERS;
}

function nginxProfileBlock(inp: TlsInput): string[] {
  const lines: string[] = [];
  const p = inp.profile;
  const protocols = p === 'strict' ? 'TLSv1.3' : p === 'tls12' ? 'TLSv1.2' : 'TLSv1.2 TLSv1.3';
  lines.push('    # 协议与加密套件');
  lines.push(`    ssl_protocols ${protocols};`);
  if (p !== 'strict') {
    lines.push(`    ssl_ciphers '${cipherList(p)}';`);
    lines.push(`    ssl_prefer_server_ciphers ${p === 'compat' || p === 'tls12' ? 'on' : 'off'};`);
  }
  lines.push('    ssl_ecdh_curve X25519:prime256v1:secp384r1;');
  if (p !== 'strict') {
    lines.push('    ssl_dhparam /etc/ssl/certs/dhparam.pem;   # 生成命令见「生成与验证」标签页');
  }
  if (p === 'strict' || p === 'modern' || p === 'compat') {
    lines.push('    # TLS 1.3 套件（OpenSSL 1.1.1+ 默认已启用强套件；Nginx 1.19.4+ 可取消下一行注释显式指定）');
    lines.push(`    # ssl_conf_command Ciphersuites ${TLS13_SUITES};`);
  }
  lines.push('    # 会话缓存与票据');
  lines.push('    ssl_session_cache shared:SSL:10m;');
  lines.push('    ssl_session_timeout 1d;');
  lines.push('    ssl_session_tickets off;');
  return lines;
}

/** 生成 Nginx server 配置片段 */
export function buildNginxConfig(inp: TlsInput): string {
  const domains = allDomains(inp);
  const first = firstDomain(inp);
  const port = safePort(inp);
  const fileBase = first.replace(/^\*\./, 'wildcard.');
  const lines: string[] = [];
  lines.push(`# /etc/nginx/conf.d/${fileBase}.conf`);
  lines.push('# 由 GeekIt 极客在线工具箱「TLS 安全配置生成器」生成');
  lines.push(`# 配置档案：${TLS_PROFILE_LABEL[inp.profile]}`);

  if (inp.redirect80) {
    const target = port === '443' ? 'https://$host$request_uri' : `https://$host:${port}$request_uri`;
    lines.push('server {');
    lines.push('    listen 80;');
    lines.push('    listen [::]:80;');
    lines.push(`    server_name ${domains.join(' ')};`);
    lines.push(`    return 301 ${target};`);
    lines.push('}');
  }

  lines.push('server {');
  lines.push(`    listen ${port} ssl;`);
  lines.push(`    listen [::]:${port} ssl;`);
  if (inp.http2) {
    lines.push(`    http2 on;   # Nginx < 1.25.1 请删除本行，并将 listen 改为 listen ${port} ssl http2;`);
  }
  lines.push(`    server_name ${domains.join(' ')};`);
  lines.push(`    ssl_certificate ${inp.certPath.trim() || '/etc/ssl/certs/fullchain.pem'};`);
  lines.push(`    ssl_certificate_key ${inp.keyPath.trim() || '/etc/ssl/private/privkey.pem'};`);
  lines.push(...nginxProfileBlock(inp));

  if (inp.ocsp) {
    const res = parseResolvers(inp.resolver).ips;
    lines.push('    # OCSP Stapling（需服务器可访问 CA 的 OCSP 响应）');
    lines.push('    ssl_stapling on;');
    lines.push('    ssl_stapling_verify on;');
    lines.push(`    ssl_trusted_certificate ${inp.chainPath.trim() || '/etc/ssl/certs/chain.pem'};`);
    lines.push(`    resolver ${res.length > 0 ? res.join(' ') : '223.5.5.5 119.29.29.29'} valid=300s;`);
    lines.push('    resolver_timeout 5s;');
  } else {
    lines.push('    # OCSP Stapling 已关闭');
  }

  if (inp.hstsEnabled) {
    lines.push('    # HSTS（确认所有子域均支持 HTTPS 后再考虑 includeSubDomains / preload）');
    lines.push(`    add_header Strict-Transport-Security "${hstsValue(inp)}" always;`);
  } else {
    lines.push('    # HSTS 已关闭');
  }

  if (inp.mtls) {
    lines.push('    # 双向 TLS（mTLS，校验客户端证书）');
    lines.push(`    ssl_client_certificate ${inp.mtlsCa.trim() || '/etc/ssl/certs/client-ca.pem'};`);
    lines.push('    ssl_verify_client on;');
    lines.push('    ssl_verify_depth 2;');
  }

  lines.push('    location / {');
  lines.push('        # 在此放置你的反向代理或静态资源配置，例如：');
  lines.push('        # proxy_pass http://127.0.0.1:8080;');
  lines.push('        # proxy_set_header Host $host;');
  lines.push('        # proxy_set_header X-Forwarded-Proto $scheme;');
  lines.push('        # proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;');
  lines.push('    }');
  lines.push('}');
  return lines.join('\n');
}

/** 生成 Apache VirtualHost 配置 */
export function buildApacheConfig(inp: TlsInput): string {
  const domains = allDomains(inp);
  const first = firstDomain(inp);
  const rest = domains.slice(1);
  const port = safePort(inp);
  const fileBase = first.replace(/^\*\./, 'wildcard.');
  const lines: string[] = [];
  lines.push(`# /etc/apache2/sites-available/${fileBase}.conf`);
  lines.push('# 由 GeekIt 极客在线工具箱「TLS 安全配置生成器」生成');
  lines.push(`# 配置档案：${TLS_PROFILE_LABEL[inp.profile]}`);

  if (inp.redirect80) {
    const target = port === '443' ? `https://${first}$request_uri` : `https://${first}:${port}$request_uri`;
    lines.push('<VirtualHost *:80>');
    lines.push(`    ServerName ${first}`);
    if (rest.length > 0) lines.push(`    ServerAlias ${rest.join(' ')}`);
    lines.push(`    Redirect permanent / ${target}`);
    lines.push('</VirtualHost>');
  }

  lines.push(`<VirtualHost *:${port}>`);
  lines.push(`    ServerName ${first}`);
  if (rest.length > 0) lines.push(`    ServerAlias ${rest.join(' ')}`);
  lines.push('    SSLEngine on');
  lines.push(`    SSLCertificateFile ${inp.certPath.trim() || '/etc/ssl/certs/fullchain.pem'}`);
  lines.push(`    SSLCertificateKeyFile ${inp.keyPath.trim() || '/etc/ssl/private/privkey.pem'}`);
  lines.push(`    SSLCertificateChainFile ${inp.chainPath.trim() || '/etc/ssl/certs/chain.pem'}`);

  lines.push('    # 协议与加密套件');
  if (inp.profile === 'strict') {
    lines.push('    SSLProtocol -all +TLSv1.3');
    lines.push('    # TLS 1.3 套件由 OpenSSL 默认强套件管理，无需配置 SSLCipherSuite');
  } else {
    const proto = inp.profile === 'tls12' ? '-all +TLSv1.2' : 'all -SSLv3 -TLSv1 -TLSv1.1';
    lines.push(`    SSLProtocol ${proto}`);
    lines.push(`    SSLCipherSuite ${cipherList(inp.profile)}`);
    lines.push(`    SSLHonorCipherOrder ${inp.profile === 'compat' || inp.profile === 'tls12' ? 'on' : 'off'}`);
    lines.push('    SSLOpenSSLConfCmd DHParameters /etc/ssl/certs/dhparam.pem');
  }
  lines.push('    SSLOpenSSLConfCmd Curves X25519:prime256v1:secp384r1');
  if (inp.http2) lines.push('    Protocols h2 http/1.1');
  lines.push('    # 会话缓存与票据');
  lines.push('    SSLSessionCache shmcb:/var/cache/apache2/ssl_scache(512000)');
  lines.push('    SSLSessionCacheTimeout 86400');
  lines.push('    SSLSessionTickets off');

  if (inp.ocsp) {
    lines.push('    # OCSP Stapling');
    lines.push('    SSLUseStapling on');
    lines.push('    SSLStaplingCache shmcb:/var/run/ocsp(128000)');
    lines.push('    SSLStaplingResponderTimeout 5');
    lines.push('    SSLStaplingReturnResponderErrors off');
  } else {
    lines.push('    # OCSP Stapling 已关闭');
  }

  if (inp.hstsEnabled) {
    lines.push('    # HSTS（确认所有子域均支持 HTTPS 后再考虑 includeSubDomains / preload）');
    lines.push(`    Header always set Strict-Transport-Security "${hstsValue(inp)}"`);
  } else {
    lines.push('    # HSTS 已关闭');
  }

  if (inp.mtls) {
    lines.push('    # 双向 TLS（mTLS，校验客户端证书）');
    lines.push('    SSLVerifyClient require');
    lines.push('    SSLVerifyDepth 2');
    lines.push(`    SSLCACertificateFile ${inp.mtlsCa.trim() || '/etc/ssl/certs/client-ca.pem'}`);
  }

  lines.push('    # 在此放置你的站点配置，例如：');
  lines.push('    # DocumentRoot /var/www/html');
  lines.push('    # ProxyPass / http://127.0.0.1:8080/');
  lines.push('</VirtualHost>');
  return lines.join('\n');
}

/** 生成与验证命令 */
export function buildVerifyCommands(inp: TlsInput): string {
  const first = firstDomain(inp);
  const port = safePort(inp);
  const cert = inp.certPath.trim() || '/etc/ssl/certs/fullchain.pem';
  const key = inp.keyPath.trim() || '/etc/ssl/private/privkey.pem';
  const tls12Line = inp.profile === 'strict' ? '（仅 TLS 1.3 档案，应失败）' : '（应成功）';
  const tls13Line = inp.profile === 'tls12' ? '（仅 TLS 1.2 档案，应失败）' : '（应成功）';
  const lines: string[] = [];
  lines.push('# 1. 生成 DHE 参数（DHE 套件需要，生成耗时较长属正常现象）');
  lines.push('openssl dhparam -out /etc/ssl/certs/dhparam.pem 2048');
  lines.push('# 2. 检查证书与私钥是否匹配（下方两行输出应一致）');
  lines.push(`openssl x509 -noout -pubkey -in ${cert} | openssl sha256`);
  lines.push(`openssl pkey -pubout -in ${key} | openssl sha256`);
  lines.push('# 3. 查看证书有效期与主体');
  lines.push(`openssl x509 -in ${cert} -noout -dates -subject`);
  lines.push('# 4. 校验 Nginx / Apache 配置语法并热加载');
  lines.push('sudo nginx -t && sudo systemctl reload nginx');
  lines.push('sudo apachectl configtest && sudo systemctl reload apache2');
  lines.push(`# 5. 验证 TLS 1.2${tls12Line}`);
  lines.push(`openssl s_client -connect ${first}:${port} -servername ${first} -tls1_2 </dev/null`);
  lines.push(`# 6. 验证 TLS 1.3${tls13Line}`);
  lines.push(`openssl s_client -connect ${first}:${port} -servername ${first} -tls1_3 </dev/null`);
  lines.push('# 7. 验证已禁用旧协议（TLS 1.0/1.1 应失败）');
  lines.push(`openssl s_client -connect ${first}:${port} -servername ${first} -tls1_1 </dev/null`);
  lines.push('# 8. 验证 ALPN HTTP/2');
  lines.push(`openssl s_client -connect ${first}:${port} -servername ${first} -alpn h2 </dev/null`);
  lines.push('# 9. 枚举协议与加密套件');
  lines.push(`nmap --script ssl-enum-ciphers -p ${port} ${first}`);
  lines.push('# 10. 使用 testssl.sh 全面检测');
  lines.push(`./testssl.sh ${first}:${port}`);
  lines.push('# 11. 使用 sslscan 检查');
  lines.push(`sslscan ${first}:${port}`);
  lines.push('# 12. 检查 HSTS 响应头');
  lines.push(`curl -sI https://${first}:${port}/ | grep -i strict-transport-security`);
  lines.push('# 13. 检查 HTTP 跳转 HTTPS');
  lines.push(`curl -sI http://${first}/ | head -n 5`);
  lines.push('# 14. 检查证书到期时间');
  lines.push(`echo | openssl s_client -connect ${first}:${port} -servername ${first} 2>/dev/null | openssl x509 -noout -enddate`);
  return lines.join('\n');
}

/** 风险与安全提示 */
export function checkTlsRisks(inp: TlsInput): TlsRisk[] {
  const risks: TlsRisk[] = [];
  if (inp.profile === 'strict') {
    risks.push({ level: 'medium', text: '仅启用 TLS 1.3：部分旧客户端与中间设备不支持，请确认访问端兼容' });
  }
  if (inp.profile === 'compat') {
    risks.push({ level: 'medium', text: '兼容旧客户端档案包含 CBC 套件：存在弱套件风险，仅在确有旧客户端需求时使用' });
  }
  if (inp.profile === 'tls12') {
    risks.push({ level: 'medium', text: '仅启用 TLS 1.2：未提供 TLS 1.3 的安全与性能优势，建议逐步启用 TLS 1.3' });
  }
  if (!inp.hstsEnabled) {
    risks.push({ level: 'medium', text: '未启用 HSTS：客户端首次仍可能通过 HTTP 明文访问，建议启用 HSTS' });
  } else {
    const age = Number(safeMaxAge(inp));
    if (age < 15552000) {
      risks.push({ level: 'low', text: 'HSTS max-age 少于 180 天（15552000 秒），保护窗口较短，建议不少于 1 年' });
    }
  }
  if (inp.hstsEnabled && inp.hstsPreload) {
    risks.push({ level: 'medium', text: '已启用 HSTS preload：提交到浏览器预加载列表后难以快速撤回，请确认所有子域长期支持 HTTPS' });
  }
  if (inp.hstsEnabled && inp.hstsSubdomains) {
    risks.push({ level: 'low', text: '已启用 includeSubDomains：所有子域都必须支持 HTTPS，否则将无法访问' });
  }
  if (inp.mtls) {
    risks.push({ level: 'low', text: '已启用双向 TLS（mTLS）：所有客户端必须提供由指定 CA 签发的证书，请确认客户端证书分发与续期' });
  }
  if (!inp.ocsp) {
    risks.push({ level: 'low', text: '未启用 OCSP Stapling：客户端需自行查询证书吊销状态，握手延迟与隐私略有影响' });
  }
  if (!inp.redirect80) {
    risks.push({ level: 'low', text: '未启用 80 端口跳转 HTTPS：HTTP 访问不会被自动重定向，建议启用' });
  }
  return risks;
}

export function overallTlsRisk(risks: TlsRisk[]): RiskLevel {
  if (risks.some((x) => x.level === 'high')) return 'high';
  if (risks.some((x) => x.level === 'medium')) return 'medium';
  return 'low';
}

export const TLS_RISK_LABEL: Record<RiskLevel, string> = { high: '高', medium: '中', low: '低' };
