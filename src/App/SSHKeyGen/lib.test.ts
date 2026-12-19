import {
  DEFAULT_KEY_OPTIONS, buildOpenSshPrivateKey, fingerprintOfBlob, sshCryptoAvailable, sshKeyFileName,
} from './lib';

const decode = (pem: string): Uint8Array => {
  const body = pem.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const bin = atob(body);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};

const ascii = (bytes: Uint8Array, start = 0, len = bytes.length) =>
  String.fromCharCode(...Array.from(bytes.subarray(start, start + len)));

describe('SSHKeyGen', () => {
  test('默认选项与密钥文件名', () => {
    expect(DEFAULT_KEY_OPTIONS.kind).toBe('ed25519');
    expect(sshKeyFileName('ed25519')).toBe('id_ed25519');
    expect(sshKeyFileName('rsa')).toBe('id_rsa');
    expect(sshKeyFileName('ecdsa')).toBe('id_ecdsa');
    expect(sshKeyFileName('ecdsa', 'P-384')).toBe('id_ecdsa_p384');
  });

  test('检测当前环境 WebCrypto 可用性', () => {
    expect(typeof sshCryptoAvailable()).toBe('boolean');
    const backup = globalThis.crypto;
    Object.defineProperty(globalThis, 'crypto', { value: undefined, configurable: true });
    expect(sshCryptoAvailable()).toBe(false);
    Object.defineProperty(globalThis, 'crypto', { value: backup, configurable: true });
  });

  test('OpenSSH 私钥容器格式与填充', () => {
    const pubBlob = new Uint8Array([ 0, 0, 0, 11, ...Buffer.from('ssh-ed25519') ]);
    const pem = buildOpenSshPrivateKey(pubBlob, 'ssh-ed25519', [ new Uint8Array(4), new Uint8Array(8) ], 'me@host');
    expect(pem.startsWith('-----BEGIN OPENSSH PRIVATE KEY-----\n')).toBe(true);
    expect(pem.trimEnd().endsWith('-----END OPENSSH PRIVATE KEY-----')).toBe(true);
    const raw = decode(pem);
    expect(ascii(raw, 0, 15)).toBe('openssh-key-v1\0');
    const text = ascii(raw);
    expect(text).toContain('ssh-ed25519');
    expect(text).toContain('me@host');
    expect(text).not.toContain('aes256-ctr');
  });

  test('指纹格式为 SHA256:base64 无填充', async () => {
    if (!globalThis.crypto?.subtle) return;
    const fp = await fingerprintOfBlob(new Uint8Array([ 1, 2, 3, 4 ]));
    expect(fp.startsWith('SHA256:')).toBe(true);
    expect(fp).not.toContain('=');
  });
});
