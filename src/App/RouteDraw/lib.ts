// 路由路径绘图器: 按路由表画出转发路径, 演示最长前缀匹配
import { parseCidr, parseIpv4Int, intToIpv4, ipInCidr, prefixToMaskInt } from '../../lib/netaddr';

export interface RouteEntry {
  input: string;
  cidr: string;
  network: string;
  prefix: number;
  nextHop: string;
  metric: number;
  iface: string;
}

export interface RouteCandidate {
  route: RouteEntry;
  matched: boolean;
  longest: boolean;
}

export interface RouteLookupResult {
  destination: string;
  destinationInt: number | null;
  candidates: RouteCandidate[];
  matched: RouteEntry | null;
  error?: 'invalidDestination';
}

export interface RouteParseResult {
  routes: RouteEntry[];
  invalid: string[];
  duplicateCidrs: string[];
}

export const ROUTE_DRAW_SAMPLE = [
  '0.0.0.0/0 10.0.0.254 10 eth0',
  '10.0.0.0/8 10.0.0.1 1 eth0',
  '10.1.0.0/16 10.1.0.1 2 eth1',
  '10.1.2.0/24 10.1.2.254 3 eth2',
  '192.168.1.0/24 192.168.1.1 1 eth0',
  '192.168.1.128/25 192.168.1.254 2 eth1',
].join('\n');

/** 解析路由表行 "CIDR 下一跳 [度量值] [接口]" */
export function parseRouteLines(text: string): RouteParseResult {
  const routes: RouteEntry[] = [];
  const invalid: string[] = [];
  const duplicateCidrs: string[] = [];
  const cidrCount = new Map<string, number>();
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const parts = line.split(/\s+/);
    if (parts.length < 2) {
      invalid.push(line);
      continue;
    }
    const [ cidrRaw, nextHopRaw, ...rest ] = parts;
    const p = parseCidr(cidrRaw);
    const nextHop = parseIpv4Int(nextHopRaw);
    if (!p || nextHop === null) {
      invalid.push(line);
      continue;
    }
    let metric = 0;
    let iface = '';
    if (rest.length >= 1) {
      const m = Number(rest[0]);
      if (Number.isFinite(m) && m >= 0) {
        metric = m;
        iface = rest[1] ?? '';
      } else {
        iface = rest[0];
        if (rest[1]) metric = Number(rest[1]) || 0;
      }
    }
    const mask = prefixToMaskInt(p.prefix);
    const networkInt = (p.ip & mask) >>> 0;
    const cidr = `${intToIpv4(networkInt)}/${p.prefix}`;
    cidrCount.set(cidr, (cidrCount.get(cidr) ?? 0) + 1);
    routes.push({
      input: line,
      cidr,
      network: intToIpv4(networkInt),
      prefix: p.prefix,
      nextHop: intToIpv4(nextHop),
      metric,
      iface,
    });
  }
  cidrCount.forEach((count, cidr) => {
    if (count > 1) duplicateCidrs.push(cidr);
  });
  return { routes, invalid, duplicateCidrs };
}

/** 最长前缀匹配: 返回所有匹配项 (按前缀长度降序、度量值升序) 与最佳路由 */
export function lookupRoute(destinationText: string, routes: RouteEntry[]): RouteLookupResult {
  const dest = parseIpv4Int(destinationText.trim());
  if (dest === null) {
    return {
      destination: destinationText.trim(),
      destinationInt: null,
      candidates: routes.map((route) => ({ route, matched: false, longest: false })),
      matched: null,
      error: 'invalidDestination',
    };
  }
  const matched = routes
    .filter((r) => {
      const net = parseIpv4Int(r.network);
      return net !== null && ipInCidr(dest, net, r.prefix);
    })
    .sort((a, b) => b.prefix - a.prefix || a.metric - b.metric);
  const best = matched[0] ?? null;
  const candidates: RouteCandidate[] = routes
    .map((route) => ({
      route,
      matched: matched.includes(route),
      longest: best === route,
    }))
    .sort((a, b) => {
      if (a.longest !== b.longest) return a.longest ? -1 : 1;
      if (a.matched !== b.matched) return a.matched ? -1 : 1;
      return b.route.prefix - a.route.prefix;
    });
  return {
    destination: intToIpv4(dest),
    destinationInt: dest,
    candidates,
    matched: best,
  };
}

/** 转发路径步骤文本 */
export function routePathSteps(dest: string, matched: RouteEntry | null): string[] {
  if (!matched) return [ dest, '无匹配路由 (丢包)' ];
  const steps = [ `目的地址 ${dest}`, `最长前缀匹配 ${matched.cidr} (/${matched.prefix})` ];
  if (matched.iface) steps.push(`出接口 ${matched.iface}`);
  steps.push(`下一跳 ${matched.prefix === 32 ? '直连投递' : matched.nextHop}`);
  return steps;
}
