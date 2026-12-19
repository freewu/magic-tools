// Fstab 生成与校验: 编辑 /etc/fstab 条目, 校验常见组合并生成可粘贴的 fstab 与验证命令
export type FstabFsType = 'ext4' | 'xfs' | 'btrfs' | 'swap' | 'nfs4' | 'nfs' | 'cifs' | 'tmpfs' | 'vfat' | 'none';

export interface FstabEntry {
  spec: string;
  mountPoint: string;
  fsType: FstabFsType;
  options: string;
  dump: number;
  pass: number;
}

export interface FstabIssue {
  level: 'error' | 'warning';
  index: number;
  message: string;
}

export const FS_TYPES: FstabFsType[] = [ 'ext4', 'xfs', 'btrfs', 'swap', 'nfs4', 'nfs', 'cifs', 'tmpfs', 'vfat', 'none' ];

export const FSTAB_PRESETS: Array<{ key: string; label: string; entries: FstabEntry[] }> = [
  {
    key: 'system',
    label: '系统盘（ext4）',
    entries: [
      { spec: 'UUID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx', mountPoint: '/', fsType: 'ext4', options: 'defaults', dump: 0, pass: 1 },
      { spec: 'UUID=yyyyyyyy-yyyy-yyyy-yyyy-yyyyyyyyyyyy', mountPoint: '/boot', fsType: 'ext4', options: 'defaults', dump: 0, pass: 2 },
      { spec: 'UUID=zzzzzzzz-zzzz-zzzz-zzzz-zzzzzzzzzzzz', mountPoint: 'none', fsType: 'swap', options: 'sw', dump: 0, pass: 0 },
    ],
  },
  {
    key: 'data',
    label: '数据盘（ext4）',
    entries: [
      { spec: 'UUID=11111111-1111-1111-1111-111111111111', mountPoint: '/data', fsType: 'ext4', options: 'defaults,noatime', dump: 0, pass: 2 },
    ],
  },
  {
    key: 'nfs',
    label: 'NFS 挂载',
    entries: [
      { spec: '192.168.1.10:/export/data', mountPoint: '/mnt/data', fsType: 'nfs4', options: 'defaults,_netdev', dump: 0, pass: 0 },
    ],
  },
  {
    key: 'tmpfs',
    label: 'tmpfs',
    entries: [
      { spec: 'tmpfs', mountPoint: '/tmp', fsType: 'tmpfs', options: 'defaults,size=4G', dump: 0, pass: 0 },
    ],
  },
  {
    key: 'bind',
    label: 'bind 挂载',
    entries: [
      { spec: '/data/app', mountPoint: '/var/www/app', fsType: 'none', options: 'bind,ro', dump: 0, pass: 0 },
    ],
  },
];

export const DEFAULT_FSTAB_ENTRY: FstabEntry = {
  spec: '', mountPoint: '', fsType: 'ext4', options: 'defaults', dump: 0, pass: 2,
};

export function presetEntries(key: string): FstabEntry[] {
  const found = FSTAB_PRESETS.find((p) => p.key === key);
  return found ? found.entries.map((e) => ({ ...e })) : [];
}

const optionTokens = (options: string): string[] =>
  options.split(',').map((x) => x.trim()).filter(Boolean);

