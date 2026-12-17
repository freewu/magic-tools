import { parsePortLine, parsePortLines, formatSpeed, PORT_SAMPLE, SPEED_PRESETS } from './lib';

describe('PortDuplex', () => {
  test('单行解析', () => {
    expect(parsePortLine('Gi0/1 1000 full')).toEqual({ port: 'Gi0/1', speed: 1000, duplex: 'full' });
    expect(parsePortLine('Te1/0/1 10G full')).toBeNull();
    expect(parsePortLine('Gi0/2 100 H')).toEqual({ port: 'Gi0/2', speed: 100, duplex: 'half' });
    expect(parsePortLine('Gi0/3 abc full')).toBeNull();
    expect(parsePortLine('Gi0/4 100 auto')).toBeNull();
  });

  test('批量解析与状态标注', () => {
    const r = parsePortLines(PORT_SAMPLE, 1000);
    expect(r.rows).toHaveLength(5);
    expect(r.invalid).toHaveLength(0);
    expect(r.summary).toEqual({ total: 5, ok: 2, halfDuplex: 2, speedMismatch: 2 });
    expect(r.rows[1]).toMatchObject({ port: 'Gi0/2', speed: 100, speedMismatch: true, halfDuplex: false, status: 'error' });
    expect(r.rows[2]).toMatchObject({ port: 'Gi0/3', speedMismatch: false, halfDuplex: true, status: 'warning' });
    expect(r.rows[3]).toMatchObject({ speedMismatch: true, halfDuplex: true, status: 'error' });
  });

  test('非法行与速率格式化', () => {
    const r = parsePortLines('bad line\n\nGi0/1 1000 full', 1000);
    expect(r.invalid).toEqual([ 'bad line' ]);
    expect(r.summary.total).toBe(1);
    expect(parsePortLines('', 1000).rows).toHaveLength(0);
    expect(formatSpeed(100)).toBe('100M');
    expect(formatSpeed(1000)).toBe('1G');
    expect(formatSpeed(10000)).toBe('10G');
    expect(SPEED_PRESETS).toContain(1000);
  });
});
