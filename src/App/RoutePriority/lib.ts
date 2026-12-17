// 路由优先级对比: 思科 AD 与华为优先级对比, 支持排序与拖拽调整
export interface RoutePriorityRow {
  id: string;
  source: string;
  ciscoAd: number | null;
  huaweiPref: number | null;
  note: string;
}

export const ROUTE_PRIORITIES: RoutePriorityRow[] = [
  { id: 'connected', source: '直连路由', ciscoAd: 0, huaweiPref: 0, note: '接口直连网段, 优先级最高' },
  { id: 'static', source: '静态路由', ciscoAd: 1, huaweiPref: 60, note: '手工配置的静态路由' },
  { id: 'ebgp', source: 'EBGP', ciscoAd: 20, huaweiPref: 255, note: '外部 BGP 邻居学习' },
  { id: 'eigrp', source: 'EIGRP', ciscoAd: 90, huaweiPref: null, note: '思科专有协议, 华为设备不支持' },
  { id: 'ospf', source: 'OSPF', ciscoAd: 110, huaweiPref: 10, note: 'OSPF 内部路由' },
  { id: 'isis', source: 'IS-IS', ciscoAd: 115, huaweiPref: 15, note: 'IS-IS 内部路由' },
  { id: 'rip', source: 'RIP', ciscoAd: 120, huaweiPref: 100, note: 'RIP 路由' },
  { id: 'ospf-ase', source: 'OSPF 外部 (ASE)', ciscoAd: 110, huaweiPref: 150, note: 'Type 5/7 LSA 外部路由' },
  { id: 'eigrp-ext', source: 'EIGRP 外部', ciscoAd: 170, huaweiPref: null, note: '思科 EIGRP 外部路由' },
  { id: 'ibgp', source: 'IBGP', ciscoAd: 200, huaweiPref: 255, note: '内部 BGP 邻居学习' },
];

export type RouteVendor = 'cisco' | 'huawei';

/** 按厂商优先级升序排序 (数值越小越优先, 空值排最后) */
export function sortRoutePriorities(rows: RoutePriorityRow[], vendor: RouteVendor): RoutePriorityRow[] {
  const key = vendor === 'cisco' ? 'ciscoAd' : 'huaweiPref';
  return [ ...rows ].sort((a, b) => {
    const av = a[key];
    const bv = b[key];
    if (av === null && bv === null) return 0;
    if (av === null) return 1;
    if (bv === null) return -1;
    return av - bv;
  });
}

/** 拖拽移动: 把 from 位置元素移动到 to 位置 */
export function moveRouteRow(rows: RoutePriorityRow[], from: number, to: number): RoutePriorityRow[] {
  if (from === to || from < 0 || to < 0 || from >= rows.length || to >= rows.length) return rows;
  const next = [ ...rows ];
  const [ item ] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/** 找出同厂商中优先级数值冲突的项 */
export function findEqualPriorities(rows: RoutePriorityRow[], vendor: RouteVendor): string[] {
  const key = vendor === 'cisco' ? 'ciscoAd' : 'huaweiPref';
  const seen = new Map<number, string[]>();
  for (const r of rows) {
    const v = r[key];
    if (v === null) continue;
    const arr = seen.get(v) ?? [];
    arr.push(r.source);
    seen.set(v, arr);
  }
  return Array.from(seen.values()).filter((arr) => arr.length > 1).flat();
}
