// dmesg 关键字过滤: 按分组关键字/自定义关键字/级别筛选内核日志, 支持去重并生成过滤命令
export interface KeywordGroup {
  key: string;
  label: string;
  desc: string;
  keywords: string[];
}

export const KEYWORD_GROUPS: KeywordGroup[] = [
  {
    key: 'mem', label: '内存与 OOM', desc: '进程被内核杀掉、内存不足',
    keywords: [ 'Out of memory', 'oom-kill', 'Killed process', 'invoked oom-killer', 'page allocation failure' ],
  },
  {
    key: 'io', label: '磁盘与 IO 错误', desc: '扇区错误、文件系统损坏、控制器超时',
    keywords: [ 'I/O error', 'blk_update_request', 'EXT4-fs error', 'Buffer I/O error' ],
  },
  {
    key: 'net', label: '网络链路', desc: '网卡 up/down、链路抖动、bond 切换',
    keywords: [ 'Link is Down', 'Link is Up', 'bond' ],
  },
  {
    key: 'kernel', label: '内核异常与调用栈', desc: 'BUG、Oops、panic、WARNING',
    keywords: [ 'BUG:', 'Call Trace', 'kernel panic', 'general protection fault', 'Oops' ],
  },
  {
    key: 'hw', label: '硬件与温度', desc: 'MCE、EDAC 纠错、温度告警、CPU 降频',
    keywords: [ 'MCE', 'EDAC' ],
  },
  {
    key: 'driver', label: '驱动与固件', desc: '固件加载失败、未知设备、模块告警',
    keywords: [ 'firmware', 'Unknown symbol' ],
  },
  {
    key: 'usb', label: 'USB 与热插拔', desc: 'USB 反复重连、设备识别异常',
    keywords: [ 'usb', 'disconnect' ],
  },
];

export const TOTAL_KEYWORDS = KEYWORD_GROUPS.reduce((n, g) => n + g.keywords.length, 0);
export const ALL_GROUP_KEYS = KEYWORD_GROUPS.map((g) => g.key);

export type LevelFilter = 'all' | 'warn' | 'err';

export interface FilterOptions {
  enabledGroups: string[];
  customKeywords: string;
  regexMode: boolean;
  dedup: boolean;
  minLevel: LevelFilter;
}

export interface DmesgEntry {
  raw: string;
  level: string | null;
  groups: string[];
  matches: string[];
  count: number;
}

export interface DmesgResult {
  entries: DmesgEntry[];
  totalLines: number;
  matchedLines: number;
  uniqueLines: number;
  duplicateRemoved: number;
  keywordCount: number;
}

export const LEVEL_NAMES = [ 'emerg', 'alert', 'crit', 'err', 'warn', 'notice', 'info', 'debug' ];

const LEVEL_RANK: Record<string, number> = {
  emerg: 0, panic: 0, alert: 1, crit: 2,
  err: 3, error: 3, warn: 4, warning: 4,
  notice: 5, info: 6, debug: 7,
};

const normalizeLevel = (name: string): string | null => {
  const low = name.toLowerCase();
  if (low === 'warning') return 'warn';
  if (low === 'error') return 'err';
  if (low in LEVEL_RANK) return low;
  return null;
};

export function parseLogLevel(line: string): { level: string | null; rank: number | null } {
  const raw = line.match(/^\s*<(\d+)>/);
  if (raw) {
    const n = Number(raw[1]);
    if (n >= 0 && n <= 7) return { level: LEVEL_NAMES[n], rank: n };
  }
  const facility = line.match(/^\s*kern\s*:\s*([a-zA-Z]+)\s*:/i);
  if (facility) {
    const level = normalizeLevel(facility[1]);
    if (level) return { level, rank: LEVEL_RANK[level] };
  }
  return { level: null, rank: null };
}

/** 去掉级别前缀与时间戳, 用于去重判断 */
export function dedupKey(line: string): string {
  let s = line.trim();
  s = s.replace(/^<\d+>\s*/, '');
  s = s.replace(/^kern\s*:\s*[a-zA-Z]+\s*:\s*/i, '');
  s = s.replace(/^\[[^\]]*\]\s*/, '');
  return s.trim();
}

export function parseCustomKeywords(text: string): string[] {
  return text.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
}

export function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

interface CompiledTerm {
  raw: string;
  group?: string;
  test: (line: string) => boolean;
}

function compileTerms(opts: FilterOptions): CompiledTerm[] {
  const terms: CompiledTerm[] = [];
  const enabled = new Set(opts.enabledGroups);
  for (const group of KEYWORD_GROUPS) {
    if (!enabled.has(group.key)) continue;
    for (const kw of group.keywords) {
      const low = kw.toLowerCase();
      terms.push({ raw: kw, group: group.key, test: (line) => line.toLowerCase().includes(low) });
    }
  }
  for (const kw of parseCustomKeywords(opts.customKeywords)) {
    if (opts.regexMode) {
      try {
        const re = new RegExp(kw, 'i');
        terms.push({ raw: kw, test: (line) => re.test(line) });
      } catch {
        // 非法正则静默跳过, 与规格一致
      }
    } else {
      const low = kw.toLowerCase();
      terms.push({ raw: kw, test: (line) => line.toLowerCase().includes(low) });
    }
  }
  return terms;
}

export function countKeywords(opts: Pick<FilterOptions, 'enabledGroups' | 'customKeywords'>): number {
  let n = 0;
  const enabled = new Set(opts.enabledGroups);
  for (const group of KEYWORD_GROUPS) if (enabled.has(group.key)) n += group.keywords.length;
  return n + parseCustomKeywords(opts.customKeywords).length;
}

