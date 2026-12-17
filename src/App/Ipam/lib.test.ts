import { parseAllocationLine, planIpam, IPAM_SAMPLE, IPAM_PREFIXES } from './lib';

describe('Ipam', () => {
  test('解析分配行', () => {
    expect(parseAllocationLine('web 10.0.0.0/24')).toEqual({ name: 'web', cidr: '10.0.0.0/24' });
    expect(parseAllocationLine('10.0.0.0/24')).toEqual({ name: '10.0.0.0/24', cidr: '10.0.0.0/24' });
    expect(parseAllocationLine('  ')).toBeNull();
  });

  test('规划分配、重叠与下一可用子网', () => {
    const r = planIpam(IPAM_SAMPLE.base, IPAM_SAMPLE.allocations, 24);
    expect(r.base).toMatchObject({ cidr: '10.0.0.0/16', prefix: 16, size: 65536 });
    expect(r.allocations).toHaveLength(5);
    expect(r.allocations[0]).toMatchObject({ name: 'web', cidr: '10.0.0.0/24', insideBase: true, overlap: false, note: 'ok' });
    expect(r.allocations[1]).toMatchObject({ name: 'web-dr', cidr: '10.0.0.128/25', overlap: true });
    expect(r.allocations[4]).toMatchObject({ name: 'outside', insideBase: false, note: 'outside' });
    expect(r.overlaps).toEqual([{ a: '10.0.0.0/24', b: '10.0.0.128/25' }]);
    expect(r.allocatedSize).toBe(256 + 256 + 128);
    expect(r.freeSize).toBe(65536 - 640);
    expect(r.freeRanges).toHaveLength(1);
    expect(r.freeRanges[0]).toMatchObject({ start: '10.0.2.128', end: '10.0.255.255', size: 65536 - 640 });
    expect(r.nextFree).toBe('10.0.3.0/24');
    expect(r.utilizationPercent).toBeCloseTo((640 / 65536) * 100, 5);
  });

  test('非法基础网段、非法行与无空间', () => {
    expect(planIpam('bad', '', 24).error).toBe('invalidBase');
    const r = planIpam('192.168.1.0/24', 'bad line\nhost 192.168.1.0/25', 24);
    expect(r.invalidLines).toEqual([ 'bad line' ]);
    expect(r.nextFree).toBeNull();
    expect(planIpam('192.168.1.0/30', 'a 192.168.1.0/25', 26).nextFree).toBeNull();
    expect(planIpam('192.168.1.0/24', 'a 192.168.1.0/25', 26).nextFree).toBe('192.168.1.128/26');
    expect(IPAM_PREFIXES).toContain(24);
  });
});
