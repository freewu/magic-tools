// lsblk 解析器: 按表头列位置解析 lsblk / lsblk -f 输出, 还原树形设备并标出常见问题
export type LsblkIssueCode = 'no-fs' | 'unmounted' | 'empty-disk' | 'luks-closed' | 'lvm-grow';
export type LsblkIssueLevel = 'warning' | 'info';

export interface LsblkNode {
  name: string;
  type: string;
  size: string;
  fstype: string;
  fsver: string;
  label: string;
  uuid: string;
  mountpoints: string[];
  depth: number;
  parent: string | null;
  rawName: string;
}

export interface LsblkIssue {
  code: LsblkIssueCode;
  level: LsblkIssueLevel;
  device: string;
  message: string;
}

export interface LsblkStats {
  total: number;
  disks: number;
  parts: number;
  lvms: number;
  mounted: number;
  unmounted: number;
}

export interface LsblkParseResult {
  nodes: LsblkNode[];
  issues: LsblkIssue[];
  stats: LsblkStats;
  errors: string[];
}

export const LSBLK_SAMPLE = [
  'NAME   SIZE TYPE FSTYPE      MOUNTPOINTS',
  'sda     50G disk                 ',
  '├─sda1   1G part ext4        /boot',
  '├─sda2  20G part ext4             ',
  '└─sda3  29G part                  ',
  'sdb    100G disk                 ',
].join('\n');

/** 非直接挂载的文件系统类型（属于容器/成员卷） */
const CONTAINER_FS = new Set([
  'LVM2_member', 'crypto_LUKS', 'linux_raid_member', 'zfs_member', 'bcache', 'Bcache',
]);

const TYPE_ALIASES: Record<string, string> = {
  disk: 'disk',
  part: 'part',
  lvm: 'lvm',
  crypt: 'crypt',
  loop: 'loop',
  rom: 'rom',
  zram: 'zram',
  md: 'raid',
};

function normalizeType(raw: string): string {
  const t = raw.trim().toLowerCase();
  if (!t) return '';
  if (TYPE_ALIASES[t]) return TYPE_ALIASES[t];
  if (t.startsWith('raid')) return t;
  if (t.startsWith('crypt')) return 'crypt';
  return t;
}

function inferType(name: string, fstype: string, depth: number, parentType: string | null): string {
  if (fstype === 'crypto_LUKS') return 'crypt';
  if (/^loop\d+$/.test(name)) return 'loop';
  if (/^(sd|hd|vd|xvd)[a-z]+\d+$/.test(name) || /^(nvme\d+n\d+p\d+|mmcblk\d+p\d+)$/.test(name)) return 'part';
  if (/^(sd|hd|vd|xvd)[a-z]+$/.test(name) || /^(nvme\d+n\d+|mmcblk\d+)$/.test(name)) return 'disk';
  if (depth === 0) return 'disk';
  if (parentType === 'disk') return 'part';
  if (name.includes('-') && !name.startsWith('dm-')) return 'lvm';
  if (parentType === 'part' || parentType === 'raid') return 'lvm';
  return 'part';
}

interface RawColumn { name: string; start: number }

function findHeaderLine(lines: string[]): { index: number; columns: RawColumn[] } | null {
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!/\bNAME\b/i.test(line)) continue;
    if (!/\b(TYPE|FSTYPE|SIZE|MOUNTPOINTS?)\b/i.test(line)) continue;
    const columns: RawColumn[] = [];
    const re = /\S+/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(line))) columns.push({ name: m[0].toUpperCase(), start: m.index });
    if (columns.length >= 2) return { index: i, columns };
  }
  return null;
}

function cellValue(line: string, columns: RawColumn[], idx: number): string {
  if (idx < 0 || idx >= columns.length) return '';
  const start = columns[idx].start;
  const end = idx + 1 < columns.length ? columns[idx + 1].start : line.length;
  return (line.slice(start, end)).trim();
}

