import { Alert, Button, Card, Checkbox, Input, Radio, Space, Tag, Typography, message } from 'antd';
import { useMemo, useState } from 'react';
import { copyTextToClipboard } from '../../lib';
import { useLocale } from '../../hook/locale-context';
import { u } from './lang';
import {
  ALL_GROUP_KEYS, DEFAULT_FILTER_OPTIONS, DMESG_SAMPLE, KEYWORD_GROUPS, TOTAL_KEYWORDS,
  buildDmesgCommand, buildHighlightPattern, countKeywords, filterDmesg,
} from './lib';
import type { DmesgEntry, FilterOptions, LevelFilter } from './lib';

const { Text } = Typography;
const { TextArea } = Input;

const LEVEL_COLORS: Record<string, string> = {
  emerg: 'red', alert: 'red', crit: 'volcano', err: 'error', warn: 'warning', notice: 'blue', info: 'default', debug: 'default',
};

const DmesgFilter: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const [ log, setLog ] = useState('');
  const [ opts, setOpts ] = useState<FilterOptions>(DEFAULT_FILTER_OPTIONS);
  const [ notice, contextHolder ] = message.useMessage();

  const result = useMemo(() => filterDmesg(log, opts), [ log, opts ]);
  const commands = useMemo(() => buildDmesgCommand(opts), [ opts ]);
  const highlight = useMemo(() => buildHighlightPattern(opts), [ opts ]);
  const keywordCount = useMemo(() => countKeywords(opts), [ opts ]);

  const patch = (p: Partial<FilterOptions>) => setOpts((cur) => ({ ...cur, ...p }));
  const copy = (value: string) => {
    copyTextToClipboard(value);
    notice.success(t('已复制'));
  };
  const toggleGroup = (key: string, checked: boolean) => {
    setOpts((cur) => ({
      ...cur,
      enabledGroups: checked
        ? Array.from(new Set([ ...cur.enabledGroups, key ]))
        : cur.enabledGroups.filter((k) => k !== key),
    }));
  };

  const highlightLine = (line: string) => {
    if (!highlight) return line;
    const parts = line.split(highlight);
    return parts.map((part, i) => (i % 2 === 1 ? <mark key={i} style={{ padding: 0 }}>{part}</mark> : <span key={i}>{part}</span>));
  };

  const renderEntry = (entry: DmesgEntry, idx: number) => (
    <div key={idx} style={{ fontFamily: 'monospace', fontSize: 12, padding: '4px 6px', borderBottom: '1px solid #f0f0f0', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
      {entry.level && <Tag color={LEVEL_COLORS[entry.level] || 'default'} style={{ marginRight: 6 }}>{entry.level}</Tag>}
      {entry.count > 1 && <Tag color="blue" style={{ marginRight: 6 }}>×{entry.count}</Tag>}
      {entry.groups.map((g) => {
        const group = KEYWORD_GROUPS.find((x) => x.key === g);
        return group ? <Tag key={g} color="purple" style={{ marginRight: 4 }}>{t(group.label)}</Tag> : null;
      })}
      <span>{highlightLine(entry.raw)}</span>
    </div>
  );

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      {contextHolder}
      <Alert
        type="info"
        showIcon
        message={t('dmesg 关键字过滤')}
        description={t('粘贴内核日志，按 OOM、IO 错误、链路抖动、调用栈等关键字高亮筛选，并生成过滤命令')}
      />

      <Card
        size="small"
        title={<span>{t('关键字分组')} <Tag color="blue">{keywordCount} {t('个关键字')}</Tag></span>}
        extra={(
          <Space>
            <Button size="small" onClick={() => patch({ enabledGroups: ALL_GROUP_KEYS })}>{t('全部选中')}</Button>
            <Button size="small" onClick={() => patch({ enabledGroups: [] })}>{t('全部取消')}</Button>
          </Space>
        )}
      >
        <Space direction="vertical" size={10} style={{ width: '100%' }}>
          {KEYWORD_GROUPS.map((g) => (
            <div key={g.key}>
              <Checkbox
                checked={opts.enabledGroups.includes(g.key)}
                onChange={(e) => toggleGroup(g.key, e.target.checked)}
              >
                <Text strong>{t(g.label)}</Text>
                <Text type="secondary" style={{ fontSize: 12, marginLeft: 8 }}>{t(g.desc)}</Text>
                <Tag style={{ marginLeft: 8 }}>{g.keywords.length}</Tag>
              </Checkbox>
              <div style={{ marginLeft: 24, marginTop: 2 }}>
                {g.keywords.map((kw) => (
                  <Tag key={kw} color={opts.enabledGroups.includes(g.key) ? 'blue' : 'default'} style={{ fontFamily: 'monospace', fontSize: 11, marginBottom: 2 }}>
                    {kw}
                  </Tag>
                ))}
              </div>
            </div>
          ))}
          <div style={{ marginTop: 4 }}>
            <div style={{ marginBottom: 4 }}>{t('自定义关键字（换行或逗号分隔，配合「正则」可写捕获模式）')}</div>
            <TextArea
              rows={2}
              value={opts.customKeywords}
              placeholder={t('例如：eth0|enp3s0 或 nvme0n1')}
              style={{ fontFamily: 'monospace', fontSize: 12 }}
              onChange={(e) => patch({ customKeywords: e.target.value })}
            />
          </div>
          <Space wrap size={[ 16, 8 ]}>
            <Checkbox checked={opts.regexMode} onChange={(e) => patch({ regexMode: e.target.checked })}>{t('正则模式')}</Checkbox>
            <Checkbox checked={opts.dedup} onChange={(e) => patch({ dedup: e.target.checked })}>{t('相同内容去重')}</Checkbox>
            <Radio.Group
              size="small"
              optionType="button"
              value={opts.minLevel}
              onChange={(e) => patch({ minLevel: e.target.value as LevelFilter })}
              options={[
                { value: 'all', label: t('全部级别') },
                { value: 'warn', label: t('warn 及以上') },
                { value: 'err', label: t('err 及以上') },
              ]}
            />
          </Space>
        </Space>
      </Card>

      <Card
        size="small"
        title={t('日志内容')}
        extra={(
          <Space>
            <Button size="small" onClick={() => setLog(DMESG_SAMPLE)}>{t('填入示例')}</Button>
            <Button size="small" onClick={() => setLog('')}>{t('清空日志')}</Button>
          </Space>
        )}
      >
        <TextArea
          rows={8}
          value={log}
          placeholder={t('粘贴 dmesg -T 或 journalctl -k 的输出')}
          style={{ fontFamily: 'monospace', fontSize: 12 }}
          onChange={(e) => setLog(e.target.value)}
        />
      </Card>

      {(log.trim() !== '' || result.matchedLines > 0) && (
        <Card size="small" title={t('过滤结果')}>
          <Space wrap size={[ 8, 8 ]} style={{ marginBottom: 10 }}>
            <Tag>{t('总行数')} {result.totalLines}</Tag>
            <Tag color="blue">{t('匹配')} {result.matchedLines}</Tag>
            <Tag color="green">{t('去重后')} {result.uniqueLines}</Tag>
            <Tag color="gold">{t('去掉重复')} {result.duplicateRemoved}</Tag>
            <Tag>{TOTAL_KEYWORDS} {t('内置关键字')}</Tag>
          </Space>
          {result.entries.length === 0 ? (
            <Text type="secondary">{log.trim() === '' ? t('请粘贴日志内容') : t('没有匹配到任何日志行')}</Text>
          ) : (
            <div style={{ maxHeight: 420, overflow: 'auto', border: '1px solid #f0f0f0', borderRadius: 4 }}>
              {result.entries.map(renderEntry)}
            </div>
          )}
        </Card>
      )}

      <Card
        size="small"
        title={t('在服务器上直接过滤')}
        extra={<Button size="small" onClick={() => copy(commands)}>{t('复制命令')}</Button>}
      >
        <TextArea readOnly rows={12} value={commands} style={{ fontFamily: 'monospace', fontSize: 12 }} />
        <Text type="secondary" style={{ display: 'block', marginTop: 8, fontSize: 12 }}>
          {t('dmesg 缓冲区大小有限，机器跑久了历史日志会被覆盖；需要回溯请用 journalctl -k -b -1（上一次启动）或 rsyslog 落盘的 /var/log/kern.log。')}
        </Text>
      </Card>

      <Card size="small" title={t('使用说明')}>
        <Space direction="vertical" size={6}>
          <Text>{t('级别前缀兼容两种格式：<4> 这种原始标记，以及 dmesg -x 输出的 kern:err: 形式。')}</Text>
          <Text>{t('默认不区分大小写；勾选「正则模式」后自定义关键字会按正则解释，写错会静默不匹配，注意先小范围验证。')}</Text>
          <Text>{t('去重按「去掉时间戳后的内容」判断，适合被刷屏的重复报错；排查首次出现时间时应关闭去重。')}</Text>
          <Text>{t('看到 Out of memory / Killed process 说明内核真的杀过进程，需同时检查 cgroup 限制与 swap。')}</Text>
          <Text>{t('看到 I/O error 与 EXT4-fs error 应尽快备份数据并做坏道检测，不要只重启了事。')}</Text>
          <Text>{t('看到 Call Trace / BUG: / general protection fault 属于内核异常，建议升级内核或驱动，并保留完整日志。')}</Text>
        </Space>
      </Card>
    </Space>
  );
};

export default DmesgFilter;
