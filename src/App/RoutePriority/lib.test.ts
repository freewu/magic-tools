import { ROUTE_PRIORITIES, sortRoutePriorities, moveRouteRow, findEqualPriorities } from './lib';

describe('RoutePriority', () => {
  test('按思科 / 华为优先级排序', () => {
    const cisco = sortRoutePriorities(ROUTE_PRIORITIES, 'cisco');
    expect(cisco[0].id).toBe('connected');
    expect(cisco[1].id).toBe('static');
    const huawei = sortRoutePriorities(ROUTE_PRIORITIES, 'huawei');
    expect(huawei.slice(0, 3).map((r) => r.id)).toEqual([ 'connected', 'ospf', 'isis' ]);
    expect(huawei[huawei.length - 3].huaweiPref).toBe(255);
    expect(huawei.filter((r) => r.huaweiPref === null).map((r) => r.id)).toEqual([ 'eigrp', 'eigrp-ext' ]);
  });

  test('拖拽移动', () => {
    const rows = ROUTE_PRIORITIES.slice(0, 3);
    const moved = moveRouteRow(rows, 0, 2);
    expect(moved.map((r) => r.id)).toEqual([ 'static', 'ebgp', 'connected' ]);
    expect(moveRouteRow(rows, 0, 0)).toBe(rows);
    expect(moveRouteRow(rows, -1, 0)).toBe(rows);
  });

  test('同优先级识别', () => {
    expect(findEqualPriorities(ROUTE_PRIORITIES, 'cisco')).toContain('OSPF');
    expect(findEqualPriorities(ROUTE_PRIORITIES, 'cisco')).toContain('OSPF 外部 (ASE)');
    expect(findEqualPriorities(ROUTE_PRIORITIES, 'huawei')).toContain('EBGP');
  });
});
