import { Alert, Button, Card, Descriptions, Input, Select, Space, Spin, Tag, Typography, message } from 'antd';
import { useState } from 'react';
import { copyTextToClipboard } from '../../lib';
import { saveTextFile } from '../../lib/tauri';
import { useLocale } from '../../hook/locale-context';
import { u } from './lang';
import {
  DEFAULT_KEY_OPTIONS, generateSshKey, sshCryptoAvailable, sshKeyFileName,
} from './lib';
import type { EcdsaCurve, GeneratedKey, KeyKind, KeyOptions, RsaBits } from './lib';

const { Text } = Typography;
const { TextArea } = Input;

type AlgoKey = 'ed25519' | 'rsa-2048' | 'rsa-3072' | 'rsa-4096' | 'ecdsa-p256' | 'ecdsa-p384';

const ALGO_OPTIONS: Array<{ value: AlgoKey; label: string; desc: string }> = [
  { value: 'ed25519', label: 'Ed25519', desc: '推荐，密钥短、握手快，OpenSSH 6.5+ 支持' },
  { value: 'rsa-2048', label: 'RSA 2048', desc: '兼容性最好，老设备与旧系统也能用' },
  { value: 'rsa-3072', label: 'RSA 3072', desc: '强度更高，密钥文件更大一些' },
  { value: 'rsa-4096', label: 'RSA 4096', desc: '最高强度，生成与认证稍慢' },
  { value: 'ecdsa-p256', label: 'ECDSA P-256', desc: 'NIST P-256 曲线，密钥短、兼容性好' },
  { value: 'ecdsa-p384', label: 'ECDSA P-384', desc: 'NIST P-384 曲线，强度更高' },
];

const toKeyOptions = (algo: AlgoKey, comment: string): KeyOptions => {
  if (algo === 'ed25519') return { ...DEFAULT_KEY_OPTIONS, kind: 'ed25519', comment };
  if (algo.startsWith('rsa-')) {
    return { ...DEFAULT_KEY_OPTIONS, kind: 'rsa', rsaBits: Number(algo.slice(4)) as RsaBits, comment };
  }
  return { ...DEFAULT_KEY_OPTIONS, kind: 'ecdsa', ecdsaCurve: (algo === 'ecdsa-p384' ? 'P-384' : 'P-256') as EcdsaCurve, comment };
};

