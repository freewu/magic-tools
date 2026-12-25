// SchulteGrid 语言包: 名称 (zh-CN = define.tsx AppName 默认; 缺省回退 zh-CN)
export default {
  default: 'zh-CN',
  'zh-TW': { appName: '舒爾特方格' },
  en: { appName: 'Schulte Grid' },
} as const;

// 界面文案词条 (zh 短语即 key; 无命中回退 zh 原文)
const rows: Record<string, [string, string]> = {
  // 设置
  '方格设置': ['方格設定', 'Grid settings'],
  '方格大小': ['方格大小', 'Grid size'],
  '内容': ['內容', 'Content'],
  '数字 1–N': ['數字 1–N', 'Numbers 1–N'],
  '字母 A–Z': ['字母 A–Z', 'Letters A–Z'],
  '顺序': ['順序', 'Order'],
  '正序': ['正序', 'Ascending'],
  '倒序': ['倒序', 'Descending'],
  '隐藏已点击': ['隱藏已點擊', 'Hide clicked cells'],
  '中央注视点': ['中央注視點', 'Center fixation dot'],
  '字母模式最大支持 5×5（A–Y）': ['字母模式最大支援 5×5（A–Y）', 'Letter mode supports up to 5×5 (A–Y)'],
  '切换方格大小、内容会重置计时并生成新题；切换顺序只反转寻找方向，保留当前排列。': [
    '切換方格大小、內容會重置計時並產生新題；切換順序只反轉尋找方向，保留目前排列。',
    'Changing grid size or content resets the timer and generates a new grid; changing order only reverses the search direction and keeps the current layout.',
  ],
  '生成新方格': ['產生新方格', 'New grid'],
  '重新开始': ['重新開始', 'Restart'],
  // 训练区
  '注意力训练': ['注意力訓練', 'Attention training'],
  '数字': ['數字', 'Numbers'],
  '字母': ['字母', 'Letters'],
  '当前目标': ['當前目標', 'Current target'],
  '当前用时': ['當前用時', 'Time'],
  '最佳成绩': ['最佳成績', 'Best'],
  '错误次数': ['錯誤次數', 'Errors'],
  '进度': ['進度', 'Progress'],
  '秒': ['秒', 's'],
  '点击顺序：{from} → {to}': ['點擊順序：{from} → {to}', 'Click order: {from} → {to}'],
  '首次点击开始计时，点错会记录错误次数': ['首次點擊開始計時，點錯會記錄錯誤次數', 'First click starts the timer; wrong clicks count as errors'],
  '准备好后直接点击方格开始，首次点击即开始计时。': [
    '準備好後直接點擊方格開始，首次點擊即開始計時。',
    'Click any cell when ready — the first click starts the timer.',
  ],
  '正在训练：已找到 {found} 个，下一个目标是 {target}': [
    '正在訓練：已找到 {found} 個，下一個目標是 {target}',
    'Training: {found} found, next target is {target}',
  ],
  '完成！用时 {time} 秒，错误 {errors} 次': [
    '完成！用時 {time} 秒，錯誤 {errors} 次',
    'Done! Time {time} s, {errors} error(s)',
  ],
  '刷新最佳成绩！': ['刷新最佳成績！', 'New best score!'],
  // 打印
  '打印练习纸': ['列印練習紙', 'Print worksheet'],
  '每页': ['每頁', 'Per page'],
  '格': ['格', 'grid'],
  '打印时每张表格都会独立随机排列，避免练习纸雷同；包含姓名、用时与训练说明栏。': [
    '列印時每張表格都會獨立隨機排列，避免練習紙雷同；包含姓名、用時與訓練說明欄。',
    'Each printed grid is shuffled independently so worksheets differ; includes name, time and instruction fields.',
  ],
  '舒尔特方格练习纸': ['舒爾特方格練習紙', 'Schulte Grid Worksheet'],
  '姓名：__________　用时：__________　错误：__________': [
    '姓名：__________　用時：__________　錯誤：__________',
    'Name: __________  Time: __________  Errors: __________',
  ],
  '按{order}依次找出 {from} → {to}，记录完成用时。': [
    '按{order}依次找出 {from} → {to}，記錄完成用時。',
    'Find {from} → {to} in {order} order and record the time.',
  ],
  '网格：{size} × {size} · {content} · {order}': [
    '網格：{size} × {size} · {content} · {order}',
    'Grid: {size} × {size} · {content} · {order}',
  ],
  '已打开打印对话框, 选择打印机即可打印': ['已開啟列印對話框, 選擇印表機即可列印', 'Print dialog opened — choose your printer'],
  '打印失败: 当前环境不支持打印': ['列印失敗: 目前環境不支援列印', 'Print failed: printing is not supported here'],
  // 介绍
  '工具介绍': ['工具介紹', 'About this tool'],
  '使用说明': ['使用說明', 'How to use'],
  '舒尔特方格是经典的注意力训练工具：在打乱排列的数字或字母方格中，按指定顺序依次找到并点击每一个目标，用时越短说明视觉搜索和注意力越集中。': [
    '舒爾特方格是經典的注意力訓練工具：在打亂排列的數字或字母方格中，按指定順序依次找到並點擊每一個目標，用時越短說明視覺搜尋和注意力越集中。',
    'The Schulte grid is a classic attention-training exercise: find and click every target in order inside a shuffled grid of numbers or letters — the faster you finish, the sharper your visual search and focus.',
  ],
  '• 支持 3×3（9 格）、4×4（16 格）、5×5（25 格，标准规格）、6×6（36 格）和 7×7（49 格）五种大小；数字模式使用 1–N，字母模式使用 A 起连续字母（最大 5×5，即 A–Y）。': [
    '• 支援 3×3（9 格）、4×4（16 格）、5×5（25 格，標準規格）、6×6（36 格）和 7×7（49 格）五種大小；數字模式使用 1–N，字母模式使用 A 起連續字母（最大 5×5，即 A–Y）。',
    '• Five grid sizes: 3×3 (9 cells), 4×4 (16), 5×5 (25, standard), 6×6 (36) and 7×7 (49). Number mode uses 1–N; letter mode uses consecutive letters from A (up to 5×5, A–Y).',
  ],
  '• 正序从 1 到 N（或 A 到最后一个字母）找，倒序反向找；倒序对注意力和反应速度要求更高，适合进阶练习。': [
    '• 正序從 1 到 N（或 A 到最後一個字母）找，倒序反向找；倒序對注意力和反應速度要求更高，適合進階練習。',
    '• Ascending searches from 1 to N (or A to the last letter); descending goes in reverse, demanding more attention and reaction speed.',
  ],
  '• 首次点击任意方格即开始计时；点对目标后该格变绿，点错会短暂闪红并累计错误次数，进度条显示当前完成比例。': [
    '• 首次點擊任意方格即開始計時；點對目標後該格變綠，點錯會短暫閃紅並累計錯誤次數，進度條顯示目前完成比例。',
    '• The first click starts the timer; correct cells turn green, wrong clicks flash red and increment the error count, and the progress bar tracks completion.',
  ],
  '• 开启「隐藏已点击」后，已经找到的格子会淡化，减少重复干扰；开启「中央注视点」会在方格中心显示红点，训练时眼睛注视红点、用余光寻找目标。': [
    '• 開啟「隱藏已點擊」後，已經找到的格子會淡化，減少重複干擾；開啟「中央注視點」會在方格中心顯示紅點，訓練時眼睛注視紅點、用餘光尋找目標。',
    '• "Hide clicked cells" fades found cells to reduce visual clutter; "Center fixation dot" places a red dot in the middle — keep your eyes on the dot and search with peripheral vision.',
  ],
  '• 每个方格大小 + 内容 + 顺序组合的最佳成绩会保存在本机浏览器中，下次打开自动读取，不会上传到服务器。': [
    '• 每個方格大小 + 內容 + 順序組合的最佳成績會儲存在本機瀏覽器中，下次開啟自動讀取，不會上傳到伺服器。',
    '• Best scores are stored locally in your browser per grid size + content + order combination, loaded automatically next time and never uploaded.',
  ],
  '• 点击「打印练习纸」可打开 A4 排版打印页，支持每页 1 / 2 / 4 张独立随机方格，包含姓名、用时与训练说明栏，适合课堂发放或家庭练习。': [
    '• 點擊「列印練習紙」可開啟 A4 排版列印頁，支援每頁 1 / 2 / 4 張獨立隨機方格，包含姓名、用時與訓練說明欄，適合課堂發放或家庭練習。',
    '• "Print worksheet" opens an A4 layout with 1 / 2 / 4 independently shuffled grids per page, complete with name, time and instruction fields for classrooms or home practice.',
  ],
  '• 所有方格生成、计时与成绩记录都在浏览器本地完成，无需注册登录，不上传任何内容。': [
    '• 所有方格產生、計時與成績記錄都在瀏覽器本機完成，無需註冊登入，不上傳任何內容。',
    '• Grid generation, timing and score history all run locally in your browser — no sign-up and nothing uploaded.',
  ],
};

// 取词: 无命中回退 zh 原文
export const sg = (locale: string, zh: string): string => {
  const e = rows[zh];
  if (!e) return zh;
  return locale === 'zh-TW' ? e[0] : locale === 'en' ? e[1] : zh;
};

export const sgT = (locale: string, zhTpl: string, v?: Record<string, string | number>): string => {
  let s = sg(locale, zhTpl);
  if (v) for (const [k, val] of Object.entries(v)) s = s.split('{' + k + '}').join(String(val));
  return s;
};
