import { Alert, Button, Card, Input, Space, Table, Tag, Typography, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { copyTextToClipboard } from '../../lib';
import { useLocale } from '../../hook/locale-context';
import { u } from './lang';
import {
  LSBLK_SAMPLE, formatDeviceTable, getDeviceCommands, parseLsblk,
} from './lib';
import type { LsblkNode } from './lib';

const { Text } = Typography;
const { TextArea } = Input;

const ISSUE_COLORS: Record<string, string> = {
  'no-fs': 'orange', unmounted: 'gold', 'empty-disk': 'blue', 'luks-closed': 'purple', 'lvm-grow': 'cyan',
};

const LsblkParser: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const [ text, setText ] = useState('');
  const [ selectedName, setSelectedName ] = useState<string | null>(null);
  const [ notice, contextHolder ] = message.useMessage();

  const result = useMemo(() => parseLsblk(text), [ text ]);
  const tableText = useMemo(() => formatDeviceTable(result.nodes), [ result ]);
  const selected = useMemo(
    () => result.nodes.find((n) => n.name === selectedName) || null,
    [ result, selectedName ],
  );
  const commands = useMemo(() => (selected ? getDeviceCommands(selected) : ''), [ selected ]);

  const copy = (value: string) => {
    copyTextToClipboard(value);
    notice.success(t('已复制'));
  };

  const issuesByDevice = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const i of result.issues) {
      const arr = map.get(i.device) || [];
      arr.push(i.code);
      map.set(i.device, arr);
    }
    return map;
  }, [ result ]);

  const columns: ColumnsType<LsblkNode> = [
    {
      title: 'NAME', dataIndex: 'name', key: 'name', width: 220,
      render: (_: unknown, n) => (
        <span style={{ fontFamily: 'monospace' }}>
          <span style={{ display: 'inline-block', width: n.depth * 16 }} />
          <span>{n.depth > 0 ? '└─ ' : ''}</span>
          <span>{n.name}</span>
        </span>
      ),
    },
    { title: 'SIZE', dataIndex: 'size', key: 'size', width: 90, render: (v: string) => v || '-' },
    { title: 'TYPE', dataIndex: 'type', key: 'type', width: 100, render: (v: string) => <Tag color={v === 'disk' ? 'blue' : v === 'part' ? 'green' : v === 'lvm' ? 'cyan' : v === 'crypt' ? 'purple' : 'default'}>{v || '-'}</Tag> },
    { title: 'FSTYPE', dataIndex: 'fstype', key: 'fstype', width: 130, render: (v: string) => v || <Text type="secondary">-</Text> },
    {
      title: 'MOUNTPOINTS', dataIndex: 'mountpoints', key: 'mountpoints', width: 190,
      render: (v: string[]) => (v.length > 0 ? <span style={{ fontFamily: 'monospace' }}>{v.join(', ')}</span> : <Text type="secondary">-</Text>),
    },
    {
      title: t('问题'), key: 'issues', width: 140,
      render: (_: unknown, n) => {
        const codes = issuesByDevice.get(n.name) || [];
        return codes.length === 0 ? <Text type="secondary">-</Text> : codes.map((c) => (
          <Tag key={c} color={ISSUE_COLORS[c] || 'orange'} style={{ marginBottom: 2 }}>
            {t(c === 'no-fs' ? '无文件系统' : c === 'unmounted' ? '未挂载' : c === 'empty-disk' ? '空磁盘' : c === 'luks-closed' ? 'LUKS 未打开' : 'LVM 扩容顺序')}
          </Tag>
        ));
      },
    },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      {contextHolder}
      <Alert
        type="info"
        showIcon
        message={t('lsblk 解析器')}
        description={t('粘贴 lsblk 输出，还原磁盘与分区结构，标出未挂载、未格式化的设备并给出处理命令')}
      />

      <Card
        size="small"
        title={t('粘贴 lsblk 输出')}
        extra={(
          <Space>
            <Button size="small" onClick={() => { setText(LSBLK_SAMPLE); setSelectedName(null); }}>{t('填入示例')}</Button>
            <Button size="small" onClick={() => { setText(''); setSelectedName(null); }}>{t('清空输入')}</Button>
          </Space>
        )}
      >
        <TextArea
          rows={9}
          value={text}
          placeholder={t('在此粘贴 lsblk 或 lsblk -f 的输出（含表头）')}
          style={{ fontFamily: 'monospace', fontSize: 12 }}
          onChange={(e) => { setText(e.target.value); setSelectedName(null); }}
        />
        <Text type="secondary" style={{ display: 'block', marginTop: 8, fontSize: 12 }}>
          {t('支持 lsblk、lsblk -f、lsblk -o NAME,SIZE,TYPE,FSTYPE,MOUNTPOINT 的输出（含树形连线）；建议在服务器上执行 lsblk -f 后整段粘贴，能看到文件系统与 UUID 列。')}
        </Text>
      </Card>

      {result.errors.length > 0 && text.trim() !== '' && (
        <Alert
          type="error"
          showIcon
          message={t('解析失败')}
          description={<ul style={{ margin: 0, paddingLeft: 18 }}>{result.errors.map((e) => <li key={e}>{t(e)}</li>)}</ul>}
        />
      )}

      {result.nodes.length > 0 && (
        <>
          <Card size="small" title={t('解析统计')}>
            <Space wrap size={[ 12, 8 ]}>
              <Tag color="blue">{t('设备总数')} {result.stats.total}</Tag>
              <Tag color="geekblue">{t('磁盘')} {result.stats.disks}</Tag>
              <Tag color="green">{t('分区')} {result.stats.parts}</Tag>
              <Tag color="cyan">{t('逻辑卷')} {result.stats.lvms}</Tag>
              <Tag color="lime">{t('已挂载')} {result.stats.mounted}</Tag>
              <Tag color="gold">{t('未挂载')} {result.stats.unmounted}</Tag>
            </Space>
          </Card>

          <Card size="small" title={t('设备结构')}>
            <Table<LsblkNode>
              size="small"
              rowKey="name"
              pagination={false}
              dataSource={result.nodes}
              columns={columns}
              scroll={{ x: 900 }}
              rowClassName={(n) => (n.name === selectedName ? 'ant-table-row-selected' : '')}
              onRow={(n) => ({
                onClick: () => setSelectedName(n.name),
                style: { cursor: 'pointer' },
              })}
            />
          </Card>

          <Card
            size="small"
            title={t('发现的问题')}
            extra={(
              <Button size="small" onClick={() => copy(result.issues.map((i) => `${i.device}: ${i.message}`).join('\n'))} disabled={result.issues.length === 0}>
                {t('复制问题列表')}
              </Button>
            )}
          >
            {result.issues.length === 0 ? (
              <Text type="success">{t('未发现明显问题')}</Text>
            ) : (
              <ul style={{ margin: 0, paddingLeft: 18 }}>
                {result.issues.map((i, idx) => (
                  <li key={`${i.code}-${i.device}-${idx}`} style={{ marginBottom: 4 }}>
                    <Tag color={ISSUE_COLORS[i.code] || 'orange'}>{i.device}</Tag>
                    <Text>{i.message}</Text>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card
            size="small"
            title={t('树形设备表')}
            extra={<Button size="small" onClick={() => copy(tableText)}>{t('复制设备表')}</Button>}
          >
            <TextArea readOnly rows={Math.min(14, Math.max(4, result.nodes.length + 2))} value={tableText} style={{ fontFamily: 'monospace', fontSize: 12 }} />
          </Card>

          <Card
            size="small"
            title={selected ? `${t('针对性命令')}：${selected.name}` : t('针对性命令')}
            extra={selected ? <Button type="primary" size="small" onClick={() => copy(commands)}>{t('复制命令')}</Button> : null}
          >
            {selected ? (
              <>
                <TextArea readOnly rows={14} value={commands} style={{ fontFamily: 'monospace', fontSize: 12 }} />
                <Text type="secondary" style={{ display: 'block', marginTop: 8, fontSize: 12 }}>
                  {t('格式化、删除分区、修复文件系统都会影响数据，执行前务必确认设备名；生产环境先做快照或备份。')}
                </Text>
              </>
            ) : (
              <Text type="secondary">{t('点击上方任意设备行，查看针对该设备的排查与处理命令。')}</Text>
            )}
          </Card>
        </>
      )}

      <Card size="small" title={t('解析说明')}>
        <Space direction="vertical" size={6}>
          <Text>{t('按表头列位置切分字段，因此 lsblk 的树形连线、缩进都不会影响解析；自定义 -o 列也能识别，前提是表头里包含 NAME、SIZE、TYPE 等列名。')}</Text>
          <Text>{t('TYPE 列含义：disk 物理磁盘、part 分区、lvm 逻辑卷、crypt LUKS 加密、raid* 软 RAID、loop 镜像文件挂载。')}</Text>
          <Text>{t('老版本 util-linux 只输出 MOUNTPOINT（单数），新版本是 MOUNTPOINTS（可多行），两种都支持。')}</Text>
          <Text>{t('分区没有 FSTYPE 说明还没格式化；有 FSTYPE 但没挂载点说明格式化过但没有挂载（或未写入 fstab）。')}</Text>
          <Text>{t('排查「磁盘满了」时配合 df -h、df -i 一起看，lsblk 只反映块设备结构，不反映使用率。')}</Text>
        </Space>
      </Card>
    </Space>
  );
};

export default LsblkParser;