const SSHKeyGen: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const [ algo, setAlgo ] = useState<AlgoKey>('ed25519');
  const [ comment, setComment ] = useState('');
  const [ loading, setLoading ] = useState(false);
  const [ result, setResult ] = useState<GeneratedKey | null>(null);
  const [ notice, contextHolder ] = message.useMessage();

  const selected = ALGO_OPTIONS.find((o) => o.value === algo) ?? ALGO_OPTIONS[0];

  const generate = async () => {
    if (!sshCryptoAvailable()) {
      notice.error(t('当前环境不支持 WebCrypto，无法生成密钥'));
      return;
    }
    setLoading(true);
    try {
      const key = await generateSshKey(toKeyOptions(algo, comment));
      setResult(key);
      notice.success(t('密钥对已生成'));
    } catch (e) {
      notice.error(`${t('生成失败')}: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setLoading(false);
    }
  };

  const copy = (text: string, tip: string) => {
    copyTextToClipboard(text);
    notice.success(`${t(tip)} ${t('已复制')}`);
  };

  const save = async (name: string, content: string) => {
    const ok = await saveTextFile(name, content);
    if (ok) notice.success(t('已保存'));
  };

  const fileBase = result
    ? sshKeyFileName(result.kind as KeyKind, algo === 'ecdsa-p384' ? 'P-384' : 'P-256')
    : 'id_ed25519';

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      {contextHolder}
      <Alert
        type="info"
        showIcon
        message={t('SSH 密钥生成器')}
        description={t('在浏览器本地生成 Ed25519 / RSA / ECDSA 密钥对，输出 OpenSSH 公钥、私钥与 SHA256 指纹')}
      />

      <Alert
        type="warning"
        showIcon
        message={t('密钥使用浏览器 Web Crypto 接口在本机生成，私钥不会上传或经过任何服务器。请仍然在生成后立即保存，关闭或刷新页面即无法找回。')}
      />

      <Card size="small" title={t('密钥算法')}>
        <Space direction="vertical" size={12} style={{ width: '100%' }}>
          <Space wrap align="center">
            <Select<AlgoKey>
              style={{ width: 320 }}
              value={algo}
              onChange={setAlgo}
              options={ALGO_OPTIONS.map((o) => ({ value: o.value, label: `${o.label} — ${t(o.desc)}` }))}
            />
            <Tag color="blue">{t(selected.desc)}</Tag>
          </Space>
          <Space wrap align="center">
            <label>{t('注释（写入公钥末尾，便于识别）')}</label>
            <Input
              style={{ width: 280 }}
              placeholder="user@host"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              onPressEnter={generate}
            />
          </Space>
          <Space>
            <Button type="primary" loading={loading} onClick={generate}>{t('生成密钥对')}</Button>
            {loading && <Spin size="small" />}
          </Space>
        </Space>
      </Card>

      {result && (
        <>
          <Card size="small" title={t('生成结果')}>
            <Descriptions size="small" column={2}>
              <Descriptions.Item label={t('密钥类型')}>{result.keyType}</Descriptions.Item>
              <Descriptions.Item label={t('位数')}>{result.bits}</Descriptions.Item>
              <Descriptions.Item label={t('指纹')} span={2}>
                <Text code>{result.fingerprint}</Text>
                <Button size="small" style={{ marginLeft: 8 }} onClick={() => copy(result.fingerprint, '指纹')}>{t('复制指纹')}</Button>
              </Descriptions.Item>
            </Descriptions>
          </Card>

          <Card
            size="small"
            title={t('公钥')}
            extra={(
              <Space>
                <Button size="small" onClick={() => copy(result.publicKey, '公钥')}>{t('复制公钥')}</Button>
                <Button size="small" onClick={() => save(`${fileBase}.pub`, result.publicKey)}>{t('下载公钥')}</Button>
              </Space>
            )}
          >
            <TextArea readOnly rows={3} value={result.publicKey} style={{ fontFamily: 'monospace', fontSize: 12 }} />
          </Card>

          <Card
            size="small"
            title={t('私钥')}
            extra={(
              <Space>
                <Button size="small" onClick={() => copy(result.privateKey, '私钥')}>{t('复制私钥')}</Button>
                <Button size="small" onClick={() => save(fileBase, result.privateKey)}>{t('下载私钥')}</Button>
              </Space>
            )}
          >
            <TextArea readOnly rows={10} value={result.privateKey} style={{ fontFamily: 'monospace', fontSize: 12 }} />
            <Alert
              style={{ marginTop: 8 }}
              type="error"
              showIcon
              message={t('私钥一旦泄露等同于服务器权限泄露，请保存到安全位置并设置 600 权限。')}
            />
          </Card>
        </>
      )}

      <Card size="small" title={t('如何使用')}>
        <Space direction="vertical" size={6}>
          <Text>{t('1. 把私钥保存为本地文件，例如 ~/.ssh/id_ed25519，并执行 chmod 600 ~/.ssh/id_ed25519。')}</Text>
          <Text>{t('2. 把公钥追加到服务器的 ~/.ssh/authorized_keys，目录权限 700、文件权限 600。')}</Text>
          <Text>{t('3. 或者直接使用 ssh-copy-id -i ~/.ssh/id_ed25519.pub user@host 完成下发。')}</Text>
          <Text>{t('4. 连接测试：ssh -i ~/.ssh/id_ed25519 user@host，首次连接需确认主机指纹。')}</Text>
          <Text>{t('5. 在 ~/.ssh/config 中配置 IdentityFile 后，可省略 -i 参数。')}</Text>
        </Space>
      </Card>

      <Card size="small" title={t('说明与注意')}>
        <Space direction="vertical" size={6}>
          <Text>{t('生成的私钥为标准 OpenSSH 格式（openssh-key-v1），Ed25519、RSA 与 ECDSA 均可直接被 ssh 客户端读取。')}</Text>
          <Text>{t('本工具不提供口令加密，需要带 passphrase 的私钥请生成后用 ssh-keygen -p -f 私钥文件 添加。')}</Text>
          <Text>{t('指纹为公钥 blob 的 SHA-256，与 ssh-keygen -lf 的输出格式一致，可用于核对密钥是否一致。')}</Text>
          <Text>{t('私钥一旦泄露等同于服务器权限泄露，建议一台设备一对密钥，并定期轮换。')}</Text>
        </Space>
      </Card>
    </Space>
  );
};

export default SSHKeyGen;
