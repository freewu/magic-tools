import { Alert, Button, Card, Descriptions, Input, InputNumber, Select, Space, Tag, Typography, message } from 'antd';
import { useMemo, useState } from 'react';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { copyTextToClipboard } from '../../lib';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import {
  DEFAULT_LVM_INPUT, LVM_PRESETS, PE_OPTIONS, buildLvmCommands, computeLvm, diskUnitToGB, formatGB,
} from './lib';
import type { DiskUnit, LvFs, LvSpec, LvmInput } from './lib';

const { Text } = Typography;
const { TextArea } = Input;

const FS_OPTIONS: LvFs[] = [ 'xfs', 'ext4', 'swap' ];

const LVMCalc: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ input, setInput ] = useState<LvmInput>(DEFAULT_LVM_INPUT);
  const [ notice, contextHolder ] = message.useMessage();

  const patch = (p: Partial<LvmInput>) => setInput((c) => ({ ...c, ...p }));
  const r = useMemo(() => computeLvm(input), [ input ]);
  const commands = useMemo(() => buildLvmCommands(input, r), [ input, r ]);

  const setLv = (i: number, p: Partial<LvSpec>) => {
    patch({ lvs: input.lvs.map((lv, idx) => (idx === i ? { ...lv, ...p } : lv)) });
  };
  const addLv = () => patch({ lvs: [ ...input.lvs, { name: `lv_${input.lvs.length + 1}`, sizeGB: 10, fs: 'xfs' } ] });
  const removeLv = (i: number) => patch({ lvs: input.lvs.filter((_, idx) => idx !== i) });

  const copy = () => {
    copyTextToClipboard(commands);
    notice.success(t('已复制'));
  };

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      {contextHolder}
      <Alert
        type="info"
        showIcon
        message={t('LVM 规划计算器')}
        description={t('按磁盘数量与 PE 大小规划 VG 容量，拆分 LV 并生成 pvcreate / vgcreate / lvcreate 命令')}
      />

      <Card size="small" title={t('卷组（VG）规划')}>
        <Space wrap size={[ 16, 12 ]}>
          <span><label>{t('磁盘数量（块）')} </label><InputNumber<number> min={1} max={26} style={{ width: 90 }} value={input.diskCount} onChange={(v) => patch({ diskCount: Number(v ?? 1) })} /></span>
          <span>
            <label>{t('单盘容量')} </label>
            <InputNumber<number> min={1} style={{ width: 110 }} value={input.diskSize} onChange={(v) => patch({ diskSize: Number(v ?? 1) })} />
            <Select<DiskUnit> style={{ width: 80, marginLeft: 6 }} value={input.diskUnit} onChange={(v) => patch({ diskUnit: v })} options={[ 'TB', 'GB' ].map((v) => ({ value: v as DiskUnit, label: v }))} />
          </span>
          <span>
            <label>{t('PE 大小')} </label>
            <Select<number> style={{ width: 100 }} value={input.peSizeMB} onChange={(v) => patch({ peSizeMB: v })} options={PE_OPTIONS.map((v) => ({ value: v, label: `${v} MB` }))} />
          </span>
          <span><label>{t('VG 预留（%）')} </label><InputNumber<number> min={0} max={99} style={{ width: 90 }} value={input.vgReservePercent} onChange={(v) => patch({ vgReservePercent: Number(v ?? 0) })} /></span>
          <span><label>{t('卷组名')} </label><Input style={{ width: 130 }} value={input.vgName} onChange={(e) => patch({ vgName: e.target.value })} /></span>
          <span><label>{t('文件系统开销（%）')} </label><InputNumber<number> min={0} max={50} style={{ width: 90 }} value={input.fsOverheadPercent} onChange={(v) => patch({ fsOverheadPercent: Number(v ?? 0) })} /></span>
        </Space>
        <div style={{ marginTop: 10 }}>
          <Space wrap>
            <span>{t('方案预设')} </span>
            {LVM_PRESETS.map((p) => (
              <Button key={p.key} size="small" onClick={() => patch(p.patch)}>{t(p.label)}</Button>
            ))}
          </Space>
        </div>
      </Card>

      <Card size="small" title={t('逻辑卷（LV）分配')} extra={<Button size="small" icon={<PlusOutlined />} onClick={addLv}>{t('添加逻辑卷')}</Button>}>
        <Space direction="vertical" size={8} style={{ width: '100%' }}>
          {input.lvs.map((lv, i) => (
            <Space key={i} wrap>
              <Input style={{ width: 130 }} placeholder="lv_root" value={lv.name} onChange={(e) => setLv(i, { name: e.target.value })} />
              <InputNumber<number> min={0} style={{ width: 130 }} addonAfter="GB" value={lv.sizeGB} onChange={(v) => setLv(i, { sizeGB: Number(v ?? 0) })} />
              <Select<LvFs> style={{ width: 100 }} value={lv.fs} onChange={(v) => setLv(i, { fs: v })} options={FS_OPTIONS.map((v) => ({ value: v, label: v }))} />
              <Button size="small" danger icon={<DeleteOutlined />} onClick={() => removeLv(i)} />
            </Space>
          ))}
          <Text type="secondary" style={{ fontSize: 12 }}>{t('大小填 0 表示占满整个 VG；swap 分区不计入文件系统开销。')}</Text>
        </Space>
      </Card>

      {r.error && <Alert type="error" showIcon message={r.error} />}

      <Card size="small" title={t('VG 可用容量（PE 对齐后）')}>
        <Descriptions size="small" column={2}>
          <Descriptions.Item label={t('PV 裸容量')}>{formatGB(r.rawGB)}</Descriptions.Item>
          <Descriptions.Item label={t('VG 预留')}>{formatGB(r.vgReserveGB)}</Descriptions.Item>
          <Descriptions.Item label={t('VG 可用容量（PE 对齐后）')} span={2}>
            <Text strong>{formatGB(r.peAlignedGB)}</Text>{' '}
            <Text type="secondary">{tt('共 {n} 个 PE（每个 {p} MB），元数据占用约 {m} MB', { n: r.peCount.toLocaleString('en-US'), p: input.peSizeMB, m: (r.metadataGB * 1024).toFixed(2) })}</Text>
          </Descriptions.Item>
          <Descriptions.Item label={tt('已分配 / 可分配', {})}>{`${formatGB(r.allocatedGB)} / ${formatGB(r.peAlignedGB)}`}</Descriptions.Item>
          <Descriptions.Item label={t('剩余')}><Tag color={r.remainingGB > 0 ? 'blue' : 'default'}>{formatGB(r.remainingGB)}</Tag></Descriptions.Item>
          <Descriptions.Item label={t('文件系统开销')}>{formatGB(r.fsOverheadGB)}</Descriptions.Item>
          <Descriptions.Item label={t('实际可写数据')}>{formatGB(r.writableGB)}</Descriptions.Item>
          <Descriptions.Item label={t('VG 使用率')}>{`${r.usagePercent.toFixed(2)} %`}</Descriptions.Item>
          <Descriptions.Item label={t('单盘容量')}>{formatGB(diskUnitToGB(input.diskSize, input.diskUnit))}</Descriptions.Item>
        </Descriptions>
      </Card>

      <Card
        size="small"
        title={t('创建命令')}
        extra={<Button type="primary" size="small" onClick={copy}>{t('复制命令')}</Button>}
      >
        <TextArea readOnly rows={18} value={commands} style={{ fontFamily: 'monospace', fontSize: 12 }} />
        <Text type="secondary" style={{ display: 'block', marginTop: 8 }}>
          {t('设备名默认按 /dev/sdb 起顺序生成，实际请以 lsblk 输出为准；执行前确认磁盘上没有需要保留的数据。')}
        </Text>
      </Card>
    </Space>
  );
};

export default LVMCalc;
