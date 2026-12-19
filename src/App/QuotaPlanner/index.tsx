import { Alert, Button, Card, Descriptions, Input, InputNumber, Radio, Select, Space, Tag, Typography, message } from 'antd';
import { useMemo, useState } from 'react';
import { copyTextToClipboard } from '../../lib';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import {
  DEFAULT_QUOTA_INPUT, buildQuotaCommands, computeQuotaPlan, formatFileCount, formatGB,
  validateQuotaInput,
} from './lib';
import type { InodeMode, QuotaFs, QuotaInput, QuotaVerdict } from './lib';

const { Text } = Typography;
const { TextArea } = Input;

const VERDICT_TEXT: Record<QuotaVerdict, string> = {
  ok: '容量与 inode 都够用',
  capacity: '容量先到顶',
  inode: 'inode 先到顶',
  both: '容量与 inode 都不足',
};

const trim = (v: number) => String(v).replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1');

const QuotaPlanner: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ input, setInput ] = useState<QuotaInput>(DEFAULT_QUOTA_INPUT);
  const [ notice, contextHolder ] = message.useMessage();

  const patch = (p: Partial<QuotaInput>) => setInput((cur) => ({ ...cur, ...p }));
  const errors = useMemo(() => validateQuotaInput(input), [ input ]);
  const plan = useMemo(() => computeQuotaPlan(input), [ input ]);
  const commands = useMemo(() => buildQuotaCommands(input, plan), [ input, plan ]);

  const copy = (text: string) => {
    copyTextToClipboard(text);
    notice.success(t('已复制'));
  };

  const verdictText = t(VERDICT_TEXT[plan.verdict]);
  const inodeSource = input.inodeMode === 'auto' ? t('自动估算') : t('手动填写');
  const detail = plan.verdict === 'ok'
    ? t('inode 暂时不是瓶颈，但仍建议定期用 df -i 观察。')
    : plan.verdict === 'capacity'
      ? `按平均 ${trim(input.avgFileSizeKB)}KB/文件计算，预计占用 ${formatGB(plan.avgUsageGB)}，超过配额总量 ${formatGB(plan.quotaTotalGB)}。`
      : plan.verdict === 'inode'
        ? `inode 余量为负（${formatFileCount(plan.inodeMargin)}），可补充单用户文件数或调大 inode 上限。`
        : `容量与 inode 均不足：预计占用 ${formatGB(plan.avgUsageGB)}，需要 inode ${formatFileCount(plan.requiredFiles)}，可用仅 ${formatFileCount(plan.inodeAvailable)}。`;

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      {contextHolder}
      <Alert
        type="info"
        showIcon
        message={t('文件系统配额估算')}
        description={t('按用户数、单用户配额与平均文件大小，估算容量与 inode 两条线的缺口，并给出配额设置命令')}
      />

      <Card size="small" title={t('配额规划')}>
        <Space direction="vertical" size={12} style={{ width: '100%' }}>
          <Space wrap size={[ 16, 12 ]}>
            <span>
              <label>{t('文件系统')} </label>
              <Select<QuotaFs> style={{ width: 100 }} value={input.fs} onChange={(v) => patch({ fs: v })} options={[ { value: 'ext4', label: 'ext4' }, { value: 'xfs', label: 'xfs' } ]} />
            </span>
            <span><label>{t('用户数')} </label><InputNumber<number> min={1} style={{ width: 100 }} value={input.users} onChange={(v) => patch({ users: Number(v ?? 1) })} /></span>
            <span><label>{t('单用户容量配额（GB）')} </label><InputNumber<number> min={1} style={{ width: 110 }} value={input.quotaPerUserGB} onChange={(v) => patch({ quotaPerUserGB: Number(v ?? 1) })} /></span>
            <span><label>{t('容量预留（%）')} </label><InputNumber<number> min={0} max={90} style={{ width: 90 }} value={input.reservePct} onChange={(v) => patch({ reservePct: Number(v ?? 0) })} /></span>
          </Space>
          <Space wrap size={[ 16, 12 ]}>
            <span><label>{t('单用户文件数')} </label><InputNumber<number> min={1} style={{ width: 120 }} value={input.filesPerUser} onChange={(v) => patch({ filesPerUser: Number(v ?? 1) })} /></span>
            <span><label>{t('平均文件大小（KB）')} </label><InputNumber<number> min={1} style={{ width: 120 }} value={input.avgFileSizeKB} onChange={(v) => patch({ avgFileSizeKB: Number(v ?? 1) })} /></span>
            <span>
              <label>{t('inode 上限')} </label>
              <Radio.Group
                size="small"
                value={input.inodeMode}
                optionType="button"
                onChange={(e) => patch({ inodeMode: e.target.value as InodeMode })}
                options={[ { value: 'auto', label: t('自动估算') }, { value: 'manual', label: t('手动填写') } ]}
              />
            </span>
            <span>
              <InputNumber<number> min={1} style={{ width: 130 }} disabled={input.inodeMode !== 'manual'} value={input.inodeLimit} onChange={(v) => patch({ inodeLimit: Number(v ?? 1) })} />
            </span>
          </Space>
          <Space wrap size={[ 16, 12 ]}>
            <span><label>{t('目标挂载点')} </label><Input style={{ width: 180, fontFamily: 'monospace' }} value={input.mountPoint} onChange={(e) => patch({ mountPoint: e.target.value })} /></span>
            <span><label>{t('设备（生成 mkfs 命令用）')} </label><Input style={{ width: 200, fontFamily: 'monospace' }} value={input.device} onChange={(e) => patch({ device: e.target.value })} /></span>
          </Space>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('自动估算按 ext4 默认的每 16KB 数据 1 个 inode 折算；xfs 的 inode 是动态分配的，这里的数字仅用于对比「需要多少」与「大致能有多少」。')}
          </Text>
        </Space>
      </Card>

      {errors.length > 0 && (
        <Alert
          type="error"
          showIcon
          message={t('参数有误')}
          description={<ul style={{ margin: 0, paddingLeft: 18 }}>{errors.map((e) => <li key={e}>{t(e)}</li>)}</ul>}
        />
      )}

      <Card
        size="small"
        title={<span>{t('估算结果')} <Tag color="blue">{inodeSource}</Tag></span>}
      >
        <Space direction="vertical" size={12} style={{ width: '100%' }}>
          <Alert type={plan.verdict === 'ok' ? 'success' : 'warning'} showIcon message={`${t('结论')}：${verdictText}`} />
          <Descriptions bordered size="small" column={3}>
            <Descriptions.Item label={tt('需要的物理容量（含预留 {pct}%）', { pct: trim(input.reservePct) })}>{formatGB(plan.neededPhysicalGB)}</Descriptions.Item>
            <Descriptions.Item label={t('配额总量')}>{formatGB(plan.quotaTotalGB)} · {trim(input.users)} {t('用户')} × {trim(input.quotaPerUserGB)} GB</Descriptions.Item>
            <Descriptions.Item label={t('预计文件总数')}>{formatFileCount(plan.requiredFiles)}</Descriptions.Item>
            <Descriptions.Item label={t('按平均大小占用')}>{formatGB(plan.avgUsageGB)}</Descriptions.Item>
            <Descriptions.Item label={t('可用 inode（估算）')}>{formatFileCount(plan.inodeAvailable)}</Descriptions.Item>
            <Descriptions.Item label={t('inode 余量')}>{formatFileCount(plan.inodeMargin)}</Descriptions.Item>
          </Descriptions>
          <div>
            <Text strong>{t('容量与 inode 谁先到顶')}</Text>
            <div style={{ marginTop: 4 }}>
              {`按平均 ${trim(input.avgFileSizeKB)}KB/文件计算，容量侧最多容纳 ${formatFileCount(plan.capacityFiles)} 个文件（可用 inode ${formatFileCount(plan.inodeAvailable)}）。`}
            </div>
            <Text type="secondary">{detail}</Text>
          </div>
        </Space>
      </Card>

      <Card
        size="small"
        title={`${t('配额设置命令')}（${input.fs}）`}
        extra={<Button type="primary" size="small" onClick={() => copy(commands)}>{t('复制命令')}</Button>}
      >
        <TextArea readOnly rows={18} value={commands} style={{ fontFamily: 'monospace', fontSize: 12 }} />
      </Card>

      <Card size="small" title={t('计算说明')}>
        <Space direction="vertical" size={6}>
          <Text>{t('磁盘配额管的是「块」和「inode」两条线：块配额限制容量，inode 配额限制文件数量，两者必须一起设。')}</Text>
          <Text>{t('ext4 的 inode 数量在 mkfs 时确定，默认每 16KB 数据一个 inode；小文件密集型业务（邮件、缓存、容器镜像层）应在建盘时用 -i 或 -N 调整。')}</Text>
          <Text>{t('xfs 的 inode 动态分配，配额通过 xfs_quota 管理，可用 project quota 按项目目录而非用户限制。')}</Text>
          <Text>{t('预留比例用于快照（LVM/ZFS）、日志与临时文件；如果文件系统同时承载系统日志，预留至少 10%。')}</Text>
          <Text>{t('配额只在挂载时启用 usrquota/grpquota 才生效，写入 /etc/fstab 后才可长期生效，remount 只是临时方案。')}</Text>
          <Text>{t('排查「空间够但写不进去」时，同时看 df -h 与 df -i，再检查 repquota 里是否有单个用户触顶。')}</Text>
        </Space>
      </Card>
    </Space>
  );
};

export default QuotaPlanner;
