// SubtitleShift 语言包: 名称 (zh-CN = define.tsx AppName 默认; 缺省回退 zh-CN)
export default {
  default: 'zh-CN',
  'zh-TW': { appName: '字幕時間軸偏移' },
  en: { appName: 'Subtitle Timeline Shift' },
} as const;

// 界面文案词条 (zh 短语即 key; 无命中回退 zh 原文)
const sslangRows: Record<string, [string, string]> = {
  '字幕时间轴偏移': ['字幕時間軸偏移', 'Subtitle timeline shift'],
  '字幕比画面早了或晚了几秒时，给整条时间轴加减同一个数。文件在浏览器里处理，原格式输出，不上传。': [
    '字幕比畫面早了或晚了幾秒時，給整條時間軸加減同一個數。檔案在瀏覽器裡處理，原格式輸出，不上傳。',
    'When subtitles run a few seconds early or late, add or subtract the same amount from the whole timeline. Files are processed in the browser, output in the original format, never uploaded.',
  ],
  '文件与偏移量': ['檔案與偏移量', 'File & offset'],
  '选择字幕文件': ['選擇字幕檔案', 'Choose subtitle file'],
  '字幕文件（.srt / .ass / .ssa / .vtt）': ['字幕檔案（.srt / .ass / .ssa / .vtt）', 'Subtitle file (.srt / .ass / .ssa / .vtt)'],
  '字幕文件': ['字幕檔案', 'Subtitle file'],
  'UTF-8、GBK、带 BOM 的文件都能读；输出保持原格式。也可把文件拖到这里。': [
    'UTF-8、GBK、帶 BOM 的檔案都能讀；輸出保持原格式。也可把檔案拖到這裡。',
    'Reads UTF-8, GBK and BOM files; output keeps the original format. You can also drop the file here.',
  ],
  '已选择: {name}': ['已選擇: {name}', 'Selected: {name}'],
  '还没有选择文件。': ['還沒有選擇檔案。', 'No file selected yet.'],
  '读不出来': ['讀不出來', 'Cannot read'],
  '偏移量（秒）': ['偏移量（秒）', 'Offset (seconds)'],
  '正数把字幕往后推，负数提前。字幕比声音晚出现就填负数。': [
    '正數把字幕往後推，負數提前。字幕比聲音晚出現就填負數。',
    'Positive values push subtitles later, negative values earlier. Fill in a negative number when subtitles appear after the audio.',
  ],
  '结果': ['結果', 'Result'],
  '下载偏移后的文件': ['下載偏移後的檔案', 'Download shifted file'],
  '选择字幕文件后这里会显示偏移结果。': ['選擇字幕檔案後這裡會顯示偏移結果。', 'Pick a subtitle file to see the shifted result here.'],
  '格式': ['格式', 'Format'],
  '字幕条数': ['字幕條數', 'Cues'],
  '偏移后范围': ['偏移後範圍', 'Shifted range'],
  '偏移量': ['偏移量', 'Offset'],
  '提示': ['提示', 'Notes'],
  '{v} 秒': ['{v} 秒', '{v} s'],
  '原编码: {enc}': ['原編碼: {enc}', 'Source encoding: {enc}'],
  '没有找到时间码, 确认选的是 SRT / VTT / ASS 字幕文件': [
    '沒有找到時間碼, 確認選的是 SRT / VTT / ASS 字幕檔案',
    'No timestamps found — make sure you picked an SRT / VTT / ASS subtitle file',
  ],
  '删除 {dropped} 条, 起点截到 0 共 {clamped} 条': ['刪除 {dropped} 條, 起點截到 0 共 {clamped} 條', '{dropped} dropped, {clamped} clamped to 0'],
  '删除 {dropped} 条 (整条落到 0 之前)': ['刪除 {dropped} 條 (整條落到 0 之前)', '{dropped} dropped (entirely before 0)'],
  '起点截到 0 共 {clamped} 条': ['起點截到 0 共 {clamped} 條', '{clamped} clamped to 0'],
  '没有字幕被截断或删除': ['沒有字幕被截斷或刪除', 'No cues were clamped or dropped'],
  '预览': ['預覽', 'Preview'],
  '下面是偏移结果的前 60 行，完整文件点「下载」。': ['下面是偏移結果的前 60 行，完整檔案點「下載」。', 'Below are the first 60 lines of the shifted result — use Download for the full file.'],
  '怎么算的': ['怎麼算的', 'How it works'],
  '每一条字幕的起点和终点都加上同一个偏移量，其余内容不动：顺序不变，原本重叠的仍然重叠，样式（ASS）原样保留。': [
    '每一條字幕的起點和終點都加上同一個偏移量，其餘內容不動：順序不變，原本重疊的仍然重疊，樣式（ASS）原樣保留。',
    'Both the start and end of every cue get the same offset and nothing else changes: order is preserved, overlaps stay overlaps, and ASS styling is untouched.',
  ],
  '偏移到 0 之前的部分会被处理掉：起点变成负数的截到 0，整条都在 0 之前的直接删除。结果栏会写清楚截了几条、删了几条，不会悄悄丢。': [
    '偏移到 0 之前的部分會被處理掉：起點變成負數的截到 0，整條都在 0 之前的直接刪除。結果欄會寫清楚截了幾條、刪了幾條，不會悄悄丟。',
    'Anything shifted before 0 is handled explicitly: a negative start is clamped to 0, and a cue whose end is still before 0 is dropped. The result panel reports how many were clamped and dropped — nothing is lost silently.',
  ],
  '时间码精度跟原文件一致：SRT 和 VTT 是毫秒，ASS 是厘秒（10 毫秒）。输出统一为 UTF-8，原来带 BOM 的会保留 BOM。': [
    '時間碼精度跟原檔案一致：SRT 和 VTT 是毫秒，ASS 是厘秒（10 毫秒）。輸出統一為 UTF-8，原來帶 BOM 的會保留 BOM。',
    'Timestamp precision matches the original file: milliseconds for SRT and VTT, centiseconds (10 ms) for ASS. Output is UTF-8, keeping the BOM when the input had one.',
  ],
  '常见问题': ['常見問題', 'FAQ'],
  '为什么有的字幕不见了？': ['為什麼有的字幕不見了？', 'Why did some subtitles disappear?'],
  '偏移量是负数并且比某条字幕的终点还大, 那一条就整条落到 0 之前, 只能删除。结果栏会报条数; 如果删得太多, 说明偏移量填反了或填大了。': [
    '偏移量是負數並且比某條字幕的終點還大, 那一條就整條落到 0 之前, 只能刪除。結果欄會報條數; 如果刪得太多, 說明偏移量填反了或填大了。',
    'When the offset is negative and larger than a cue\'s end time, the whole cue lands before 0 and can only be dropped. The result panel reports the count; if too many vanish, the offset is probably the wrong sign or simply too large.',
  ],
  '和换帧率是一回事吗？': ['和換影格率是一回事嗎？', 'Is this the same as changing frame rate?'],
  '不是。这里只是给所有时间码加减一个常数, 适合「整体差几秒」。如果是 23.976 和 25 帧之间的速度差, 越到后面偏得越多, 要按帧率比例换算。': [
    '不是。這裡只是給所有時間碼加減一個常數, 適合「整體差幾秒」。如果是 23.976 和 25 影格之間的速度差, 越到後面偏得越多, 要按影格率比例換算。',
    'No. This only adds or subtracts a constant from every timestamp, which suits "off by a few seconds overall". A speed difference between 23.976 and 25 fps drifts further apart over time and needs proportional frame-rate conversion.',
  ],
  'ASS 的字幕偏移后样式还在吗？': ['ASS 的字幕偏移後樣式還在嗎？', 'Does ASS styling survive the shift?'],
  '在。原文件按原格式输出, 只改时间码, 样式表、定位和特效都不动。': [
    '在。原檔案按原格式輸出, 只改時間碼, 樣式表、定位和特效都不動。',
    'Yes. The file is output in its original format with only timestamps changed — styles, positioning and effects are untouched.',
  ],
  '文件会上传吗？': ['檔案會上傳嗎？', 'Will my file be uploaded?'],
  '不会。读取和计算都在浏览器里完成, 页面不发上传请求。': [
    '不會。讀取和計算都在瀏覽器裡完成, 頁面不發上傳請求。',
    'No. Reading and computing happen entirely in the browser; the page makes no upload requests.',
  ],
  '保存偏移后的文件': ['儲存偏移後的檔案', 'Save shifted file'],
  '已导出偏移后的文件': ['已匯出偏移後的檔案', 'Shifted file exported'],
};

// 取词: 无命中回退 zh 原文 (与共享 ui-lang 行为一致)
export const ss = (locale: string, zh: string): string => {
  const hit = sslangRows[zh];
  if (!hit) return zh;
  return locale === 'zh-TW' ? hit[0] : locale === 'en' ? hit[1] : zh;
};
export const ssT = (locale: string, zhTpl: string, vars?: Record<string, string | number>): string => {
  let out = ss(locale, zhTpl);
  if (vars) out = out.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));
  return out;
};
