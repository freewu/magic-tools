// SSH 密钥生成器: 使用浏览器 WebCrypto 本地生成 OpenSSH 格式密钥对 (Ed25519 / RSA / ECDSA)
export type KeyKind = 'ed25519' | 'rsa' | 'ecdsa';
export type EcdsaCurve = 'P-256' | 'P-384';
export type RsaBits = 2048 | 3072 | 4096;

export interface KeyOptions {
  kind: KeyKind;
  rsaBits: RsaBits;
  ecdsaCurve: EcdsaCurve;
  comment: string;
}

export interface GeneratedKey {
  kind: KeyKind;
  bits: number;
  keyType: string;
  publicKey: string;
  privateKey: string;
  fingerprint: string;
  comment: string;
}

export const DEFAULT_KEY_OPTIONS: KeyOptions = {
  kind: 'ed25519',
  rsaBits: 4096,
  ecdsaCurve: 'P-256',
  comment: '',
};

const textEncoder = new TextEncoder();

function utf8(s: string): Uint8Array {
  return textEncoder.encode(s);
}

function concat(...parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
}

function uint32(n: number): Uint8Array {
  const b = new Uint8Array(4);
  b[0] = (n >>> 24) & 0xff;
  b[1] = (n >>> 16) & 0xff;
  b[2] = (n >>> 8) & 0xff;
  b[3] = n & 0xff;
  return b;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

function b64urlToBytes(s: string): Uint8Array {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '=');
  return base64ToBytes(b64);
}

/** SSH string: uint32 len + bytes */
function sshStr(data: Uint8Array): Uint8Array {
  return concat(uint32(data.length), data);
}

/** SSH mpint: 大端无前导零, 最高位为 1 时前置 0x00 */
function sshMpint(data: Uint8Array): Uint8Array {
  let i = 0;
  while (i < data.length && data[i] === 0) i++;
  let body: Uint8Array = data.slice(i);
  if (body.length === 0) body = new Uint8Array([ 0 ]);
  if (body[0] & 0x80) body = concat(new Uint8Array([ 0 ]), body);
  return concat(uint32(body.length), body);
}

function padLeadingZeros(bytes: Uint8Array, length: number): Uint8Array {
  if (bytes.length >= length) return bytes;
  return concat(new Uint8Array(length - bytes.length), bytes);
}

function wrapBase64(text: string, width = 70): string {
  const lines: string[] = [];
  for (let i = 0; i < text.length; i += width) lines.push(text.slice(i, i + width));
  return lines.join('\n');
}

function toPem(label: string, data: Uint8Array): string {
  return `-----BEGIN ${label}-----\n${wrapBase64(bytesToBase64(data))}\n-----END ${label}-----\n`;
}

function randomBytes(n: number): Uint8Array {
  const out = new Uint8Array(n);
  crypto.getRandomValues(out);
  return out;
}

/** 当前环境是否支持 WebCrypto */
export function sshCryptoAvailable(): boolean {
  return typeof globalThis.crypto !== 'undefined'
    && !!globalThis.crypto.subtle
    && typeof globalThis.crypto.getRandomValues === 'function';
}

/** 密钥文件建议名 */
export function sshKeyFileName(kind: KeyKind, curve: EcdsaCurve = 'P-256'): string {
  if (kind === 'ed25519') return 'id_ed25519';
  if (kind === 'rsa') return 'id_rsa';
  return curve === 'P-384' ? 'id_ecdsa_p384' : 'id_ecdsa';
}

/** 公钥 blob 的 SHA256 指纹 (SHA256:base64NoPad) */
export async function fingerprintOfBlob(pubBlob: Uint8Array): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', pubBlob as unknown as BufferSource));
  return `SHA256:${bytesToBase64(digest).replace(/=+$/, '')}`;
}

/** 组装 OpenSSH 私钥容器 (cipher none) */
export function buildOpenSshPrivateKey(
  pubBlob: Uint8Array,
  keyType: string,
  privateFields: Uint8Array[],
  comment: string,
): string {
  const check = randomBytes(4);
  const sectionBase = concat(
    check,
    check,
    sshStr(utf8(keyType)),
    ...privateFields,
    sshStr(utf8(comment)),
  );
  const padLen = (8 - (sectionBase.length % 8)) % 8;
  const pad = new Uint8Array(padLen);
  for (let i = 0; i < padLen; i++) pad[i] = i + 1;
  const section = concat(sectionBase, pad);
  const container = concat(
    utf8('openssh-key-v1\0'),
    sshStr(utf8('none')),
    sshStr(utf8('none')),
    sshStr(new Uint8Array(0)),
    uint32(1),
    sshStr(pubBlob),
    sshStr(section),
  );
  return toPem('OPENSSH PRIVATE KEY', container);
}

function publicKeyLine(keyType: string, pubBlob: Uint8Array, comment: string): string {
  const c = comment.trim();
  return `${keyType} ${bytesToBase64(pubBlob)}${c ? ` ${c}` : ''}`;
}

