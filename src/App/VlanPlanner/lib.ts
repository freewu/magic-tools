// VLAN 规划工具: 按基础网段批量切分 VLAN 网段, 生成规划表与设备配置骨架
import { parseCidr, prefixToMaskInt, subnetInfo, intToIpv4, prefixToMaskInt as maskOf } from '../../lib/netaddr';

export interface VlanPlanRow {
  vlanId: number;
  name: string;
  network: string;
  cidr: string;
  prefix: number;
  mask: string;
  first: string;
  last: string;
  broadcast: string;
  usable: number;
}

export interface VlanPlanResult {
  base: string;
  startVlan: number;
  count: number;
  newPrefix: number;
  rows: VlanPlanRow[];
}

export const MAX_VLAN_PLAN = 256;

/** 规划 VLAN 网段: count 个 VLAN, startVlan 起始 ID, targetPrefix 可选 */
export function planVlans(
  baseCidr: string,
  startVlan: number,
  count: number,
  targetPrefix?: number | null,
): VlanPlanResult | { error: string } {
  const parsed = parseCidr(baseCidr);
  if (!parsed) return { error: 'invalidCidr' };
  if (!Number.isInteger(count) || count < 1 || count > MAX_VLAN_PLAN) return { error: 'invalidCount' };
  if (!Number.isInteger(startVlan) || startVlan < 1 || startVlan > 4094) return { error: 'invalidVlan' };
  if (startVlan + count - 1 > 4094) return { error: 'vlanOverflow' };
  let newPrefix: number;
  if (targetPrefix !== undefined && targetPrefix !== null) {
    if (!Number.isInteger(targetPrefix) || targetPrefix < 0 || targetPrefix > 32) return { error: 'invalidPrefix' };
    if (targetPrefix < parsed.prefix) return { error: 'prefixTooSmall' };
    if (2 ** (targetPrefix - parsed.prefix) < count) return { error: 'notEnoughSubnets' };
    newPrefix = targetPrefix;
  } else {
    const bits = Math.max(0, Math.ceil(Math.log2(count)));
    newPrefix = parsed.prefix + bits;
    if (newPrefix > 32) return { error: 'prefixTooSmall' };
  }
  const baseMask = prefixToMaskInt(parsed.prefix);
  const baseNet = (parsed.ip & baseMask) >>> 0;
  const step = 2 ** (32 - newPrefix);
  const mask = intToIpv4(maskOf(newPrefix));
  const rows: VlanPlanRow[] = [];
  for (let i = 0; i < count; i += 1) {
    const netInt = (baseNet + i * step) >>> 0;
    const info = subnetInfo(netInt, newPrefix);
    const vlanId = startVlan + i;
    rows.push({
      vlanId,
      name: `VLAN${vlanId}`,
      network: info.network,
      cidr: `${info.network}/${newPrefix}`,
      prefix: newPrefix,
      mask,
      first: info.first ?? info.network,
      last: info.last ?? info.broadcast,
      broadcast: info.broadcast,
      usable: info.usable,
    });
  }
  return {
    base: `${intToIpv4(baseNet)}/${parsed.prefix}`,
    startVlan,
    count,
    newPrefix,
    rows,
  };
}

/** 生成设备配置骨架 (Cisco / 华为) */
export function buildVlanConfig(rows: VlanPlanRow[], vendor: 'cisco' | 'huawei'): string {
  if (!rows.length) return '';
  if (vendor === 'cisco') {
    return rows.map((r) => [
      `vlan ${r.vlanId}`,
      ` name ${r.name}`,
      ' exit',
      `interface Vlan${r.vlanId}`,
      ` ip address ${r.first} ${r.mask}`,
      ' no shutdown',
      ' exit',
    ].join('\n')).join('\n');
  }
  return rows.map((r) => [
    `vlan ${r.vlanId}`,
    ` description ${r.name}`,
    ' quit',
    `interface Vlanif${r.vlanId}`,
    ` ip address ${r.first} ${r.prefix}`,
    ' quit',
  ].join('\n')).join('\n');
}

/** 规划表 CSV */
export function planToCsv(rows: VlanPlanRow[]): string {
  const head = 'VLAN ID,Name,Network,Mask,Gateway,Usable Range,Broadcast';
  return [ head, ...rows.map((r) => [
    r.vlanId, r.name, r.cidr, r.mask, r.first, `${r.first} - ${r.last}`, r.broadcast,
  ].join(',')) ].join('\n');
}
