import { Alert, Button, Card, Checkbox, Input, Space, Tabs, Tag, Typography, message } from 'antd';
import { useMemo, useState } from 'react';
import { copyTextToClipboard } from '../../lib';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import {
  GROUP_LABELS, GROUP_ORDER, SYSCTL_PARAMS, SYSCTL_PRESETS,
  applyPreset, buildSysctlCommand, buildSysctlConfig, validateSelection,
} from './lib';
import type { SysctlGroup } from './lib';

const { Text } = Typography;
const { TextArea } = Input;

const SysctlGen: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ selected, setSelected ] = useState<Record<string, string>>({});
  const [ notice, contextHolder ] = message.useMessage();

  const configText = useMemo(() => buildSysctlConfig(selected), [ selected ]);
  const commandText = useMemo(() => buildSysctlCommand(selected), [ selected ]);
  const errors = useMemo(() => validateSelection(selected), [ selected ]);
  const selectedCount = Object.keys(selected).length;

  const toggle = (key: string, value: string, checked: boolean) => {
    setSelected((cur) => {
      const next = { ...cur };
      if (checked) next[key] = value;
      else delete next[key];
      return next;
    });
  };

  const setValue = (key: string, value: string) => {
    setSelected((cur) => (cur[key] === undefined ? cur : { ...cur, [key]: value }));
  };

  const copy = (text: string) => {
    copyTextToClipboard(text);
    notice.success(t('已复制'));
  };

  const paramList = (group: SysctlGroup) => (
    <Space direction="vertical" size={8} style={{ width: '100%' }}>
      {SYSCTL_PARAMS.filter((p) => p.group === group).map((p) => {
        const active = selected[p.key] !== undefined;
        return (
          <div key={p.key} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
            <Checkbox checked={active} onChange={(e) => toggle(p.key, p.value, e.target.checked)} />
            <Tag color={active ? 'blue' : 'default'} style={{ minWidth: 82, textAlign: 'center' }}>{active ? 'ON' : 'OFF'}</Tag>
            <Text code style={{ minWidth: 290 }}>{p.key}</Text>
            <Input
              size="small"
              style={{ width: 220, fontFamily: 'monospace' }}
              disabled={!active}
              value={active ? selected[p.key] : p.value}
              onChange={(e) => setValue(p.key, e.target.value)}
            />
            <Text type="secondary" style={{ fontSize: 12, flex: 1, minWidth: 260 }}>{t(p.desc)}</Text>
          </div>
        );
      })}
    </Space>
  );

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      {contextHolder}
      <Alert
        type="info"
        showIcon
        message={t('Sysctl 参数生成 & 预览')}
        description={t('按场景挑选内核参数，实时预览 sysctl.d 配置与 sysctl -w 命令')}
      />

      <Card size="small" title={t('场景预设')} extra={<Button size="small" onClick={() => setSelected({})}>{t('清空全部')}</Button>}>
        <Space wrap size={[ 12, 8 ]}>
          {SYSCTL_PRESETS.map((preset) => (
            <Button key={preset.key} onClick={() => setSelected((cur) => applyPreset(cur, preset))}>
              <div style={{ textAlign: 'left' }}>
                <div>{t(preset.label)} <Tag style={{ marginLeft: 4 }}>{Object.keys(preset.params).length}</Tag></div>
                <div style={{ fontSize: 11, opacity: 0.7 }}>{t(preset.desc)}</div>
              </div>
            </Button>
          ))}
        </Space>
        <div style={{ marginTop: 8 }}>
          <Text type="secondary" style={{ fontSize: 12 }}>{t('预设只是追加建议值，不会取消你已选的参数；不同场景可以叠加，例如先选「高并发 Web」再叠加「安全加固」。')}</Text>
        </div>
      </Card>

      <Card size="small" title={<span>{t('参数列表')} <Tag color="blue">{tt('已选 {n} 项', { n: selectedCount })}</Tag></span>}>
        <Tabs
          items={GROUP_ORDER.map((g) => ({
            key: g,
            label: `${t(GROUP_LABELS[g])} (${SYSCTL_PARAMS.filter((p) => p.group === g).length})`,
            children: paramList(g),
          }))}
        />
      </Card>

      {errors.length > 0 && (
        <Alert
          type="error"
          showIcon
          message={t('参数值有误')}
          description={<ul style={{ margin: 0, paddingLeft: 18 }}>{errors.map((e) => <li key={e}>{e}</li>)}</ul>}
        />
      )}

      <Card
        size="small"
        title={t('sysctl.d 配置')}
        extra={<Button type="primary" size="small" onClick={() => copy(configText)}>{t('复制配置')}</Button>}
      >
        <TextArea readOnly rows={12} value={configText} style={{ fontFamily: 'monospace', fontSize: 12 }} />
      </Card>

      <Card
        size="small"
        title={t('临时生效命令')}
        extra={<Button size="small" onClick={() => copy(commandText)}>{t('复制命令')}</Button>}
      >
        <TextArea readOnly rows={3} value={commandText} style={{ fontFamily: 'monospace', fontSize: 12 }} />
      </Card>
    </Space>
  );
};

export default SysctlGen;
