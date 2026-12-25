import {
  CERT_SIZES, SEAL_MAX_CHARS, TEMPLATES,
  type CertDoc, type CertOrientation, type CertTemplate,
} from './data';

/** 补零到两位 */
export const pad2 = (n: number): string => String(n).padStart(2, '0');

/** 格式化为中文日期: 2026年09月11日 */
export function formatCnDate(d: Date): string {
  return `${d.getFullYear()}年${pad2(d.getMonth() + 1)}月${pad2(d.getDate())}日`;
}

/** 默认文档内容 (日期默认今天) */
export function defaultCertDoc(now: Date = new Date()): CertDoc {
  return {
    title: '奖状',
    recipient: '',
    honor: '三好学生',
    description: '在 2025—2026 学年度第一学期表现优秀，被评为：',
    issuer: '阳光小学教务处',
    date: formatCnDate(now),
    sealEnabled: true,
    sealText: 'XX学校',
    sealImage: '',
  };
}

/** 按横 / 竖方向筛选模板 */
export function templatesByOrientation(orientation: CertOrientation): CertTemplate[] {
  return TEMPLATES.filter((t) => t.orientation === orientation);
}

/** 通过 id 取模板 (找不到返回 undefined) */
export function templateById(id: string): CertTemplate | undefined {
  return TEMPLATES.find((t) => t.id === id);
}

/** 某方向的首个模板 id */
export function firstTemplateId(orientation: CertOrientation): string {
  return templatesByOrientation(orientation)[0]?.id ?? TEMPLATES[0].id;
}

/** 证书设计稿尺寸 */
export function certSize(template: CertTemplate): { w: number; h: number } {
  return CERT_SIZES[template.orientation];
}

/** 获奖者称呼: 张三同学： / 同学： (未填姓名时只保留后缀) */
export function recipientLabel(name: string): string {
  const n = name.trim();
  return n ? `${n}同学：` : '同学：';
}

/** 清理文件名里的非法字符 */
export function sanitizeFileName(name: string): string {
  return name
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\.+|\.+$/g, '')
    .slice(0, 60);
}

/** 导出 PNG 的默认文件名: 奖状-张三.png */
export function certFileName(doc: Pick<CertDoc, 'title' | 'recipient'>): string {
  const base = sanitizeFileName(doc.recipient) || sanitizeFileName(doc.title) || '奖状';
  return `奖状-${base}.png`;
}

/** 按文字长度收缩字号: 超过 maxChars 后线性缩小, 最多缩到 minRatio */
export function scaleFontByLength(text: string, base: number, maxChars: number, minRatio = 0.62): number {
  const n = Array.from(text.trim()).length;
  if (n <= maxChars || maxChars <= 0) return base;
  const ratio = Math.max(minRatio, maxChars / n);
  return Math.round(base * ratio * 100) / 100;
}

export interface SealCharPos {
  ch: string;
  x: number;
  y: number;
  rotate: number;
}

/**
 * 圆形印章文字排布: 把文字沿上半圆弧均匀摆放 (SVG 坐标系, 80×80, 圆心 40,40)
 * 每个字的旋转角 = 所在角度 + 90°, 保证字头朝外
 */
export function sealCharPositions(
  text: string,
  radius = 27,
  cx = 40,
  cy = 40,
  startDeg = 190,
  endDeg = 350,
): SealCharPos[] {
  const chars = Array.from(text.trim()).slice(0, SEAL_MAX_CHARS);
  const n = chars.length;
  if (n === 0) return [];
  if (n === 1) {
    return [{ ch: chars[0], x: cx, y: cy - radius, rotate: 0 }];
  }
  return chars.map((ch, i) => {
    const deg = startDeg + ((endDeg - startDeg) * i) / (n - 1);
    const rad = (deg * Math.PI) / 180;
    const x = cx + Math.cos(rad) * radius;
    const y = cy + Math.sin(rad) * radius;
    return {
      ch,
      x: Math.round(x * 100) / 100,
      y: Math.round(y * 100) / 100,
      rotate: Math.round((deg + 90) * 100) / 100,
    };
  });
}

/** 正五角星顶点 (用于印章中心) */
export function starPoints(cx: number, cy: number, r: number, inner: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const rad = (-90 + i * 36) * (Math.PI / 180);
    const rr = i % 2 === 0 ? r : inner;
    pts.push(`${(cx + Math.cos(rad) * rr).toFixed(2)},${(cy + Math.sin(rad) * rr).toFixed(2)}`);
  }
  return pts.join(' ');
}
