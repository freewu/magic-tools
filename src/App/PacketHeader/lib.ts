// 报文头部可视化: 逐字段拆解 IPv4/TCP/UDP 头部并实时计算校验和
import { parseIpv4Int } from '../../lib/netaddr';

export interface HeaderField {
  name: string;
  bits: number;
  value: string;
  description: string;
}

export type HeaderError = 'invalidIp' | 'invalidPort' | 'tooLong';

export interface HeaderBuildResult {
  bytes: number[];
  fields: HeaderField[];
  checksum: number;
  checksumHex: string;
  hex: string;
  totalLength: number;
  error?: HeaderError;
}

export type TcpFlagName = 'FIN' | 'SYN' | 'RST' | 'PSH' | 'ACK' | 'URG' | 'ECE' | 'CWR';

export const TCP_FLAG_VALUES: Record<TcpFlagName, number> = {
  FIN: 0x01,
  SYN: 0x02,
  RST: 0x04,
  PSH: 0x08,
  ACK: 0x10,
  URG: 0x20,
  ECE: 0x40,
  CWR: 0x80,
};

/** 16 位反码校验和 (输入中的校验和字段须为 0) */
export function onesComplementChecksum(bytes: number[]): number {
  let sum = 0;
  for (let i = 0; i < bytes.length; i += 2) {
    const hi = bytes[i] & 0xff;
    const lo = (i + 1 < bytes.length ? bytes[i + 1] : 0) & 0xff;
    sum += (hi << 8) | lo;
  }
  while (sum >>> 16) sum = (sum & 0xffff) + (sum >>> 16);
  return (~sum) & 0xffff;
}

/** 字节数组转十六进制文本 */
export function toHex(bytes: number[]): string {
  return bytes.map((b) => (b & 0xff).toString(16).padStart(2, '0').toUpperCase()).join(' ');
}

function intToBytes(v: number, len: number): number[] {
  const out: number[] = [];
  for (let i = len - 1; i >= 0; i -= 1) out.push((v >>> (i * 8)) & 0xff);
  return out;
}

function push16(arr: number[], v: number) {
  arr.push((v >>> 8) & 0xff, v & 0xff);
}

function push32(arr: number[], v: number) {
  arr.push((v >>> 24) & 0xff, (v >>> 16) & 0xff, (v >>> 8) & 0xff, v & 0xff);
}

function portOk(p: number): boolean {
  return Number.isInteger(p) && p >= 0 && p <= 65535;
}

/** 校验报文头部十六进制字段 */
export function verifyPacketChecksum(bytes: number[]): boolean {
  return onesComplementChecksum(bytes) === 0;
}

export interface Ipv4HeaderOptions {
  src: string;
  dst: string;
  protocol: number;
  payloadLength: number;
  ttl?: number;
  id?: number;
}

/** 构造 20 字节 IPv4 首部并计算首部校验和 */
export function buildIpv4Header(opts: Ipv4HeaderOptions): HeaderBuildResult {
  const empty: HeaderBuildResult = { bytes: [], fields: [], checksum: 0, checksumHex: '', hex: '', totalLength: 0 };
  const src = parseIpv4Int(opts.src.trim());
  const dst = parseIpv4Int(opts.dst.trim());
  if (src === null || dst === null) return { ...empty, error: 'invalidIp' };
  const payloadLength = opts.payloadLength;
  if (!Number.isInteger(payloadLength) || payloadLength < 0 || 20 + payloadLength > 65535) {
    return { ...empty, error: 'tooLong' };
  }
  const ttl = opts.ttl ?? 64;
  const id = opts.id ?? 1;
  const totalLength = 20 + payloadLength;
  const bytes: number[] = [];
  bytes.push(0x45, 0x00);
  push16(bytes, totalLength);
  push16(bytes, id);
  push16(bytes, 0x4000);
  bytes.push(ttl & 0xff, opts.protocol & 0xff, 0x00, 0x00);
  push32(bytes, src);
  push32(bytes, dst);
  const checksum = onesComplementChecksum(bytes);
  bytes[10] = (checksum >>> 8) & 0xff;
  bytes[11] = checksum & 0xff;
  const checksumHex = `0x${checksum.toString(16).padStart(4, '0').toUpperCase()}`;
  const fields: HeaderField[] = [
    { name: '版本', bits: 4, value: '4', description: 'IP 协议版本 (4 = IPv4)' },
    { name: '首部长度', bits: 4, value: '5 (20 字节)', description: '首部长度以 4 字节为单位' },
    { name: '服务类型', bits: 8, value: '0x00', description: 'DSCP / ECN' },
    { name: '总长度', bits: 16, value: String(totalLength), description: '首部 + 数据总字节数' },
    { name: '标识', bits: 16, value: `0x${id.toString(16).padStart(4, '0')}`, description: '分片重组标识' },
    { name: '标志与片偏移', bits: 16, value: '0x4000 (DF)', description: 'DF=1 禁止分片, 片偏移=0' },
    { name: 'TTL', bits: 8, value: String(ttl), description: '生存时间 (最大跳数)' },
    { name: '协议', bits: 8, value: String(opts.protocol), description: '上层协议 (6=TCP, 17=UDP)' },
    { name: '首部校验和', bits: 16, value: checksumHex, description: '首部反码校验和' },
    { name: '源地址', bits: 32, value: opts.src.trim(), description: '发送方 IPv4 地址' },
    { name: '目的地址', bits: 32, value: opts.dst.trim(), description: '接收方 IPv4 地址' },
  ];
  return { bytes, fields, checksum, checksumHex, hex: toHex(bytes), totalLength };
}