async function generateEd25519(comment: string): Promise<GeneratedKey> {
  const pair = await crypto.subtle.generateKey({ name: 'Ed25519' }, true, [ 'sign', 'verify' ]) as CryptoKeyPair;
  const pubJwk = await crypto.subtle.exportKey('jwk', pair.publicKey) as JsonWebKey;
  const privJwk = await crypto.subtle.exportKey('jwk', pair.privateKey) as JsonWebKey;
  const pub = b64urlToBytes(pubJwk.x ?? '');
  const seed = padLeadingZeros(b64urlToBytes(privJwk.d ?? ''), 32);
  const pubPadded = padLeadingZeros(pub, 32);
  const keyType = 'ssh-ed25519';
  const pubBlob = concat(sshStr(utf8(keyType)), sshStr(pubPadded));
  const privateKey = buildOpenSshPrivateKey(
    pubBlob,
    keyType,
    [ sshStr(pubPadded), sshStr(concat(seed, pubPadded)) ],
    comment,
  );
  return {
    kind: 'ed25519',
    bits: 256,
    keyType,
    publicKey: publicKeyLine(keyType, pubBlob, comment),
    privateKey,
    fingerprint: await fingerprintOfBlob(pubBlob),
    comment,
  };
}

async function generateRsa(bits: RsaBits, comment: string): Promise<GeneratedKey> {
  const pair = await crypto.subtle.generateKey(
    {
      name: 'RSASSA-PKCS1-v1_5',
      modulusLength: bits,
      publicExponent: new Uint8Array([ 1, 0, 1 ]),
      hash: 'SHA-256',
    },
    true,
    [ 'sign', 'verify' ],
  ) as CryptoKeyPair;
  const pubJwk = await crypto.subtle.exportKey('jwk', pair.publicKey) as JsonWebKey;
  const privJwk = await crypto.subtle.exportKey('jwk', pair.privateKey) as JsonWebKey;
  const n = b64urlToBytes(pubJwk.n ?? '');
  const e = b64urlToBytes(pubJwk.e ?? '');
  const d = b64urlToBytes(privJwk.d ?? '');
  const p = b64urlToBytes(privJwk.p ?? '');
  const q = b64urlToBytes(privJwk.q ?? '');
  const qi = b64urlToBytes(privJwk.qi ?? '');
  const keyType = 'ssh-rsa';
  const pubBlob = concat(sshStr(utf8(keyType)), sshMpint(e), sshMpint(n));
  const privateKey = buildOpenSshPrivateKey(
    pubBlob,
    keyType,
    [ sshMpint(n), sshMpint(e), sshMpint(d), sshMpint(qi), sshMpint(p), sshMpint(q) ],
    comment,
  );
  return {
    kind: 'rsa',
    bits,
    keyType,
    publicKey: publicKeyLine(keyType, pubBlob, comment),
    privateKey,
    fingerprint: await fingerprintOfBlob(pubBlob),
    comment,
  };
}

async function generateEcdsa(curve: EcdsaCurve, comment: string): Promise<GeneratedKey> {
  const curveName = curve === 'P-384' ? 'nistp384' : 'nistp256';
  const coordLen = curve === 'P-384' ? 48 : 32;
  const keyType = `ecdsa-sha2-${curveName}`;
  const pair = await crypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: curve },
    true,
    [ 'sign', 'verify' ],
  ) as CryptoKeyPair;
  const pubJwk = await crypto.subtle.exportKey('jwk', pair.publicKey) as JsonWebKey;
  const privJwk = await crypto.subtle.exportKey('jwk', pair.privateKey) as JsonWebKey;
  const x = padLeadingZeros(b64urlToBytes(pubJwk.x ?? ''), coordLen);
  const y = padLeadingZeros(b64urlToBytes(pubJwk.y ?? ''), coordLen);
  const d = b64urlToBytes(privJwk.d ?? '');
  const q = concat(new Uint8Array([ 4 ]), x, y);
  const pubBlob = concat(sshStr(utf8(keyType)), sshStr(utf8(curveName)), sshStr(q));
  const privateKey = buildOpenSshPrivateKey(
    pubBlob,
    keyType,
    [ sshStr(utf8(curveName)), sshStr(q), sshMpint(d) ],
    comment,
  );
  return {
    kind: 'ecdsa',
    bits: curve === 'P-384' ? 384 : 256,
    keyType,
    publicKey: publicKeyLine(keyType, pubBlob, comment),
    privateKey,
    fingerprint: await fingerprintOfBlob(pubBlob),
    comment,
  };
}

/** 生成密钥对 */
export async function generateSshKey(options: KeyOptions): Promise<GeneratedKey> {
  const comment = options.comment.trim();
  if (options.kind === 'rsa') return generateRsa(options.rsaBits, comment);
  if (options.kind === 'ecdsa') return generateEcdsa(options.ecdsaCurve, comment);
  return generateEd25519(comment);
}
