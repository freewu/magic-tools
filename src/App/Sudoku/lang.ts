// Sudoku 语言包: 名称 (zh-CN = define.tsx AppName 默认; 缺省回退 zh-CN)
export default {
  default: 'zh-CN',
  'zh-TW': { appName: '數獨' },
  en: { appName: 'Sudoku' },
} as const;

// 界面文案词条 (zh 短语即 key; 无命中回退 zh 原文)
const rows: Record<string, [string, string]> = {
  // 标题 / 工具栏
  '数独': ['數獨', 'Sudoku'],
  '数独说明': ['數獨說明', 'About Sudoku'],
  '新游戏': ['新遊戲', 'New game'],
  '重新开始': ['重新開始', 'Restart'],
  '再来一局': ['再來一局', 'Play again'],
  '全屏': ['全螢幕', 'Fullscreen'],
  '退出全屏': ['退出全螢幕', 'Exit fullscreen'],
  '难度': ['難度', 'Difficulty'],
  '棋盘规格': ['棋盤規格', 'Board size'],
  // 难度名
  '简单': ['簡單', 'Easy'],
  '中等': ['中等', 'Medium'],
  '困难': ['困難', 'Hard'],
  '专家': ['專家', 'Expert'],
  // 统计
  '用时': ['用時', 'Time'],
  '最佳用时': ['最佳用時', 'Best'],
  '剩余空格': ['剩餘空格', 'Empty'],
  // 操作
  '候选': ['候選', 'Notes'],
  '擦除': ['擦除', 'Erase'],
  '提示': ['提示', 'Hint'],
  '撤销': ['復原', 'Undo'],
  '候选模式': ['候選模式', 'Notes mode'],
  '候选模式: 开启': ['候選模式: 開啟', 'Notes mode: on'],
  '候选模式: 关闭': ['候選模式: 關閉', 'Notes mode: off'],
  '已填入正确数字': ['已填入正確數字', 'Correct digit filled in'],
  '已撤销上一步': ['已復原上一步', 'Undid the last step'],
  '没有可提示的格子': ['沒有可提示的格子', 'Nothing left to hint'],
  '已清空最佳纪录': ['已清空最佳紀錄', 'Best times cleared'],
  '最佳用时清空后无法恢复': ['最佳用時清空後無法恢復', 'Best times cannot be restored once cleared'],
  // 结算 / 说明
  '恭喜完成!': ['恭喜完成!', 'Puzzle solved!'],
  '恭喜完成数独! 点「再来一局」或「新游戏」继续': [
    '恭喜完成數獨! 點「再來一局」或「新遊戲」繼續',
    'Sudoku solved! Press “Play again” or “New game” to keep going',
  ],
  '用时 {t}, 刷新了「{d}」的最佳纪录': [
    '用時 {t}, 刷新了「{d}」的最佳紀錄',
    'Time {t} — a new best for “{d}”',
  ],
  '用时 {t}, 目前最佳 {b}': [
    '用時 {t}, 目前最佳 {b}',
    'Time {t} — current best {b}',
  ],
  // 操作提示
  '点击格子后输入数字, 或直接按键盘数字键填入; N 切换候选标记': [
    '點擊格子後輸入數字, 或直接按鍵盤數字鍵填入; N 切換候選標記',
    'Pick a cell and type a digit, or use the number keys; N toggles notes',
  ],
  '方向键移动选中格 · 数字键填数 · 右击已填数字清除 · Backspace / 0 擦除 · N 候选 · H 提示 · U / Ctrl+Z 撤销': [
    '方向鍵移動選中格 · 數字鍵填數 · 右擊已填數字清除 · Backspace / 0 擦除 · N 候選 · H 提示 · U / Ctrl+Z 復原',
    'Arrows move the selection · number keys fill · right-click a filled digit to clear · Backspace / 0 erase · N notes · H hint · U / Ctrl+Z undo',
  ],
  '同行 / 同列 / 同宫的重复数字会标红提示': [
    '同行 / 同列 / 同宮的重複數字會標紅提示',
    'Duplicate digits in a row, column or box are highlighted in red',
  ],
  '所有题目均为唯一解, 填错不会锁死, 可以随时改成正确数字': [
    '所有題目均為唯一解, 填錯不會鎖死, 可以隨時改成正確數字',
    'Every puzzle has a unique solution — a wrong digit never locks the board, just change it',
  ],
  '题目与进度保存在本机浏览器, 刷新或重开后会继续当前对局': [
    '題目與進度保存在本機瀏覽器, 重新整理或重開後會繼續目前對局',
    'Puzzle and progress live in this browser — refreshing or reopening resumes your game',
  ],
  'Esc 退出全屏': ['Esc 退出全螢幕', 'Esc exits fullscreen'],
  // 设置中心
  '默认棋盘规格': ['預設棋盤規格', 'Default board size'],
  '默认难度': ['預設難度', 'Default difficulty'],
  '高亮相同数字': ['高亮相同數字', 'Highlight same digit'],
  '高亮关联格': ['高亮關聯格', 'Highlight peers'],
  '打开「数独」时使用的难度, 页面里随时可切换': [
    '開啟「數獨」時使用的難度, 頁面裡隨時可切換',
    'Difficulty used when opening Sudoku — you can still switch it on the page',
  ],
  '选中格子后, 棋盘上相同数字的格子一起高亮': [
    '選中格子後, 棋盤上相同數字的格子一起高亮',
    'Highlight every cell holding the same digit as the selected cell',
  ],
  '选中格子后, 高亮同行 / 同列 / 同宫的关联格': [
    '選中格子後, 高亮同行 / 同列 / 同宮的關聯格',
    'Highlight the row, column and box peers of the selected cell',
  ],
  '清空最佳纪录': ['清空最佳紀錄', 'Clear best times'],
  '最佳用时按棋盘规格与难度分别记录, 清空后无法恢复': [
    '最佳用時按棋盤規格與難度分別記錄, 清空後無法恢復',
    'Best times are tracked per board size and difficulty and cannot be restored once cleared',
  ],
};

// 取词: 无命中回退 zh 原文
export const u = (locale: string, zh: string): string => {
  const hit = rows[zh];
  if (!hit) return zh;
  return locale === 'zh-TW' ? hit[0] : locale === 'en' ? hit[1] : zh;
};

// 带占位符取词: {name} -> 值
export const uT = (locale: string, zhTpl: string, vars?: Record<string, string | number>): string => {
  let out = u(locale, zhTpl);
  if (vars) out = out.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
  return out;
};
