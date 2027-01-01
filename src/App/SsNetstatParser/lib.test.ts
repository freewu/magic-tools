import {
  DEFAULT_INPUT, NETSTAT_SAMPLE, SS_SAMPLE, WINDOWS_SAMPLE, analyzeRisks,
  buildTroubleshootCommands, buildTsv, computeStats, filterConnections,
  normalizeState, overallRiskLevel, parseAddress, parseLine, parseOutput, validateInput,
} from './lib';

describe('SsNetstatParser 解析', () => {
  test('默认 ss 示例解析与统计', () => {
    const res = parseOutput(DEFAULT_INPUT);
    expect(res.format).toBe('ss');
    expect(res.connections).toHaveLength(12);
    expect(res.skippedLines).toBe(0);

    const st = computeStats(res.connections);
    expect(st.total).toBe(12);
    expect(st.listenPorts).toBe(6);
    expect(st.established).toBe(2);
    expect(st.uniqueProcesses).toBe(8);
    expect(st.udpCount).toBe(1);
    expect(st.missingProcess).toBe(0);
    expect(st.stateCounts).toEqual({
      LISTEN: 6, ESTABLISHED: 2, 'CLOSE-WAIT': 2, 'TIME-WAIT': 1, UNCONN: 1,
    });

    const nginx80 = res.connections.find((c) => c.localPort === 80 && c.state === 'LISTEN')!;
    expect(nginx80.process).toBe('nginx');
    expect(nginx80.pidList).toEqual([ 2045, 2046 ]);
    expect(nginx80.processes).toHaveLength(2);
    expect(nginx80.processes[0].fd).toBe(6);
  });

  test('地址与状态归一化', () => {
    expect(parseAddress('0.0.0.0:22')).toMatchObject({ address: '0.0.0.0', port: 22 });
    expect(parseAddress('[::]:443')).toMatchObject({ address: '::', port: 443 });
    expect(parseAddress(':::22')).toMatchObject({ address: '::', port: 22 });
    expect(parseAddress('*:53')).toMatchObject({ address: '*', port: 53 });
    expect(parseAddress('0.0.0.0:*')).toMatchObject({ address: '0.0.0.0', port: null });
    expect(parseAddress('127.0.0.1%lo:53')).toMatchObject({ address: '127.0.0.1', port: 53 });
    expect(normalizeState('ESTAB')).toBe('ESTABLISHED');
    expect(normalizeState('LISTENING')).toBe('LISTEN');
    expect(normalizeState('CLOSE_WAIT')).toBe('CLOSE-WAIT');
    expect(normalizeState('TIME_WAIT')).toBe('TIME-WAIT');
  });

  test('ss 无 Netid 输出', () => {
    const line = 'LISTEN 0 128 0.0.0.0:22 0.0.0.0:* users:(("sshd",pid=1234,fd=3))';
    const p = parseLine(line);
    expect(p).not.toBeNull();
    expect(p!.conn.proto).toBe('tcp');
    expect(p!.conn.state).toBe('LISTEN');
    expect(p!.conn.localPort).toBe(22);
    expect(p!.conn.pid).toBe(1234);
    expect(p!.conn.process).toBe('sshd');
    expect(parseOutput(line).format).toBe('ss');
  });

  test('Linux netstat 示例解析', () => {
    const res = parseOutput(NETSTAT_SAMPLE);
    expect(res.format).toBe('netstat');
    expect(res.connections).toHaveLength(8);
    const udp = res.connections.find((c) => c.localPort === 53)!;
    expect(udp.proto).toBe('udp');
    expect(udp.state).toBe('UNCONN');
    expect(udp.process).toBe('systemd-resolve');
    expect(udp.pid).toBe(901);
    const closeWait = res.connections.find((c) => c.state === 'CLOSE-WAIT')!;
    expect(closeWait.process).toBe('nginx: worker process');
    expect(closeWait.pid).toBe(2046);
    const avahi = res.connections.find((c) => c.localPort === 5353)!;
    expect(avahi.process).toBe('avahi-daemon: running [web01.local]');
  });

  test('Windows netstat -ano 示例解析', () => {
    const res = parseOutput(WINDOWS_SAMPLE);
    expect(res.format).toBe('windows');
    expect(res.connections).toHaveLength(8);
    const tcp135 = res.connections.find((c) => c.localPort === 135)!;
    expect(tcp135.state).toBe('LISTEN');
    expect(tcp135.pid).toBe(1024);
    expect(tcp135.process).toBe('');
    const udp53 = res.connections.find((c) => c.proto === 'udp' && c.localPort === 53)!;
    expect(udp53.state).toBe('UNCONN');
    expect(udp53.pid).toBe(2040);
    const timeWait = res.connections.find((c) => c.state === 'TIME-WAIT')!;
    expect(timeWait.localPort).toBe(22);
    expect(timeWait.remotePort).toBe(49780);
    expect(res.format).toBe('windows');
  });

  test('跳过无法识别行与非法校验', () => {
    const res = parseOutput(`${SS_SAMPLE}\nthis is not a valid line at all\n`);
    expect(res.connections).toHaveLength(12);
    expect(res.skippedLines).toBe(1);
    expect(validateInput('')).toEqual([ '请粘贴 ss 或 netstat 输出' ]);
    expect(validateInput('   ')).toEqual([ '请粘贴 ss 或 netstat 输出' ]);
    expect(validateInput('hello world foo bar baz').join(' ')).toContain('未识别到有效的连接记录');
    expect(validateInput(DEFAULT_INPUT)).toEqual([]);
  });
});

