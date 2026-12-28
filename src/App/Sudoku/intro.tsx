// 数独说明 (帮助时间线 / 应用内说明区共用)
import { useLocale } from '../../hook/locale-context';

const zh = `<h2>这个工具做什么</h2>
<blockquote><p>经典<b>数独</b> (Sudoku): 支持 <b>4×4</b> (2×2 宫, 填 1–4)、<b>6×6</b> (2 行 3 列宫, 填 1–6) 与 <b>9×9</b> (3×3 宫, 填 1–9) 三种棋盘规格。在每行、每列、每宫内填入对应范围的数字, 使每行 / 每列 / 每宫的数字都不重复。所有题目由本机随机生成且<b>保证唯一解</b>, 完全在本地运行, 不联网、不上传任何数据。</p></blockquote>

<h2>操作</h2>
<ul>
<li><p><b>鼠标 / 触屏</b>: 点击格子选中, 再点下方数字按钮填入 (按钮数量随棋盘规格变化); 点「擦除」清空本格 (有候选标记时清空候选); 在已填入数字的格子上<b>右击</b>可快速清除所填数字 (题面数字不可清除)</p></li>
<li><p><b>键盘</b>: 方向键移动选中格, <b>数字键</b>填入数字 (超出当前规格的数字忽略), <b>Backspace / Delete / 0</b> 擦除, <b>N</b> 切换候选 (笔记) 模式, <b>H</b> 提示, <b>U</b> 或 <b>Ctrl+Z</b> 撤销上一步</p></li>
<li><p><b>候选标记</b>: 打开「候选」模式后填入的数字会记成小号候选数, 用来记录推理过程中的可能性; 正式填入数字时, 本格候选清空并自动从同行 / 同列 / 同宫的候选中移除该数字</p></li>
<li><p><b>提示</b>: 从空格中随机挑一格填入正确数字, 卡住时可用来破局</p></li>
<li><p><b>撤销</b>: 可连续回退本局的操作 (步数上限 200 步, 新开一局或刷新页面后清空)</p></li>
</ul>

<h2>棋盘规格与难度</h2>
<ul>
<li><p><b>棋盘规格</b>: 页面上方可切换 <b>4×4</b> / <b>6×6</b> / <b>9×9</b>; 4×4 适合新手与快速一局, 6×6 介于两者之间, 9×9 为经典规格。切换规格会开始对应规格的新对局</p></li>
<li><p><b>难度</b>: <b>简单</b> / <b>中等</b> / <b>困难</b> / <b>专家</b> 四档, 目标提示数随规格与难度变化 (4×4: 10 / 8 / 7 / 5, 6×6: 22 / 17 / 14 / 11, 9×9: 42 / 36 / 30 / 25; 唯一解保证下实际可能略多)</p></li>
<li><p>每局随机生成, 同一规格与难度下题目各不相同; 打开页面时默认使用设置里配置的棋盘规格与难度</p></li>
<li><p>按<b>棋盘规格 + 难度</b>分别记录<b>最快完成用时</b>, 显示在页面上方「最佳用时」</p></li>
</ul>

<h2>界面说明</h2>
<ul>
<li><p><b>格子配色</b>: 题目给定的数字为深色加粗, 自己填入的数字为蓝色; 选中格有蓝色边框, 同行 / 同列 / 同宫为浅灰底, 相同数字为浅蓝底</p></li>
<li><p><b>冲突提示</b>: 同行 / 同列 / 同宫内出现重复数字时, 相关格子会标成红底红字, 提醒此处有误 (错了可以随时改, 不会被锁死)</p></li>
<li><p><b>用时</b>: 从开局起每秒计时, 完成时停表; 刷新页面或切走再回来会继续当前对局与计时进度</p></li>
<li><p><b>剩余空格</b>: 棋盘上还没填数字的格子数, 归零即完成</p></li>
<li><p><b>全屏</b>: 右上角「全屏」铺满屏幕, 方便触屏与大屏游玩; 按 <b>Esc</b> 或点「退出全屏」返回</p></li>
<li><p><b>存档</b>: 当前规格、题目、已填数字、候选标记与用时保存在本机浏览器, 刷新或关闭后再打开会接着玩</p></li>
</ul>

<h2>设置</h2>
<ul>
<li><p>设置中心 → 游戏 → 「数独」里可以修改<b>默认棋盘规格</b>、<b>默认难度</b>、开关<b>高亮相同数字</b>与<b>高亮关联格</b>, 还能一键清空全部最佳用时</p></li>
<li><p>最佳用时与对局存档只保存在本机, 换设备或清缓存即丢失, 不会同步到任何服务器</p></li>
</ul>`;

