import { Alert, Button, Card, Checkbox, Input, Select, Space, Tabs, Tag, Typography, message } from 'antd';
import { useMemo, useState } from 'react';
import { copyTextToClipboard } from '../../lib';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import {
  DEFAULT_TLS_INPUT, TLS_PRESETS, TLS_PROFILE_LABEL, TLS_PROFILE_OPTIONS,
  TLS_RISK_LABEL, buildApacheConfig, buildNginxConfig, buildVerifyCommands,
  checkTlsRisks, overallTlsRisk, validateTls,
} from './lib';
import type { RiskLevel, TlsInput, TlsProfile } from './lib';

const { Text } = Typography;

const RISK_COLOR: Record<RiskLevel, string> = { high: 'red', medium: 'orange', low: 'green' };

const labelStyle: React.CSSProperties = { fontSize: 12, display: 'block', marginBottom: 4 };

const TlsSecurityConfigGenerator: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ inp, setInp ] = useState<TlsInput>(DEFAULT_TLS_INPUT);
  const [ tab, setTab ] = useState('nginx');
  const [ notice, contextHolder ] = message.useMessage();

  const patch = (p: Partial<TlsInput>) => setInp((c) => ({ ...c, ...p }));
  const errors = useMemo(() => validateTls(inp), [ inp ]);
  const nginx = useMemo(() => buildNginxConfig(inp), [ inp ]);
  const apache = useMemo(() => buildApacheConfig(inp), [ inp ]);
  const verify = useMemo(() => buildVerifyCommands(inp), [ inp ]);
  const risks = useMemo(() => checkTlsRisks(inp), [ inp ]);
  const level = overallTlsRisk(risks);

  const copy = (text: string) => {
    copyTextToClipboard(text);
    notice.success(t('已复制'));
  };

  const activeContent = tab === 'nginx' ? nginx : tab === 'apache' ? apache : verify;

  const preStyle: React.CSSProperties = {
    margin: 0, padding: 12, background: 'rgba(127,127,127,0.08)', borderRadius: 4,
    fontSize: 12, overflowX: 'auto', whiteSpace: 'pre',
  };

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      {contextHolder}
      <Alert
        type="info"
        showIcon
        message={t('TLS 安全配置生成器')}
        description={t('生成 Nginx / Apache 的现代 TLS 配置，覆盖协议、强加密套件、HSTS、OCSP Stapling、HTTP/2 与双向 TLS')}
      />

      <Card size="small" title={t('场景预设')}>
        <Space wrap size={[ 8, 8 ]}>
          {TLS_PRESETS.map((p) => (
            <Button key={p.key} title={t(p.desc)} onClick={() => setInp({ ...DEFAULT_TLS_INPUT, ...p.patch })}>
              {t(p.label)}
            </Button>
          ))}
        </Space>
      </Card>

      <Card size="small" title={t('域名、监听与证书')}>
        <Space wrap size={[ 16, 12 ]} style={{ width: '100%' }}>
          <span style={{ flex: 1, minWidth: 300 }}>
            <Text type="secondary" style={labelStyle}>{t('域名 / 主机名（逗号或空格分隔，支持 *.example.com）')}</Text>
            <Input value={inp.domains} onChange={(e) => patch({ domains: e.target.value })} />
          </span>
          <span>
            <Text type="secondary" style={labelStyle}>{t('HTTPS 监听端口')}</Text>
            <Input value={inp.port} style={{ width: 110 }} onChange={(e) => patch({ port: e.target.value })} />
          </span>
          <span>
            <Text type="secondary" style={labelStyle}>{t('TLS 安全档案')}</Text>
            <Select
              value={inp.profile}
              style={{ width: 320 }}
              onChange={(v: TlsProfile) => patch({ profile: v })}
              options={TLS_PROFILE_OPTIONS.map((p) => ({ value: p, label: t(TLS_PROFILE_LABEL[p]) }))}
            />
          </span>
        </Space>
        <Space wrap size={[ 16, 12 ]} style={{ width: '100%', marginTop: 12 }}>
          <span style={{ flex: 1, minWidth: 300 }}>
            <Text type="secondary" style={labelStyle}>{t('证书链文件（fullchain.crt/pem）')}</Text>
            <Input value={inp.certPath} onChange={(e) => patch({ certPath: e.target.value })} />
          </span>
          <span style={{ flex: 1, minWidth: 300 }}>
            <Text type="secondary" style={labelStyle}>{t('私钥文件（privkey.pem）')}</Text>
            <Input value={inp.keyPath} onChange={(e) => patch({ keyPath: e.target.value })} />
          </span>
        </Space>
        <div style={{ marginTop: 12 }}>
          <Text type="secondary" style={labelStyle}>{t('证书链 / OCSP 信任链路径')}</Text>
          <Input value={inp.chainPath} onChange={(e) => patch({ chainPath: e.target.value })} />
        </div>
        <Space wrap size={[ 24, 8 ]} style={{ marginTop: 12 }}>
          <Checkbox checked={inp.redirect80} onChange={(e) => patch({ redirect80: e.target.checked })}>
            {t('80 端口跳转 HTTPS')}
          </Checkbox>
          <Checkbox checked={inp.http2} onChange={(e) => patch({ http2: e.target.checked })}>
            {t('启用 HTTP/2')}
          </Checkbox>
        </Space>
        <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 8 }}>
          {t('启用 TLS 1.2 强 AEAD 套件与 TLS 1.3，兼顾安全性与主流客户端兼容。证书文件与私钥需使用绝对路径，并确保 Nginx / Apache 进程有读取权限（私钥通常 600，属主 root 或对应服务用户）；监听端口非 443 时跳转地址会自动带上端口。')}
        </Text>
      </Card>

      <Card size="small" title={t('HSTS、OCSP 与双向 TLS')}>
        <Space direction="vertical" size={12} style={{ width: '100%' }}>
          <div>
            <Checkbox checked={inp.hstsEnabled} onChange={(e) => patch({ hstsEnabled: e.target.checked })}>
              {t('启用 HSTS（Strict-Transport-Security）')}
            </Checkbox>
            <Space wrap size={[ 16, 8 ]} style={{ marginTop: 8 }}>
              <span>
                <Text type="secondary" style={labelStyle}>{t('max-age（秒）')}</Text>
                <Input value={inp.hstsMaxAge} style={{ width: 160 }} onChange={(e) => patch({ hstsMaxAge: e.target.value })} />
              </span>
              <Checkbox
                checked={inp.hstsSubdomains}
                onChange={(e) => patch({ hstsSubdomains: e.target.checked })}
              >
                {t('includeSubDomains')}
              </Checkbox>
              <Checkbox
                checked={inp.hstsPreload}
                onChange={(e) => patch({ hstsPreload: e.target.checked })}
              >
                {t('preload（谨慎启用）')}
              </Checkbox>
            </Space>
            <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 4 }}>
              {t('常用值：180 天 15552000、1 年 31536000、2 年 63072000 秒。启用 includeSubDomains 前确认所有子域都已支持 HTTPS；preload 提交后难以快速撤回。')}
            </Text>
          </div>
          <div>
            <Checkbox checked={inp.ocsp} onChange={(e) => patch({ ocsp: e.target.checked })}>
              {t('启用 OCSP Stapling')}
            </Checkbox>
            <div style={{ marginTop: 8 }}>
              <Text type="secondary" style={labelStyle}>{t('DNS resolver（空格分隔，用于校验 OCSP 响应）')}</Text>
              <Input value={inp.resolver} style={{ maxWidth: 420 }} onChange={(e) => patch({ resolver: e.target.value })} />
            </div>
            <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 4 }}>
              {t('Nginx 通过 ssl_stapling 与 ssl_trusted_certificate 配置；纯内网无法访问 CA OCSP 时可关闭。')}
            </Text>
          </div>
          <div>
            <Checkbox checked={inp.mtls} onChange={(e) => patch({ mtls: e.target.checked })}>
              {t('启用双向 TLS（mTLS，校验客户端证书）')}
            </Checkbox>
            {inp.mtls && (
              <div style={{ marginTop: 8 }}>
                <Text type="secondary" style={labelStyle}>{t('客户端 CA 证书路径')}</Text>
                <Input value={inp.mtlsCa} style={{ maxWidth: 420 }} onChange={(e) => patch({ mtlsCa: e.target.value })} />
              </div>
            )}
          </div>
        </Space>
      </Card>

      {errors.length > 0 ? (
        <Alert
          type="error"
          showIcon
          message={t('参数有误')}
          description={<ul style={{ margin: 0, paddingLeft: 18 }}>{errors.map((e) => <li key={e}>{t(e)}</li>)}</ul>}
        />
      ) : (
        <Alert
          type="success"
          showIcon
          message={t('校验与提示')}
          description={t('配置检查通过：域名、端口、证书路径、OCSP resolver 与 HSTS 参数均正常。应用前请先确认证书链完整、私钥权限正确，并使用配置测试命令校验语法。')}
        />
      )}

      {errors.length === 0 && (
        <>
          <Card
            size="small"
            title={t('生成结果')}
            extra={<Button type="primary" size="small" onClick={() => copy(activeContent)}>{t('复制')}</Button>}
          >
            <Tabs
              activeKey={tab}
              onChange={setTab}
              items={[
                { key: 'nginx', label: t('Nginx 配置'), children: <pre style={preStyle}>{nginx}</pre> },
                { key: 'apache', label: t('Apache 配置'), children: <pre style={preStyle}>{apache}</pre> },
                { key: 'verify', label: t('生成与验证'), children: <pre style={preStyle}>{verify}</pre> },
              ]}
            />
            <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 8 }}>
              {t('将对应配置片段合并到现有站点配置中，保留原有 location / 反代规则；修改后先执行语法检查再热加载，避免配置错误导致服务中断。')}
            </Text>
          </Card>

          <Card size="small" title={t('安全风险提示')}>
            <Space direction="vertical" size={6} style={{ width: '100%' }}>
              <div>
                <Text strong>{t('风险等级')}：</Text>
                <Tag color={RISK_COLOR[level]}>{t(TLS_RISK_LABEL[level])}</Tag>
              </div>
              {risks.length === 0 ? (
                <Text type="secondary">{t('未发现明显风险。应用前仍请使用配置测试命令校验语法，并定期检查证书到期时间。')}</Text>
              ) : (
                risks.map((x, i) => (
                  <div key={`${x.level}-${i}`}>
                    <Tag color={RISK_COLOR[x.level]}>{t(TLS_RISK_LABEL[x.level])}</Tag>
                    <Text>{tt(x.text, x.vars)}</Text>
                  </div>
                ))
              )}
            </Space>
          </Card>
        </>
      )}

      <Card size="small" title={t('配置说明')}>
        <ul style={{ margin: 0, paddingLeft: 18 }}>
          <li>{t('推荐同时启用 TLS 1.2 与 TLS 1.3，仅使用 AEAD 套件（AES-GCM / ChaCha20-Poly1305）与 ECDHE 前向保密；只有在明确旧客户端兼容需求时才使用「兼容旧客户端」或「仅 TLS 1.2」档案。')}</li>
          <li>{t('TLS 1.3 的加密套件由 OpenSSL 管理，Nginx 需 1.19.4+ 才支持 ssl_conf_command Ciphersuites；旧版本保持默认强套件即可，无需手动配置 ssl_ciphers。')}</li>
          <li>{t('DHE 套件需要 dhparam.pem，首次部署执行 openssl dhparam -out /etc/ssl/certs/dhparam.pem 2048；生成耗时较长属正常现象。')}</li>
          <li>{t('Nginx HTTP/2 在新版本使用 http2 on;（1.25.1+），旧版本需写成 listen 443 ssl http2;，请按实际 Nginx 版本调整。')}</li>
          <li>{t('HSTS 需要客户端先通过 HTTPS 访问过一次才会生效；includeSubDomains 会影响所有子域，preload 提交到浏览器列表后难以快速撤回，请谨慎评估。')}</li>
          <li>{t('OCSP Stapling 需要服务器能解析并访问 CA 的 OCSP 地址，证书链需完整；使用 Let\'s Encrypt 时 ssl_trusted_certificate 通常指向 chain.pem。')}</li>
          <li>{t('启用 mTLS 后所有客户端必须提供由指定 CA 签发的证书；如前置有负载均衡 / WAF 终止 TLS，mTLS 应在终止层而非后端重复配置，并注意传递真实客户端证书信息。')}</li>
          <li>{t('配置完成后用 openssl s_client、testssl.sh、sslscan 或 nmap --script ssl-enum-ciphers 验证协议、套件、证书链与 HSTS，并建立证书到期监控告警。')}</li>
        </ul>
      </Card>
    </Space>
  );
};

export default TlsSecurityConfigGenerator;
