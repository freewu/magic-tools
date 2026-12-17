// ACL 规则助手: 解析 Cisco 风格 ACL 行, 转换地址, 检测冲突并生成配置参考
import { parseIpv4Int, intToIpv4, maskToPrefix } from '../../lib/netaddr';

export type AclAction = 'permit' | 'deny';
export type AclAddrKind = 'any' | 'host' | 'wildcard';

export interface AclAddress {
  kind: AclAddrKind;
  ip: number;
  wildcard: number;
  text: string;
  cidr: string | null;
}

export interface AclRule {
  line: number;
  raw: string;
  action: AclAction;
  protocol: string;
  src: AclAddress;
  dst: AclAddress;
  portOp: string | null;
  port: string | null;
}

export interface AclConflict {
  a: number;
  b: number;
  reason: string;
}

export interface AclParseResult {
  rules: AclRule[];
  errors: Array<{ line: number; raw: string; message: string }>;
  conflicts: AclConflict[];
}

function addrToCidr(ip: number, wildcard: number): string | null {
  const prefix = maskToPrefix((~wildcard) >>> 0);
  return prefix === null ? null : `${intToIpv4(ip & ((~wildcard) >>> 0))}/${prefix}`;
}

function makeWildcard(ip: number, wildcard: number): AclAddress {
  return {
    kind: 'wildcard',
    ip,
    wildcard,
    text: `${intToIpv4(ip)} ${intToIpv4(wildcard)}`,
    cidr: addrToCidr(ip, wildcard),
  };
}

const ANY: AclAddress = { kind: 'any', ip: 0, wildcard: 0xffffffff, text: 'any', cidr: '0.0.0.0/0' };

function parseAddress(tokens: string[], start: number): { addr: AclAddress; next: number } | null {
  const t = tokens[start];
  if (!t) return null;
  const lower = t.toLowerCase();
  if (lower === 'any') return { addr: ANY, next: start + 1 };
  if (lower === 'host') {
    const ip = parseIpv4Int(tokens[start + 1] ?? '');
    if (ip === null) return null;
    return {
      addr: { kind: 'host', ip, wildcard: 0, text: `host ${intToIpv4(ip)}`, cidr: `${intToIpv4(ip)}/32` },
      next: start + 2,
    };
  }
  const ip = parseIpv4Int(t);
  if (ip === null) return null;
  const next = tokens[start + 1];
  const wc = next !== undefined ? parseIpv4Int(next) : null;
  if (wc !== null) {
    return { addr: makeWildcard(ip, wc), next: start + 2 };
  }
  return {
    addr: { kind: 'host', ip, wildcard: 0, text: `${intToIpv4(ip)}/32`, cidr: `${intToIpv4(ip)}/32` },
    next: start + 1,
  };
}

function addressesOverlap(a: AclAddress, b: AclAddress): boolean {
  const fixedA = (~a.wildcard) >>> 0;
  const fixedB = (~b.wildcard) >>> 0;
  return (((a.ip ^ b.ip) & fixedA & fixedB) >>> 0) === 0;
}

