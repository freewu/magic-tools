import { sortIpList, sortedToText, IP_SORT_SAMPLE } from './lib';

describe('IpSort', () => {
  test('数值升序与去重', () => {
    const r = sortIpList(IP_SORT_SAMPLE);
    expect(r.total).toBe(8);
    expect(r.invalid).toEqual([ 'bad-ip' ]);
    expect(r.duplicateCount).toBe(1);
    expect(r.rows.map((x) => x.ip)).toEqual([
      '8.8.8.8', '10.0.0.2', '10.0.0.10', '172.16.0.1', '192.168.1.2', '192.168.1.100',
    ]);
    expect(r.rows[0].rank).toBe(1);
    expect(r.rows[2].binary).toBe('00001010000000000000000000001010');
  });

  test('降序且保留重复', () => {
    const r = sortIpList('1.1.1.1\n2.2.2.2\n1.1.1.1', { descending: true, dedupe: false });
    expect(r.rows.map((x) => x.ip)).toEqual([ '2.2.2.2', '1.1.1.1', '1.1.1.1' ]);
    expect(r.duplicateCount).toBe(0);
  });

  test('带前缀排序与文本导出', () => {
    const r = sortIpList('10.0.0.0/8\n10.0.0.0/24\n10.0.0.0/16', { keepPrefix: true });
    expect(r.rows.map((x) => x.ip)).toEqual([ '10.0.0.0/8', '10.0.0.0/16', '10.0.0.0/24' ]);
    expect(sortedToText(r.rows)).toContain('10.0.0.0/8');
    expect(sortIpList('1.2.3.4/33').invalid).toEqual([ '1.2.3.4/33' ]);
  });
});
