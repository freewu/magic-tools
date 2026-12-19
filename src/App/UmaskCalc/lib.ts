// Umask 与文件权限计算: umask 与默认权限换算、八进制与 rwx 符号互转、特殊权限位与 chmod 命令
export interface UmaskPerms {
  umask: number;
  fileMode: number;
  dirMode: number;
  removed: number;
}

/** 解析 umask 文本 (如 022 / 27 / 0777), 非法返回 null */
export function parseUmask(text: string): number | null {
  const s = text.trim();
  if (!/^0?[0-7]{2,3}$/.test(s)) return null;
  const v = parseInt(s, 8);
  return v >= 0 && v <= 0o777 ? v : null;
}

/** 八进制权限串 (含特殊位: 如 4755 / 644) */
export function octalOf(mode: number): string {
  return (mode & 0o7777).toString(8).padStart(3, '0');
}

/** rwx 符号权限 (9 位, 含 setuid/setgid/sticky 的 s/S/t/T) */
export function symbolicOf(mode: number): string {
  const special = (mode >> 9) & 7;
  const one = (bits: number, specialBit: boolean, setCh: string): string => {
    let out = bits & 4 ? 'r' : '-';
    out += bits & 2 ? 'w' : '-';
    if (specialBit) out += bits & 1 ? setCh : setCh.toUpperCase();
    else out += bits & 1 ? 'x' : '-';
    return out;
  };
  return one((mode >> 6) & 7, (special & 4) !== 0, 's')
    + one((mode >> 3) & 7, (special & 2) !== 0, 's')
    + one(mode & 7, (special & 1) !== 0, 't');
}

/** umask -> 新建文件 (666 − umask) 与新建目录 (777 − umask) 默认权限 */
export function umaskPerms(umask: number): UmaskPerms {
  const u = umask & 0o777;
  return {
    umask: u,
    fileMode: 0o666 & ~u,
    dirMode: 0o777 & ~u,
    removed: u,
  };
}

/** chmod 符号写法 (如 u=rw,g=r,o=r, 特殊位加 u+s / g+s / +t) */
export function symbolicSpec(mode: number): string {
  const special = (mode >> 9) & 7;
  const targets = [
    { name: 'u', bits: (mode >> 6) & 7, set: (special & 4) !== 0, ch: 'u+s' },
    { name: 'g', bits: (mode >> 3) & 7, set: (special & 2) !== 0, ch: 'g+s' },
    { name: 'o', bits: mode & 7, set: (special & 1) !== 0, ch: '+t' },
  ];
  const parts: string[] = [];
  for (const t of targets) {
    const chars = (t.bits & 4 ? 'r' : '') + (t.bits & 2 ? 'w' : '') + (t.bits & 1 ? 'x' : '');
    parts.push(`${t.name}=${chars}`);
    if (t.set) parts.push(t.ch);
  }
  return parts.join(',');
}

/** 生成两条 chmod 命令 (数字 / 符号) */
export function chmodCommands(mode: number, target = '<文件或目录>'): { octal: string, symbolic: string } {
  return {
    octal: `chmod ${octalOf(mode)} ${target}`,
    symbolic: `chmod ${symbolicSpec(mode)} ${target}`,
  };
}

/** 常见权限对照表 */
export const PERM_TABLE: Array<{ octal: string; symbolic: string; usage: string; note: string }> = [
  { octal: '600', symbolic: 'rw-------', usage: '私钥、密码文件', note: '仅所有者可读写' },
  { octal: '640', symbolic: 'rw-r-----', usage: '应用配置文件', note: '组内可读，其他用户无权限' },
  { octal: '644', symbolic: 'rw-r--r--', usage: '普通文件、网页资源', note: '所有用户可读，仅所有者可写' },
  { octal: '660', symbolic: 'rw-rw----', usage: '组内共享文件', note: '所有者与同组可读写，其他用户无权限' },
  { octal: '664', symbolic: 'rw-rw-r--', usage: '协作目录内的文件', note: '同组可写，其他用户只读' },
  { octal: '666', symbolic: 'rw-rw-rw-', usage: '共享可写文件', note: '所有用户可读写 (慎用)' },
  { octal: '700', symbolic: 'rwx------', usage: '私有目录、~/.ssh', note: '仅所有者可访问' },
  { octal: '750', symbolic: 'rwxr-x---', usage: '网站根目录、应用目录', note: '组内可进入，其他用户无权限' },
  { octal: '755', symbolic: 'rwxr-xr-x', usage: '公共目录、可执行文件', note: '所有用户可读可执行，仅所有者可写' },
  { octal: '775', symbolic: 'rwxrwxr-x', usage: '协作目录', note: '同组可读写执行，其他用户只读执行' },
  { octal: '777', symbolic: 'rwxrwxrwx', usage: '临时目录、完全开放', note: '所有用户完全权限 (生产环境禁用)' },
  { octal: '1777', symbolic: 'rwxrwxrwt', usage: '共享临时目录 (如 /tmp)', note: '含 sticky 位，仅所有者可删除自己的文件' },
];
