import {
  DEFAULT_PORT_ROWS, PORT_PRESETS, buildCheckCommands, buildCsv, buildMarkdownTable,
  checkPortWarnings, createEmptyRow, nodesConflict, parsePortRange, rowsFromPreset,
  summarizePortPlan, validatePortPlan,
} from './lib';
import type { PortRow } from './lib';

const row = (patch: Partial<PortRow> = {}): PortRow => ({
  id: 't1', service: '测试服务', protocol: 'tcp', port: '8080', node: '*', expose: 'internal', note: '', ...patch,
});

describe('PortPlanning 解析与节点', () => {
  test('parsePortRange', () => {
    expect(parsePortRange('8080')).toEqual({ ok: true, range: { start: 8080, end: 8080 } });
    expect(parsePortRange(' 30000 - 32767 ')).toEqual({ ok: true, range: { start: 30000, end: 32767 } });
    expect(parsePortRange('1')).toEqual({ ok: true, range: { start: 1, end: 1 } });
    expect(parsePortRange('65535')).toEqual({ ok: true, range: { start: 65535, end: 65535 } });
    expect(parsePortRange('')).toEqual({ ok: false, code: 'empty' });
    expect(parsePortRange('abc')).toEqual({ ok: false, code: 'format' });
    expect(parsePortRange('0')).toEqual({ ok: false, code: 'range' });
    expect(parsePortRange('65536')).toEqual({ ok: false, code: 'range' });
    expect(parsePortRange('9000-8000')).toEqual({ ok: false, code: 'order' });
  });

  test('nodesConflict', () => {
    expect(nodesConflict('', 'app-01')).toBe(true);
    expect(nodesConflict('*', 'app-01')).toBe(true);
    expect(nodesConflict('app-*', 'app-01')).toBe(true);
    expect(nodesConflict('web01', 'web02')).toBe(false);
    expect(nodesConflict('app-*', 'db-*')).toBe(false);
  });
});

describe('PortPlanning 默认输入与统计', () => {
  test('默认规划校验、警告与概览', () => {
    expect(validatePortPlan(DEFAULT_PORT_ROWS)).toEqual([]);
    const warnings = checkPortWarnings(DEFAULT_PORT_ROWS);
    expect(warnings.length).toBe(1);
    expect(warnings[0].text).toContain('特权端口');
    expect(warnings[0].vars?.list).toBe('Nginx HTTP（80）、Nginx HTTPS（443）、SSH（22）');
    expect(summarizePortPlan(DEFAULT_PORT_ROWS)).toEqual({
      entries: 5, totalPorts: 5, publicEntries: 2, errorCount: 0, warningCount: 1,
    });
  });

  test('Markdown 默认输出', () => {
    const md = buildMarkdownTable(DEFAULT_PORT_ROWS);
    expect(md).toContain('# 端口规划表');
    expect(md).toContain('| 服务 / 组件 | 协议 | 端口 / 范围 | 节点 / 主机 | 暴露范围 | 用途说明 |');
    expect(md).toContain('| --- | --- | --- | --- | --- | --- |');
    expect(md).toContain('| Nginx HTTP | TCP | 80 | * | 公网 | 对外 Web 访问，可跳转 HTTPS |');
    expect(md).toContain('| SSH | TCP | 22 | * | 内网 | 运维登录，建议限制堡垒机/办公网 |');
    expect(md).toContain('| 健康检查 | TCP | 9000 | app-* | 仅本机 | 应用健康检查 / 指标端口 |');
  });

  test('CSV 默认输出与转义', () => {
    const csv = buildCsv(DEFAULT_PORT_ROWS);
    expect(csv.split('\n')[0]).toBe('服务 / 组件,协议,端口 / 范围,节点 / 主机,暴露范围,用途说明');
    expect(csv).toContain('Nginx HTTP,TCP,80,*,公网,对外 Web 访问，可跳转 HTTPS');
    const escaped = buildCsv([ row({ service: 'A,B', note: '含"引号"说明' }) ]);
    expect(escaped).toContain('"A,B",TCP,8080,*,内网,"含""引号""说明"');
  });

  test('核对命令默认输出', () => {
    const cmd = buildCheckCommands(DEFAULT_PORT_ROWS);
    expect(cmd).toContain('ss -tulnp');
    expect(cmd).toContain("ss -tulnp | grep -E ':(80|443|22|8080|9000)\\b'");
    expect(cmd).toContain('lsof -nP -iTCP:80 -sTCP:LISTEN');
    expect(cmd).toContain('fuser -vn tcp 80 443 22 8080 9000');
    expect(cmd).toContain('firewall-cmd --list-all');
    expect(cmd).toContain('ufw status verbose');
    expect(cmd).toContain('nft list ruleset');
    expect(cmd).toContain('nc -zv <目标主机> 80');
    expect(cmd).toContain('nmap -Pn -p 80,443,22,8080,9000 <目标主机>');
  });
});