describe('SsNetstatParser 风险、过滤与命令', () => {
  test('默认输入的风险分析', () => {
    const conns = parseOutput(DEFAULT_INPUT).connections;
    const risks = analyzeRisks(conns);
    const text = risks.map((r) => r.text).join('\n');
    expect(text).toContain('端口 {port}（{service}）');
    const exposed = risks.filter((r) => r.level === 'high');
    expect(exposed).toHaveLength(2);
    expect(exposed.map((r) => r.vars?.port).sort()).toEqual([ 2375, 6379 ]);
    expect(exposed[0].vars?.service).toBeTruthy();
    expect(text).toContain('LISTEN 连接 Recv-Q 非空');
    expect(text).toContain('CLOSE-WAIT 连接');
    expect(text).toContain('连接队列积压');
    expect(text).not.toContain('TIME-WAIT 连接');
    expect(overallRiskLevel(risks)).toBe('high');
  });

  test('TIME-WAIT 过多与缺少进程提示', () => {
    const lines = Array.from({ length: 10 }, (_, i) =>
      `tcp TIME-WAIT 0 0 10.0.0.5:80 10.0.0.8:${40000 + i}`).join('\n');
    const res = parseOutput(lines);
    expect(res.connections).toHaveLength(10);
    const risks = analyzeRisks(res.connections);
    const text = risks.map((r) => r.text).join('\n');
    expect(text).toContain('TIME-WAIT 连接');
    expect(text).toContain('缺少进程信息');
    expect(overallRiskLevel(risks)).toBe('medium');
  });

  test('状态与关键字过滤', () => {
    const conns = parseOutput(DEFAULT_INPUT).connections;
    expect(filterConnections(conns, 'ALL', '')).toHaveLength(12);
    expect(filterConnections(conns, 'LISTEN', '')).toHaveLength(6);
    expect(filterConnections(conns, 'CLOSE-WAIT', '')).toHaveLength(2);
    expect(filterConnections(conns, 'UDP', '')).toHaveLength(1);
    expect(filterConnections(conns, 'ALL', '6379')).toHaveLength(1);
    expect(filterConnections(conns, 'ALL', 'nginx')).toHaveLength(6);
    expect(filterConnections(conns, 'ALL', '3300')).toHaveLength(1);
    expect(filterConnections(conns, 'LISTEN', '127.0.0.1')).toHaveLength(1);
    expect(filterConnections(conns, 'ALL', 'no-such-thing')).toHaveLength(0);
  });

  test('TSV 导出与排查命令', () => {
    const conns = parseOutput(DEFAULT_INPUT).connections;
    const tsv = buildTsv(conns);
    const rows = tsv.split('\n');
    expect(rows).toHaveLength(13);
    expect(rows[0]).toBe('协议\t状态\t本地地址\t本地端口\t远端地址\t远端端口\tRecv-Q\tSend-Q\t进程\tPID');
    expect(rows[1]).toContain('tcp\tLISTEN\t0.0.0.0\t22');
    expect(rows[1]).toContain('sshd\t1234');

    const cmd = buildTroubleshootCommands(conns[0]);
    expect(cmd).toContain("ss -lntp 'sport = :22'");
    expect(cmd).toContain('lsof -i :22 -nP');
    expect(cmd).toContain('ps -fp 1234');
    expect(cmd).toContain('/proc/1234/exe');
    expect(cmd).toContain("pgrep -a 'sshd'");
    expect(cmd).toContain('sudo kill -15 1234');
  });

  test('缺少 PID 时不生成 kill 命令', () => {
    const p = parseLine('tcp 0 0 0.0.0.0:80 0.0.0.0:* LISTEN');
    expect(p).not.toBeNull();
    expect(p!.conn.pid).toBeNull();
    const cmd = buildTroubleshootCommands(p!.conn);
    expect(cmd).toContain('缺少 PID');
    expect(cmd).not.toContain('kill -15');
    expect(cmd).toContain("ss -lntp 'sport = :80'");
  });
});
