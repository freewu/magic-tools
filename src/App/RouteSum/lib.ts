// 路由汇总计算器: 输入多个网段, 计算可汇总的最小 CIDR 路由
import { parseCidr, summarizeCidrs, intToIpv4, prefixToMaskInt, cidrRange } from '../../lib/netaddr';

export interface RouteSummaryRow {
  input: string;
  network: string;
  prefix: number;
  cidr: string;
  start: string;
  end: string;
  total: number;
}

export interface RouteSumSummaryRow {
  network: string;
  prefix: number;
  cidr: string;
  start: string;
  end: string;
  total: number;
}

export interface RouteSumResult {
  inputRows: RouteSummaryRow[];
  invalid: string[];
  summary: RouteSumSummaryRow[];
  coveredAddresses: number;
  summaryAddresses: number;
}

/** 解析并汇总列表 */
export function summarizeRoutes(text: string): RouteSumResult {
  const tokens = text.split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean);
  const inputRows: RouteSummaryRow[] = [];
  const invalid: string[] = [];
  const parsedList: Array<{ network: number; prefix: number }> = [];
  for (const tok of tokens) {
    const p = parseCidr(tok);
    if (!p) {
      invalid.push(tok);
      continue;
    }
    const mask = prefixToMaskInt(p.prefix);
    const networkInt = (p.ip & mask) >>> 0;
    const range = cidrRange(networkInt, p.prefix);
    const total = 2 ** (32 - p.prefix);
    inputRows.push({
      input: tok,
      network: intToIpv4(networkInt),
      prefix: p.prefix,
      cidr: `${intToIpv4(networkInt)}/${p.prefix}`,
      start: intToIpv4(range.start),
      end: intToIpv4(range.end),
      total,
    });
    parsedList.push({ network: networkInt, prefix: p.prefix });
  }
  const merged = summarizeCidrs(parsedList);
  const summary: RouteSumSummaryRow[] = merged.map((c) => {
    const range = cidrRange(c.network, c.prefix);
    const total = 2 ** (32 - c.prefix);
    return {
      network: intToIpv4(c.network),
      prefix: c.prefix,
      cidr: `${intToIpv4(c.network)}/${c.prefix}`,
      start: intToIpv4(range.start),
      end: intToIpv4(range.end),
      total,
    };
  });
  // 覆盖地址数 = 汇总后各 CIDR 地址数之和 (合并后互不重叠)
  const summaryAddresses = summary.reduce((acc, s) => acc + s.total, 0);
  return { inputRows, invalid, summary, coveredAddresses: summaryAddresses, summaryAddresses };
}

export const ROUTE_SAMPLE = '192.168.0.0/24\n192.168.1.0/24\n192.168.2.0/24\n192.168.3.0/24\n10.0.0.0/25\n10.0.0.128/25';
