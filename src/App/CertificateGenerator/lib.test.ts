import {
  certFileName, certSize, defaultCertDoc, firstTemplateId, formatCnDate, pad2, recipientLabel,
  sanitizeFileName, scaleFontByLength, sealCharPositions, starPoints, templateById, templatesByOrientation,
} from './lib';
import { CERT_SIZES, TEMPLATES } from './data';

describe('CertificateGenerator lib', () => {
  test('pad2 / formatCnDate 生成中文日期', () => {
    expect(pad2(3)).toBe('03');
    expect(pad2(11)).toBe('11');
    expect(formatCnDate(new Date(2026, 8, 11))).toBe('2026年09月11日');
    expect(formatCnDate(new Date(2025, 0, 1))).toBe('2025年01月01日');
  });

  test('defaultCertDoc 返回默认示例与当天日期', () => {
    const doc = defaultCertDoc(new Date(2026, 8, 11));
    expect(doc.title).toBe('奖状');
    expect(doc.honor).toBe('三好学生');
    expect(doc.issuer).toBe('阳光小学教务处');
    expect(doc.date).toBe('2026年09月11日');
    expect(doc.sealEnabled).toBe(true);
    expect(doc.sealText).toBe('XX学校');
    expect(doc.sealImage).toBe('');
  });

  test('模板共 12 套, 横竖各 6 套', () => {
    expect(TEMPLATES).toHaveLength(12);
    expect(templatesByOrientation('horizontal')).toHaveLength(6);
    expect(templatesByOrientation('vertical')).toHaveLength(6);
    expect(templatesByOrientation('horizontal').every((t) => t.id.startsWith('heng-'))).toBe(true);
    expect(templatesByOrientation('vertical').every((t) => t.id.startsWith('shu-'))).toBe(true);
    expect(templateById('heng-3')?.theme).toBe('blue');
    expect(templateById('shu-6')?.theme).toBe('modern');
    expect(templateById('nope')).toBeUndefined();
    expect(firstTemplateId('horizontal')).toBe('heng-1');
    expect(firstTemplateId('vertical')).toBe('shu-1');
  });

  test('certSize 与设计稿尺寸一致', () => {
    expect(certSize(TEMPLATES[0])).toEqual(CERT_SIZES.horizontal);
    expect(certSize(templateById('shu-1')!)).toEqual(CERT_SIZES.vertical);
    expect(CERT_SIZES.horizontal.w).toBeGreaterThan(CERT_SIZES.horizontal.h);
    expect(CERT_SIZES.vertical.h).toBeGreaterThan(CERT_SIZES.vertical.w);
  });

  test('recipientLabel 处理空值与姓名', () => {
    expect(recipientLabel('')).toBe('同学：');
    expect(recipientLabel('   ')).toBe('同学：');
    expect(recipientLabel('张三')).toBe('张三同学：');
    expect(recipientLabel(' 李四 ')).toBe('李四同学：');
  });

  test('sanitizeFileName / certFileName 生成安全文件名', () => {
    expect(sanitizeFileName(' a/b:c*?"<>|d ')).toBe('abcd');
    expect(certFileName({ title: '奖状', recipient: '张三' })).toBe('奖状-张三.png');
    expect(certFileName({ title: '荣誉证书', recipient: '' })).toBe('奖状-荣誉证书.png');
    expect(certFileName({ title: '', recipient: '' })).toBe('奖状-奖状.png');
    expect(certFileName({ title: '奖状', recipient: 'a/b' })).toBe('奖状-ab.png');
  });

  test('scaleFontByLength 超长文本按比例收缩, 不低于下限', () => {
    expect(scaleFontByLength('三好学生', 44, 9)).toBe(44);
    expect(scaleFontByLength('1234567890', 44, 5, 0.3)).toBeCloseTo(22, 2);
    expect(scaleFontByLength('一二三四五六七八九十', 44, 5)).toBeCloseTo(44 * 0.62, 4);
    expect(scaleFontByLength('12', 44, 0)).toBe(44);
  });

  test('sealCharPositions 沿圆弧均匀排布, 最多 9 字', () => {
    expect(sealCharPositions('')).toEqual([]);
    const one = sealCharPositions('章');
    expect(one).toHaveLength(1);
    expect(one[0]).toMatchObject({ ch: '章', x: 40, y: 13, rotate: 0 });
    const four = sealCharPositions('阳光小学');
    expect(four).toHaveLength(4);
    expect(four.map((p) => p.ch).join('')).toBe('阳光小学');
    // 首尾对称落在上半圆 (y < 圆心)
    expect(four[0].y).toBeLessThan(40);
    expect(four[3].y).toBeLessThan(40);
    expect(four[0].x).toBeLessThan(40);
    expect(four[3].x).toBeGreaterThan(40);
    expect(four[0].rotate).toBeCloseTo(280, 1);
    expect(four[3].rotate).toBeCloseTo(440, 1);
    expect(sealCharPositions('一二三四五六七八九十')).toHaveLength(9);
  });

  test('starPoints 生成 10 个顶点', () => {
    const pts = starPoints(40, 40, 8, 3).split(' ');
    expect(pts).toHaveLength(10);
    expect(pts[0]).toBe('40.00,32.00');
  });
});