describe('PortPlanning 校验与冲突', () => {
  test('必填与端口错误分支', () => {
    expect(validatePortPlan([]).map((x) => x.text).join(' ')).toContain('至少需要保留一条');
    expect(validatePortPlan([ row({ service: '' }) ]).some((x) => x.text.includes('名称不能为空') && x.vars?.row === 1)).toBe(true);
    expect(validatePortPlan([ row({ port: '' }) ]).some((x) => x.text.includes('端口不能为空'))).toBe(true);
    expect(validatePortPlan([ row({ port: 'abc' }) ]).some((x) => x.text.includes('端口格式无效'))).toBe(true);
    expect(validatePortPlan([ row({ port: '70000' }) ]).some((x) => x.text.includes('1–65535'))).toBe(true);
    expect(validatePortPlan([ row({ port: '9000-8000' }) ]).some((x) => x.text.includes('起始端口不能大于结束端口'))).toBe(true);
    expect(validatePortPlan([ createEmptyRow() ]).length).toBeGreaterThan(0);
  });

  test('冲突判定：节点 + 协议 + 端口区间', () => {
    const sameTcp = validatePortPlan([ row({ id: 'a', port: '80' }), row({ id: 'b', port: '80', service: '重复服务' }) ]);
    expect(sameTcp.length).toBe(1);
    expect(sameTcp[0].text).toContain('端口冲突');
    expect(sameTcp[0].vars).toMatchObject({ node: '*', proto: 'TCP', portA: '80', portB: '80' });

    expect(validatePortPlan([ row({ id: 'a', protocol: 'tcp', port: '53' }), row({ id: 'b', protocol: 'udp', port: '53' }) ])).toEqual([]);
    expect(validatePortPlan([ row({ id: 'a', protocol: 'both', port: '53' }), row({ id: 'b', protocol: 'udp', port: '53' }) ]).length).toBe(1);
    expect(validatePortPlan([ row({ id: 'a', node: 'web01', port: '80' }), row({ id: 'b', node: 'web02', port: '80' }) ])).toEqual([]);
    expect(validatePortPlan([ row({ id: 'a', node: '', port: '80' }), row({ id: 'b', node: 'app-01', port: '80' }) ]).length).toBe(1);
    expect(validatePortPlan([ row({ id: 'a', node: 'app-*', port: '80' }), row({ id: 'b', node: 'app-01', port: '80' }) ]).length).toBe(1);

    const rangeConflict = validatePortPlan([ row({ id: 'a', port: '30000-30100' }), row({ id: 'b', port: '30100-30200' }) ]);
    expect(rangeConflict.length).toBe(1);
    expect(rangeConflict[0].vars).toMatchObject({ portA: '30000-30100', portB: '30100-30200' });
    expect(validatePortPlan([ row({ id: 'a', port: '30000-30100' }), row({ id: 'b', port: '30101-30200' }) ])).toEqual([]);
  });
});

describe('PortPlanning 风险提示与预设', () => {
  test('临时端口、过大范围与公网风险', () => {
    const eph = checkPortWarnings([ row({ port: '32768-60999' }) ]);
    expect(eph.some((x) => x.text.includes('32768–60999') && x.vars?.list === '测试服务（32768-60999）')).toBe(true);
    expect(eph.some((x) => x.text.includes('覆盖') && x.vars?.count === 28232)).toBe(true);

    const large = checkPortWarnings([ row({ port: '1000-3000' }) ]);
    expect(large.some((x) => x.text.includes('端口范围过大') && x.vars?.count === 2001)).toBe(true);

    const pub = checkPortWarnings([ row({ expose: 'public', port: '3306' }) ]);
    expect(pub.some((x) => x.text.includes('公网暴露高危端口') && String(x.vars?.list).includes('3306'))).toBe(true);

    const ssh = checkPortWarnings([ row({ expose: 'public', port: '22' }) ]);
    expect(ssh.some((x) => x.text.includes('公网暴露 SSH（22）'))).toBe(true);

    const wide = checkPortWarnings([ row({ expose: 'public', port: '8000-8300' }) ]);
    expect(wide.some((x) => x.text.includes('公网暴露大范围端口') && x.vars?.count === 301)).toBe(true);

    const internal = checkPortWarnings([ row({ expose: 'internal', port: '3306' }) ]);
    expect(internal).toEqual([]);
  });

  test('预设均合法且切换后结果变化', () => {
    expect(PORT_PRESETS.length).toBe(5);
    for (const p of PORT_PRESETS) {
      const rows = rowsFromPreset(p.key);
      expect(validatePortPlan(rows)).toEqual([]);
      expect(rows.length).toBeGreaterThan(0);
    }
    const db = rowsFromPreset('database');
    expect(buildMarkdownTable(db)).toContain('| MySQL | TCP | 3306 | db-* | 内网 |');
    expect(summarizePortPlan(db).warningCount).toBe(0);
    const k8s = rowsFromPreset('kubernetes');
    expect(summarizePortPlan(k8s).totalPorts).toBe(2772);
    expect(checkPortWarnings(k8s).some((x) => x.text.includes('端口范围过大') && x.vars?.count === 2768)).toBe(true);
    const web = rowsFromPreset('web');
    expect(buildMarkdownTable(web)).toContain('| Nginx HTTPS | TCP | 443 | * | 公网 |');
  });

  test('Markdown 表格转义竖线', () => {
    const md = buildMarkdownTable([ row({ service: 'A|B', note: '多行\n说明' }) ]);
    expect(md).toContain('| A\\|B | TCP | 8080 | * | 内网 | 多行 说明 |');
  });
});
