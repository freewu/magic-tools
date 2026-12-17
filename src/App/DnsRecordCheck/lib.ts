// DNS 记录校验器: 校验 zone 记录格式, 发现 CNAME 冲突与重复记录
import { parseIpv4Int, parseIpv6 } from '../../lib/netaddr';

export type DnsRecordType = 'A' | 'AAAA' | 'CNAME' | 'MX' | 'TXT' | 'NS' | 'PTR';

export const DNS_RECORD_TYPES: DnsRecordType[] = [ 'A', 'AAAA', 'CNAME', 'MX', 'TXT', 'NS', 'PTR' ];

export interface DnsIssue {
  line: number;
  code: string;
  detail?: string;
  level: 'error' | 'warning';
}

export interface DnsRecordRow {
  line: number;
  raw: string;
  name: string;
  ttl: number | null;
  type: DnsRecordType | null;
  value: string;
  priority: number | null;
  issues: DnsIssue[];
  status: 'ok' | 'warning' | 'error';
}

export interface DnsCheckResult {
  rows: DnsRecordRow[];
  issues: DnsIssue[];
  summary: { total: number; ok: number; warning: number; error: number };
}

function addIssue(row: DnsRecordRow, code: string, level: DnsIssue['level'], detail?: string) {
  row.issues.push({ line: row.line, code, level, detail });
}

/** 校验带点域名 (允许 _, 通配符, 根 @) */
export function isValidHostname(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed === '@') return true;
  const noDot = trimmed.endsWith('.') ? trimmed.slice(0, -1) : trimmed;
  if (!noDot || noDot.length > 253) return false;
  const labels = noDot.split('.');
  for (const label of labels) {
    if (!label || label.length > 63) return false;
    if (label === '*') continue;
    if (!/^[A-Za-z0-9_-]+$/.test(label)) return false;
    if (label.startsWith('-') || label.endsWith('-')) return false;
  }
  return true;
}

