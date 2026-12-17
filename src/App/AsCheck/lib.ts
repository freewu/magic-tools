// AS 号校验: 校验 16/32 位 AS 号范围, 区分公有/私有, 生成 BGP 配置
export type AsKind = 'public' | 'private' | 'reserved' | 'documentation' | 'invalid';

export interface AsRow {
  raw: string;
  valid: boolean;
  asn: number | null;
  kind: AsKind;
  asplain: string;
  asdot: string;
  note: string;
}

const AS_MAX = 0xffffffff;

/** 解析 AS 号: 支持 1234 / AS1234 / asdot (1.10) */
export function parseAsn(raw: string): number | null {
  let s = raw.trim().toUpperCase();
  if (!s) return null;
  s = s.replace(/^AS(?![.-])/, '');
  if (/^\d+$/.test(s)) {
    const n = Number(s);
    return Number.isSafeInteger(n) && n >= 0 && n <= AS_MAX ? n : null;
  }
  const dot = /^(\d+)\.(\d+)$/.exec(s);
  if (dot) {
    const hi = Number(dot[1]);
    const lo = Number(dot[2]);
    if (hi < 0 || hi > 65535 || lo < 0 || lo > 65535) return null;
    return hi * 65536 + lo;
  }
  return null;
}

/** asn -> asdot (high.low) */
export function toAsdot(asn: number): string {
  const hi = Math.floor(asn / 65536);
  const lo = asn % 65536;
  return `${hi}.${lo}`;
}

export function checkAsn(raw: string): AsRow {
  const trimmed = raw.trim();
  const asn = parseAsn(trimmed);
  const empty = (kind: AsKind, note: string, valid = false): AsRow => ({
    raw: trimmed, valid, asn, kind,
    asplain: asn === null ? '' : String(asn),
    asdot: asn === null ? '' : toAsdot(asn),
    note,
  });
  if (asn === null) return empty('invalid', 'AS 号格式或范围无效 (可接受 1234、AS1234 或 asdot 1.10)');
  if (asn === 0) return empty('reserved', 'AS 0 为保留值, 不可用于 BGP 路由');
  if (asn === 23456) return empty('reserved', 'AS 23456 为 AS_TRANS, 用于 32 位 AS 过渡');
  if (asn === AS_MAX) return empty('reserved', 'AS 4294967295 为保留值');
  if (asn >= 64512 && asn <= 65534) return empty('private', '16 位私有 AS (64512-65534)', true);
  if (asn >= 64496 && asn <= 64511) return empty('documentation', '文档示例保留范围 (RFC 5398: 64496-64511)', true);
  if (asn === 65535) return empty('reserved', 'AS 65535 为保留值');
  if (asn >= 65536 && asn <= 65551) return empty('documentation', '32 位文档示例保留范围 (RFC 5398: 65536-65551)', true);
  if (asn >= 4200000000 && asn <= 4294967294) return empty('private', '32 位私有 AS (4200000000-4294967294)', true);
  if (asn >= 65536) return empty('public', '32 位公有 AS', true);
  return empty('public', '16 位公有 AS (1-64511)', true);
}

export function checkAsBatch(text: string): { rows: AsRow[]; valid: number; invalid: number; privateCount: number } {
  const tokens = text.split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean);
  const rows = tokens.map(checkAsn);
  return {
    rows,
    valid: rows.filter((r) => r.valid).length,
    invalid: rows.filter((r) => r.kind === 'invalid' || r.kind === 'reserved').length,
    privateCount: rows.filter((r) => r.kind === 'private').length,
  };
}

/** 生成 BGP 配置参考 (Cisco / 华为) */
export function buildBgpConfig(asn: number, peerIp: string, vendor: 'cisco' | 'huawei'): string {
  if (vendor === 'cisco') {
    return [
      `router bgp ${asn}`,
      ` bgp router-id ${peerIp}`,
      ` neighbor ${peerIp} remote-as ${asn}`,
      ` network 203.0.113.0 mask 255.255.255.0`,
    ].join('\n');
  }
  return [
    `bgp ${asn}`,
    ` router-id ${peerIp}`,
    ` peer ${peerIp} as-number ${asn}`,
    ` network 203.0.113.0 255.255.255.0`,
  ].join('\n');
}

export const AS_SAMPLE = '65001\nAS64512\n23456\n4200000000\n1.10\n4294967295\n99999999999';
