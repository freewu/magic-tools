import { Alert, Button, Card, Collapse, Descriptions, InputNumber, Radio, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { ClearOutlined, ReloadOutlined } from '@ant-design/icons';
import { useMemo, useState } from 'react';
import { useLocale } from '../../hook/locale-context';
import { bt, btT } from './lang';
import {
  BITRATE_PRESETS,
  calcBitrate,
  calcSize,
  formatCapacity,
  formatMbps,
  MB_PER_GB,
} from './lib';
import type { BitratePreset, TargetInput } from './lib';

const { Text } = Typography;

/** 正算默认参数: 4K H.265 常见档位, 2 小时, 无额外封装开销 */
const DEFAULT_MINUTES = 120;
const DEFAULT_OVERHEAD = 0;
const DEFAULT_PRESET = '4k-h265';
const presetOf = (key: string): BitratePreset | undefined => BITRATE_PRESETS.find((p) => p.key === key);
const defaultPreset = presetOf(DEFAULT_PRESET) ?? BITRATE_PRESETS[BITRATE_PRESETS.length - 1];

const BitrateCalc: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => bt(locale, zh);
  const tt = (zh: string, v?: Record<string, string | number>) => btT(locale, zh, v);

  // 正算: 码率 → 体积
  const [ presetKey, setPresetKey ] = useState<string>(defaultPreset.key);
  const [ minutes, setMinutes ] = useState<number>(DEFAULT_MINUTES);
  const [ videoMbps, setVideoMbps ] = useState<number>(defaultPreset.videoMbps);
  const [ audioKbps, setAudioKbps ] = useState<number>(defaultPreset.audioKbps);
  const [ overheadPct, setOverheadPct ] = useState<number>(DEFAULT_OVERHEAD);

  // 反算: 体积 → 码率
  const [ target, setTarget ] = useState<TargetInput>({ targetGb: 20, minutes: 120, audioKbps: 640, overheadPct: 5 });
  const patchTarget = (p: Partial<TargetInput>) => setTarget((prev) => ({ ...prev, ...p }));

  const selectPreset = (key: string) => {
    setPresetKey(key);
    const p = presetOf(key);
    if (p) {
      setVideoMbps(p.videoMbps);
      setAudioKbps(p.audioKbps);
    }
  };

  const size = useMemo(
    () => calcSize({ minutes, videoMbps, audioKbps, overheadPct }),
    [ minutes, videoMbps, audioKbps, overheadPct ],
  );
  const bitrate = useMemo(() => calcBitrate(target), [ target ]);

  const resetSize = () => {
    selectPreset(defaultPreset.key);
    setMinutes(DEFAULT_MINUTES);
    setOverheadPct(DEFAULT_OVERHEAD);
  };

  const presetOptions = [
    ...BITRATE_PRESETS.map((p) => ({ label: t(p.label), value: p.key })),
    { label: t('自定义'), value: 'custom' },
  ];

  const sizeItems = size ? [
    { key: 'size', label: t('文件体积'), value: formatCapacity(size.gb) },
    { key: 'gib', label: t('折合'), value: `${size.gib.toFixed(2)} GiB` },
    { key: 'hour', label: t('每小时'), value: formatCapacity(size.gbPerHour) },
    { key: 'minute', label: t('每分钟'), value: formatCapacity(size.gbPerMinute) },
    { key: 'total', label: t('总码率'), value: formatMbps(size.totalMbps) },
  ].map((d) => ({ key: d.key, label: d.label, children: <Text style={{ fontFamily: 'monospace' }}>{d.value}</Text> })) : [];

  const bitrateItems = bitrate ? [
    { key: 'video', label: t('可用视频码率'), value: formatMbps(bitrate.videoMbps) },
    { key: 'total', label: t('总码率'), value: formatMbps(bitrate.totalMbps) },
    { key: 'hour', label: t('折算每小时'), value: formatCapacity(bitrate.gbPerHour) },
  ].map((d) => ({ key: d.key, label: d.label, children: <Text style={{ fontFamily: 'monospace' }}>{d.value}</Text> })) : [];

  const refColumns: ColumnsType<BitratePreset> = [
    { title: t('档位'), dataIndex: 'label', render: (v: string) => <Text style={{ fontFamily: 'monospace' }}>{t(v)}</Text> },
    {
      title: t('视频码率'),
      dataIndex: 'videoMbps',
      align: 'right',
      render: (v: number) => (
        <Button type="link" size="small" onClick={() => { setPresetKey('custom'); setVideoMbps(v); }}>{v} Mbps</Button>
      ),
    },
    {
      title: t('音频'),
      dataIndex: 'audioKbps',
      align: 'right',
      render: (v: number) => (
        <Button type="link" size="small" onClick={() => { setPresetKey('custom'); setAudioKbps(v); }}>{v} kbps</Button>
      ),
    },
    {
      title: t('每小时约'),
      key: 'hourly',
      align: 'right',
      render: (_: unknown, row: BitratePreset) => formatCapacity((row.videoMbps + row.audioKbps / 1000) / 8 * 3600 / MB_PER_GB),
    },
  ];

  const faqItems = [
    {
      key: '4k',
      label: t('一部 4K 电影大概多大?'),
      children: (
        <Text type="secondary">
          {t('按 4K H.265 常见的 15 Mbps 视频加 640 kbps 音频算, 两小时约 14 GB; UHD 原盘按 80 Mbps 加无损音轨, 两小时约 77 GB。片源差别很大, 以上面的档位表为准, 准确值看文件自己的码率。')}
        </Text>
      ),
    },
    {
      key: 'diff',
      label: t('算出来的和实际文件差一点, 正常吗?'),
      children: (
        <Text type="secondary">
          {t('正常。这里按平均码率估算, 不含字幕轨、多音轨和章节的零碎开销; 实际大小还跟画面复杂度、编码器、封装方式有关。用来判断「要留多少空间」够用。')}
        </Text>
      ),
    },
    {
      key: 'formula',
      label: t('体积怎么从码率算出来?'),
      children: (
        <Text type="secondary">
          {t('体积 ≈ (视频码率 + 音频码率) ÷ 8 × 时长。码率按 Mbps 计, 除以 8 换成 MB/s, 再乘秒数就是体积; 封装开销按百分比再加一点。')}
        </Text>
      ),
    },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message={t('视频码率与文件体积计算器')}
        description={t('知道码率和时长就能估算文件体积; 反过来, 指定目标体积也能反推可用视频码率。按平均码率估算, 不含字幕、多音轨与章节等零碎开销。')}
      />

      <Card size="small" title={t('参数')}>
        <Space direction="vertical" style={{ width: '100%' }} size={12}>
          <Space wrap align="center">
            <Text style={{ width: 150, display: 'inline-block' }}>{t('常用档位')}</Text>
            <Radio.Group
              optionType="button"
              buttonStyle="solid"
              size="small"
              options={presetOptions}
              value={presetKey}
              onChange={(e) => selectPreset(String(e.target.value))}
            />
          </Space>
          <Text type="secondary" style={{ fontSize: 12 }}>{t('选一个档位会自动填视频和音频码率, 仍可手动改。')}</Text>
          <Space wrap align="center">
            <Text style={{ width: 150, display: 'inline-block' }}>{t('时长 (分钟)')}</Text>
            <InputNumber
              style={{ width: 140 }}
              min={0}
              step={10}
              value={minutes}
              onChange={(v) => setMinutes(typeof v === 'number' ? v : 0)}
            />
            <Text style={{ width: 150, display: 'inline-block' }}>{t('封装开销 (%)')}</Text>
            <InputNumber
              style={{ width: 140 }}
              min={0}
              max={100}
              step={1}
              value={overheadPct}
              onChange={(v) => setOverheadPct(typeof v === 'number' ? v : 0)}
              addonAfter="%"
            />
          </Space>
          <Space wrap align="center">
            <Text style={{ width: 150, display: 'inline-block' }}>{t('视频码率 (Mbps)')}</Text>
            <InputNumber
              style={{ width: 140 }}
              min={0}
              step={1}
              value={videoMbps}
              onChange={(v) => { setPresetKey('custom'); setVideoMbps(typeof v === 'number' ? v : 0); }}
              addonAfter="Mbps"
            />
            <Text style={{ width: 150, display: 'inline-block' }}>{t('音频码率 (kbps)')}</Text>
            <InputNumber
              style={{ width: 140 }}
              min={0}
              step={32}
              value={audioKbps}
              onChange={(v) => { setPresetKey('custom'); setAudioKbps(typeof v === 'number' ? v : 0); }}
              addonAfter="kbps"
            />
          </Space>
          <Space wrap align="center">
            <Button icon={<ReloadOutlined />} onClick={resetSize}>{t('恢复默认')}</Button>
            <Button icon={<ClearOutlined />} onClick={() => { setPresetKey('custom'); setMinutes(0); setVideoMbps(0); setAudioKbps(0); setOverheadPct(0); }}>{t('清空')}</Button>
            {!size && <Text type="danger">{t('参数非法: 时长需大于 0, 码率不能为负, 封装开销 0~100%')}</Text>}
          </Space>
        </Space>
      </Card>

      <Card size="small" title={t('估算结果')}>
        {size ? (
          <>
            <Descriptions size="small" bordered column={{ xs: 1, sm: 1, md: 2, lg: 2 }} items={sizeItems} />
            <Space wrap align="center" style={{ marginTop: 12 }}>
              <Tag color={size.gb >= 25 ? 'orange' : size.gb >= 4 ? 'blue' : 'green'}>{formatCapacity(size.gb)}</Tag>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {tt('{v} GB (十进制) ≈ {g} GiB (系统显示); 总码率 {t}', {
                  v: size.gb.toFixed(2),
                  g: size.gib.toFixed(2),
                  t: formatMbps(size.totalMbps),
                })}
              </Text>
            </Space>
          </>
        ) : (
          <Text type="danger">{t('参数非法: 时长需大于 0, 码率不能为负, 封装开销 0~100%')}</Text>
        )}
        <Text type="secondary" style={{ display: 'block', marginTop: 8, fontSize: 12 }}>
          {t('按平均码率估算, 不含字幕、多音轨和章节的零碎开销; 实际文件与画面复杂度、编码器、封装方式有关。')}
        </Text>
      </Card>

      <Card size="small" title={t('反过来: 按目标体积算码率')}>
        <Space direction="vertical" style={{ width: '100%' }} size={12}>
          <Text type="secondary" style={{ fontSize: 12 }}>{t('目标与时长')}</Text>
          <Space wrap align="center">
            <Text style={{ width: 150, display: 'inline-block' }}>{t('目标体积 (GB)')}</Text>
            <InputNumber
              style={{ width: 140 }}
              min={0}
              step={1}
              value={target.targetGb}
              onChange={(v) => patchTarget({ targetGb: typeof v === 'number' ? v : 0 })}
              addonAfter="GB"
            />
            <Text style={{ width: 150, display: 'inline-block' }}>{t('时长 (分钟)')}</Text>
            <InputNumber
              style={{ width: 140 }}
              min={0}
              step={10}
              value={target.minutes}
              onChange={(v) => patchTarget({ minutes: typeof v === 'number' ? v : 0 })}
            />
          </Space>
          <Space wrap align="center">
            <Text style={{ width: 150, display: 'inline-block' }}>{t('音频码率 (kbps)')}</Text>
            <InputNumber
              style={{ width: 140 }}
              min={0}
              step={32}
              value={target.audioKbps}
              onChange={(v) => patchTarget({ audioKbps: typeof v === 'number' ? v : 0 })}
              addonAfter="kbps"
            />
            <Text style={{ width: 150, display: 'inline-block' }}>{t('封装开销 (%)')}</Text>
            <InputNumber
              style={{ width: 140 }}
              min={0}
              max={100}
              step={1}
              value={target.overheadPct}
              onChange={(v) => patchTarget({ overheadPct: typeof v === 'number' ? v : 0 })}
              addonAfter="%"
            />
          </Space>
          <Space wrap align="center">
            <Button icon={<ClearOutlined />} onClick={() => patchTarget({ targetGb: 0, minutes: 0, audioKbps: 0, overheadPct: 0 })}>{t('清空')}</Button>
          </Space>
          {bitrate ? (
            <Descriptions size="small" bordered column={{ xs: 1, sm: 1, md: 2, lg: 2 }} items={bitrateItems} />
          ) : (
            <Text type="danger">{t('目标体积太小: 连音轨和封装都装不下, 请增大目标体积或缩短时长。')}</Text>
          )}
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('按 1 GB = 10⁹ 字节计算, 与上面的正算一致; 操作系统里显示的是 GiB, 会小约 7%。')}
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('按平均码率反推; 多音轨、字幕和章节的零碎开销都算在你填的封装开销里。算出来是负数, 说明目标体积连音轨和封装都装不下。')}
          </Text>
        </Space>
      </Card>

      <Card size="small" title={t('常用档位参考')} extra={<Text type="secondary" style={{ fontSize: 12 }}>{t('(点击码率可直接套用)')}</Text>}>
        <Table<BitratePreset>
          size="small"
          rowKey="key"
          pagination={false}
          columns={refColumns}
          dataSource={BITRATE_PRESETS}
        />
        <Text type="secondary" style={{ display: 'block', marginTop: 8, fontSize: 12 }}>
          {t('档位是常见取值的近似, 不同片源差别很大; 要准确值, 用片源的实际码率。')}
        </Text>
      </Card>

      <Card size="small" title={t('计算公式')}>
        <Alert
          type="success"
          showIcon
          message={<Text strong style={{ fontFamily: 'monospace' }}>{t('体积 (GB) = (视频码率 + 音频码率 ÷ 1000) ÷ 8 × 时长 (秒) × (1 + 封装开销%) ÷ 1000')}</Text>}
          description={t('码率按 Mbps 计, ÷ 8 换成 MB/s, 再乘时长 (秒) 得到体积; 音频码率 (kbps) 需 ÷ 1000 换算为 Mbps。反算时把上式倒过来即可。')}
        />
      </Card>

      <Card size="small" title={t('常见问题')}>
        <Collapse ghost size="small" items={faqItems} />
      </Card>
    </Space>
  );
};

export default BitrateCalc;
