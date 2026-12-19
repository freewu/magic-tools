import { Alert, Button, Card, Input, InputNumber, Select, Space, Tag, Typography, message } from 'antd';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { useMemo, useState } from 'react';
import { copyTextToClipboard } from '../../lib';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import {
  DEFAULT_FSTAB_ENTRY, FS_TYPES, FSTAB_PRESETS, buildApplyCommands, buildFstab,
  presetEntries, validateFstab,
} from './lib';
import type { FstabEntry, FstabFsType } from './lib';

const { Text } = Typography;
const { TextArea } = Input;

const FstabGen: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ entries, setEntries ] = useState<FstabEntry[]>(presetEntries('system'));
  const [ notice, contextHolder ] = message.useMessage();

  const issues = useMemo(() => validateFstab(entries), [ entries ]);
  const errors = issues.filter((i) => i.level === 'error');
  const warnings = issues.filter((i) => i.level === 'warning');
  const fstabText = useMemo(() => buildFstab(entries), [ entries ]);
  const applyText = useMemo(() => buildApplyCommands(entries), [ entries ]);

  const patch = (i: number, p: Partial<FstabEntry>) => {
    setEntries((cur) => cur.map((e, idx) => (idx === i ? { ...e, ...p } : e)));
  };
  const copy = (text: string) => {
    copyTextToClipboard(text);
    notice.success(t('已复制'));
  };

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      {contextHolder}
      <Alert
        type="info"
        showIcon
        message={t('Fstab 生成与校验')}
        description={t('编辑 /etc/fstab 条目并实时校验，也可粘贴现有 fstab 内容进行语法与组合检查')}
      />

      <Card size="small" title={t('加载模板（会替换当前列表）')}>
        <Space wrap>
          {FSTAB_PRESETS.map((p) => (
            <Button key={p.key} size="small" onClick={() => setEntries(presetEntries(p.key))}>{t(p.label)}</Button>
          ))}
          <Button size="small" onClick={() => setEntries([])}>{t('清空列表')}</Button>
        </Space>
      </Card>

      <Card
        size="small"
        title={<span>{t('条目')} <Tag>{tt('共 {n} 条', { n: entries.length })}</Tag></span>}
        extra={<Button size="small" icon={<PlusOutlined />} onClick={() => setEntries((cur) => [ ...cur, { ...DEFAULT_FSTAB_ENTRY } ])}>{t('添加条目')}</Button>}
      >
        <Space direction="vertical" size={8} style={{ width: '100%' }}>
          {entries.map((e, i) => (
            <Space key={i} wrap align="center">
              <Input style={{ width: 230, fontFamily: 'monospace' }} placeholder={t('设备（UUID= / LABEL= / 设备路径）')} value={e.spec} onChange={(ev) => patch(i, { spec: ev.target.value })} />
              <Input style={{ width: 130, fontFamily: 'monospace' }} placeholder={t('挂载点')} value={e.mountPoint} onChange={(ev) => patch(i, { mountPoint: ev.target.value })} />
              <Select<FstabFsType> style={{ width: 100 }} value={e.fsType} onChange={(v) => patch(i, { fsType: v })} options={FS_TYPES.map((v) => ({ value: v, label: v }))} />
              <Input style={{ width: 190, fontFamily: 'monospace' }} placeholder={t('选项')} value={e.options} onChange={(ev) => patch(i, { options: ev.target.value })} />
              <label>dump </label>
              <InputNumber<number> size="small" min={0} max={2} style={{ width: 55 }} value={e.dump} onChange={(v) => patch(i, { dump: Number(v ?? 0) })} />
              <label>pass </label>
              <InputNumber<number> size="small" min={0} max={2} style={{ width: 55 }} value={e.pass} onChange={(v) => patch(i, { pass: Number(v ?? 0) })} />
              <Button size="small" danger icon={<DeleteOutlined />} onClick={() => setEntries((cur) => cur.filter((_, idx) => idx !== i))} />
            </Space>
          ))}
        </Space>
      </Card>

      {errors.length > 0 && (
        <Alert
          type="error"
          showIcon
          message={tt('发现 {n} 个错误', { n: errors.length })}
          description={<ul style={{ margin: 0, paddingLeft: 18 }}>{errors.map((e) => <li key={e.message}>{e.message}</li>)}</ul>}
        />
      )}
      {warnings.length > 0 && (
        <Alert
          type="warning"
          showIcon
          message={tt('发现 {n} 条建议', { n: warnings.length })}
          description={<ul style={{ margin: 0, paddingLeft: 18 }}>{warnings.map((e) => <li key={e.message}>{e.message}</li>)}</ul>}
        />
      )}

      <Card
        size="small"
        title="/etc/fstab"
        extra={<Button type="primary" size="small" onClick={() => copy(fstabText)}>{t('复制')}</Button>}
      >
        <TextArea readOnly rows={10} value={fstabText} style={{ fontFamily: 'monospace', fontSize: 12 }} />
      </Card>

      <Card
        size="small"
        title={t('生效与验证命令')}
        extra={<Button size="small" onClick={() => copy(applyText)}>{t('复制命令')}</Button>}
      >
        <TextArea readOnly rows={12} value={applyText} style={{ fontFamily: 'monospace', fontSize: 12 }} />
        <Text type="secondary" style={{ display: 'block', marginTop: 8 }}>
          {t('先逐条 mount / swapon 确认只影响当前会话，确认无误再写入 /etc/fstab 并执行 mount -a 与 findmnt --verify。')}
        </Text>
      </Card>
    </Space>
  );
};

export default FstabGen;
