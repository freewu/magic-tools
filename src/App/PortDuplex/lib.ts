// 端口速率双工看板: 录入端口速率与双工, 标出半双工与速率不匹配

export type DuplexMode = 'full' | 'half';

export interface PortRow {
  port: string;
  speed: number;
  duplex: DuplexMode;
  halfDuplex: boolean;
  speedMismatch: boolean;
  status: 'ok' | 'warning' | 'error';
}

export interface PortParseResult {
  rows: PortRow[];
  invalid: string[];
  summary: {
    total: number;
    ok: number;
    halfDuplex: number;
    speedMismatch: number;
  };
  expectedSpeed: number;
}

export const PORT_SAMPLE = [
  'Gi0/1 1000 full',
  'Gi0/2 100 full',
  'Gi0/3 1000 half',
  'Gi0/4 100 half',
  'Gi0/5 1000 full',
].join('\n');

export const SPEED_PRESETS = [ 10, 100, 1000, 2500, 10000, 25000, 40000, 100000 ];

/** 解析单行 "端口 速率 双工" */
export function parsePortLine(line: string): { port: string; speed: number; duplex: DuplexMode } | null {
  const parts = line.trim().split(/\s+/).filter(Boolean);
  if (parts.length < 3) return null;
  const [ port, speedStr, duplexStr ] = parts;
  const speed = Number(speedStr);
  if (!port || !Number.isFinite(speed) || speed <= 0 || !Number.isInteger(speed)) return null;
  const d = duplexStr.toLowerCase();
  if (d !== 'full' && d !== 'half' && d !== 'f' && d !== 'h') return null;
  return { port, speed, duplex: d === 'full' || d === 'f' ? 'full' : 'half' };
}

/** 批量解析端口行, 并按期望速率标注 */
export function parsePortLines(text: string, expectedSpeed: number): PortParseResult {
  const rows: PortRow[] = [];
  const invalid: string[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const parsed = parsePortLine(line);
    if (!parsed) {
      invalid.push(line);
      continue;
    }
    const halfDuplex = parsed.duplex === 'half';
    const speedMismatch = parsed.speed !== expectedSpeed;
    const status = speedMismatch ? 'error' : halfDuplex ? 'warning' : 'ok';
    rows.push({
      port: parsed.port,
      speed: parsed.speed,
      duplex: parsed.duplex,
      halfDuplex,
      speedMismatch,
      status,
    });
  }
  const summary = {
    total: rows.length,
    ok: rows.filter((r) => r.status === 'ok').length,
    halfDuplex: rows.filter((r) => r.halfDuplex).length,
    speedMismatch: rows.filter((r) => r.speedMismatch).length,
  };
  return { rows, invalid, summary, expectedSpeed };
}

/** 速率显示 */
export function formatSpeed(speed: number): string {
  if (speed >= 1000) return `${speed / 1000}G`;
  return `${speed}M`;
}