/** 解析并校验 DNS zone 记录行 */
export function checkDnsRecords(text: string): DnsCheckResult {
  const rows: DnsRecordRow[] = [];
  const lines = text.split(/\r?\n/);
  lines.forEach((rawLine, idx) => {
    const lineNo = idx + 1;
    const line = rawLine.trim();
    if (!line || line.startsWith(';') || line.startsWith('#')) return;
    const row: DnsRecordRow = {
      line: lineNo,
      raw: line,
      name: '',
      ttl: null,
      type: null,
      value: '',
      priority: null,
      issues: [],
      status: 'ok',
    };
    const tokens = line.split(/\s+/);
    row.name = tokens.shift() ?? '';
    if (!tokens.length) {
      addIssue(row, 'invalidFormat', 'error');
      rows.push(row);
      return;
    }
    if (/^\d+$/.test(tokens[0])) {
      const ttl = Number(tokens.shift());
      if (ttl < 0 || ttl > 2147483647) addIssue(row, 'invalidTtl', 'error', String(ttl));
      row.ttl = ttl;
    }
    const typeRaw = (tokens.shift() ?? '').toUpperCase();
    if (!DNS_RECORD_TYPES.includes(typeRaw as DnsRecordType)) {
      row.type = null;
      row.value = tokens.join(' ');
      addIssue(row, 'invalidType', 'error', typeRaw || '?');
      if (!isValidHostname(row.name)) addIssue(row, 'invalidName', 'error', row.name);
      rows.push(row);
      return;
    }
    row.type = typeRaw as DnsRecordType;
    row.value = tokens.join(' ');
    if (!isValidHostname(row.name)) addIssue(row, 'invalidName', 'error', row.name);
    if (!row.value) {
      addIssue(row, 'emptyValue', 'error');
      rows.push(row);
      return;
    }
    const value = row.value;
    switch (row.type) {
      case 'A':
        if (parseIpv4Int(value) === null) addIssue(row, 'invalidIpv4', 'error', value);
        break;
      case 'AAAA':
        if (parseIpv6(value) === null) addIssue(row, 'invalidIpv6', 'error', value);
        break;
      case 'CNAME':
      case 'NS':
      case 'PTR':
        if (!isValidHostname(value)) addIssue(row, 'invalidHost', 'error', value);
        break;
      case 'MX': {
        const m = value.split(/\s+/).filter(Boolean);
        if (m.length < 2) {
          addIssue(row, 'invalidMx', 'error', value);
          break;
        }
        const prio = Number(m[0]);
        if (!Number.isInteger(prio) || prio < 0 || prio > 65535) {
          addIssue(row, 'invalidPriority', 'error', m[0]);
        } else {
          row.priority = prio;
        }
        if (!isValidHostname(m[1])) addIssue(row, 'invalidHost', 'error', m[1]);
        break;
      }
      case 'TXT':
      default:
        break;
    }
    rows.push(row);
  });

  // 重复记录检测
  const seen = new Map<string, number>();
  for (const row of rows) {
    if (!row.type || !row.value) continue;
    const key = `${row.name.toLowerCase()}|${row.type}|${row.type === 'MX' ? row.value.replace(/\s+/g, ' ') : row.value}`;
    if (seen.has(key)) {
      addIssue(row, 'duplicate', 'warning', `line ${seen.get(key)}`);
    } else {
      seen.set(key, row.line);
    }
  }

  // 同一名称 CNAME 冲突检测
  const byName = new Map<string, DnsRecordRow[]>();
  for (const row of rows) {
    if (!row.name || !row.type) continue;
    const name = row.name.toLowerCase();
    const list = byName.get(name) ?? [];
    list.push(row);
    byName.set(name, list);
  }
  byName.forEach((group, name) => {
    if (group.length < 2) return;
    const cnames = group.filter((r) => r.type === 'CNAME');
    if (!cnames.length) return;
    if (group.length > 1) {
      group.forEach((r) => {
        addIssue(r, 'cnameConflict', 'error', `${name} (${r.type})`);
      });
    }
    cnames.slice(1).forEach((r) => {
      addIssue(r, 'cnameMultiple', 'error', name);
    });
  });

  for (const row of rows) {
    if (row.issues.some((i) => i.level === 'error')) row.status = 'error';
    else if (row.issues.length) row.status = 'warning';
  }
  const issues = rows.flatMap((r) => r.issues);
  const summary = {
    total: rows.length,
    ok: rows.filter((r) => r.status === 'ok').length,
    warning: rows.filter((r) => r.status === 'warning').length,
    error: rows.filter((r) => r.status === 'error').length,
  };
  return { rows, issues, summary };
}

export const DNS_SAMPLE = [
  '@ 3600 A 192.168.1.10',
  'www 3600 CNAME example.com.',
  'www 3600 A 192.168.1.11',
  'mail 3600 A 999.1.1.1',
  '@ 3600 MX 10 mail.example.com.',
  '@ 3600 TXT "v=spf1 include:_spf.example.com ~all"',
  'api 3600 AAAA 2001:db8::1',
  'ns1 3600 A 192.168.1.53',
  'dup 3600 A 10.0.0.1',
  'dup 3600 A 10.0.0.1',
].join('\n');

export const DNS_ISSUE_TEXT: Record<string, string> = {
  invalidFormat: '记录格式非法',
  invalidType: '不支持的记录类型',
  invalidName: '域名格式非法',
  invalidTtl: 'TTL 非法',
  invalidIpv4: 'IPv4 地址非法',
  invalidIpv6: 'IPv6 地址非法',
  invalidHost: '目标域名格式非法',
  invalidPriority: 'MX 优先级非法',
  invalidMx: 'MX 记录格式非法',
  emptyValue: '记录值不能为空',
  duplicate: '记录重复',
  cnameConflict: 'CNAME 不能与其他记录共存',
  cnameMultiple: '同一名称存在多条 CNAME',
};
