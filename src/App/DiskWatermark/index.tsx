import { Alert, Button, Card, Descriptions, Input, InputNumber, Progress, Radio, Select, Space, Tag, Typography, message } from 'antd';
import { useMemo, useState } from 'react';
import { copyTextToClipboard } from '../../lib';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import {
  DEFAULT_DISK_INPUT, DISK_COMMANDS, computeDiskWatermark, formatCapacity, splitDuration,
} from './lib';
import type { DiskInput, RateUnit, UsedMode } from './lib';

const { Text } = Typography;
const { TextArea } = Input;

const RATE_UNITS: RateUnit[] = [ 'GB/day', 'GB/month', '%/day', '%/month' ];
const THRESHOLDS = [ 70, 80, 85, 90 ];

const DiskWatermark: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ input, setInput ] = useState<DiskInput>(DEFAULT_DISK_INPUT);
  const [ notice, contextHolder ] = message.useMessage();

  const patch = (p: Partial<DiskInput>) => setInput((c) => ({ ...c, ...p }));
  const r = useMemo(() => computeDiskWatermark(input), [ input ]);

  const durationText = (days: number | null): string => {
    if (days === null) return t('增长速度为零或未填写，无法推算时间。');
    const d = splitDuration(days);
    if (!d.months) return `${d.days} ${t('天')}`;
    return `${d.months} ${t('月')} (${d.days} ${t('天')})`;
  };

  const copy = () => {
    copyTextToClipboard(DISK_COMMANDS);
    notice.success(t('已复制'));
  };

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      {contextHolder}
      <Alert
        type="info"
        showIcon
        message={t('磁盘水位预估')}
        description={t('按当前使用量与日均增长，推算达到水位线与彻底写满的时间，并反推扩容容量。')}
      />

      <Card size="small" title={t('容量与增速')}>
        <Space wrap size={[ 16, 12 ]}>
          <span>
            <label>{t('总容量')} (GB) </label>
            <InputNumber<number> min={0} style={{ width: 130 }} value={input.totalGB} onChange={(v) => patch({ totalGB: Number(v ?? 0) })} />
          </span>
          <span>
            <label>{t('当前已用')} </label>
            <Radio.Group value={input.usedMode} onChange={(e) => patch({ usedMode: e.target.value as UsedMode })} optionType="button" buttonStyle="solid" size="small">
              <Radio.Button value="percent">{t('按百分比')}</Radio.Button>
              <Radio.Button value="capacity">{t('按容量')}</Radio.Button>
            </Radio.Group>
          </span>
          <span>
            <InputNumber<number>
              min={0}
              style={{ width: 120 }}
              addonAfter={input.usedMode === 'percent' ? '%' : 'GB'}
              value={input.usedValue}
              onChange={(v) => patch({ usedValue: Number(v ?? 0) })}
            />
          </span>
          <span>
            <label>{t('增长速率')} </label>
            <InputNumber<number> min={0} style={{ width: 110 }} value={input.rateValue} onChange={(v) => patch({ rateValue: Number(v ?? 0) })} />
          </span>
          <Select<RateUnit> style={{ width: 120 }} value={input.rateUnit} onChange={(v) => patch({ rateUnit: v })} options={RATE_UNITS.map((v) => ({ value: v, label: v }))} />
          <span>
            <label>{t('水位阈值（%）')} </label>
            <Radio.Group size="small" value={input.thresholdPercent} onChange={(e) => patch({ thresholdPercent: Number(e.target.value) })}>
              {THRESHOLDS.map((v) => <Radio.Button key={v} value={v}>{v}%</Radio.Button>)}
            </Radio.Group>
          </span>
          <span>
            <label>{t('基准日期（可选，用于推算具体日期）')} </label>
            <Input style={{ width: 150 }} placeholder="2026-01-01" value={input.baseDate} onChange={(e) => patch({ baseDate: e.target.value })} />
          </span>
        </Space>
        <div style={{ marginTop: 8 }}>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('增长速率建议用「最近 7~30 天的实际增量 ÷ 天数」计算；如果业务有明显周期（如每月导出），取峰值周期更稳妥。')}
          </Text>
        </div>
      </Card>

      <Card size="small">
        <Descriptions size="small" column={2}>
          <Descriptions.Item label={tt('距 {p}% 水位线', { p: input.thresholdPercent })}>
            <Text strong>{durationText(r.daysToThreshold)}</Text>
            {r.thresholdDate && <Tag color="blue" style={{ marginLeft: 8 }}>{r.thresholdDate}</Tag>}
          </Descriptions.Item>
          <Descriptions.Item label={t('彻底写满')}>
            <Text strong>{durationText(r.daysToFull)}</Text>
            {r.fullDate && <Tag color="red" style={{ marginLeft: 8 }}>{r.fullDate}</Tag>}
          </Descriptions.Item>
          <Descriptions.Item label={t('当前')} span={2}>
            {`${r.usedPercent.toFixed(2)}% (${formatCapacity(r.usedGB)} / ${formatCapacity(r.totalGB)})`}
            <Progress percent={Math.min(100, Number(r.usedPercent.toFixed(2)))} status={r.usedPercent >= input.thresholdPercent ? 'exception' : 'active'} style={{ marginLeft: 12, maxWidth: 320, display: 'inline-block' }} />
          </Descriptions.Item>
          <Descriptions.Item label={t('剩余')}>{formatCapacity(r.remainingGB)}</Descriptions.Item>
          <Descriptions.Item label={t('日均增长')}>{formatCapacity(r.dailyGB)}</Descriptions.Item>
          <Descriptions.Item label={t('月增用量')}>{formatCapacity(r.monthlyGB)}</Descriptions.Item>
          <Descriptions.Item label={t('年增用量')}>{formatCapacity(r.yearlyGB)}</Descriptions.Item>
          <Descriptions.Item label={t('阈值')}>{formatCapacity(r.thresholdGB)}</Descriptions.Item>
        </Descriptions>
      </Card>

      <Card size="small" title={t('扩容预算')}>
        <Space direction="vertical" size={6}>
          <Text>
            {tt('要撑住 {d} 天，日均增长上限', { d: input.sustainDays })}{' '}
            <Text strong type={r.overBudget ? 'danger' : 'success'}>{formatCapacity(r.maxDailyToSustain)}</Text>
          </Text>
          <Text type={r.overBudget ? 'danger' : 'success'}>
            {t('当前')} {formatCapacity(r.dailyGB)}{r.overBudget ? t('，已超出预算') : t('，仍在预算内')}
          </Text>
          <Text>
            {tt('按当前增速，{d} 天后建议总容量', { d: input.sustainDays })}{' '}
            <Tag color="blue">{formatCapacity(r.suggestedTotalGB)}</Tag>
          </Text>
          <Text>
            {tt('需比现在多 {x}，才能在 {d} 天后仍低于 {p}%', {
              x: formatCapacity(r.extraGB), d: input.sustainDays, p: input.thresholdPercent,
            })}
          </Text>
        </Space>
      </Card>

      <Card
        size="small"
        title={t('采集与排查命令')}
        extra={<Button type="primary" size="small" onClick={copy}>{t('复制')}</Button>}
      >
        <TextArea readOnly rows={18} value={DISK_COMMANDS} style={{ fontFamily: 'monospace', fontSize: 12 }} />
      </Card>
    </Space>
  );
};

export default DiskWatermark;
