// MediaInfo 语言包: 名称 (zh-CN = define.tsx AppName 默认; 缺省回退 zh-CN)
export default {
  default: 'zh-CN',
  'zh-TW': { appName: '媒體軌道資訊' },
  en: { appName: 'Media Track Info' },
} as const;

// 界面文案词条 (zh 短语即 key; 无命中回退 zh 原文)
const milangRows: Record<string, [string, string]> = {
  '媒体轨道信息': ['媒體軌道資訊', 'Media track info'],
  '选一个视频文件, 读出里面有几条轨、什么编码、分辨率、帧率、码率和语言。只读容器索引, 不读画面, 也不上传。': [
    '選一個影片檔案, 讀出裡面有幾條軌、什麼編碼、解析度、影格率、碼率和語言。只讀容器索引, 不讀畫面, 也不上傳。',
    'Pick a video file to read how many tracks it contains, plus their codecs, resolutions, frame rates, bitrates and languages. Only the container index is read — no frames, no uploads.',
  ],
  '选择文件': ['選擇檔案', 'Choose file'],
  '视频文件 (.mp4 / .mov / .mkv / .webm)': ['影片檔案 (.mp4 / .mov / .mkv / .webm)', 'Video file (.mp4 / .mov / .mkv / .webm)'],
  '支持 MP4、MOV、MKV 与 WebM。文件只在本机读取，不会上传。也可把文件拖到这里。': [
    '支援 MP4、MOV、MKV 與 WebM。檔案只在本機讀取，不會上傳。也可把檔案拖到這裡。',
    'Supports MP4, MOV, MKV and WebM. The file is read locally and never uploaded. You can also drop the file here.',
  ],
  '正在解析索引...': ['正在解析索引...', 'Parsing index…'],
  '已选择: {name}': ['已選擇: {name}', 'Selected: {name}'],
  '还没有选择文件。': ['還沒有選擇檔案。', 'No file selected yet.'],
  '读不出来': ['讀不出來', 'Cannot read'],
  '没有在索引里找到轨道信息': ['沒有在索引裡找到軌道資訊', 'No track information found in the index'],
  '已复制文本信息': ['已複製文字資訊', 'Text info copied'],
  '复制失败': ['複製失敗', 'Copy failed'],
  '概览': ['概覽', 'Overview'],
  '容器': ['容器', 'Container'],
  '文件大小': ['檔案大小', 'File size'],
  '总时长': ['總時長', 'Duration'],
  '总码率': ['總碼率', 'Total bitrate'],
  '轨道数': ['軌道數', 'Tracks'],
  '复制文本信息': ['複製文字資訊', 'Copy as text'],
  '轨道列表': ['軌道清單', 'Tracks'],
  '类型': ['類型', 'Type'],
  '视频': ['影片', 'Video'],
  '音频': ['音訊', 'Audio'],
  '字幕': ['字幕', 'Subtitle'],
  '其它': ['其他', 'Other'],
  '编码': ['編碼', 'Codec'],
  '参数': ['參數', 'Details'],
  '码率': ['碼率', 'Bitrate'],
  '语言': ['語言', 'Language'],
  '索引里没有轨道': ['索引裡沒有軌道', 'No tracks in the index'],
  '读什么，不读什么': ['讀什麼，不讀什麼', 'What is read and what is not'],
  'MP4 与 MOV 读 moov 里的轨道表、采样表与色彩标记; MKV 与 WebM 读 Tracks 与 Info 元素。两者都只取索引, 不解析任何一帧, 所以没有缩略图、没有逐帧码率曲线, 也不判断画质。': [
    'MP4 與 MOV 讀 moov 裡的軌道表、採樣表與色彩標記; MKV 與 WebM 讀 Tracks 與 Info 元素。兩者都只取索引, 不解析任何一格影格, 所以沒有縮圖、沒有逐格碼率曲線, 也不判斷畫質。',
    'For MP4 and MOV it reads the track tables, sample tables and colour tags inside moov; for MKV and WebM it reads the Tracks and Info elements. Both only take the index and decode no frames, so there are no thumbnails, no per-frame bitrate curves and no quality judgement.',
  ],
  '单轨码率: MP4 用采样表里的样本大小除以轨道时长; MKV 的块大小分散在 Cluster 里, 要读完整片才能精确统计, 所以只给总码率。帧率对 MP4 是「样本数 ÷ 时长」, 对 MKV 取 DefaultDuration, 都是平均值或标称值。': [
    '單軌碼率: MP4 用採樣表裡的樣本大小除以軌道時長; MKV 的區塊大小分散在 Cluster 裡, 要讀完整片才能精確統計, 所以只給總碼率。影格率對 MP4 是「樣本數 ÷ 時長」, 對 MKV 取 DefaultDuration, 都是平均值或標稱值。',
    'Per-track bitrate: for MP4 the sample sizes in the sample table are divided by the track duration; for MKV the block sizes are scattered across Clusters, so an exact figure would require scanning the whole file — only the total bitrate is shown. Frame rate is sample count ÷ duration for MP4 and DefaultDuration for MKV; both are averages or nominal values.',
  ],
  '色彩一栏来自 colr 或 MKV 的 Colour 标记, 只能说明文件声明了什么, 不代表画面实际就是这样。杜比视界的逐层元数据、MaxCLL/MaxFALL 不在这里展开。': [
    '色彩一欄來自 colr 或 MKV 的 Colour 標記, 只能說明檔案宣告了什麼, 不代表畫面實際就是這樣。杜比視界的逐層中繼資料、MaxCLL/MaxFALL 不在這裡展開。',
    'The colour column comes from the colr box or the MKV Colour element; it only shows what the file declares, not necessarily what the picture looks like. Dolby Vision layer metadata and MaxCLL/MaxFALL are not covered here.',
  ],
  '读的是容器里的索引, 不是整片画面。40 GB 的文件也只读索引, 不碰媒体数据, 所以结果出来得很快, 代价是看不到逐帧统计。': [
    '讀的是容器裡的索引, 不是整片畫面。40 GB 的檔案也只讀索引, 不碰媒體資料, 所以結果出來得很快, 代價是看不到逐格統計。',
    'It reads the index inside the container, not the video itself. Even a 40 GB file only reads its index without touching media data, so results appear quickly — at the cost of no per-frame statistics.',
  ],
  '常见问题': ['常見問題', 'FAQ'],
  '文件会上传吗？': ['檔案會上傳嗎？', 'Will my file be uploaded?'],
  '不会。页面只用 File.slice 读取文件头和索引, 没有任何上传请求。': [
    '不會。頁面只用 File.slice 讀取檔案頭和索引, 沒有任何上傳請求。',
    'No. The page only uses File.slice to read the header and index; there are no upload requests.',
  ],
  '为什么 MKV 的单轨码率是空的？': ['為什麼 MKV 的單軌碼率是空的？', 'Why is the per-track bitrate empty for MKV?'],
  'MKV 不把每条轨的字节数集中写在索引里, 块大小散落在 Cluster 中。要精确算单轨码率得扫完整片, 这里只给总码率。MP4 的采样表里有样本大小, 所以能算出单轨。': [
    'MKV 不把每條軌的位元組數集中寫在索引裡, 區塊大小散落在 Cluster 中。要精確算單軌碼率得掃完整片, 這裡只給總碼率。MP4 的採樣表裡有樣本大小, 所以能算出單軌。',
    'MKV does not store per-track byte counts in the index; block sizes are scattered across Clusters. Computing an exact per-track bitrate would require scanning the whole file, so only the total bitrate is shown. MP4 sample tables contain sample sizes, so per-track bitrates can be computed.',
  ],
  '为什么有的 MP4 读不出轨道？': ['為什麼有的 MP4 讀不出軌道？', 'Why do some MP4 files show no tracks?'],
  '常见三种: 文件没下载完整; 用了分片 MP4 (moof) 而索引里没有完整轨道表; moov 损坏。页面会给出具体提示, 不会一直转圈。': [
    '常見三種: 檔案沒下載完整; 用了分片 MP4 (moof) 而索引裡沒有完整軌道表; moov 損壞。頁面會給出具體提示, 不會一直轉圈。',
    'Three common causes: the file was not fully downloaded; it is a fragmented MP4 (moof) without a complete track table in the index; or moov is damaged. The page shows a specific message instead of spinning forever.',
  ],
  '能看是不是 HDR 吗？': ['能看是不是 HDR 嗎？', 'Can it tell whether the video is HDR?'],
  '能看色彩标记: BT.2020、PQ (ST 2084) 或 HLG 会标出来, 并给一个 HDR 标记。它说明文件声明了 HDR 色彩, 不等于验证了每一帧; 杜比视界的动态元数据不在这里展开。': [
    '能看色彩標記: BT.2020、PQ (ST 2084) 或 HLG 會標出來, 並給一個 HDR 標記。它說明檔案宣告了 HDR 色彩, 不等於驗證了每一格影格; 杜比視界的動態中繼資料不在這裡展開。',
    'Yes, via colour tags: BT.2020, PQ (ST 2084) or HLG are shown and flagged as HDR. It means the file declares HDR colour, not that every frame has been verified; Dolby Vision dynamic metadata is not covered here.',
  ],
  '支持哪些容器？': ['支援哪些容器？', 'Which containers are supported?'],
  '目前是 MP4、MOV、MKV 与 WebM。TS、AVI、RMVB 没有做; 如果只是想知道编码, 用桌面播放器的媒体信息面板更省事。': [
    '目前是 MP4、MOV、MKV 與 WebM。TS、AVI、RMVB 沒有做; 如果只是想知道編碼, 用桌面播放器的媒體資訊面板更省事。',
    'Currently MP4, MOV, MKV and WebM. TS, AVI and RMVB are not supported; if you only need the codec, a desktop player\'s media info panel is simpler.',
  ],
};

// 取词: 无命中回退 zh 原文 (与共享 ui-lang 行为一致)
export const mi = (locale: string, zh: string): string => {
  const hit = milangRows[zh];
  if (!hit) return zh;
  return locale === 'zh-TW' ? hit[0] : locale === 'en' ? hit[1] : zh;
};
export const miT = (locale: string, zhTpl: string, vars?: Record<string, string | number>): string => {
  let out = mi(locale, zhTpl);
  if (vars) out = out.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));
  return out;
};
