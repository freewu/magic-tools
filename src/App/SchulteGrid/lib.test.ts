import {
  BEST_KEY, bestKey, buildPrintCss, buildPrintHtml, cellCount, defaultGridConfig, formatTime, generateGrid,
  getBestScore, loadBestScores, normalizeConfig, normalizeContent, normalizeOrder, normalizeSize, printDocumentTitle,
  saveBestScore, shuffle, symbolsFor, targetSequence,
} from './lib';
import { DEFAULT_CONFIG, PRINT_PER_PAGE } from './data';

/** 确定性随机数 (LCG) 便于验证排列可复现 */
const makeRng = (seed = 1) => {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

const count = (haystack: string, needle: string): number => haystack.split(needle).length - 1;

beforeEach(() => localStorage.clear());
afterEach(() => { localStorage.clear(); jest.restoreAllMocks(); });

describe('SchulteGrid 配置归一化', () => {
  test('规格仅接受 3~7 的整数, 非法值回退默认 5', () => {
    expect(normalizeSize(3)).toBe(3);
    expect(normalizeSize('7')).toBe(7);
    expect(normalizeSize(5.5)).toBe(5);
    expect(normalizeSize(2)).toBe(5);
    expect(normalizeSize(8)).toBe(5);
    expect(normalizeSize('abc')).toBe(5);
    expect(normalizeSize(null)).toBe(5);
  });

  test('字母模式仅支持 3×3 ~ 5×5, 超出回退数字', () => {
    expect(normalizeContent('letter', 3)).toBe('letter');
    expect(normalizeContent('letter', 5)).toBe('letter');
    expect(normalizeContent('letter', 6)).toBe('number');
    expect(normalizeContent('nope', 5)).toBe('number');
  });

  test('顺序仅接受 asc / desc, 其他回退正序', () => {
    expect(normalizeOrder('desc')).toBe('desc');
    expect(normalizeOrder('asc')).toBe('asc');
    expect(normalizeOrder('random')).toBe('asc');
    expect(normalizeOrder(undefined)).toBe('asc');
  });

  test('normalizeConfig 同时修正尺寸与字母模式冲突', () => {
    expect(normalizeConfig({ size: 6, content: 'letter', order: 'desc' })).toEqual({
      size: 6, content: 'number', order: 'desc',
    });
    expect(normalizeConfig(null)).toEqual(DEFAULT_CONFIG);
    expect(defaultGridConfig()).toEqual(DEFAULT_CONFIG);
  });
});

describe('SchulteGrid 符号与随机排列', () => {
  test('数字模式生成 1–N, 字母模式生成 A 起连续字母 (最大 A–Y)', () => {
    expect(cellCount(3)).toBe(9);
    expect(symbolsFor({ size: 3, content: 'number' })).toEqual([ '1', '2', '3', '4', '5', '6', '7', '8', '9' ]);
    expect(symbolsFor({ size: 3, content: 'letter' })).toEqual([ 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I' ]);
    const letters5 = symbolsFor({ size: 5, content: 'letter' });
    expect(letters5).toHaveLength(25);
    expect(letters5[0]).toBe('A');
    expect(letters5[24]).toBe('Y');
    // 字母模式下 6×6 不产生非法符号, 回退数字 1–36
    const fallback = symbolsFor({ size: 6, content: 'letter' });
    expect(fallback).toHaveLength(36);
    expect(fallback[0]).toBe('1');
    expect(fallback[35]).toBe('36');
  });

  test('targetSequence: 数字正序 / 倒序与字母倒序', () => {
    expect(targetSequence({ size: 3, content: 'number', order: 'asc' })).toEqual(
      [ '1', '2', '3', '4', '5', '6', '7', '8', '9' ],
    );
    expect(targetSequence({ size: 3, content: 'number', order: 'desc' })).toEqual(
      [ '9', '8', '7', '6', '5', '4', '3', '2', '1' ],
    );
    const letterDesc = targetSequence({ size: 5, content: 'letter', order: 'desc' });
    expect(letterDesc[0]).toBe('Y');
    expect(letterDesc[24]).toBe('A');
  });

  test('shuffle 不修改原数组, 相同种子结果一致', () => {
    const src = [ '1', '2', '3', '4', '5', '6', '7', '8', '9' ];
    const a = shuffle(src, makeRng(42));
    const b = shuffle(src, makeRng(42));
    expect(a).toEqual(b);
    expect(src).toEqual([ '1', '2', '3', '4', '5', '6', '7', '8', '9' ]);
    expect(a.slice().sort()).toEqual(src.slice().sort());
  });

  test('generateGrid 输出完整且不重复的随机排列', () => {
    const values = generateGrid({ size: 5, content: 'number', order: 'asc' }, makeRng(7));
    expect(values).toHaveLength(25);
    expect(values.slice().sort((x, y) => Number(x) - Number(y))).toEqual(
      Array.from({ length: 25 }, (_, i) => String(i + 1)),
    );
    const letters = generateGrid({ size: 4, content: 'letter', order: 'desc' }, makeRng(9));
    expect(letters).toHaveLength(16);
    expect(new Set(letters).size).toBe(16);
    expect(letters).toContain('P');
  });

  test('formatTime 保留两位小数, 非法输入按 0 处理', () => {
    expect(formatTime(0)).toBe('0.00');
    expect(formatTime(1234)).toBe('1.23');
    expect(formatTime(5000)).toBe('5.00');
    expect(formatTime(-100)).toBe('0.00');
    expect(formatTime(NaN)).toBe('0.00');
  });
});

describe('SchulteGrid 最佳成绩', () => {
  test('按 大小/内容/顺序 组合分别存储, 只保留更快成绩', () => {
    expect(bestKey({ size: 5, content: 'number', order: 'asc' })).toBe('5/number/asc');
    expect(getBestScore({ size: 5, content: 'number', order: 'asc' })).toBeNull();

    saveBestScore({ size: 5, content: 'number', order: 'asc' }, 5000);
    expect(getBestScore({ size: 5, content: 'number', order: 'asc' })).toBe(5000);
    expect(getBestScore({ size: 5, content: 'number', order: 'desc' })).toBeNull();

    // 更慢不覆盖
    saveBestScore({ size: 5, content: 'number', order: 'asc' }, 6200);
    expect(getBestScore({ size: 5, content: 'number', order: 'asc' })).toBe(5000);

    // 更快则刷新
    saveBestScore({ size: 5, content: 'number', order: 'asc' }, 3800);
    expect(getBestScore({ size: 5, content: 'number', order: 'asc' })).toBe(3800);

    // 另一组合独立保存
    saveBestScore({ size: 3, content: 'letter', order: 'desc' }, 1900);
    expect(getBestScore({ size: 3, content: 'letter', order: 'desc' })).toBe(1900);
    expect(getBestScore({ size: 5, content: 'number', order: 'asc' })).toBe(3800);
    expect(JSON.parse(localStorage.getItem(BEST_KEY) ?? '{}')).toEqual({
      '5/number/asc': 3800,
      '3/letter/desc': 1900,
    });
  });

  test('存储内容损坏 / 非数值时忽略, 不抛错', () => {
    localStorage.setItem(BEST_KEY, '{broken');
    expect(loadBestScores()).toEqual({});
    localStorage.setItem(BEST_KEY, JSON.stringify({ '5/number/asc': 'fast', '3/number/asc': -1, '4/number/asc': 2500 }));
    expect(loadBestScores()).toEqual({ '4/number/asc': 2500 });
    localStorage.setItem(BEST_KEY, '[]');
    expect(loadBestScores()).toEqual({});
  });
});

describe('SchulteGrid 打印练习纸', () => {
  test('CSS 使用 A4 纵向 @page 与对应每页格数布局', () => {
    for (const per of PRINT_PER_PAGE) {
      const css = buildPrintCss(per);
      expect(css).toContain('@page { size: A4 portrait; margin: 0; }');
      expect(css).toContain(`每页 ${per} 格`);
    }
    expect(buildPrintCss(4)).toContain('grid-template-columns: 1fr 1fr');
    expect(buildPrintCss(2)).toContain('flex-direction: column');
    expect(buildPrintCss(1)).toContain('150mm');
    expect(buildPrintCss(2)).toContain('105mm');
    expect(buildPrintCss(4)).toContain('82mm');
  });

  test('每页 1 / 2 / 4 张独立随机表格, 每张包含完整方格与姓名/用时栏', () => {
    for (const per of PRINT_PER_PAGE) {
      const html = buildPrintHtml({ size: 5, content: 'number', order: 'asc' }, per, 'zh-CN', makeRng(3));
      expect(html).toContain(`data-per-page="${per}"`);
      expect(html).toContain('data-size="5"');
      expect(html).toContain('data-content="number"');
      expect(html).toContain('data-order="asc"');
      expect(count(html, 'class="sheet"')).toBe(per);
      expect(count(html, 'class="sheet-cell"')).toBe(per * 25);
      expect(html).toContain('姓名：__________　用时：__________　错误：__________');
      expect(html).toContain('1 → 25');
      // 每张表格 data-values 独立随机
      const values = [ ...html.matchAll(/data-values="([^"]+)"/g) ].map((m) => m[1]);
      expect(values).toHaveLength(per);
      for (const v of values) {
        const arr = v.split(',');
        expect(arr).toHaveLength(25);
        expect(new Set(arr).size).toBe(25);
      }
      if (per > 1) expect(new Set(values).size).toBe(per);
    }
  });

  test('倒序与字母模式: 说明栏与目标范围正确; 英文文案本地化', () => {
    const html = buildPrintHtml({ size: 4, content: 'letter', order: 'desc' }, 1, 'en', makeRng(5));
    expect(html).toContain('Schulte Grid Worksheet · 4 × 4');
    expect(html).toContain('Name: __________');
    expect(html).toContain('P → A');
    expect(html).toContain('data-content="letter"');
    expect(html).toContain('data-order="desc"');
    expect(html).toContain('>P<');
    expect(html).toContain('>A<');
    const tw = buildPrintHtml({ size: 3, content: 'number', order: 'asc' }, 2, 'zh-TW', makeRng(5));
    expect(tw).toContain('舒爾特方格練習紙');
    expect(tw).toContain('姓名：__________');
    expect(tw).toContain('1 → 9');
  });

  test('printDocumentTitle 带规格与本地化标题', () => {
    expect(printDocumentTitle({ size: 5, content: 'number', order: 'asc' }, 'zh-CN')).toBe('舒尔特方格练习纸 5×5');
    expect(printDocumentTitle({ size: 6, content: 'letter', order: 'desc' }, 'en')).toBe('Schulte Grid Worksheet 6×6');
  });
});
