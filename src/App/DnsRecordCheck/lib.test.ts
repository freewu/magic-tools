import { checkDnsRecords, isValidHostname, DNS_SAMPLE, DNS_ISSUE_TEXT, DNS_RECORD_TYPES } from './lib';

describe('DnsRecordCheck', () => {
  test('域名校验', () => {
    expect(isValidHostname('example.com.')).toBe(true);
    expect(isValidHostname('_dmarc.example.com')).toBe(true);
    expect(isValidHostname('*.example.com')).toBe(true);
    expect(isValidHostname('@')).toBe(true);
    expect(isValidHostname('-bad.com')).toBe(false);
    expect(isValidHostname('bad host')).toBe(false);
    expect(isValidHostname('')).toBe(false);
    expect(isValidHostname('a'.repeat(64) + '.com')).toBe(false);
  });

  test('示例记录校验与冲突检测', () => {
    const r = checkDnsRecords(DNS_SAMPLE);
    expect(r.rows).toHaveLength(10);
    const www = r.rows.filter((x) => x.name === 'www');
    expect(www).toHaveLength(2);
    expect(www.every((x) => x.status === 'error')).toBe(true);
    expect(www[0].issues.map((i) => i.code)).toContain('cnameConflict');
    const mail = r.rows.find((x) => x.name === 'mail');
    expect(mail?.issues[0]).toMatchObject({ code: 'invalidIpv4', detail: '999.1.1.1' });
    const dup = r.rows.filter((x) => x.name === 'dup');
    expect(dup[1].issues.map((i) => i.code)).toContain('duplicate');
    expect(dup[1].status).toBe('warning');
    expect(r.rows.find((x) => x.name === 'api')?.status).toBe('ok');
    expect(r.rows.find((x) => x.name === '@' && x.type === 'MX')?.priority).toBe(10);
    expect(r.summary.total).toBe(10);
    expect(r.summary.error).toBeGreaterThanOrEqual(3);
    expect(r.summary.warning).toBe(1);
  });

  test('类型与格式错误', () => {
    const r = checkDnsRecords([
      'badtype 300 FOO bar',
      'short',
      'mx 300 MX mail.example.com.',
      'mx2 300 MX 70000 mail.example.com.',
      'c1 300 CNAME target.example.com.',
      'c1 300 CNAME other.example.com.',
      'empty 300 TXT',
      'ttl 99999999999 A 1.1.1.1',
      'v6 300 AAAA not-ipv6',
    ].join('\n'));
    const codes = r.issues.map((i) => i.code);
    expect(codes).toContain('invalidType');
    expect(codes).toContain('invalidFormat');
    expect(codes).toContain('invalidMx');
    expect(codes).toContain('invalidPriority');
    expect(codes).toContain('cnameMultiple');
    expect(codes).toContain('emptyValue');
    expect(codes).toContain('invalidTtl');
    expect(codes).toContain('invalidIpv6');
    expect(checkDnsRecords('; comment\n\n# comment').rows).toHaveLength(0);
    expect(DNS_RECORD_TYPES).toContain('CNAME');
    expect(DNS_ISSUE_TEXT.cnameConflict).toContain('CNAME');
  });
});