const tw = `<h2>這個工具做什麼</h2>
<blockquote><p>經典<b>數獨</b> (Sudoku): 支援 <b>4×4</b> (2×2 宮, 填 1–4)、<b>6×6</b> (2 列 3 欄宮, 填 1–6) 與 <b>9×9</b> (3×3 宮, 填 1–9) 三種棋盤規格。在每行、每列、每宮內填入對應範圍的數字, 使每行 / 每列 / 每宮的數字都不重複。所有題目由本機隨機產生且<b>保證唯一解</b>, 完全在本機執行, 不連網、不上傳任何資料。</p></blockquote>

<h2>操作</h2>
<ul>
<li><p><b>滑鼠 / 觸屏</b>: 點擊格子選中, 再點下方數字按鈕填入 (按鈕數量隨棋盤規格變化); 點「擦除」清空本格 (有候選標記時清空候選); 在已填入數字的格子上<b>右擊</b>可快速清除所填數字 (題面數字不可清除)</p></li>
<li><p><b>鍵盤</b>: 方向鍵移動選中格, <b>數字鍵</b>填入數字 (超出目前規格的數字忽略), <b>Backspace / Delete / 0</b> 擦除, <b>N</b> 切換候選 (筆記) 模式, <b>H</b> 提示, <b>U</b> 或 <b>Ctrl+Z</b> 復原上一步</p></li>
<li><p><b>候選標記</b>: 開啟「候選」模式後填入的數字會記成小號候選數, 用來記錄推理過程中的可能性; 正式填入數字時, 本格候選清空並自動從同行 / 同列 / 同宮的候選中移除該數字</p></li>
<li><p><b>提示</b>: 從空格中隨機挑一格填入正確數字, 卡住時可用來破局</p></li>
<li><p><b>復原</b>: 可連續回退本局的操作 (步數上限 200 步, 新開一局或重新整理後清空)</p></li>
</ul>

<h2>棋盤規格與難度</h2>
<ul>
<li><p><b>棋盤規格</b>: 頁面上方可切換 <b>4×4</b> / <b>6×6</b> / <b>9×9</b>; 4×4 適合新手與快速一局, 6×6 介於兩者之間, 9×9 為經典規格。切換規格會開始對應規格的新對局</p></li>
<li><p><b>難度</b>: <b>簡單</b> / <b>中等</b> / <b>困難</b> / <b>專家</b> 四檔, 目標提示數隨規格與難度變化 (4×4: 10 / 8 / 7 / 5, 6×6: 22 / 17 / 14 / 11, 9×9: 42 / 36 / 30 / 25; 唯一解保證下實際可能略多)</p></li>
<li><p>每局隨機產生, 同一規格與難度下題目各不相同; 開啟頁面時預設使用設定裡配置的棋盤規格與難度</p></li>
<li><p>按<b>棋盤規格 + 難度</b>分別記錄<b>最快完成用時</b>, 顯示在頁面上方「最佳用時」</p></li>
</ul>

<h2>介面說明</h2>
<ul>
<li><p><b>格子配色</b>: 題目給定的數字為深色加粗, 自己填入的數字為藍色; 選中格有藍色邊框, 同行 / 同列 / 同宮為淺灰底, 相同數字為淺藍底</p></li>
<li><p><b>衝突提示</b>: 同行 / 同列 / 同宮內出現重複數字時, 相關格子會標成紅底紅字, 提醒此處有誤 (錯了可以隨時改, 不會被鎖死)</p></li>
<li><p><b>用時</b>: 從開局起每秒計時, 完成時停表; 重新整理或切走再回來會繼續目前對局與計時進度</p></li>
<li><p><b>剩餘空格</b>: 棋盤上還沒填數字的格子數, 歸零即完成</p></li>
<li><p><b>全螢幕</b>: 右上角「全螢幕」鋪滿螢幕, 方便觸屏與大螢幕遊玩; 按 <b>Esc</b> 或點「退出全螢幕」返回</p></li>
<li><p><b>存檔</b>: 目前規格、題目、已填數字、候選標記與用時保存在本機瀏覽器, 重新整理或關閉後再打開會接著玩</p></li>
</ul>

<h2>設定</h2>
<ul>
<li><p>設定中心 → 遊戲 → 「數獨」裡可以修改<b>預設棋盤規格</b>、<b>預設難度</b>、開關<b>高亮相同數字</b>與<b>高亮關聯格</b>, 還能一鍵清空全部最佳用時</p></li>
<li><p>最佳用時與對局存檔只保存在本機, 換裝置或清快取即遺失, 不會同步到任何伺服器</p></li>
</ul>`;