export interface TcpHeaderOptions {
  srcIp: string;
  dstIp: string;
  srcPort: number;
  dstPort: number;
  seq?: number;
  ack?: number;
  flags?: TcpFlagName[];
  window?: number;
  payload?: number[];
}

/** 构造 20 字节 TCP 首部并计算含伪首部的校验和 */
export function buildTcpHeader(opts: TcpHeaderOptions): HeaderBuildResult {
  const empty: HeaderBuildResult = { bytes: [], fields: [], checksum: 0, checksumHex: '', hex: '', totalLength: 0 };
  const src = parseIpv4Int(opts.srcIp.trim());
  const dst = parseIpv4Int(opts.dstIp.trim());
  if (src === null || dst === null) return { ...empty, error: 'invalidIp' };
  if (!portOk(opts.srcPort) || !portOk(opts.dstPort)) return { ...empty, error: 'invalidPort' };
  const payload = opts.payload ?? [];
  const seq = (opts.seq ?? 1) >>> 0;
  const ack = (opts.ack ?? 0) >>> 0;
  const flags = opts.flags ?? [ 'ACK' ];
  const flagValue = flags.reduce((acc, f) => acc | (TCP_FLAG_VALUES[f] ?? 0), 0);
  const window = opts.window ?? 65535;
  const bytes: number[] = [];
  push16(bytes, opts.srcPort);
  push16(bytes, opts.dstPort);
  push32(bytes, seq);
  push32(bytes, ack);
  bytes.push(0x50, flagValue);
  push16(bytes, window);
  push16(bytes, 0x0000);
  push16(bytes, 0);
  const segmentLength = bytes.length + payload.length;
  const pseudo: number[] = [ ...intToBytes(src, 4), ...intToBytes(dst, 4), 0, 6 ];
  push16(pseudo, segmentLength);
  const checksum = onesComplementChecksum([ ...pseudo, ...bytes, ...payload ]);
  bytes[16] = (checksum >>> 8) & 0xff;
  bytes[17] = checksum & 0xff;
  const checksumHex = `0x${checksum.toString(16).padStart(4, '0').toUpperCase()}`;
  const fields: HeaderField[] = [
    { name: '源端口', bits: 16, value: String(opts.srcPort), description: '发送方端口' },
    { name: '目的端口', bits: 16, value: String(opts.dstPort), description: '接收方端口' },
    { name: '序号', bits: 32, value: String(seq), description: '字节流序号' },
    { name: '确认号', bits: 32, value: String(ack), description: '期望收到的下一个序号' },
    { name: '数据偏移', bits: 4, value: '5 (20 字节)', description: 'TCP 首部长度以 4 字节为单位' },
    { name: '保留', bits: 3, value: '0', description: '保留位' },
    { name: '标志位', bits: 9, value: flags.join(', ') || '无', description: 'NS/CWR/ECE/URG/ACK/PSH/RST/SYN/FIN' },
    { name: '窗口', bits: 16, value: String(window), description: '接收窗口大小' },
    { name: '校验和', bits: 16, value: checksumHex, description: '含 IPv4 伪首部的 TCP 校验和' },
    { name: '紧急指针', bits: 16, value: '0', description: 'URG 置位时有效' },
  ];
  return { bytes, fields, checksum, checksumHex, hex: toHex(bytes), totalLength: segmentLength };
}

export interface UdpHeaderOptions {
  srcIp: string;
  dstIp: string;
  srcPort: number;
  dstPort: number;
  payload?: number[];
}

/** 构造 8 字节 UDP 首部并计算含伪首部的校验和 */
export function buildUdpHeader(opts: UdpHeaderOptions): HeaderBuildResult {
  const empty: HeaderBuildResult = { bytes: [], fields: [], checksum: 0, checksumHex: '', hex: '', totalLength: 0 };
  const src = parseIpv4Int(opts.srcIp.trim());
  const dst = parseIpv4Int(opts.dstIp.trim());
  if (src === null || dst === null) return { ...empty, error: 'invalidIp' };
  if (!portOk(opts.srcPort) || !portOk(opts.dstPort)) return { ...empty, error: 'invalidPort' };
  const payload = opts.payload ?? [];
  const length = 8 + payload.length;
  const bytes: number[] = [];
  push16(bytes, opts.srcPort);
  push16(bytes, opts.dstPort);
  push16(bytes, length);
  push16(bytes, 0x0000);
  const pseudo: number[] = [ ...intToBytes(src, 4), ...intToBytes(dst, 4), 0, 17 ];
  push16(pseudo, length);
  let checksum = onesComplementChecksum([ ...pseudo, ...bytes, ...payload ]);
  if (checksum === 0) checksum = 0xffff;
  bytes[6] = (checksum >>> 8) & 0xff;
  bytes[7] = checksum & 0xff;
  const checksumHex = `0x${checksum.toString(16).padStart(4, '0').toUpperCase()}`;
  const fields: HeaderField[] = [
    { name: '源端口', bits: 16, value: String(opts.srcPort), description: '发送方端口' },
    { name: '目的端口', bits: 16, value: String(opts.dstPort), description: '接收方端口' },
    { name: '长度', bits: 16, value: String(length), description: 'UDP 首部 + 数据总长度' },
    { name: '校验和', bits: 16, value: checksumHex, description: '含 IPv4 伪首部的 UDP 校验和' },
  ];
  return { bytes, fields, checksum, checksumHex, hex: toHex(bytes), totalLength: length };
}

/** 文本按 UTF-8 转为字节数组 */
export function textToBytes(text: string): number[] {
  return Array.from(new TextEncoder().encode(text));
}

export const PACKET_SAMPLE = {
  srcIp: '192.168.1.10',
  dstIp: '93.184.216.34',
  srcPort: 50000,
  dstPort: 80,
  payload: 'hello',
};
