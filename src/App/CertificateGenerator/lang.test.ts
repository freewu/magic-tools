import fs from 'fs';
import path from 'path';
import lang, { cg, cgT } from './lang';

/** 页面里用 t() / tt() 的字面量都应能在 lang.ts 查到词条 */
const usedKeys = (): Set<string> => {
  const keys = new Set<string>();
  for (const file of ['index.tsx', 'preview.tsx']) {
    const src = fs.readFileSync(path.join(__dirname, file), 'utf8');
    for (const m of src.matchAll(/\b(?:t|tt)\(\s*'([^']*)'/g)) keys.add(m[1]);
  }
  return keys;
};

describe('CertificateGenerator 语言包', () => {
  test('应用名称三语齐全', () => {
    expect(lang.default).toBe('zh-CN');
    expect(lang['zh-TW'].appName).toBe('獎狀生成器');
    expect(lang.en.appName).toBe('Certificate Generator');
  });

  test('cg 命中词条返回对应语言, 未命中回退原文', () => {
    expect(cg('zh-CN', '导出图片')).toBe('导出图片');
    expect(cg('zh-TW', '导出图片')).toBe('匯出圖片');
    expect(cg('en', '导出图片')).toBe('Export image');
    expect(cg('en', '没收录的文案')).toBe('没收录的文案');
  });

  test('cgT 替换占位符', () => {
    expect(cgT('en', '当前：{name}', { name: 'Template 1' })).toBe('Current: Template 1');
    expect(cgT('zh-TW', '图片过大 (超过 {size} MB), 请压缩后重试', { size: 4 }))
      .toBe('圖片過大 (超過 4 MB)，請壓縮後重試');
    expect(cgT('en', '导出失败: {msg}', { msg: 'boom' })).toBe('Export failed: boom');
    expect(cgT('en', '当前：{name}')).toContain('{name}');
  });

  test('全部词条三语非空, 页面用到的文案都有词条', () => {
    const rows = new Set<string>();
    const src = fs.readFileSync(path.join(__dirname, 'lang.ts'), 'utf8');
    for (const m of src.matchAll(/^  '((?:[^'\\]|\\.)*)':\s*\[\s*'([^']*)',\s*'([^']*)',?\s*\]/gm)) {
      rows.add(m[1]);
      expect(m[2].trim().length).toBeGreaterThan(0);
      expect(m[3].trim().length).toBeGreaterThan(0);
    }
    const keys = [...usedKeys()];
    expect(keys.length).toBeGreaterThan(20);
    expect(keys.filter((k) => !rows.has(k))).toEqual([]);
  });

  test('12 个模板名称都有三语词条', () => {
    for (const n of [1, 2, 3, 4, 5, 6]) {
      for (const prefix of ['横向模板', '竖向模板']) {
        const key = `${prefix} ${n}`;
        for (const locale of ['zh-CN', 'zh-TW', 'en']) {
          expect(cg(locale, key)).not.toBe('');
        }
        expect(cg('en', key)).toContain('template');
      }
    }
  });
});
