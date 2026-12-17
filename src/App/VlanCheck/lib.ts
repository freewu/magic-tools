// VLAN ID 校验: 检查有效性、保留范围与重复
export type VlanLevel = 'standard' | 'reserved' | 'extended' | 'invalid';

export interface VlanRow {
  raw: string;
  vlan: number | null;
  valid: boolean;
  level: VlanLevel;
  duplicate: boolean;
  note: string;
}

export function checkVlan(raw: string): Omit<VlanRow, 'duplicate'> {
  const s = raw.trim();
  const vlan = /^\d+$/.test(s) ? Number(s) : null;
  if (vlan === null || vlan < 0 || vlan > 4095) {
    return { raw: s, vlan, valid: false, level: 'invalid', note: 'VLAN ID 必须是 1-4094 的整数' };
  }
  if (vlan === 0) {
    return { raw: s, vlan, valid: false, level: 'reserved', note: '0 为保留值 (仅用于优先级标记)' };
  }
  if (vlan === 4095) {
    return { raw: s, vlan, valid: false, level: 'reserved', note: '4095 为保留值 (实现保留, 不可配置)' };
  }
  if (vlan === 1) {
    return { raw: s, vlan, valid: true, level: 'standard', note: '默认 VLAN 1 (建议不要承载业务)' };
  }
  if (vlan >= 1002 && vlan <= 1005) {
    return { raw: s, vlan, valid: true, level: 'reserved', note: 'Cisco 保留范围 (1002-1005 FDDI/Token Ring 默认 VLAN)' };
  }
  if (vlan >= 1006) {
    return { raw: s, vlan, valid: true, level: 'extended', note: '扩展范围 VLAN (需 802.1Q 与 VTP transparent 支持)' };
  }
  return { raw: s, vlan, valid: true, level: 'standard', note: '标准 VLAN 范围 (1-1001)' };
}

export interface VlanCheckSummary {
  rows: VlanRow[];
  total: number;
  valid: number;
  invalid: number;
  duplicates: number;
  reserved: number;
}

/** 批量校验: 支持换行 / 逗号 / 空格分隔 */
export function checkVlanBatch(text: string): VlanCheckSummary {
  const tokens = text.split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean);
  const seen = new Map<number, number>();
  const rows: VlanRow[] = tokens.map((tok) => {
    const base = checkVlan(tok);
    let duplicate = false;
    if (base.vlan !== null) {
      const c = (seen.get(base.vlan) ?? 0) + 1;
      seen.set(base.vlan, c);
      duplicate = c > 1;
    }
    return { ...base, duplicate };
  });
  return {
    rows,
    total: rows.length,
    valid: rows.filter((r) => r.valid).length,
    invalid: rows.filter((r) => !r.valid).length,
    duplicates: rows.filter((r) => r.duplicate).length,
    reserved: rows.filter((r) => r.level === 'reserved' || r.level === 'extended').length,
  };
}

export const VLAN_SAMPLE = '1\n10\n1002\n1006\n4094\n4095\n0\n9999\n10';
