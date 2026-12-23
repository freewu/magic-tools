import { Alert, Card, Descriptions, InputNumber, Space, Tag, Typography } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { useLocale } from '../../hook/locale-context';
import { lv, lvT } from './lang';
import {
  CONTEXT_OPTIONS,
  KV_PRECISIONS,
  MODEL_PRESETS,
  MODE_INFER,
  MODE_TRAIN,
  TP_OPTIONS,
  WEIGHT_PRECISIONS,
  cardFitsOf,
  computeVram,
  contextText,
  defaultDraft,
  fmtGB,
  fmtPct,
  loadVramDraft,
  maxBatchOf,
  saveVramDraft,
} from './lib';
import type { ModelPreset, VramDraft } from './lib';

const { Text } = Typography;

/** 去掉浮点尾零, 如 1.2 → "1.2", 70 → "70" */
const num = (v: number): string => String(Math.round(v * 1000) / 1000);

const LlmVramPage: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => lv(locale, zh);
  const tt = (zh: string, v?: Record<string, string | number>) => lvT(locale, zh, v);

  const [ cfg, setCfg ] = useState<VramDraft>(() => loadVramDraft());
  const patch = (p: Partial<VramDraft>) => setCfg((prev) => ({ ...prev, ...p }));

  useEffect(() => {
    saveVramDraft(cfg);
  }, [ cfg ]);

  const activePreset = MODEL_PRESETS.find(
    (p) => p.paramsB === cfg.paramsB && p.layers === cfg.layers && p.kvHeads === cfg.kvHeads && p.headDim === cfg.headDim,
  );

  const pickPreset = (p: ModelPreset) => {
    patch({ paramsB: p.paramsB, layers: p.layers, kvHeads: p.kvHeads, headDim: p.headDim });
  };

  const valid = cfg.paramsB > 0 && cfg.layers > 0 && cfg.kvHeads > 0 && cfg.headDim > 0 && cfg.batch > 0;
  const result = useMemo(() => (valid ? computeVram(cfg) : null), [ cfg, valid ]);

  const detailItems = result ? [
    {
      key: 'weight',
      label: t('权重显存'),
      value: `${fmtGB(result.weightGB)} · ${fmtPct(result.weightGB, result.totalGB)}`,
    },
    {
      key: 'kv',
      label: t('KV Cache'),
      value: `${fmtGB(result.kvGB)} · ${fmtPct(result.kvGB, result.totalGB)}`,
    },
    ...(cfg.mode === MODE_TRAIN ? [
      { key: 'grad', label: t('梯度'), value: `${fmtGB(result.gradGB)} · ${fmtPct(result.gradGB, result.totalGB)}` },
      { key: 'opt', label: t('优化器状态 (AdamW)'), value: `${fmtGB(result.optimizerGB)} · ${fmtPct(result.optimizerGB, result.totalGB)}` },
      {
        key: 'act',
        label: tt('激活（按权重 {p}% 估）', { p: num(cfg.activationPct) }),
        value: `${fmtGB(result.activationGB)} · ${fmtPct(result.activationGB, result.totalGB)}`,
      },
    ] : []),
    {
      key: 'overhead',
      label: tt('激活 / 框架开销 ({p}%)', { p: num(cfg.overheadPct) }),
      value: `${fmtGB(result.overheadGB)} · ${fmtPct(result.overheadGB, result.totalGB)}`,
    },
    {
      key: 'reserve',
      label: tt('预留余量 ({p}%)', { p: num(cfg.reservePct) }),
      value: `${fmtGB(result.reserveGB)} · ${fmtPct(result.reserveGB, result.totalGB)}`,
    },
  ].map((d) => ({ key: d.key, label: d.label, children: <Text style={{ fontFamily: 'monospace' }}>{d.value}</Text> })) : [];

  const fitOf = (): { text: string; color: string } => {
    if (!result) return { text: '', color: 'default' };
    if (cfg.tp > 1) {
      return { text: tt('单卡需 {v}', { v: fmtGB(result.perCardGB) }), color: result.perCardGB <= 80 ? 'success' : 'warning' };
    }
    if (result.totalGB <= 24) return { text: t('消费级单卡可行'), color: 'success' };
    if (result.totalGB <= 80) return { text: t('需大显存卡'), color: 'warning' };
    return { text: t('需多卡切分'), color: 'error' };
  };
  const fit = fitOf();

  const cardFits = result ? cardFitsOf(result.totalGB) : [];

  const batchHint = result ? (() => {
    const maxBatch = maxBatchOf({ ...cfg, tp: 1 }, 80);
    if (maxBatch <= 0) return t('当前设置单张 80 GB 卡放不下，需要减精度、缩上下文或上多卡。');
    return tt('参考：单张 80 GB 卡、上下文 {ctx} 时，最多约 {n} 路并发（含 {o}% 开销与 {r}% 预留）。', {
      ctx: contextText(cfg.contextLength),
      n: maxBatch,
      o: num(cfg.overheadPct),
      r: num(cfg.reservePct),
    });
  })() : '';

  const formulaLines = [
    '推理显存 = 权重 + KV Cache + 激活 / 框架开销 + 预留余量',
    '权重 (GB) = 参数量 (B) × 每参数字节',
    'KV (GB) = 2 × 层数 × KV 头数 × 单头维度 × 上下文长度 × KV 字节 × 并发 ÷ 1e9',
    '训练显存 = 权重 + 梯度 + 优化器 + 激活 + KV + 开销 + 预留',
    '单卡 (GB) = 总显存 ÷ TP',
  ];
  const tips = [
    t('· 权重精度每参数字节：FP32 4 / BF16 2 / FP8 或 INT8 1 / INT4 0.5（量化还要带上元数据，实测略大）。'),
    t('· KV Cache 里 2 表示 Key 与 Value 各一份；GQA 模型的 KV 头数远小于注意力头数，这一项能省很多。'),
    t('· 训练按 AdamW 混合精度：梯度与权重同精度，优化器存主权重 + 一阶矩 + 二阶矩共 12 字节 / 参数，所以 BF16 全参训练约 16 字节 / 参数（≈ 8 倍 BF16 权重），激活另按比例估。'),
    t('· 激活开销随 batch × 序列长度增长很快，这里按权重比例粗估，实际请留足余量（经验值 10% ~ 20%）。'),
    t('· 单位按厂商标称 1e9 字节算，操作系统看到的 GiB 会小约 7%；显存卡位按整卡整除向上取整，多卡还需通信与镜像开销。'),
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message={t('大模型显存估算')}
        description={t('估算部署或微调大模型需要多少显存：区分推理与训练，含 KV Cache、激活 / 框架开销与预留余量，支持 TP 多卡切分。全部在本地计算。')}
      />

      {/* 场景与模型 */}
      <Card size="small" title={t('场景与模型')}>
        <Space direction="vertical" size={12} style={{ width: '100%' }}>
          <Space size={8} wrap>
            <Text strong style={{ fontSize: 12, color: '#8c8c8c' }}>{t('场景')}</Text>
            <Space size={4} wrap>
              <Tag.CheckableTag checked={cfg.mode !== MODE_TRAIN} onChange={() => patch({ mode: MODE_INFER })}>
                {t('推理显存')}
              </Tag.CheckableTag>
              <Tag.CheckableTag checked={cfg.mode === MODE_TRAIN} onChange={() => patch({ mode: MODE_TRAIN })}>
                {t('训练显存')}
              </Tag.CheckableTag>
            </Space>
          </Space>

          <Space direction="vertical" size={6} style={{ width: '100%' }}>
            <Text style={{ fontSize: 12, color: '#8c8c8c' }}>{t('模型预设（点一下带入层数 / KV 头数 / 单头维度）')}</Text>
            <Space size={[ 4, 4 ]} wrap>
              {MODEL_PRESETS.map((p) => (
                <Tag.CheckableTag
                  key={p.name}
                  checked={activePreset?.name === p.name}
                  onChange={() => pickPreset(p)}
                >
                  {p.name}
                </Tag.CheckableTag>
              ))}
            </Space>
          </Space>

          <Space size={[ 12, 8 ]} wrap>
            <Space direction="vertical" size={2}>
              <Text style={{ fontSize: 12, color: '#8c8c8c' }}>{t('参数量 (B)')}</Text>
              <InputNumber
                value={cfg.paramsB}
                min={0}
                step={0.1}
                style={{ width: 150 }}
                onChange={(v) => patch({ paramsB: typeof v === 'number' ? v : 0 })}
              />
            </Space>
            <Space direction="vertical" size={2}>
              <Text style={{ fontSize: 12, color: '#8c8c8c' }}>{t('层数')}</Text>
              <InputNumber
                value={cfg.layers}
                min={1}
                precision={0}
                step={1}
                style={{ width: 150 }}
                onChange={(v) => patch({ layers: typeof v === 'number' ? Math.round(v) : 0 })}
              />
            </Space>
            <Space direction="vertical" size={2}>
              <Text style={{ fontSize: 12, color: '#8c8c8c' }}>{t('KV 头数')}</Text>
              <InputNumber
                value={cfg.kvHeads}
                min={1}
                precision={0}
                step={1}
                style={{ width: 150 }}
                onChange={(v) => patch({ kvHeads: typeof v === 'number' ? Math.round(v) : 0 })}
              />
            </Space>
            <Space direction="vertical" size={2}>
              <Text style={{ fontSize: 12, color: '#8c8c8c' }}>{t('单头维度')}</Text>
              <InputNumber
                value={cfg.headDim}
                min={1}
                precision={0}
                step={1}
                style={{ width: 150 }}
                onChange={(v) => patch({ headDim: typeof v === 'number' ? Math.round(v) : 0 })}
              />
            </Space>
          </Space>
        </Space>
      </Card>

      {/* 精度与规模 */}
      <Card size="small" title={t('精度与规模')}>
        <Space direction="vertical" size={12} style={{ width: '100%' }}>
          <Space direction="vertical" size={4} style={{ width: '100%' }}>
            <Text style={{ fontSize: 12, color: '#8c8c8c' }}>{t('权重精度')}</Text>
            <Space size={4} wrap>
              {WEIGHT_PRECISIONS.map((p, i) => (
                <Tag.CheckableTag key={p.key} checked={cfg.weightPrecision === i} onChange={() => patch({ weightPrecision: i })}>
                  {p.label}
                </Tag.CheckableTag>
              ))}
            </Space>
          </Space>

          <Space direction="vertical" size={4} style={{ width: '100%' }}>
            <Text style={{ fontSize: 12, color: '#8c8c8c' }}>{t('KV Cache 精度')}</Text>
            <Space size={4} wrap>
              {KV_PRECISIONS.map((p, i) => (
                <Tag.CheckableTag key={p.key} checked={cfg.kvPrecision === i} onChange={() => patch({ kvPrecision: i })}>
                  {p.label}
                </Tag.CheckableTag>
              ))}
            </Space>
          </Space>

          <Space direction="vertical" size={4} style={{ width: '100%' }}>
            <Text style={{ fontSize: 12, color: '#8c8c8c' }}>{t('上下文长度')}</Text>
            <Space size={4} wrap>
              {CONTEXT_OPTIONS.map((len) => (
                <Tag.CheckableTag
                  key={len}
                  checked={cfg.contextLength === len}
                  onChange={() => patch({ contextLength: len })}
                >
                  {contextText(len)}
                </Tag.CheckableTag>
              ))}
            </Space>
          </Space>

          <Space size={[ 12, 8 ]} wrap>
            <Space direction="vertical" size={2}>
              <Text style={{ fontSize: 12, color: '#8c8c8c' }}>{t('并发序列数')}</Text>
              <InputNumber
                value={cfg.batch}
                min={1}
                precision={0}
                step={1}
                style={{ width: 150 }}
                onChange={(v) => patch({ batch: typeof v === 'number' ? Math.round(v) : 0 })}
              />
            </Space>
            <Space direction="vertical" size={2}>
              <Text style={{ fontSize: 12, color: '#8c8c8c' }}>{t('激活 / 框架开销 %')}</Text>
              <InputNumber
                value={cfg.overheadPct}
                min={0}
                step={1}
                style={{ width: 150 }}
                onChange={(v) => patch({ overheadPct: typeof v === 'number' ? v : 0 })}
              />
            </Space>
            <Space direction="vertical" size={2}>
              <Text style={{ fontSize: 12, color: '#8c8c8c' }}>{t('预留余量 %')}</Text>
              <InputNumber
                value={cfg.reservePct}
                min={0}
                step={1}
                style={{ width: 150 }}
                onChange={(v) => patch({ reservePct: typeof v === 'number' ? v : 0 })}
              />
            </Space>
            {cfg.mode === MODE_TRAIN && (
              <Space direction="vertical" size={2}>
                <Text style={{ fontSize: 12, color: '#8c8c8c' }}>{t('激活占权重 %')}</Text>
                <InputNumber
                  value={cfg.activationPct}
                  min={0}
                  step={1}
                  style={{ width: 150 }}
                  onChange={(v) => patch({ activationPct: typeof v === 'number' ? v : 0 })}
                />
              </Space>
            )}
          </Space>

          <Space direction="vertical" size={4} style={{ width: '100%' }}>
            <Text style={{ fontSize: 12, color: '#8c8c8c' }}>{t('张量并行 TP（多卡切分权重与 KV）')}</Text>
            <Space size={4} wrap>
              {TP_OPTIONS.map((tp) => (
                <Tag.CheckableTag key={tp} checked={cfg.tp === tp} onChange={() => patch({ tp })}>
                  {tt('{n} 卡', { n: tp })}
                </Tag.CheckableTag>
              ))}
            </Space>
          </Space>
        </Space>
      </Card>

      {/* 结果 */}
      {result ? (
        <Card size="small" title={t('结果')}>
          <Space direction="vertical" size={12} style={{ width: '100%' }}>
            <Space align="center" size={12} wrap>
              <Space direction="vertical" size={0}>
                <Text style={{ fontSize: 12, color: '#8c8c8c' }}>{t('预计总显存')}</Text>
                <Text strong style={{ fontSize: 28, color: '#1677ff', fontFamily: 'monospace' }}>{fmtGB(result.totalGB)}</Text>
              </Space>
              <Tag color={fit.color} style={{ fontSize: 13, padding: '2px 8px' }}>{fit.text}</Tag>
            </Space>
            <Text type="secondary" style={{ fontSize: 12 }}>
              {cfg.tp > 1
                ? tt('TP {n} 卡 · 单卡约 {v}', { n: cfg.tp, v: fmtGB(result.perCardGB) })
                : t('单卡运行')}
            </Text>

            <Descriptions size="small" bordered column={{ xs: 1, sm: 1, md: 2, lg: 2 }} items={detailItems} />

            <Space direction="vertical" size={4} style={{ width: '100%' }}>
              <Text style={{ fontSize: 12, color: '#8c8c8c' }}>{t('单卡显存档位（按总量估算需要几张）')}</Text>
              <Space size={[ 6, 6 ]} wrap>
                {cardFits.map((f) => (
                  <Tag key={f.cardGB} color={f.fits ? 'success' : 'default'} style={{ fontFamily: 'monospace' }}>
                    {f.text}
                  </Tag>
                ))}
              </Space>
            </Space>

            <Text type="secondary" style={{ fontSize: 12 }}>{batchHint}</Text>
          </Space>
        </Card>
      ) : (
        <Alert
          type="warning"
          showIcon
          message={t('请输入正的参数量、层数、KV 头数与单头维度')}
        />
      )}

      {/* 公式 */}
      <Card size="small" title={t('公式')}>
        <Space direction="vertical" size={6} style={{ width: '100%' }}>
          {formulaLines.map((line) => (
            <Text key={line} style={{ fontFamily: 'monospace', fontSize: 12 }}>{t(line)}</Text>
          ))}
        </Space>
        <Space direction="vertical" size={4} style={{ width: '100%', marginTop: 12 }}>
          {tips.map((tip) => (
            <Text key={tip} type="secondary" style={{ fontSize: 12 }}>{tip}</Text>
          ))}
        </Space>
      </Card>
    </Space>
  );
};

export default LlmVramPage;
