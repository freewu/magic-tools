// BitrateCalc 语言包: 名称 (zh-CN = define.tsx AppName 默认; 缺省回退 zh-CN)
export default {
  default: 'zh-CN',
  'zh-TW': { appName: '碼率體積計算' },
  en: { appName: 'Bitrate & File Size' },
} as const;

// 界面文案词条 (zh 短语即 key; 无命中回退 zh 原文)
const btlangRows: Record<string, [string, string]> = {
  '视频码率与文件体积计算器': ['影片碼率與檔案體積計算器', 'Video bitrate & file size calculator'],
  '知道码率和时长就能估算文件体积; 反过来, 指定目标体积也能反推可用视频码率。按平均码率估算, 不含字幕、多音轨与章节等零碎开销。': [
    '知道碼率和時長就能估算檔案體積; 反過來, 指定目標體積也能反推可用影片碼率。依平均碼率估算, 不含字幕、多音軌與章節等零碎開銷。',
    'Knowing the bitrate and duration lets you estimate the file size; conversely, a target size lets you derive the usable video bitrate. Estimates use the average bitrate and exclude subtitle tracks, multiple audio tracks and chapter overhead.',
  ],
  '参数': ['參數', 'Parameters'],
  '常用档位': ['常用檔位', 'Common presets'],
  '自定义': ['自訂', 'Custom'],
  '选一个档位会自动填视频和音频码率, 仍可手动改。': [
    '選一個檔位會自動填入影片與音訊碼率, 仍可手動修改。',
    'Picking a preset fills in the video and audio bitrates; you can still edit them manually.',
  ],
  '时长 (分钟)': ['時長 (分鐘)', 'Duration (minutes)'],
  '封装开销 (%)': ['封裝開銷 (%)', 'Container overhead (%)'],
  '视频码率 (Mbps)': ['影片碼率 (Mbps)', 'Video bitrate (Mbps)'],
  '音频码率 (kbps)': ['音訊碼率 (kbps)', 'Audio bitrate (kbps)'],
  '恢复默认': ['恢復預設', 'Reset'],
  '清空': ['清空', 'Clear'],
  '参数非法: 时长需大于 0, 码率不能为负, 封装开销 0~100%': [
    '參數不合法: 時長需大於 0, 碼率不能為負, 封裝開銷 0~100%',
    'Invalid parameters: duration must be greater than 0, bitrates cannot be negative, container overhead must be 0–100%.',
  ],
  '估算结果': ['估算結果', 'Estimate'],
  '文件体积': ['檔案體積', 'File size'],
  '折合': ['折合', 'Equivalent'],
  '每小时': ['每小時', 'Per hour'],
  '每分钟': ['每分鐘', 'Per minute'],
  '总码率': ['總碼率', 'Total bitrate'],
  '{v} GB (十进制) ≈ {g} GiB (系统显示); 总码率 {t}': [
    '{v} GB (十進位) ≈ {g} GiB (系統顯示); 總碼率 {t}',
    '{v} GB (decimal) ≈ {g} GiB (as shown by the OS); total bitrate {t}',
  ],
  '按平均码率估算, 不含字幕、多音轨和章节的零碎开销; 实际文件与画面复杂度、编码器、封装方式有关。': [
    '依平均碼率估算, 不含字幕、多音軌和章節的零碎開銷; 實際檔案與畫面複雜度、編碼器、封裝方式有關。',
    'Estimated from the average bitrate, excluding subtitle tracks, extra audio tracks and chapter overhead. The actual file depends on scene complexity, encoder and container.',
  ],
  '反过来: 按目标体积算码率': ['反過來: 依目標體積算碼率', 'Reverse: bitrate from a target size'],
  '目标与时长': ['目標與時長', 'Target and duration'],
  '目标体积 (GB)': ['目標體積 (GB)', 'Target size (GB)'],
  '目标体积太小: 连音轨和封装都装不下, 请增大目标体积或缩短时长。': [
    '目標體積太小: 連音軌和封裝都裝不下, 請增大目標體積或縮短時長。',
    'Target size is too small to fit even the audio track and container overhead. Increase the target size or shorten the duration.',
  ],
  '按 1 GB = 10⁹ 字节计算, 与上面的正算一致; 操作系统里显示的是 GiB, 会小约 7%。': [
    '依 1 GB = 10⁹ 位元組計算, 與上面的正算一致; 作業系統裡顯示的是 GiB, 會小約 7%。',
    'Computed as 1 GB = 10⁹ bytes, consistent with the forward calculation above. Operating systems report GiB, which is about 7% smaller.',
  ],
  '按平均码率反推; 多音轨、字幕和章节的零碎开销都算在你填的封装开销里。算出来是负数, 说明目标体积连音轨和封装都装不下。': [
    '依平均碼率反推; 多音軌、字幕和章節的零碎開銷都算在你填的封裝開銷裡。算出來是負數, 表示目標體積連音軌和封裝都裝不下。',
    'Derived from the average bitrate; subtitle tracks, extra audio tracks and chapter overhead are all covered by the container overhead you enter. A negative result means the target size cannot even hold the audio track and container overhead.',
  ],
  '常用档位参考': ['常用檔位參考', 'Common preset reference'],
  '(点击码率可直接套用)': ['(點擊碼率可直接套用)', '(click a bitrate to apply it)'],
  '档位': ['檔位', 'Preset'],
  '视频码率': ['影片碼率', 'Video bitrate'],
  '音频': ['音訊', 'Audio'],
  '每小时约': ['每小時約', 'Approx. per hour'],
  '档位是常见取值的近似, 不同片源差别很大; 要准确值, 用片源的实际码率。': [
    '檔位是常見取值的近似, 不同片源差別很大; 要準確值, 用片源實際的碼率。',
    'Presets are approximations of common values; sources vary widely. For exact numbers use the actual bitrate of the source file.',
  ],
  '计算公式': ['計算公式', 'Formula'],
  '体积 (GB) = (视频码率 + 音频码率 ÷ 1000) ÷ 8 × 时长 (秒) × (1 + 封装开销%) ÷ 1000': [
    '體積 (GB) = (影片碼率 + 音訊碼率 ÷ 1000) ÷ 8 × 時長 (秒) × (1 + 封裝開銷%) ÷ 1000',
    'Size (GB) = (video bitrate + audio bitrate ÷ 1000) ÷ 8 × duration (s) × (1 + container overhead%) ÷ 1000',
  ],
  '码率按 Mbps 计, ÷ 8 换成 MB/s, 再乘时长 (秒) 得到体积; 音频码率 (kbps) 需 ÷ 1000 换算为 Mbps。反算时把上式倒过来即可。': [
    '碼率以 Mbps 計, ÷ 8 換成 MB/s, 再乘時長 (秒) 得到體積; 音訊碼率 (kbps) 需 ÷ 1000 換算為 Mbps。反算時把上式倒過來即可。',
    'Bitrates are in Mbps; ÷ 8 gives MB/s, × duration (seconds) gives the size. Audio bitrate (kbps) must be ÷ 1000 to Mbps. For the reverse calculation just invert the formula.',
  ],
  '常见问题': ['常見問題', 'FAQ'],
  '一部 4K 电影大概多大?': ['一部 4K 電影大概多大?', 'How big is a 4K movie?'],
  '按 4K H.265 常见的 15 Mbps 视频加 640 kbps 音频算, 两小时约 14 GB; UHD 原盘按 80 Mbps 加无损音轨, 两小时约 77 GB。片源差别很大, 以上面的档位表为准, 准确值看文件自己的码率。': [
    '依 4K H.265 常見的 15 Mbps 影片加 640 kbps 音訊計算, 兩小時約 14 GB; UHD 原盤依 80 Mbps 加無損音軌, 兩小時約 77 GB。片源差別很大, 以上面的檔位表為準, 準確值看檔案自己的碼率。',
    'At the common 4K H.265 bitrate of 15 Mbps plus 640 kbps audio, a two-hour movie is about 14 GB; a UHD Blu-ray at 80 Mbps with lossless audio is about 77 GB. Sources vary widely — check the actual bitrate of the file for exact figures.',
  ],
  '算出来的和实际文件差一点, 正常吗?': ['算出來的和實際檔案差一點, 正常嗎?', 'The result differs slightly from the real file — is that normal?'],
  '正常。这里按平均码率估算, 不含字幕轨、多音轨和章节的零碎开销; 实际大小还跟画面复杂度、编码器、封装方式有关。用来判断「要留多少空间」够用。': [
    '正常。這裡依平均碼率估算, 不含字幕軌、多音軌和章節的零碎開銷; 實際大小還跟畫面複雜度、編碼器、封裝方式有關。用來判斷「要留多少空間」夠用。',
    'Yes. This is an average-bitrate estimate and excludes subtitle tracks, extra audio tracks and chapter overhead. The real size also depends on scene complexity, encoder and container. It is good enough for deciding how much space to reserve.',
  ],
  '体积怎么从码率算出来?': ['體積怎麼從碼率算出來?', 'How is the size computed from the bitrate?'],
  '体积 ≈ (视频码率 + 音频码率) ÷ 8 × 时长。码率按 Mbps 计, 除以 8 换成 MB/s, 再乘秒数就是体积; 封装开销按百分比再加一点。': [
    '體積 ≈ (影片碼率 + 音訊碼率) ÷ 8 × 時長。碼率以 Mbps 計, 除以 8 換成 MB/s, 再乘秒數就是體積; 封裝開銷依百分比再加一點。',
    'Size ≈ (video bitrate + audio bitrate) ÷ 8 × duration. Bitrates are in Mbps; ÷ 8 gives MB/s, × seconds gives the size; container overhead adds a percentage on top.',
  ],
  '1080p H.264': ['1080p H.264', '1080p H.264'],
  '1080p H.265': ['1080p H.265', '1080p H.265'],
  '4K H.265': ['4K H.265', '4K H.265'],
  '4K 高码率': ['4K 高碼率', '4K high bitrate'],
  'UHD 原盘': ['UHD 原盤', 'UHD Blu-ray'],
  '可用视频码率': ['可用影片碼率', 'Usable video bitrate'],
  '折算每小时': ['折算每小時', 'Per hour'],
};

// 取词: 无命中回退 zh 原文 (与共享 ui-lang 行为一致)
export const bt = (locale: string, zh: string): string => {
  const hit = btlangRows[zh];
  if (!hit) return zh;
  return locale === 'zh-TW' ? hit[0] : locale === 'en' ? hit[1] : zh;
};
export const btT = (locale: string, zhTpl: string, vars?: Record<string, string | number>): string => {
  let out = bt(locale, zhTpl);
  if (vars) out = out.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));
  return out;
};