const en = `<h2>What this tool does</h2>
<blockquote><p>Classic <b>Sudoku</b> in three board sizes: <b>4×4</b> (2×2 boxes, digits 1–4), <b>6×6</b> (2×3 boxes, digits 1–6) and <b>9×9</b> (3×3 boxes, digits 1–9). Fill each row, column and box with its digit range exactly once. Every puzzle is generated locally with a <b>unique solution</b>; everything runs offline with no uploads.</p></blockquote>

<h2>Controls</h2>
<ul>
<li><p><b>Mouse / touch</b>: click a cell to select it, then tap a digit button (the number of buttons follows the board size); “Erase” clears the cell (or its notes if any); <b>right-click</b> a filled cell to clear your entry (given clues cannot be cleared)</p></li>
<li><p><b>Keyboard</b>: arrow keys move the selection, <b>number keys</b> enter a digit (digits beyond the current size are ignored), <b>Backspace / Delete / 0</b> erases, <b>N</b> toggles notes mode, <b>H</b> gives a hint, <b>U</b> or <b>Ctrl+Z</b> undoes the last step</p></li>
<li><p><b>Notes</b>: in notes mode digits become small pencil marks to record candidates; entering a real digit clears that cell's notes and removes the digit from the notes of its row, column and box peers</p></li>
<li><p><b>Hint</b>: fills a random empty cell with the correct digit — handy when you are stuck</p></li>
<li><p><b>Undo</b>: steps back through the current game (up to 200 steps; cleared on a new game or page reload)</p></li>
</ul>

<h2>Board size and difficulty</h2>
<ul>
<li><p><b>Board size</b>: switch between <b>4×4</b>, <b>6×6</b> and <b>9×9</b> above the board; 4×4 is great for a quick game or beginners, 6×6 sits in between, and 9×9 is the classic. Switching size starts a fresh game in that size</p></li>
<li><p><b>Difficulty</b>: <b>Easy</b> / <b>Medium</b> / <b>Hard</b> / <b>Expert</b>; target clue counts depend on size and difficulty (4×4: 10 / 8 / 7 / 5, 6×6: 22 / 17 / 14 / 11, 9×9: 42 / 36 / 30 / 25 — unique-solution checking may leave slightly more)</p></li>
<li><p>Every game is generated fresh, so puzzles differ within the same size and difficulty; the page opens with the default size and difficulty from Settings</p></li>
<li><p>Your <b>fastest time</b> is tracked per <b>board size and difficulty</b> and shown as “Best” above the board</p></li>
</ul>

<h2>On screen</h2>
<ul>
<li><p><b>Colours</b>: givens are bold and dark, your entries are blue; the selected cell has a blue outline, peers are light grey and matching digits are light blue</p></li>
<li><p><b>Conflicts</b>: duplicate digits in a row, column or box turn red — a wrong entry never locks the board, just change it</p></li>
<li><p><b>Timer</b>: counts up from the start and stops on completion; reloading or switching pages resumes your current game and time</p></li>
<li><p><b>Empty</b>: number of cells still blank; reaching zero solves the puzzle</p></li>
<li><p><b>Fullscreen</b>: the top-right “Fullscreen” button fills the screen for touch / big displays; press <b>Esc</b> or “Exit fullscreen” to return</p></li>
<li><p><b>Save</b>: board size, puzzle, entries, notes and elapsed time are kept in this browser so you can resume after a refresh</p></li>
</ul>

<h2>Settings</h2>
<ul>
<li><p>Settings → Games → “Sudoku” lets you change the <b>default board size</b>, <b>default difficulty</b>, toggle <b>highlight same digit</b> and <b>highlight peers</b>, and clear all best times</p></li>
<li><p>Best times and saved games live only in this browser — switching devices or clearing storage loses them; nothing is synced</p></li>
</ul>`;

const SudokuIntro: React.FC = () => {
  const { locale } = useLocale();
  const html = locale === 'zh-TW' ? tw : locale === 'en' ? en : zh;
  return <div dangerouslySetInnerHTML={ { __html: html } } />;
};

export default SudokuIntro;
