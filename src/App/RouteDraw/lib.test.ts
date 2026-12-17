import { parseRouteLines, lookupRoute, routePathSteps, ROUTE_DRAW_SAMPLE } from './lib';

describe('RouteDraw', () => {
  test('解析路由表与非法行', () => {
    const r = parseRouteLines(ROUTE_DRAW_SAMPLE + '\nbad line\n10.0.0.0/24 not-an-ip');
    expect(r.routes).toHaveLength(6);
    expect(r.invalid).toEqual([ 'bad line', '10.0.0.0/24 not-an-ip' ]);
    expect(r.routes[0]).toMatchObject({ cidr: '0.0.0.0/0', prefix: 0, nextHop: '10.0.0.254', metric: 10, iface: 'eth0' });
    expect(r.routes[3]).toMatchObject({ cidr: '10.1.2.0/24', nextHop: '10.1.2.254', metric: 3, iface: 'eth2' });
    expect(r.duplicateCidrs).toEqual([]);
  });

  test('最长前缀匹配', () => {
    const { routes } = parseRouteLines(ROUTE_DRAW_SAMPLE);
    const r = lookupRoute('10.1.2.55', routes);
    expect(r.matched?.cidr).toBe('10.1.2.0/24');
    expect(r.candidates[0].longest).toBe(true);
    expect(r.candidates.filter((c) => c.matched)).toHaveLength(4);
    expect(r.candidates.slice(1).every((c) => !c.longest)).toBe(true);
  });

  test('默认路由、无匹配与非法目的地址', () => {
    const { routes } = parseRouteLines(ROUTE_DRAW_SAMPLE);
    expect(lookupRoute('8.8.8.8', routes).matched?.cidr).toBe('0.0.0.0/0');
    const noDefault = parseRouteLines('192.168.1.0/24 192.168.1.1 1 eth0').routes;
    const miss = lookupRoute('8.8.8.8', noDefault);
    expect(miss.matched).toBeNull();
    expect(routePathSteps('8.8.8.8', null)).toContain('无匹配路由 (丢包)');
    expect(lookupRoute('bad', routes).error).toBe('invalidDestination');
  });

  test('度量值排序与路径步骤', () => {
    const { routes } = parseRouteLines('10.0.0.0/8 10.0.0.1 20 eth0\n10.0.0.0/8 10.0.0.2 5 eth1');
    expect(lookupRoute('10.1.1.1', routes).matched?.nextHop).toBe('10.0.0.2');
    const steps = routePathSteps('10.1.2.55', routes[0]);
    expect(steps[0]).toContain('10.1.2.55');
    expect(steps.length).toBe(4);
  });
});