function parseNameCell(raw: string): { name: string; depth: number; prefix: string } {
  const m = raw.match(/^[\s│├└─|`-]*/u);
  const prefix = m ? m[0] : '';
  const name = raw.slice(prefix.length).trim();
  const depth = Math.floor(prefix.length / 2);
  return { name, depth, prefix };
}

export function parseLsblk(text: string): LsblkParseResult {
  const emptyStats: LsblkStats = { total: 0, disks: 0, parts: 0, lvms: 0, mounted: 0, unmounted: 0 };
  const lines = text.replace(/\r\n?/g, '\n').split('\n').filter((l) => l.trim().length > 0);
  const header = findHeaderLine(lines);
  if (!header) {
    return {
      nodes: [], issues: [], stats: emptyStats,
      errors: [ '未找到 lsblk 表头行（需包含 NAME 以及 TYPE/FSTYPE/SIZE 等列名）' ],
    };
  }

  const columns = header.columns;
  const idxOf = (...names: string[]): number => {
    for (const n of names) {
      const i = columns.findIndex((c) => c.name === n);
      if (i >= 0) return i;
    }
    return -1;
  };
  const idxName = idxOf('NAME');
  const idxSize = idxOf('SIZE');
  const idxType = idxOf('TYPE');
  const idxFstype = idxOf('FSTYPE');
  const idxFsver = idxOf('FSVER');
  const idxLabel = idxOf('LABEL');
  const idxUuid = idxOf('UUID');
  const idxMount = idxOf('MOUNTPOINTS', 'MOUNTPOINT');

  const nodes: LsblkNode[] = [];
  const stack: LsblkNode[] = [];

  for (let li = header.index + 1; li < lines.length; li++) {
    const line = lines[li];
    if (/^[\s\-─═]+$/.test(line)) continue;
    const rawName = idxName < 0 ? '' : line.slice(
      columns[idxName].start,
      idxName + 1 < columns.length ? columns[idxName + 1].start : line.length,
    );
    const mountVal = cellValue(line, columns, idxMount);
    const parsed = parseNameCell(rawName);

    if (!parsed.name) {
      // 新版 lsblk 的多行 MOUNTPOINTS：续行只有最后的挂载点列有内容
      if (mountVal && nodes.length > 0) {
        const last = nodes[nodes.length - 1];
        if (!last.mountpoints.includes(mountVal)) last.mountpoints.push(mountVal);
      }
      continue;
    }

    while (stack.length > 0 && stack[stack.length - 1].depth >= parsed.depth) stack.pop();
    const parent = stack.length > 0 ? stack[stack.length - 1] : null;
    const fstype = cellValue(line, columns, idxFstype);
    const typeRaw = idxType >= 0 ? cellValue(line, columns, idxType) : '';
    const type = typeRaw
      ? normalizeType(typeRaw)
      : inferType(parsed.name, fstype, parsed.depth, parent ? parent.type : null);

    const node: LsblkNode = {
      name: parsed.name,
      type,
      size: cellValue(line, columns, idxSize),
      fstype,
      fsver: cellValue(line, columns, idxFsver),
      label: cellValue(line, columns, idxLabel),
      uuid: cellValue(line, columns, idxUuid),
      mountpoints: mountVal ? [ mountVal ] : [],
      depth: parsed.depth,
      parent: parent ? parent.name : null,
      rawName,
    };
    nodes.push(node);
    stack.push(node);
  }

  if (nodes.length === 0) {
    return {
      nodes: [], issues: [], stats: emptyStats,
      errors: [ '未解析到设备行，请确认粘贴了完整的 lsblk 输出' ],
    };
  }

  const issues = collectIssues(nodes);
  return { nodes, issues, stats: computeStats(nodes), errors: [] };
}

export function computeStats(nodes: LsblkNode[]): LsblkStats {
  let disks = 0, parts = 0, lvms = 0, mounted = 0, unmounted = 0;
  for (const n of nodes) {
    if (n.type === 'disk') disks++;
    if (n.type === 'part') parts++;
    if (n.type === 'lvm') lvms++;
    if (n.mountpoints.length > 0) mounted++;
    else if (n.fstype && !CONTAINER_FS.has(n.fstype)) unmounted++;
  }
  return { total: nodes.length, disks, parts, lvms, mounted, unmounted };
}

export function collectIssues(nodes: LsblkNode[]): LsblkIssue[] {
  const issues: LsblkIssue[] = [];
  const hasChild = (name: string) => nodes.some((n) => n.parent === name);
  for (const n of nodes) {
    const children = hasChild(n.name);
    if (n.type === 'disk' && !children) {
      issues.push({
        code: 'empty-disk', level: 'warning', device: n.name,
        message: `磁盘 ${n.name} 下没有任何子设备（未分区或整盘未使用）`,
      });
    }
    if (n.fstype === 'crypto_LUKS' && !children) {
      issues.push({
        code: 'luks-closed', level: 'warning', device: n.name,
        message: `${n.name} 是尚未打开的 LUKS 加密卷（需 cryptsetup open）`,
      });
    }
    if (!n.fstype && (n.type === 'part' || n.type === 'lvm') && !children && n.mountpoints.length === 0) {
      issues.push({
        code: 'no-fs', level: 'warning', device: n.name,
        message: `${n.name} 没有文件系统（需 mkfs 格式化）`,
      });
    }
    if (n.fstype && !CONTAINER_FS.has(n.fstype) && n.mountpoints.length === 0 && !children) {
      issues.push({
        code: 'unmounted', level: 'warning', device: n.name,
        message: `${n.name} 已格式化为 ${n.fstype} 但未挂载（或未写入 fstab）`,
      });
    }
    if (n.type === 'lvm') {
      issues.push({
        code: 'lvm-grow', level: 'info', device: n.name,
        message: `${n.name} 是 LVM 逻辑卷：扩容顺序先 lvextend 再扩文件系统（ext4 resize2fs / xfs_growfs）`,
      });
    }
  }
  return issues;
}

/** 输出带缩进的设备文本表 */
export function formatDeviceTable(nodes: LsblkNode[]): string {
  const rows = nodes.map((n) => [
    `${'  '.repeat(n.depth)}${n.depth > 0 ? '└─ ' : ''}${n.name}`,
    n.size || '-',
    n.type || '-',
    n.fstype || '-',
    n.mountpoints.join(', ') || '-',
  ]);
  const header = [ 'NAME', 'SIZE', 'TYPE', 'FSTYPE', 'MOUNTPOINTS' ];
  const widths = header.map((h, c) => Math.max(h.length, ...rows.map((r) => r[c].length)));
  const fmt = (r: string[]) =>
    r.map((v, c) => (c === r.length - 1 ? v : v.padEnd(widths[c]))).join('  ');
  return [ fmt(header), ...rows.map(fmt) ].join('\n');
}

/** 针对选中设备生成排查/处理命令 */
export function getDeviceCommands(node: LsblkNode): string {
  const dev = node.name.startsWith('/') ? node.name : `/dev/${node.name}`;
  const lines: string[] = [];
  lines.push('# 查看 UUID 与文件系统信息');
  lines.push(`lsblk -f ${dev}`);
  lines.push(`sudo blkid ${dev}`);

  if (node.type === 'disk') {
    lines.push('');
    lines.push('# 查看分区表');
    lines.push(`sudo fdisk -l ${dev}`);
    lines.push(`sudo parted ${dev} print`);
  }

  if (node.type === 'crypt' || node.fstype === 'crypto_LUKS') {
    lines.push('');
    lines.push('# 打开 LUKS 加密卷（需要输入密码；映射名可自定义）');
    lines.push(`sudo cryptsetup open ${dev} cryptdata`);
    lines.push('sudo cryptsetup status cryptdata');
    lines.push('sudo lsblk -f');
    lines.push('# 使用完毕后关闭：sudo cryptsetup close cryptdata');
  }

  if (node.type === 'lvm') {
    lines.push('');
    lines.push('# 查看 LVM 信息；扩容顺序：先扩 LV 再扩文件系统');
    lines.push('sudo pvs && sudo vgs && sudo lvs');
    if (node.fstype === 'xfs') {
      lines.push(`sudo lvextend -l +100%FREE ${dev} && sudo xfs_growfs ${node.mountpoints[0] || '/data'}`);
    } else {
      lines.push(`sudo lvextend -l +100%FREE ${dev} && sudo resize2fs ${dev}`);
    }
  }

  if (!node.fstype && (node.type === 'part' || node.type === 'lvm')) {
    lines.push('');
    lines.push('# 格式化（会清空该设备数据，执行前确认设备名）');
    lines.push(`sudo mkfs.ext4 ${dev}`);
  }

  if (node.fstype === 'ext4') {
    lines.push('');
    lines.push('# 只读检查文件系统（需先卸载）');
    lines.push(`sudo fsck -n ${dev}`);
  }

  if (node.fstype === 'xfs') {
    lines.push('');
    lines.push('# 只读检查文件系统（需先卸载；真正修复去掉 -n）');
    lines.push(`sudo xfs_repair -n ${dev}`);
  }

  if (node.fstype && !CONTAINER_FS.has(node.fstype) && node.mountpoints.length === 0) {
    const target = `/mnt/${node.name}`;
    lines.push('');
    lines.push('# 创建挂载点并挂载');
    lines.push(`sudo mkdir -p ${target}`);
    lines.push(`sudo mount ${dev} ${target}`);
    lines.push(`# 写入 /etc/fstab: UUID=$(sudo blkid -s UUID -o value ${dev})  ${target}  ${node.fstype}  defaults  0  2`);
  }

  return lines.join('\n');
}
