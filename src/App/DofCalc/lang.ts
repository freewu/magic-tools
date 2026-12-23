// DofCalc 语言包: 名称 (zh-CN = define.tsx AppName 默认; 缺省回退 zh-CN)
export default {
  default: 'zh-CN',
  'zh-TW': { appName: '景深計算器' },
  en: { appName: 'Depth of Field Calculator' },
} as const;

// 界面文案词条 (zh 短语即 key; 无命中回退 zh 原文)
const dplangRows: Record<string, [string, string]> = {
  '景深计算器': ['景深計算器', 'Depth of field calculator'],
  '输入画幅、焦距、光圈与对焦距离，计算超焦距、前景深、后景深与总景深范围。纯前端本地计算。': [
    '輸入畫幅、焦距、光圈與對焦距離，計算超焦距、前景深、後景深與總景深範圍。純前端本機計算。',
    'Enter sensor format, focal length, aperture and focus distance to get the hyperfocal distance, near / far limits and total depth of field. Runs entirely in your browser.',
  ],
  '相机参数': ['相機參數', 'Camera settings'],
  '画幅格式': ['畫幅格式', 'Sensor format'],
  '镜头焦距': ['鏡頭焦距', 'Focal length'],
  '镜头光圈': ['鏡頭光圈', 'Aperture'],
  '对焦距离 (米)': ['對焦距離 (米)', 'Focus distance (m)'],
  '米': ['公尺', 'm'],
  '请输入大于 0 的对焦距离': ['請輸入大於 0 的對焦距離', 'Enter a focus distance greater than 0'],
  '计算结果': ['計算結果', 'Results'],
  '超焦距距离': ['超焦距距離', 'Hyperfocal distance'],
  '近景深点': ['近景深點', 'Near limit'],
  '远景深点': ['遠景深點', 'Far limit'],
  '总景深范围': ['總景深範圍', 'Total depth of field'],
  '无穷远': ['無限遠', 'Infinity'],
  '常用画幅参数': ['常用畫幅參數', 'Common sensor formats'],
  '画幅': ['畫幅', 'Format'],
  '尺寸 (mm)': ['尺寸 (mm)', 'Size (mm)'],
  '弥散圆 (mm)': ['彌散圓 (mm)', 'Circle of confusion (mm)'],
  '35mm 全画幅': ['35mm 全片幅', '35mm full frame'],
  '645 中画幅': ['645 中片幅', '645 medium format'],
  '6×6 中画幅': ['6×6 中片幅', '6×6 medium format'],
  '6×7 中画幅': ['6×7 中片幅', '6×7 medium format'],
  '6×9 中画幅': ['6×9 中片幅', '6×9 medium format'],
  '4×5 大画幅': ['4×5 大畫幅', '4×5 large format'],
  '8×10 大画幅': ['8×10 大畫幅', '8×10 large format'],
  '超广角': ['超廣角', 'ultra-wide'],
  '广角': ['廣角', 'wide'],
  '标准': ['標準', 'standard'],
  '微距': ['微距', 'macro'],
  '人像': ['人像', 'portrait'],
  '超长焦': ['超長焦', 'super telephoto'],
  '公式与说明': ['公式與說明', 'Formulas & notes'],
  '超焦距 H = f² ÷ (N × c) + f': [
    '超焦距 H = f² ÷ (N × c) + f',
    'Hyperfocal H = f² ÷ (N × c) + f',
  ],
  '近景深点 = a × (H − f) ÷ (H + a − 2f)': [
    '近景深點 = a × (H − f) ÷ (H + a − 2f)',
    'Near limit = a × (H − f) ÷ (H + a − 2f)',
  ],
  '远景深点 = a × (H − f) ÷ (H − a)（a ≥ H − f 时为无穷远）': [
    '遠景深點 = a × (H − f) ÷ (H − a)（a ≥ H − f 時為無限遠）',
    'Far limit = a × (H − f) ÷ (H − a), or Infinity when a ≥ H − f',
  ],
  '总景深 = 远景深点 − 近景深点': [
    '總景深 = 遠景深點 − 近景深點',
    'Total DOF = far limit − near limit',
  ],
  'f 焦距 (mm)、N 光圈 f 值、c 弥散圆 (mm)、a 对焦距离 (mm = 米 × 1000)': [
    'f 焦距 (mm)、N 光圈 f 值、c 彌散圓 (mm)、a 對焦距離 (mm = 米 × 1000)',
    'f = focal length (mm), N = aperture f-number, c = circle of confusion (mm), a = focus distance (mm = meters × 1000)',
  ],
  '· 弥散圆按画幅对角线约千分之一取值：35mm 全画幅取 0.03 mm，中画幅 0.053 ~ 0.075 mm，4×5 取 0.15 mm，8×10 取 0.3 mm。': [
    '· 彌散圓按畫幅對角線約千分之一取值：35mm 全片幅取 0.03 mm，中片幅 0.053 ~ 0.075 mm，4×5 取 0.15 mm，8×10 取 0.3 mm。',
    '· The circle of confusion is about 1/1000 of the frame diagonal: 0.03 mm for 35mm full frame, 0.053–0.075 mm for medium format, 0.15 mm for 4×5 and 0.3 mm for 8×10.',
  ],
  '· 对焦在超焦距上时，从 H/2 到无穷远都清晰；对焦距离越接近超焦距，远景深越快到达无穷远。': [
    '· 對焦在超焦距上時，從 H/2 到無限遠都清晰；對焦距離越接近超焦距，遠景深越快到達無限遠。',
    '· Focusing at the hyperfocal distance keeps everything from H/2 to infinity sharp; the closer the focus distance gets to H, the sooner the far limit reaches infinity.',
  ],
  '· 光圈越小（f 值越大）、焦距越短、画幅越大（弥散圆越大），景深越深。': [
    '· 光圈越小（f 值越大）、焦距越短、畫幅越大（彌散圓越大），景深越深。',
    '· Smaller aperture (larger f-number), shorter focal length and larger format (larger circle of confusion) all deepen the depth of field.',
  ],
  '· 这是几何光学近似，实际景深还受镜头设计、像素密度（高像素下可接受弥散圆更小）与观看尺寸影响。': [
    '· 這是幾何光學近似，實際景深還受鏡頭設計、像素密度（高像素下可接受彌散圓更小）與觀看尺寸影響。',
    '· This is a geometric-optics approximation; real-world depth of field also depends on lens design, pixel density (higher-resolution sensors allow a smaller circle of confusion) and viewing size.',
  ],
};

// 取词: 无命中回退 zh 原文
export const dp = (locale: string, zh: string): string => {
  const hit = dplangRows[zh];
  if (!hit) return zh;
  return locale === 'zh-TW' ? hit[0] : locale === 'en' ? hit[1] : zh;
};
export const dpT = (locale: string, zhTpl: string, vars?: Record<string, string | number>): string => {
  let out = dp(locale, zhTpl);
  if (vars) out = out.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));
  return out;
};