export function filterDmesg(log: string, opts: FilterOptions): DmesgResult {
  const lines = log.replace(/\r\n?/g, '\n').split('\n').filter((l) => l.trim().length > 0);
  const terms = compileTerms(opts);
  const keywordCount = countKeywords(opts);
  const threshold = opts.minLevel === 'warn' ? 4 : opts.minLevel === 'err' ? 3 : null;
  const entries: DmesgEntry[] = [];
  const seen = new Map<string, DmesgEntry>();
  let matchedLines = 0;

  for (const line of lines) {
    if (terms.length === 0) continue;
    const { level, rank } = parseLogLevel(line);
    if (threshold !== null && (rank === null || rank > threshold)) continue;
    const hits = terms.filter((term) => term.test(line));
    if (hits.length === 0) continue;
    matchedLines++;
    const entry: DmesgEntry = {
      raw: line,
      level,
      groups: Array.from(new Set(hits.map((h) => h.group).filter((g): g is string => Boolean(g)))),
      matches: Array.from(new Set(hits.map((h) => h.raw))),
      count: 1,
    };
    if (opts.dedup) {
      const key = dedupKey(line);
      const prev = seen.get(key);
      if (prev) {
        prev.count++;
        continue;
      }
      seen.set(key, entry);
    }
    entries.push(entry);
  }

  return {
    entries,
    totalLines: lines.length,
    matchedLines,
    uniqueLines: entries.length,
    duplicateRemoved: matchedLines - entries.length,
    keywordCount,
  };
}

/** 用于输出高亮匹配片段的模式（返回 null 表示无可用模式) */
export function buildHighlightPattern(opts: FilterOptions): RegExp | null {
  const patterns: string[] = [];
  const enabled = new Set(opts.enabledGroups);
  for (const group of KEYWORD_GROUPS) {
    if (!enabled.has(group.key)) continue;
    for (const kw of group.keywords) patterns.push(escapeRegex(kw));
  }
  for (const kw of parseCustomKeywords(opts.customKeywords)) {
    if (opts.regexMode) {
      try { new RegExp(kw); patterns.push(kw); } catch { /* 非法正则忽略 */ }
    } else {
      patterns.push(escapeRegex(kw));
    }
  }
  if (patterns.length === 0) return null;
  try {
    return new RegExp(`(${patterns.join('|')})`, 'gi');
  } catch {
    return null;
  }
}

export function buildDmesgCommand(opts: FilterOptions): string {
  const patterns: string[] = [];
  const enabled = new Set(opts.enabledGroups);
  for (const group of KEYWORD_GROUPS) {
    if (!enabled.has(group.key)) continue;
    for (const kw of group.keywords) patterns.push(escapeRegex(kw));
  }
  for (const kw of parseCustomKeywords(opts.customKeywords)) {
    patterns.push(opts.regexMode ? kw : escapeRegex(kw));
  }
  const lines: string[] = [];
  if (patterns.length === 0) {
    lines.push('# 请至少选择一个关键字分组或填写自定义关键字');
    return lines.join('\n');
  }
  const pattern = patterns.join('|');
  const levels = opts.minLevel === 'warn'
    ? 'emerg,alert,crit,err,warn'
    : opts.minLevel === 'err' ? 'emerg,alert,crit,err' : 'err,warn';
  lines.push('# 带时间戳过滤关键词（最常用）');
  lines.push(`dmesg -T | grep -Ei '${pattern}'`);
  lines.push('# 只看指定级别');
  lines.push(`dmesg -T --level=${levels}`);
  lines.push('# 上一次启动的内核日志（排查已重启机器）');
  lines.push(`journalctl -k -b -1 --no-pager | grep -Ei '${pattern}'`);
  if (opts.dedup) {
    lines.push('# 去重（相同内容只保留首次；按整行去重）');
    lines.push(`dmesg -T | grep -Ei '${pattern}' | awk '!seen[$0]++'`);
  }
  lines.push('# 实时跟踪');
  lines.push('dmesg -T -w');
  return lines.join('\n');
}

export const DMESG_SAMPLE = [
  '[    0.000000] Linux version 6.1.0-18-amd64 (debian-kernel@lists.debian.org)',
  '[   12.345678] usb 1-1: new high-speed USB device number 2 using ehci-pci',
  '[  101.234567] Out of memory: Killed process 1234 (java) total-vm:2048000kB',
  '[  102.000000] EXT4-fs error (device sda1): ext4_find_entry:1455: inode #2: comm ls: reading directory',
  '[  102.000000] EXT4-fs error (device sda1): ext4_find_entry:1455: inode #2: comm ls: reading directory',
  '<4>[  200.100000] usb 1-1: reset high-speed USB device number 2 using ehci-pci',
  '<3>[  201.200000] I/O error, dev sda, sector 12345 op 0x0:(READ)',
  'kern  :warn  : [  300.000000] e1000e 0000:00:1f.6 eth0: NIC Link is Down',
  '[Tue Sep 10 12:00:00 2024] Call Trace:',
  'kern  :err   : [  310.000000] BUG: unable to handle page fault for address: ffffffff81000000',
].join('\n');

export const DEFAULT_FILTER_OPTIONS: FilterOptions = {
  enabledGroups: ALL_GROUP_KEYS,
  customKeywords: '',
  regexMode: false,
  dedup: true,
  minLevel: 'all',
};
