import { Alert, Button, Card, Checkbox, Descriptions, Input, Space, Table, Tag, Typography, message } from 'antd';
import { useState } from 'react';
import { copyTextToClipboard } from '../../lib';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import {
  PERM_TABLE, chmodCommands, octalOf, parseUmask, symbolicOf, umaskPerms,
} from './lib';

const { Text } = Typography;

const PRESETS: Array<{ value: string; label: string; desc: string }> = [
  { value: '022', label: '022 系统默认', desc: '目录 755 / 文件 644，同组与其他用户只读' },
  { value: '027', label: '027 组内只读', desc: '目录 750 / 文件 640，其他用户完全不可见' },
  { value: '077', label: '077 仅自己', desc: '目录 700 / 文件 600，仅所有者可访问' },
  { value: '002', label: '002 协作目录', desc: '目录 775 / 文件 664，同组成员可写' },
];

const TARGETS = [
  { key: 'user' as const, label: '所有者', shift: 6 },
  { key: 'group' as const, label: '所属组', shift: 3 },
  { key: 'other' as const, label: '其他用户', shift: 0 },
];

const UmaskCalc: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ umaskText, setUmaskText ] = useState('022');
  const [ special, setSpecial ] = useState(0);
  const [ user, setUser ] = useState(6);
  const [ group, setGroup ] = useState(4);
  const [ other, setOther ] = useState(4);
  const [ notice, contextHolder ] = message.useMessage();

  const umask = parseUmask(umaskText);
  const perms = umaskPerms(umask ?? 0o022);
  const mode = (special << 9) | (user << 6) | (group << 3) | other;
  const cmds = chmodCommands(mode);

  const toggleBit = (target: 'user' | 'group' | 'other', bit: number, checked: boolean) => {
    const cur = { user, group, other };
    const v = checked ? (cur[target] | bit) : (cur[target] & ~bit);
    if (target === 'user') setUser(v);
    if (target === 'group') setGroup(v);
    if (target === 'other') setOther(v);
  };

  const toggleSpecial = (bit: number, checked: boolean) => {
    setSpecial(checked ? (special | bit) : (special & ~bit));
  };

  const copyCmd = () => {
    copyTextToClipboard(cmds.octal);
    notice.success(t('已复制'));
  };

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      {contextHolder}
      <Alert
        type="info"
        showIcon
        message={t('Umask 与文件权限计算器')}
        description={t('覆盖 umask 与默认权限换算、八进制与 rwx 符号互转、特殊权限位，并生成 chmod 命令。')}
      />

      <Card size="small" title={t('umask 与默认权限')}>
        <Space wrap align="center">
          <label>{t('umask（八进制）')}</label>
          <Input
            style={{ width: 140, fontFamily: 'monospace' }}
            value={umaskText}
            placeholder={t('输入 umask (如 022)')}
            onChange={(e) => setUmaskText(e.target.value)}
          />
          {PRESETS.map((p) => (
            <Button key={p.value} size="small" onClick={() => setUmaskText(p.value)} title={t(p.desc)}>
              {t(p.label)}
            </Button>
          ))}
        </Space>
        {umask === null ? (
          <Alert style={{ marginTop: 12 }} type="error" showIcon message={t('umask 格式不正确 (示例: 022 / 027 / 077)')} />
        ) : (
          <>
            <Descriptions size="small" column={2} style={{ marginTop: 12 }}>
              <Descriptions.Item label={t('新建文件默认权限（666 − umask）')}>
                <Text strong style={{ fontFamily: 'monospace' }}>{octalOf(perms.fileMode)}  {symbolicOf(perms.fileMode)}</Text>
              </Descriptions.Item>
              <Descriptions.Item label={t('新建目录默认权限（777 − umask）')}>
                <Text strong style={{ fontFamily: 'monospace' }}>{octalOf(perms.dirMode)}  {symbolicOf(perms.dirMode)}</Text>
              </Descriptions.Item>
            </Descriptions>
            <Text type="secondary">
              {tt('新建文件为 {file}（{fsym}），新建目录为 {dir}（{dsym}）。umask 只影响新建对象，不会修改已有文件的权限。', {
                file: octalOf(perms.fileMode),
                fsym: symbolicOf(perms.fileMode),
                dir: octalOf(perms.dirMode),
                dsym: symbolicOf(perms.dirMode),
              })}
            </Text>
          </>
        )}
      </Card>

      <Card size="small" title={t('权限位计算')}>
        <Space wrap size="large" align="start">
          {TARGETS.map((tg) => {
            const val = tg.key === 'user' ? user : tg.key === 'group' ? group : other;
            return (
              <span key={tg.key} style={{ display: 'inline-block', border: '1px solid #ddd', padding: '6px 10px', borderRadius: 6 }}>
                <b style={{ marginRight: 8 }}>{t(tg.label)}</b>
                <Checkbox checked={(val & 4) !== 0} onChange={(e) => toggleBit(tg.key, 4, e.target.checked)}>{t('读')} r</Checkbox>
                <Checkbox checked={(val & 2) !== 0} onChange={(e) => toggleBit(tg.key, 2, e.target.checked)}>{t('写')} w</Checkbox>
                <Checkbox checked={(val & 1) !== 0} onChange={(e) => toggleBit(tg.key, 1, e.target.checked)}>{t('执行')} x</Checkbox>
              </span>
            );
          })}
          <span style={{ display: 'inline-block', border: '1px solid #ddd', padding: '6px 10px', borderRadius: 6 }}>
            <b style={{ marginRight: 8 }}>{t('特殊权限位：')}</b>
            <Checkbox checked={(special & 4) !== 0} onChange={(e) => toggleSpecial(4, e.target.checked)}>{t('setuid (u+s)')}</Checkbox>
            <Checkbox checked={(special & 2) !== 0} onChange={(e) => toggleSpecial(2, e.target.checked)}>{t('setgid (g+s)')}</Checkbox>
            <Checkbox checked={(special & 1) !== 0} onChange={(e) => toggleSpecial(1, e.target.checked)}>{t('sticky (+t)')}</Checkbox>
          </span>
        </Space>

        <Descriptions size="small" column={2} style={{ marginTop: 12 }}>
          <Descriptions.Item label={t('八进制权限')}>
            <Tag color="blue" style={{ fontFamily: 'monospace' }}>{octalOf(mode)}</Tag>
          </Descriptions.Item>
          <Descriptions.Item label={t('符号权限')}>
            <Text style={{ fontFamily: 'monospace' }}>{symbolicOf(mode)}</Text>
          </Descriptions.Item>
          <Descriptions.Item label={t('文件')}>
            <Text style={{ fontFamily: 'monospace' }}>- {symbolicOf(mode)}</Text>
          </Descriptions.Item>
          <Descriptions.Item label={t('目录')}>
            <Text style={{ fontFamily: 'monospace' }}>d {symbolicOf(mode)}</Text>
          </Descriptions.Item>
          <Descriptions.Item label={t('常用 chmod')} span={2}>
            <Space wrap>
              <Text style={{ fontFamily: 'monospace' }}>{cmds.octal}</Text>
              <Text style={{ fontFamily: 'monospace' }}>{cmds.symbolic}</Text>
              <Button size="small" onClick={copyCmd}>{t('复制 chmod 命令')}</Button>
            </Space>
          </Descriptions.Item>
        </Descriptions>
      </Card>

      <Card size="small" title={t('常见权限对照')}>
        <Table
          size="small"
          rowKey="octal"
          pagination={false}
          scroll={{ x: 640 }}
          dataSource={PERM_TABLE}
          columns={[
            { title: t('权限'), dataIndex: 'octal', width: 80, render: (v: string) => <Text style={{ fontFamily: 'monospace' }}>{v}</Text> },
            { title: t('符号'), dataIndex: 'symbolic', width: 120, render: (v: string) => <Text style={{ fontFamily: 'monospace' }}>{v}</Text> },
            { title: t('典型用途'), key: 'usage', render: (_: unknown, r) => t(r.usage) },
            { title: t('说明'), key: 'note', render: (_: unknown, r) => t(r.note) },
          ]}
        />
      </Card>
    </Space>
  );
};

export default UmaskCalc;
