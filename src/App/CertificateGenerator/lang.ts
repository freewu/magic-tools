// 奖状生成器语言包: 名称 (zh-CN = define.tsx AppName 默认; 缺省回退 zh-CN)
export default {
  default: 'zh-CN',
  'zh-TW': { appName: '獎狀生成器' },
  en: { appName: 'Certificate Generator' },
} as const;

// 界面文案词条 (zh 短语即 key; 缺 zh-CN 时回退原文)
const rows: Record<string, [string, string]> = {
  // ---- 面板标题 / 提示 ----
  '选择底图': ['選擇底圖', 'Choose template'],
  '当前：{name}': ['目前：{name}', 'Current: {name}'],
  '横向': ['橫向', 'Landscape'],
  '竖向': ['直向', 'Portrait'],
  '自定义底图': ['自訂底圖', 'Custom background'],
  '上传底图': ['上傳底圖', 'Upload background'],
  '更换底图': ['更換底圖', 'Replace background'],
  '支持 PNG/JPG，建议使用与当前画布比例一致的图片': ['支援 PNG/JPG，建議使用與目前畫布比例一致的圖片', 'PNG / JPG supported; use an image matching the canvas ratio for best results'],
  '填写内容': ['填寫內容', 'Content'],
  '落款设置': ['落款設定', 'Signature & seal'],
  '预览效果': ['預覽效果', 'Preview'],
  '点击文字可直接编辑，左侧表单同步更新': ['點擊文字可直接編輯，左側表單同步更新', 'Click any text on the certificate to edit it — the form stays in sync'],
  '点击空白区域退出编辑': ['點擊空白區域退出編輯', 'Click a blank area to finish editing'],
  '工具介绍': ['工具介紹', 'About this tool'],
  '使用说明': ['使用說明', 'How to use'],
  '奖状证书生成器提供多种精美的奖状与证书底图模板，支持横向和竖向版式；可自定义标题、获奖者、荣誉名称、事迹描述、颁发单位与日期，支持上传自定义底图、上传印章图片或自动生成红色圆形文字印章，一键导出高清 PNG 或直接打印。': ['獎狀證書產生器提供多種精美的獎狀與證書底圖範本，支援橫向與直向版式；可自訂標題、得獎者、榮譽名稱、事蹟描述、頒發單位與日期，支援上傳自訂底圖、上傳印章圖片或自動產生紅色圓形文字印章，一鍵匯出高畫質 PNG 或直接列印。', 'Certificate generator with a range of elegant landscape and portrait templates. Customise the title, recipient, award, citation, issuer and date, upload a custom background, then add an uploaded seal image or an auto-generated red circular text seal. Export a high-resolution PNG or print directly.'],
  '• 点击预览中的文字可直接编辑，左侧表单与预览图双向同步': ['• 點擊預覽中的文字可直接編輯，左側表單與預覽圖雙向同步', '• Click text in the preview to edit it; the form and preview stay in sync'],
  '• 点击空白区域退出编辑模式': ['• 點擊空白區域退出編輯模式', '• Click a blank area to leave edit mode'],
  '• 点击「导出图片」下载高清 PNG，或点击「打印」直接打印': ['• 點擊「匯出圖片」下載高畫質 PNG，或點擊「列印」直接列印', '• Click “Export image” to download a high-resolution PNG, or “Print” to print directly'],
  '• 全部在本地浏览器完成，不上传任何内容': ['• 全部在本機瀏覽器完成，不上傳任何內容', '• Everything runs locally in your browser — nothing is uploaded'],

  // ---- 表单字段 ----
  '证书标题': ['證書標題', 'Certificate title'],
  '例如：奖状': ['例如：獎狀', 'e.g. Certificate of Honour'],
  '获奖者姓名': ['得獎者姓名', 'Recipient name'],
  '例如：张三': ['例如：張三', 'e.g. Alex Chen'],
  '荣誉名称': ['榮譽名稱', 'Award title'],
  '例如：三好学生': ['例如：三好學生', 'e.g. Outstanding Student'],
  '事迹描述': ['事蹟描述', 'Citation'],
  '例如：在 2025—2026 学年度第一学期表现优秀，被评为：': ['例如：在 2025—2026 學年度第一學期表現優秀，被評為：', 'e.g. For outstanding performance in the first term, awarded:'],
  '颁发单位': ['頒發單位', 'Issued by'],
  '例如：XX学校': ['例如：XX學校', 'e.g. Sunshine School'],
  '颁发日期': ['頒發日期', 'Date'],
  '例如：2026年09月11日': ['例如：2026年09月11日', 'e.g. 11 September 2026'],

  // ---- 落款 / 印章 ----
  '印章图片': ['印章圖片', 'Seal image'],
  '上传印章': ['上傳印章', 'Upload seal'],
  '重新上传': ['重新上傳', 'Replace'],
  '清除': ['清除', 'Clear'],
  '印章预览': ['印章預覽', 'Seal preview'],
  '支持 PNG/JPG，建议上传透明背景的印章图片': ['支援 PNG/JPG，建議上傳透明背景的印章圖片', 'PNG / JPG supported; a transparent background works best'],
  '印章文字': ['印章文字', 'Seal text'],
  '未上传图片时，将生成红色圆形文字印章': ['未上傳圖片時，將產生紅色圓形文字印章', 'When no image is uploaded, a red circular text seal is generated'],
  '开启后可在奖状上添加红色印章': ['開啟後可在獎狀上添加紅色印章', 'Turn on to add a red seal to the certificate'],
  '仅支持图片文件': ['僅支援圖片檔案', 'Only image files are supported'],
  '图片过大 (超过 {size} MB), 请压缩后重试': ['圖片過大 (超過 {size} MB)，請壓縮後重試', 'Image is larger than {size} MB — please compress it and try again'],
  '读取图片失败: {msg}': ['讀取圖片失敗: {msg}', 'Failed to read image: {msg}'],
  '读取图片失败': ['讀取圖片失敗', 'Failed to read image'],

  // ---- 操作 / 状态 ----
  '导出图片': ['匯出圖片', 'Export image'],
  '打印': ['列印', 'Print'],
  '已导出图片': ['已匯出圖片', 'Image exported'],
  '导出失败: {msg}': ['匯出失敗: {msg}', 'Export failed: {msg}'],
  '已打开打印对话框': ['已開啟列印對話框', 'Print dialog opened'],
  '打印失败: 当前环境不支持打印': ['列印失敗: 目前環境不支援列印', 'Print failed: printing is not supported in this environment'],
  '打印失败: {msg}': ['列印失敗: {msg}', 'Print failed: {msg}'],
  '同学：': ['同學：', 'Student: '],
  '特发此状，以资鼓励。': ['特發此狀，以資鼓勵。', 'This certificate is awarded in recognition of the achievement.'],

  // ---- 模板名称 ----
  '横向模板 1': ['橫向範本 1', 'Landscape template 1'],
  '横向模板 2': ['橫向範本 2', 'Landscape template 2'],
  '横向模板 3': ['橫向範本 3', 'Landscape template 3'],
  '横向模板 4': ['橫向範本 4', 'Landscape template 4'],
  '横向模板 5': ['橫向範本 5', 'Landscape template 5'],
  '横向模板 6': ['橫向範本 6', 'Landscape template 6'],
  '竖向模板 1': ['直向範本 1', 'Portrait template 1'],
  '竖向模板 2': ['直向範本 2', 'Portrait template 2'],
  '竖向模板 3': ['直向範本 3', 'Portrait template 3'],
  '竖向模板 4': ['直向範本 4', 'Portrait template 4'],
  '竖向模板 5': ['直向範本 5', 'Portrait template 5'],
  '竖向模板 6': ['直向範本 6', 'Portrait template 6'],
};

// 取词: 无命中回退 zh 原文
export const cg = (locale: string, zh: string): string => {
  const e = rows[zh];
  if (!e) return zh;
  return locale === 'zh-TW' ? e[0] : locale === 'en' ? e[1] : zh;
};

// 取词并替换 {name} 占位符
export const cgT = (locale: string, zh: string, v?: Record<string, string | number>): string => {
  let s = cg(locale, zh);
  if (v) for (const [k, val] of Object.entries(v)) s = s.split(`{${k}}`).join(String(val));
  return s;
};
