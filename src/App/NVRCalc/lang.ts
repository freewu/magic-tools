// NVRCalc 语言包: 名称 (zh-CN = define.tsx AppName 默认; 缺省回退 zh-CN)
export default {
  default: 'zh-CN',
  'zh-TW': { appName: "NVR 儲存計算" },
  en: { appName: "NVR Storage Calculator" },
} as const;

// 界面文案词条 (zh 短语即 key; 缺 zh-CN 时回退原文)
const nvrlangRows: Record<string, [string, string]> = {
  'NVR 存储计算器': ['NVR 儲存計算器', 'NVR storage calculator'],
  '按码率口径估算 NVR/DVR 监控录像所需硬盘容量: 输入摄像头数量、每路码率、每天录像小时数与保存天数, 即可得到所需总容量与硬盘数量。移动侦测场景可把「每天录像小时数」按实际有效录像时长填写。': ['依位元率估算 NVR/DVR 監控錄影所需硬碟容量: 輸入攝影機數量、每路位元率、每天錄影時數與保存天數, 即可得到所需總容量與硬碟數量。移動偵測情境可將「每天錄影時數」填為實際有效錄影時長。', 'Estimate the disk capacity an NVR/DVR needs from the bitrate: enter camera count, per-camera bitrate, recording hours per day and retention days to get the total capacity and the number of disks. For motion-detection recording, put the effective recording hours per day in "recording hours per day".'],
  '参数': ['參數', 'Parameters'],
  '摄像头数量': ['攝影機數量', 'Cameras'],
  '每路码率 (Mbps)': ['每路位元率 (Mbps)', 'Bitrate per camera (Mbps)'],
  '每天录像小时数': ['每天錄影時數', 'Recording hours per day'],
  '录像保存天数': ['錄影保存天數', 'Retention days'],
  '冗余预留': ['冗餘預留', 'Overhead reserve'],
  '单块硬盘容量': ['單顆硬碟容量', 'Disk size'],
  '小时': ['小時', 'h'],
  '天': ['天', 'days'],
  '清空': ['清空', 'Clear'],
  '快速示例:': ['快速範例:', 'Quick examples:'],
  '4 路 1080P 全天录像': ['4 路 1080P 全天錄影', '4 × 1080P, 24/7'],
  '8 路 4MP 全天录像': ['8 路 4MP 全天錄影', '8 × 4MP, 24/7'],
  '16 路移动侦测': ['16 路移動偵測', '16 × motion detection'],
  '4 路 4K 一周存储': ['4 路 4K 一週儲存', '4 × 4K, one week'],
  '参数非法: 请填写大于 0 的参数 (每天录像小时数不超过 24, 冗余预留 0~100%)': ['參數不合法: 請填寫大於 0 的參數 (每天錄影時數不超過 24, 冗餘預留 0~100%)', 'Invalid parameters: all values must be greater than 0 (recording hours per day ≤ 24, overhead reserve 0–100%)'],
  '计算结果': ['計算結果', 'Result'],
  '单路每小时容量': ['單路每小時容量', 'Capacity per camera per hour'],
  '单路每天容量': ['單路每天容量', 'Capacity per camera per day'],
  '全部摄像头每天容量': ['全部攝影機每天容量', 'Capacity per day (all cameras)'],
  '录像总容量 (不含冗余)': ['錄影總容量 (不含冗餘)', 'Total capacity (without overhead)'],
  '录像总容量 (含冗余)': ['錄影總容量 (含冗餘)', 'Total capacity (with overhead)'],
  '折合容量': ['折合容量', 'Capacity'],
  '所需硬盘数量': ['所需硬碟數量', 'Disks required'],
  '硬盘总标称容量': ['硬碟總標稱容量', 'Total nominal disk capacity'],
  '{n} 块 × {cap} TB': ['{n} 顆 × {cap} TB', '{n} × {cap} TB'],
  '剩余可用余量': ['剩餘可用餘量', 'Spare capacity'],
  '{n} 块 {cap} TB 共 {total} (含冗余需求 {need})': ['{n} 顆 {cap} TB 共 {total} (含冗餘需求 {need})', '{n} × {cap} TB = {total} (required with overhead: {need})'],
  '建议至少预留 10% 余量给文件系统与索引开销; 硬盘厂商按 1 TB = 1000 GB 标称, 操作系统按 1024 显示同一块盘时会显示更小的数值 (1 TB ≈ 0.909 TiB)。': ['建議至少預留 10% 餘量給檔案系統與索引開銷; 硬碟廠商依 1 TB = 1000 GB 標稱, 作業系統依 1024 顯示同一顆硬碟時會顯示較小的數值 (1 TB ≈ 0.909 TiB)。', 'Reserve at least 10% for the filesystem and index overhead. Vendors rate disks in decimal (1 TB = 1000 GB), so an OS showing 1024-based units reports a smaller number for the same disk (1 TB ≈ 0.909 TiB).'],
  '计算公式': ['計算公式', 'Formula'],
  '码率 ÷ 8 换算为 MB/s, 再乘 3600 得到每小时容量; 乘以路数、小时数与天数即为总容量。结果按硬盘厂商十进制口径 (1 TB = 1000 GB) 计算。': ['位元率 ÷ 8 換算為 MB/s, 再乘 3600 得到每小時容量; 乘上路數、時數與天數即為總容量。結果依硬碟廠商十進位口徑 (1 TB = 1000 GB) 計算。', 'Bitrate ÷ 8 gives MB/s; × 3600 gives the hourly capacity; multiply by camera count, hours and days for the total. Results use the vendor decimal convention (1 TB = 1000 GB).'],
  '典型码率参考值': ['典型位元率參考值', 'Typical bitrates'],
  '分辨率': ['解析度', 'Resolution'],
  '像素': ['像素', 'Pixels'],
  '(点击码率可直接套用)': ['(點擊位元率可直接套用)', '(click a bitrate to apply it)'],
};

// 取词: 无命中回退 zh 原文 (与共享 ui-lang 行为一致)
export const nv = (locale: string, zh: string): string => {
  const hit = nvrlangRows[zh];
  if (!hit) return zh;
  return locale === 'zh-TW' ? hit[0] : locale === 'en' ? hit[1] : zh;
};
export const nvT = (locale: string, zhTpl: string, vars?: Record<string, string | number>): string => {
  let out = nv(locale, zhTpl);
  if (vars) out = out.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));
  return out;
};