/** 校验 fstab 条目列表 */
export function validateFstab(entries: FstabEntry[]): FstabIssue[] {
  const issues: FstabIssue[] = [];
  const seen = new Map<string, number>();
  entries.forEach((e, index) => {
    const spec = e.spec.trim();
    const mp = e.mountPoint.trim();
    const options = e.options.trim();
    const add = (level: 'error' | 'warning', message: string) => issues.push({ level, index, message });

    if (!spec) add('error', `第 ${index + 1} 行: 设备标识不能为空`);
    if (/\s/.test(spec)) add('error', `第 ${index + 1} 行: 设备标识不能包含空格`);

    if (e.fsType === 'swap') {
      if (mp && mp !== 'none' && mp !== 'swap') add('warning', `第 ${index + 1} 行: swap 条目的挂载点通常为 none`);
      if (options && !optionTokens(options).includes('sw')) add('warning', `第 ${index + 1} 行: swap 条目选项通常为 sw`);
      if (e.pass !== 0) add('warning', `第 ${index + 1} 行: swap 条目的 pass 应为 0`);
    } else {
      if (!mp) add('error', `第 ${index + 1} 行: 挂载点不能为空`);
      else if (!mp.startsWith('/')) add('error', `第 ${index + 1} 行: 挂载点必须是绝对路径`);
      if (/\s/.test(mp)) add('error', `第 ${index + 1} 行: 挂载点不能包含空格`);
      if (mp) {
        const prev = seen.get(mp);
        if (prev !== undefined) add('error', `第 ${index + 1} 行: 挂载点 ${mp} 与第 ${prev + 1} 行重复`);
        else seen.set(mp, index);
      }
    }

    if (!options) add('error', `第 ${index + 1} 行: 挂载选项不能为空`);
    if (/\s/.test(options)) add('error', `第 ${index + 1} 行: 挂载选项之间用逗号分隔，不能含空格`);
    if (![ 0, 1, 2 ].includes(e.dump)) add('error', `第 ${index + 1} 行: dump 只能是 0/1/2`);
    if (![ 0, 1, 2 ].includes(e.pass)) add('error', `第 ${index + 1} 行: pass 只能是 0/1/2`);

    const tokens = optionTokens(options);
    if ((e.fsType === 'nfs' || e.fsType === 'nfs4' || e.fsType === 'cifs') && !tokens.includes('_netdev')) {
      add('warning', `第 ${index + 1} 行: 远程文件系统建议加 _netdev，避免网络未就绪时卡住启动`);
    }
    if (e.fsType === 'tmpfs' && !tokens.some((t2) => t2.startsWith('size='))) {
      add('warning', `第 ${index + 1} 行: tmpfs 建议指定 size= 限制内存占用`);
    }
    if (e.fsType === 'none' && !tokens.includes('bind')) {
      add('warning', `第 ${index + 1} 行: 文件系统为 none 时通常需要 bind 选项`);
    }
    if (mp === '/' && e.fsType !== 'swap' && e.pass !== 1) {
      add('warning', `第 ${index + 1} 行: 根分区 pass 建议为 1`);
    }
    if (e.fsType !== 'swap' && mp && e.pass === 1 && mp !== '/') {
      add('warning', `第 ${index + 1} 行: 非根分区 pass 一般为 2`);
    }
  });
  return issues;
}

/** 生成 /etc/fstab 文本 */
export function buildFstab(entries: FstabEntry[]): string {
  const rows = entries.map((e) => [
    e.spec.trim(), e.mountPoint.trim(), e.fsType, e.options.trim(), String(e.dump), String(e.pass),
  ]);
  const widths = [ 0, 1, 2, 3 ].map((c) => Math.max(1, ...rows.map((r) => r[c].length)));
  const lines = [
    '# /etc/fstab',
    '# 修改前请先备份：cp /etc/fstab /etc/fstab.bak',
    '# <file system>  <mount point>  <type>  <options>  <dump>  <pass>',
  ];
  for (const r of rows) {
    lines.push(
      `${r[0].padEnd(widths[0])}  ${r[1].padEnd(widths[1])}  ${r[2].padEnd(widths[2])}  ${r[3].padEnd(widths[3])}  ${r[4]}  ${r[5]}`,
    );
  }
  return lines.join('\n');
}

/** 生成应用与验证命令 */
export function buildApplyCommands(entries: FstabEntry[]): string {
  const mountPoints = Array.from(new Set(
    entries
      .filter((e) => e.fsType !== 'swap' && e.mountPoint.startsWith('/') && e.mountPoint !== '/')
      .map((e) => e.mountPoint.trim()),
  ));
  const lines: string[] = [];
  lines.push('# 1. 先创建挂载点（已存在会自动忽略）');
  lines.push(mountPoints.length > 0 ? `sudo mkdir -p ${mountPoints.join(' ')}` : '# 无需要创建的挂载点');
  lines.push('# 2. 逐条测试挂载, 只影响当前会话');
  for (const e of entries) {
    if (e.fsType !== 'swap' && e.mountPoint.startsWith('/')) {
      lines.push(`sudo mount ${e.mountPoint.trim()}`);
    } else if (e.fsType === 'swap') {
      lines.push(`sudo swapon ${e.spec.trim()}`);
    }
  }
  lines.push('# 3. 确认无误再写入 /etc/fstab 并整体校验');
  lines.push('sudo cp /etc/fstab /etc/fstab.bak');
  lines.push('sudo mount -a');
  lines.push('findmnt --verify --verbose');
  return lines.join('\n');
}
