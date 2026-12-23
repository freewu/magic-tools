// LlmVram 语言包: 名称 (zh-CN = define.tsx AppName 默认; 缺省回退 zh-CN)
export default {
  default: 'zh-CN',
  'zh-TW': { appName: '大模型顯存' },
  en: { appName: 'LLM VRAM Calculator' },
} as const;

// 界面文案词条 (zh 短语即 key; 无命中回退 zh 原文)
const lvlangRows: Record<string, [string, string]> = {
  '大模型显存估算': ['大模型顯存估算', 'LLM VRAM estimator'],
  '估算部署或微调大模型需要多少显存：区分推理与训练，含 KV Cache、激活 / 框架开销与预留余量，支持 TP 多卡切分。全部在本地计算。': [
    '估算部署或微調大模型需要多少顯存：區分推理與訓練，含 KV Cache、激活 / 框架開銷與預留餘量，支援 TP 多卡切分。全部在本機計算。',
    'Estimate how much VRAM you need to serve or fine-tune a large model: inference vs. training, with KV cache, activation / framework overhead and a reserve margin, plus tensor-parallel multi-GPU splitting. All computed locally.',
  ],
  '场景与模型': ['場景與模型', 'Scenario & model'],
  '场景': ['場景', 'Scenario'],
  '推理显存': ['推理顯存', 'Inference VRAM'],
  '训练显存': ['訓練顯存', 'Training VRAM'],
  '模型预设（点一下带入层数 / KV 头数 / 单头维度）': [
    '模型預設（點一下帶入層數 / KV 頭數 / 單頭維度）',
    'Model presets (click to fill layers / KV heads / head dim)',
  ],
  '参数量 (B)': ['參數量 (B)', 'Parameters (B)'],
  '层数': ['層數', 'Layers'],
  'KV 头数': ['KV 頭數', 'KV heads'],
  '单头维度': ['單頭維度', 'Head dim'],
  '精度与规模': ['精度與規模', 'Precision & scale'],
  '权重精度': ['權重精度', 'Weight precision'],
  'KV Cache 精度': ['KV Cache 精度', 'KV cache precision'],
  '上下文长度': ['上下文長度', 'Context length'],
  '并发序列数': ['並發序列數', 'Concurrent sequences'],
  '激活 / 框架开销 %': ['激活 / 框架開銷 %', 'Activation / framework overhead %'],
  '预留余量 %': ['預留餘量 %', 'Reserve margin %'],
  '激活占权重 %': ['激活占權重 %', 'Activation vs. weights %'],
  '张量并行 TP（多卡切分权重与 KV）': [
    '張量並行 TP（多卡切分權重與 KV）',
    'Tensor parallel TP (splits weights and KV across GPUs)',
  ],
  '{n} 卡': ['{n} 卡', '{n} GPU'],
  '结果': ['結果', 'Result'],
  '预计总显存': ['預計總顯存', 'Estimated total VRAM'],
  '单卡运行': ['單卡運行', 'Single GPU'],
  'TP {n} 卡 · 单卡约 {v}': ['TP {n} 卡 · 單卡約 {v}', 'TP {n} GPUs · ~{v} per GPU'],
  '权重显存': ['權重顯存', 'Weights'],
  '梯度': ['梯度', 'Gradients'],
  '优化器状态 (AdamW)': ['優化器狀態 (AdamW)', 'Optimizer states (AdamW)'],
  '激活（按权重 {p}% 估）': ['激活（按權重 {p}% 估）', 'Activations (est. {p}% of weights)'],
  '激活 / 框架开销 ({p}%)': ['激活 / 框架開銷 ({p}%)', 'Activation / framework overhead ({p}%)'],
  '预留余量 ({p}%)': ['預留餘量 ({p}%)', 'Reserve margin ({p}%)'],
  '单卡显存档位（按总量估算需要几张）': [
    '單卡顯存檔位（按總量估算需要幾張）',
    'Per-GPU VRAM tiers (cards needed for the total)',
  ],
  '消费级单卡可行': ['消費級單卡可行', 'Fits a consumer GPU'],
  '需大显存卡': ['需大顯存卡', 'Needs a large-VRAM GPU'],
  '需多卡切分': ['需多卡切分', 'Needs multi-GPU splitting'],
  '单卡需 {v}': ['單卡需 {v}', '{v} per GPU'],
  '当前设置单张 80 GB 卡放不下，需要减精度、缩上下文或上多卡。': [
    '目前設定單張 80 GB 卡放不下，需要減精度、縮上下文或上多卡。',
    'With the current settings a single 80 GB GPU is not enough — lower the precision, shorten the context or use multiple GPUs.',
  ],
  '参考：单张 80 GB 卡、上下文 {ctx} 时，最多约 {n} 路并发（含 {o}% 开销与 {r}% 预留）。': [
    '參考：單張 80 GB 卡、上下文 {ctx} 時，最多約 {n} 路並發（含 {o}% 開銷與 {r}% 預留）。',
    'Reference: a single 80 GB GPU at {ctx} context fits about {n} concurrent sequences (including {o}% overhead and {r}% reserve).',
  ],
  '请输入正的参数量、层数、KV 头数与单头维度': [
    '請輸入正的參數量、層數、KV 頭數與單頭維度',
    'Enter positive parameters, layers, KV heads and head dim',
  ],
  '公式': ['公式', 'Formulas'],
  '推理显存 = 权重 + KV Cache + 激活 / 框架开销 + 预留余量': [
    '推理顯存 = 權重 + KV Cache + 激活 / 框架開銷 + 預留餘量',
    'Inference VRAM = weights + KV cache + activation / framework overhead + reserve',
  ],
  '权重 (GB) = 参数量 (B) × 每参数字节': [
    '權重 (GB) = 參數量 (B) × 每參數字節',
    'Weights (GB) = params (B) × bytes per param',
  ],
  'KV (GB) = 2 × 层数 × KV 头数 × 单头维度 × 上下文长度 × KV 字节 × 并发 ÷ 1e9': [
    'KV (GB) = 2 × 層數 × KV 頭數 × 單頭維度 × 上下文長度 × KV 位元組 × 並發 ÷ 1e9',
    'KV (GB) = 2 × layers × KV heads × head dim × context length × KV bytes × batch ÷ 1e9',
  ],
  '训练显存 = 权重 + 梯度 + 优化器 + 激活 + KV + 开销 + 预留': [
    '訓練顯存 = 權重 + 梯度 + 優化器 + 激活 + KV + 開銷 + 預留',
    'Training VRAM = weights + gradients + optimizer + activations + KV + overhead + reserve',
  ],
  '单卡 (GB) = 总显存 ÷ TP': ['單卡 (GB) = 總顯存 ÷ TP', 'Per GPU (GB) = total VRAM ÷ TP'],
  '· 权重精度每参数字节：FP32 4 / BF16 2 / FP8 或 INT8 1 / INT4 0.5（量化还要带上元数据，实测略大）。': [
    '· 權重精度每參數字節：FP32 4 / BF16 2 / FP8 或 INT8 1 / INT4 0.5（量化還要帶上元資料，實測略大）。',
    '· Bytes per weight parameter: FP32 4 / BF16 2 / FP8 or INT8 1 / INT4 0.5 (quantization also stores metadata, so real usage is a bit larger).',
  ],
  '· KV Cache 里 2 表示 Key 与 Value 各一份；GQA 模型的 KV 头数远小于注意力头数，这一项能省很多。': [
    '· KV Cache 裡 2 表示 Key 與 Value 各一份；GQA 模型的 KV 頭數遠小於注意力頭數，這一項能省很多。',
    '· The 2 in the KV formula is one copy for Key and one for Value; GQA models have far fewer KV heads than attention heads, which saves a lot here.',
  ],
  '· 训练按 AdamW 混合精度：梯度与权重同精度，优化器存主权重 + 一阶矩 + 二阶矩共 12 字节 / 参数，所以 BF16 全参训练约 16 字节 / 参数（≈ 8 倍 BF16 权重），激活另按比例估。': [
    '· 訓練按 AdamW 混合精度：梯度與權重同精度，優化器存主權重 + 一階矩 + 二階矩共 12 位元組 / 參數，所以 BF16 全參訓練約 16 位元組 / 參數（≈ 8 倍 BF16 權重），激活另按比例估。',
    '· Training assumes mixed-precision AdamW: gradients match the weight precision, and the optimizer stores master weights + first + second moments at 12 bytes / param. BF16 full fine-tuning is therefore ~16 bytes / param (≈ 8× the BF16 weights), with activations estimated separately as a ratio.',
  ],
  '· 激活开销随 batch × 序列长度增长很快，这里按权重比例粗估，实际请留足余量（经验值 10% ~ 20%）。': [
    '· 激活開銷隨 batch × 序列長度增長很快，這裡按權重比例粗估，實際請留足餘量（經驗值 10% ~ 20%）。',
    '· Activation memory grows quickly with batch × sequence length; here it is estimated as a ratio of the weights — leave plenty of headroom in practice (10%–20% rule of thumb).',
  ],
  '· 单位按厂商标称 1e9 字节算，操作系统看到的 GiB 会小约 7%；显存卡位按整卡整除向上取整，多卡还需通信与镜像开销。': [
    '· 單位按廠商標稱 1e9 位元組算，作業系統看到的 GiB 會小約 7%；顯存卡位按整卡整除向上取整，多卡還需通訊與鏡像開銷。',
    '· Units use the vendor-style 1e9 bytes, so what the OS reports in GiB is about 7% smaller; card counts round up to whole GPUs, and multi-GPU setups also need communication buffers and replicated weights.',
  ],
};

// 取词: 无命中回退 zh 原文
export const lv = (locale: string, zh: string): string => {
  const hit = lvlangRows[zh];
  if (!hit) return zh;
  return locale === 'zh-TW' ? hit[0] : locale === 'en' ? hit[1] : zh;
};
export const lvT = (locale: string, zhTpl: string, vars?: Record<string, string | number>): string => {
  let out = lv(locale, zhTpl);
  if (vars) out = out.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));
  return out;
};
