import {
  ALL_GROUP_KEYS, DEFAULT_FILTER_OPTIONS, DMESG_SAMPLE, KEYWORD_GROUPS, TOTAL_KEYWORDS,
  buildDmesgCommand, buildHighlightPattern, countKeywords, dedupKey, escapeRegex, filterDmesg,
  parseCustomKeywords, parseLogLevel,
} from './lib';
import type { FilterOptions } from './lib';

const opts = (p: Partial<FilterOptions> = {}): FilterOptions => ({ ...DEFAULT_FILTER_OPTIONS, ...p });

describe('DmesgFilter', () => {
  test('关键字分组共 23 个', () => {
    expect(TOTAL_KEYWORDS).toBe(23);
    expect(KEYWORD_GROUPS).toHaveLength(7);
    expect(KEYWORD_GROUPS.reduce((n, g) => n + g.keywords.length, 0)).toBe(23);
    expect(countKeywords(opts())).toBe(23);
    expect(countKeywords(opts({ enabledGroups: [ 'mem' ], customKeywords: 'a\nb, c' }))).toBe(5 + 3);
    expect(parseCustomKeywords(' a , b\n\nc ')).toEqual([ 'a', 'b', 'c' ]);
  });

  test('级别解析与去重键', () => {
    expect(parseLogLevel('<4>[ 12.3] msg')).toEqual({ level: 'warn', rank: 4 });
    expect(parseLogLevel('<3>[ 12.3] msg')).toEqual({ level: 'err', rank: 3 });
    expect(parseLogLevel('<7>[ 12.3] msg')).toEqual({ level: 'debug', rank: 7 });
    expect(parseLogLevel('kern  :warn  : [ 30.0] x')).toEqual({ level: 'warn', rank: 4 });
    expect(parseLogLevel('kern:err: [ 30.0] x')).toEqual({ level: 'err', rank: 3 });
    expect(parseLogLevel('[ 1.0] plain message')).toEqual({ level: null, rank: null });

    expect(dedupKey('[  102.000000] EXT4-fs error (device sda1)')).toBe('EXT4-fs error (device sda1)');
    expect(dedupKey('[  205.999] EXT4-fs error (device sda1)')).toBe('EXT4-fs error (device sda1)');
    expect(dedupKey('<4>[ 200.100000] usb 1-1: reset')).toBe('usb 1-1: reset');
    expect(dedupKey('kern  :warn  : [  300.000000] NIC Link is Down')).toBe('NIC Link is Down');
    expect(dedupKey('[Tue Sep 10 12:00:00 2024] Call Trace:')).toBe('Call Trace:');
  });

  test('示例日志过滤与去重统计', () => {
    const res = filterDmesg(DMESG_SAMPLE, opts());
    expect(res.totalLines).toBe(10);
    expect(res.keywordCount).toBe(23);
    expect(res.matchedLines).toBe(9);
    expect(res.uniqueLines).toBe(8);
    expect(res.duplicateRemoved).toBe(1);
    const ext4 = res.entries.find((e) => e.raw.includes('EXT4-fs error'))!;
    expect(ext4.count).toBe(2);
    expect(ext4.groups).toContain('io');
    const oom = res.entries.find((e) => e.matches.includes('Out of memory'))!;
    expect(oom.groups).toContain('mem');
    expect(oom.matches).toEqual(expect.arrayContaining([ 'Out of memory', 'Killed process' ]));
    const usb = res.entries.find((e) => e.raw.includes('USB device'))!;
    expect(usb.groups).toContain('usb');
    expect(usb.level).toBeNull();
    const warn = res.entries.find((e) => e.raw.includes('NIC Link is Down'))!;
    expect(warn.level).toBe('warn');
    const err = res.entries.filter((e) => e.level === 'err');
    expect(err).toHaveLength(2);

    const noDedup = filterDmesg(DMESG_SAMPLE, opts({ dedup: false }));
    expect(noDedup.uniqueLines).toBe(9);
    expect(noDedup.duplicateRemoved).toBe(0);
    expect(noDedup.entries.filter((e) => e.raw.includes('EXT4-fs error'))).toHaveLength(2);
  });

  test('级别过滤 warn / err', () => {
    const none = filterDmesg('plain line with Out of memory and no level', opts({ minLevel: 'all' }));
    expect(none.matchedLines).toBe(1);
    expect(filterDmesg('plain line with Out of memory and no level', opts({ minLevel: 'warn' })).matchedLines).toBe(0);
    const warn = filterDmesg(DMESG_SAMPLE, opts({ minLevel: 'warn', dedup: false }));
    expect(warn.matchedLines).toBe(4);
    expect(warn.entries.every((e) => e.level === 'warn' || e.level === 'err')).toBe(true);
    const err = filterDmesg(DMESG_SAMPLE, opts({ minLevel: 'err', dedup: false }));
    expect(err.matchedLines).toBe(2);
    expect(err.entries.every((e) => e.level === 'err')).toBe(true);
  });

  test('自定义关键字、正则与空选择', () => {
    const custom = filterDmesg(DMESG_SAMPLE, opts({ enabledGroups: [], customKeywords: 'NIC Link is (Down|Up)' }));
    expect(custom.matchedLines).toBe(0);
    expect(custom.keywordCount).toBe(1);
    const regex = filterDmesg(DMESG_SAMPLE, opts({ enabledGroups: [], customKeywords: 'NIC Link is (Down|Up)', regexMode: true }));
    expect(regex.matchedLines).toBe(1);
    expect(regex.entries[0].raw).toContain('NIC Link is Down');
    expect(regex.entries[0].matches).toContain('NIC Link is (Down|Up)');
    const invalid = filterDmesg(DMESG_SAMPLE, opts({ enabledGroups: [], customKeywords: '[', regexMode: true }));
    expect(invalid.matchedLines).toBe(0);
    const empty = filterDmesg(DMESG_SAMPLE, opts({ enabledGroups: [] }));
    expect(empty.matchedLines).toBe(0);
    expect(empty.totalLines).toBe(10);
  });

  test('高亮模式与命令生成', () => {
    expect(escapeRegex('a.b(c)')).toBe('a\\.b\\(c\\)');
    const pat = buildHighlightPattern(opts({ enabledGroups: [ 'net' ] }))!;
    expect('NIC Link is Down'.match(pat)).toEqual([ 'Link is Down' ]);
    const customPat = buildHighlightPattern(opts({ enabledGroups: [], customKeywords: 'NIC Link is (Down|Up)', regexMode: true }))!;
    expect('NIC Link is Down'.match(customPat)).toEqual([ 'NIC Link is Down' ]);
    expect(buildHighlightPattern(opts({ enabledGroups: [], customKeywords: '[', regexMode: true }))).toBeNull();

    const cmd = buildDmesgCommand(opts());
    expect(cmd).toContain("dmesg -T | grep -Ei 'Out of memory|oom-kill|Killed process");
    expect(cmd).toContain('dmesg -T --level=err,warn');
    expect(cmd).toContain('journalctl -k -b -1 --no-pager | grep -Ei');
    expect(cmd).toContain("awk '!seen[$0]++'");
    expect(cmd).toContain('dmesg -T -w');

    const warnCmd = buildDmesgCommand(opts({ minLevel: 'warn', dedup: false }));
    expect(warnCmd).toContain('dmesg -T --level=emerg,alert,crit,err,warn');
    expect(warnCmd).not.toContain('awk');
    expect(buildDmesgCommand(opts({ minLevel: 'err' }))).toContain('dmesg -T --level=emerg,alert,crit,err');
    const escaped = buildDmesgCommand(opts({ enabledGroups: [], customKeywords: 'foo (bar)' }));
    expect(escaped).toContain("grep -Ei 'foo \\(bar\\)'");
    const rawRegex = buildDmesgCommand(opts({ enabledGroups: [], customKeywords: 'foo (bar)', regexMode: true }));
    expect(rawRegex).toContain("grep -Ei 'foo (bar)'");
    expect(buildDmesgCommand(opts({ enabledGroups: [] }))).toContain('请至少选择一个关键字分组或填写自定义关键字');
  });
});
