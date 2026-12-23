import { Alert, Button, Card, Col, Descriptions, InputNumber, Row, Select, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { ExpandAltOutlined } from '@ant-design/icons';
import { useMemo, useState } from 'react';
import { useLocale } from '../../hook/locale-context';
import { dp } from './lang';
import {
  APERTURES,
  FILM_FORMATS,
  FOCAL_LENGTHS,
  calcDof,
  dofRangeText,
  formatDistance,
  formatOf,
} from './lib';
import type { DofInput, FilmFormat } from './lib';

const { Text } = Typography;

/** 默认参数: 35mm 全画幅 + 50mm + f/8 + 对焦 5 米 */
const DEFAULT_INPUT: DofInput = { formatId: '35mm', focalLength: 50, aperture: 8, focusDistance: 5 };
/** 对焦距离快捷档位 (米) */
const FOCUS_PRESETS = [ 0.5, 1, 2, 5, 10, 20 ];

const DofCalc: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => dp(locale, zh);

  const [ input, setInput ] = useState<DofInput>(DEFAULT_INPUT);
  const patch = (p: Partial<DofInput>) => setInput((prev) => ({ ...prev, ...p }));

  const result = useMemo(() => calcDof(input), [ input ]);
  const infText = t('无穷远');

  const formatColumns: ColumnsType<FilmFormat> = [
    { key: 'name', title: t('画幅'), dataIndex: 'name', render: (v: string) => t(v) },
    { key: 'size', title: t('尺寸 (mm)'), dataIndex: 'size', render: (v: string) => <Text style={{ fontFamily: 'monospace' }}>{v}</Text> },
    { key: 'coc', title: t('弥散圆 (mm)'), dataIndex: 'coc', render: (v: number) => <Text style={{ fontFamily: 'monospace' }}>{v}</Text> },
  ];

  const resultItems = result ? [
    { key: 'hyperfocal', label: t('超焦距距离'), value: formatDistance(result.hyperfocal, infText) },
    { key: 'near', label: t('近景深点'), value: formatDistance(result.nearLimit, infText) },
    { key: 'far', label: t('远景深点'), value: formatDistance(result.farLimit, infText) },
    { key: 'total', label: t('总景深范围'), value: dofRangeText(result, infText) },
  ].map((d) => ({
    key: d.key,
    label: d.label,
    children: <Text style={{ fontFamily: 'monospace' }} strong={d.key === 'total'}>{d.value}</Text>,
  })) : [];

  const selected = formatOf(input.formatId);

  return (
    <div style={{ maxWidth: 960, margin: '0 auto' }}>
      <Space direction="vertical" size="middle" style={{ width: '100%' }}>
        <Typography.Title level={3} style={{ marginBottom: 0 }}>{t('景深计算器')}</Typography.Title>
        <Alert
          type="info"
          showIcon
          message={t('输入画幅、焦距、光圈与对焦距离，计算超焦距、前景深、后景深与总景深范围。纯前端本地计算。')}
        />

        <Card title={t('相机参数')} size="small">
          <Row gutter={[ 16, 12 ]}>
            <Col xs={24} sm={12} md={6}>
              <Space direction="vertical" size={4} style={{ width: '100%' }}>
                <Text type="secondary">{t('画幅格式')}</Text>
                <Select
                  style={{ width: '100%' }}
                  value={input.formatId}
                  onChange={(v: string) => patch({ formatId: v })}
                  options={FILM_FORMATS.map((f) => ({ value: f.id, label: t(f.name) }))}
                />
              </Space>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Space direction="vertical" size={4} style={{ width: '100%' }}>
                <Text type="secondary">{t('镜头焦距')}</Text>
                <Select
                  style={{ width: '100%' }}
                  value={input.focalLength}
                  onChange={(v: number) => patch({ focalLength: v })}
                  options={FOCAL_LENGTHS.map((f) => ({
                    value: f.value,
                    label: f.hint ? `${f.value} mm (${t(f.hint)})` : `${f.value} mm`,
                  }))}
                />
              </Space>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Space direction="vertical" size={4} style={{ width: '100%' }}>
                <Text type="secondary">{t('镜头光圈')}</Text>
                <Select
                  style={{ width: '100%' }}
                  value={input.aperture}
                  onChange={(v: number) => patch({ aperture: v })}
                  options={APERTURES.map((a) => ({ value: a.value, label: a.label }))}
                />
              </Space>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Space direction="vertical" size={4} style={{ width: '100%' }}>
                <Text type="secondary">{t('对焦距离 (米)')}</Text>
                <InputNumber
                  style={{ width: '100%' }}
                  min={0.1}
                  step={0.1}
                  value={input.focusDistance}
                  onChange={(v) => patch({ focusDistance: typeof v === 'number' ? v : 0.1 })}
                  addonAfter={t('米')}
                />
              </Space>
            </Col>
          </Row>
          <Space wrap size="small" style={{ marginTop: 12 }}>
            {FOCUS_PRESETS.map((d) => (
              <Button
                key={d}
                size="small"
                type={input.focusDistance === d ? 'primary' : 'default'}
                onClick={() => patch({ focusDistance: d })}
              >
                {d} m
              </Button>
            ))}
          </Space>
        </Card>

        {result ? (
          <Card
            title={<Space size="small">{t('计算结果')}<ExpandAltOutlined /></Space>}
            size="small"
          >
            {selected && (
              <Space wrap size="small" style={{ marginBottom: 12 }}>
                <Tag color="blue">{t(selected.name)}</Tag>
                <Tag>{`${input.focalLength} mm`}</Tag>
                <Tag>{`f/${input.aperture}`}</Tag>
                <Tag>{`${input.focusDistance} m`}</Tag>
                <Tag>{`c = ${selected.coc} mm`}</Tag>
              </Space>
            )}
            <Descriptions bordered column={2} size="small" items={resultItems} />
          </Card>
        ) : (
          <Alert type="warning" showIcon message={t('请输入大于 0 的对焦距离')} />
        )}

        <Card title={t('常用画幅参数')} size="small">
          <Table<FilmFormat>
            size="small"
            pagination={false}
            rowKey="id"
            columns={formatColumns}
            dataSource={FILM_FORMATS}
            rowClassName={(row) => (row.id === input.formatId ? 'dof-row-active' : '')}
            onRow={(row) => ({ onClick: () => patch({ formatId: row.id }), style: { cursor: 'pointer' } })}
          />
        </Card>

        <Card title={t('公式与说明')} size="small">
          <Space direction="vertical" size={6} style={{ width: '100%' }}>
            <Text code>{t('超焦距 H = f² ÷ (N × c) + f')}</Text>
            <Text code>{t('近景深点 = a × (H − f) ÷ (H + a − 2f)')}</Text>
            <Text code>{t('远景深点 = a × (H − f) ÷ (H − a)（a ≥ H − f 时为无穷远）')}</Text>
            <Text code>{t('总景深 = 远景深点 − 近景深点')}</Text>
            <Text type="secondary">{t('f 焦距 (mm)、N 光圈 f 值、c 弥散圆 (mm)、a 对焦距离 (mm = 米 × 1000)')}</Text>
            <Text type="secondary">{t('· 弥散圆按画幅对角线约千分之一取值：35mm 全画幅取 0.03 mm，中画幅 0.053 ~ 0.075 mm，4×5 取 0.15 mm，8×10 取 0.3 mm。')}</Text>
            <Text type="secondary">{t('· 对焦在超焦距上时，从 H/2 到无穷远都清晰；对焦距离越接近超焦距，远景深越快到达无穷远。')}</Text>
            <Text type="secondary">{t('· 光圈越小（f 值越大）、焦距越短、画幅越大（弥散圆越大），景深越深。')}</Text>
            <Text type="secondary">{t('· 这是几何光学近似，实际景深还受镜头设计、像素密度（高像素下可接受弥散圆更小）与观看尺寸影响。')}</Text>
          </Space>
        </Card>
      </Space>
    </div>
  );
};

export default DofCalc;
