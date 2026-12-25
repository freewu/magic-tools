import fs from 'fs';
import path from 'path';
import lang, { sg, sgT } from './lang';

/** 页面里用 t() / tT() / sg() / sgT() 的字面量都应能在 lang.ts 查到词条 */
const usedKeys = (): Set<string> => {
  const keys = new Set<string>();
  for (const file of [ 'index.tsx', 'lib.ts' ]) {
    const src = fs.readFileSync(path.join(__dirname, file), 'utf8');
    for (const m of src.matchAll(/\b(?:t|tT|sg|sgT)\(\s*'([^']*)'/g)) keys.add(m[1]);
  }
  return keys;
};

describe('SchulteGrid 语言包', () => {
  test('应用名称三语齐全', () => {
    expect(lang.default).toBe('zh-CN');
    expect(lang['zh-TW'].appName).toBe('舒爾特方格');
    expect(lang.en.appName).toBe('Schulte Grid');
  });

  test('sg 命中词条返回对应语言, 未命中回退原文', () => {
    expect(sg('zh-CN', '重新开始')).toBe('重新开始');
    expect(sg('zh-TW', '重新开始')).toBe('重新開始');
    expect(sg('en', '重新开始')).toBe('Restart');
    expect(sg('en', '没收录的文案')).toBe('没收录的文案');
  });

  test('sgT 替换全部占位符', () => {
    expect(sgT('en', '点击顺序：{from} → {to}', { from: '1', to: '25' })).toBe('Click order: 1 → 25');
    expect(sgT('zh-TW', '正在训练：已找到 {found} 个，下一个目标是 {target}', { found: 3, target: '4' }))
      .toBe('正在訓練：已找到 3 個，下一個目標是 4');
    expect(sgT('en', '网格：{size} × {size} · {content} · {order}', {
      size: 5, content: 'Numbers', order: 'Ascending',
    })).toBe('Grid: 5 × 5 · Numbers · Ascending');
    expect(sgT('en', '点击顺序：{from} → {to}')).toContain('{from}');
  });

  test('全部词条三语非空, 页面用到的文案都有词条', () => {
    const rows = new Set<string>();
    const src = fs.readFileSync(path.join(__dirname, 'lang.ts'), 'utf8');
    for (const m of src.matchAll(/^  '((?:[^'\\]|\\.)*)':\s*\[\s*'([^']*)',\s*'([^']*)',?\s*\]/gm)) {
      rows.add(m[1]);
      expect(m[2].trim().length).toBeGreaterThan(0);
      expect(m[3].trim().length).toBeGreaterThan(0);
    }
    const keys = [ ...usedKeys() ];
    expect(keys.length).toBeGreaterThan(35);
    expect(keys.filter((k) => !rows.has(k))).toEqual([]);
  });
});