/** 解析多行 ACL 规则 (Cisco 风格: permit|deny proto src dst [eq port]) */
export function parseAcl(text: string): AclParseResult {
  const rules: AclRule[] = [];
  const errors: AclParseResult['errors'] = [];
  const lines = text.split(/\r?\n/);
  lines.forEach((rawLine, idx) => {
    const raw = rawLine.trim();
    if (!raw || raw.startsWith('#') || raw.startsWith('!')) return;
    const tokens = raw.split(/\s+/);
    const action = tokens[0].toLowerCase();
    if (action !== 'permit' && action !== 'deny') {
      errors.push({ line: idx + 1, raw, message: '规则需以 permit 或 deny 开头' });
      return;
    }
    const protocol = (tokens[1] ?? '').toLowerCase();
    if (!protocol) {
      errors.push({ line: idx + 1, raw, message: '缺少协议 (ip/tcp/udp/icmp 等)' });
      return;
    }
    const srcParsed = parseAddress(tokens, 2);
    if (!srcParsed) {
      errors.push({ line: idx + 1, raw, message: '无法解析源地址' });
      return;
    }
    const dstParsed = parseAddress(tokens, srcParsed.next);
    if (!dstParsed) {
      errors.push({ line: idx + 1, raw, message: '无法解析目的地址' });
      return;
    }
    let i = dstParsed.next;
    let portOp: string | null = null;
    let port: string | null = null;
    const op = (tokens[i] ?? '').toLowerCase();
    if ([ 'eq', 'neq', 'gt', 'lt', 'range' ].includes(op)) {
      portOp = op;
      if (op === 'range') {
        const p1 = tokens[i + 1];
        const p2 = tokens[i + 2];
        if (!p1 || !p2) {
          errors.push({ line: idx + 1, raw, message: 'range 需要两个端口' });
          return;
        }
        port = `${p1}-${p2}`;
        i += 3;
      } else {
        const p = tokens[i + 1];
        if (!p) {
          errors.push({ line: idx + 1, raw, message: `${op} 后缺少端口号` });
          return;
        }
        port = p;
        i += 2;
      }
    }
    if (i < tokens.length) {
      errors.push({ line: idx + 1, raw, message: `存在无法识别的内容: ${tokens.slice(i).join(' ')}` });
      return;
    }
    rules.push({
      line: idx + 1,
      raw,
      action: action as AclAction,
      protocol,
      src: srcParsed.addr,
      dst: dstParsed.addr,
      portOp,
      port,
    });
  });

  const conflicts: AclConflict[] = [];
  for (let i = 0; i < rules.length; i += 1) {
    for (let j = i + 1; j < rules.length; j += 1) {
      const a = rules[i];
      const b = rules[j];
      if (a.action === b.action) continue;
      const protoMatch = a.protocol === b.protocol || a.protocol === 'ip' || b.protocol === 'ip';
      if (!protoMatch) continue;
      if (!addressesOverlap(a.src, b.src) || !addressesOverlap(a.dst, b.dst)) continue;
      const portMatch = (a.port === null && a.portOp === null) || (b.port === null && b.portOp === null)
        || (a.port === b.port && a.portOp === b.portOp);
      if (!portMatch) continue;
      conflicts.push({ a: a.line, b: b.line, reason: '源/目的地址范围重叠且动作相反 (permit/deny 冲突)' });
    }
  }
  return { rules, errors, conflicts };
}

/** 生成 Cisco 与华为配置参考 */
export function buildAclConfig(rules: AclRule[], vendor: 'cisco' | 'huawei'): string {
  if (!rules.length) return '';
  if (vendor === 'cisco') {
    return rules.map((r) => `access-list 100 ${r.action} ${r.protocol} ${r.src.text} ${r.dst.text}${r.portOp && r.port ? ` ${r.portOp} ${r.port}` : ''}`).join('\n');
  }
  const lines = [ 'acl number 3000' ];
  rules.forEach((r, idx) => {
    const srcText = r.src.text;
    const dstText = r.dst.text;
    const srcPart = srcText === 'any' ? 'source any' : `source ${srcText.replace(/^host /, '')}${r.src.kind === 'host' ? '' : ''}`;
    const dstPart = dstText === 'any' ? 'destination any' : `destination ${dstText.replace(/^host /, '')}`;
    const portPart = r.portOp && r.port ? ` destination-port ${r.portOp} ${r.port}` : '';
    lines.push(` rule ${(idx + 1) * 5} ${r.action} ${r.protocol} ${srcPart} ${dstPart}${portPart}`);
  });
  return lines.join('\n');
}

export const ACL_SAMPLE = [
  'permit tcp 192.168.1.0 0.0.0.255 any eq 80',
  'deny ip 192.168.1.0 0.0.0.255 10.0.0.0 0.255.255.255',
  'permit ip 192.168.1.128 0.0.0.127 any',
  'host any-invalid',
].join('\n');

export { intToIpv4 };
