import { Alert, Button, Card, Collapse, Descriptions, Space, Spin, Table, Tag, Typography, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { CopyOutlined, FileSearchOutlined } from '@ant-design/icons';
import { useRef, useState } from 'react';
import { useLocale } from '../../hook/locale-context';
import { copyTextToClipboard } from '../../lib';
import { mi, miT } from './lang';
import {
  blobToSource,
  formatBitrate,
  formatBytes,
  formatDuration,
  parseMediaFile,
} from './lib';
import type { MediaInfo, TrackInfo, TrackKind } from './lib';

const { Text } = Typography;

const KIND_KEY: Record<TrackKind, string> = {
  video: '视频',
  audio: '音频',
  subtitle: '字幕',
  other: '其它',
};
const KIND_COLOR: Record<TrackKind, string> = {
  video: 'blue',
  audio: 'green',
  subtitle: 'purple',
  other: 'default',
};

const MediaInfoPage: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => mi(locale, zh);
  const tt = (zh: string, v?: Record<string, string | number>) => miT(locale, zh, v);

  const inputRef = useRef<HTMLInputElement>(null);
  const reqId = useRef(0);
  const [ fileName, setFileName ] = useState('');
  const [ loading, setLoading ] = useState(false);
  const [ error, setError ] = useState<string | null>(null);
  const [ info, setInfo ] = useState<MediaInfo | null>(null);
  const [ dragging, setDragging ] = useState(false);
  const [ notice, contextHolder ] = message.useMessage();

  const analyze = async (f: File) => {
    const id = ++reqId.current;
    setFileName(f.name);
    setLoading(true);
    setError(null);
    setInfo(null);
    try {
      const res = await parseMediaFile(blobToSource(f));
      if (id !== reqId.current) return;
      setInfo(res);
      if (res.tracks.length === 0) setError(t('没有在索引里找到轨道信息'));
    } catch (err) {
      if (id !== reqId.current) return;
      setError(t('读不出来') + ': ' + String((err as Error)?.message ?? err));
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  };

  const onInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ?? [];
    if (files.length > 0) await analyze(files[0]);
    e.target.value = '';
  };

  const onDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const files = e.dataTransfer?.files ?? [];
    if (files.length > 0) await analyze(files[0]);
  };

  const buildReport = (m: MediaInfo): string => {
    const lines: string[] = [
      `文件: ${fileName}`,
      `${t('容器')}: ${m.container}`,
      `${t('文件大小')}: ${formatBytes(m.fileSize)}`,
      `${t('总时长')}: ${formatDuration(m.durationSec)}`,
      `${t('总码率')}: ${formatBitrate(m.totalBitrateMbps)}`,
      `${t('轨道数')}: ${m.tracks.length}`,
    ];
    m.tracks.forEach((tr, i) => {
      const parts = [ `[${t(KIND_KEY[tr.kind])}] ${tr.codec} (${tr.codecId})` ];
      if (tr.params.length > 0) parts.push(tr.params.join(' · '));
      if (tr.hdr) parts.push('HDR');
      if (tr.bitrateMbps) parts.push(formatBitrate(tr.bitrateMbps));
      if (tr.language) parts.push(tr.language);
      lines.push(`  #${i + 1} ${parts.join(' | ')}`);
    });
    return lines.join('\n');
  };

  const copyReport = async () => {
    if (!info) return;
    try {
      await copyTextToClipboard(buildReport(info));
      notice.success(t('已复制文本信息'));
    } catch (err) {
      notice.error(t('复制失败') + ': ' + String((err as Error)?.message ?? err));
    }
  };

  const overviewItems = info ? [
    { key: 'container', label: t('容器'), value: info.container },
    { key: 'size', label: t('文件大小'), value: formatBytes(info.fileSize) },
    { key: 'duration', label: t('总时长'), value: formatDuration(info.durationSec) },
    { key: 'bitrate', label: t('总码率'), value: formatBitrate(info.totalBitrateMbps) },
    { key: 'tracks', label: t('轨道数'), value: String(info.tracks.length) },
  ].map((d) => ({ key: d.key, label: d.label, children: <Text style={{ fontFamily: 'monospace' }}>{d.value}</Text> })) : [];

  const columns: ColumnsType<TrackInfo> = [
    {
      title: t('类型'),
      dataIndex: 'kind',
      width: 90,
      render: (v: TrackKind) => <Tag color={KIND_COLOR[v]}>{t(KIND_KEY[v])}</Tag>,
    },
    {
      title: t('编码'),
      dataIndex: 'codec',
      render: (v: string, row: TrackInfo) => (
        <Space direction="vertical" size={0}>
          <Text strong>{v}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>{row.codecId}</Text>
        </Space>
      ),
    },
    {
      title: t('参数'),
      dataIndex: 'params',
      render: (v: string[], row: TrackInfo) => (
        <Space size={4} wrap>
          {row.hdr && <Tag color="magenta">HDR</Tag>}
          {v.length > 0 ? <Text style={{ fontFamily: 'monospace', fontSize: 12 }}>{v.join(' · ')}</Text> : <Text type="secondary">—</Text>}
        </Space>
      ),
    },
    {
      title: t('码率'),
      dataIndex: 'bitrateMbps',
      align: 'right',
      width: 130,
      render: (v?: number) => <Text style={{ fontFamily: 'monospace' }}>{v ? formatBitrate(v) : '—'}</Text>,
    },
    {
      title: t('语言'),
      dataIndex: 'language',
      width: 90,
      render: (v?: string) => <Text style={{ fontFamily: 'monospace', fontSize: 12 }}>{v || '—'}</Text>,
    },
  ];

  const faqItems = [
    {
      key: 'upload',
      label: t('文件会上传吗？'),
      children: (
        <Text type="secondary">
          {t('不会。页面只用 File.slice 读取文件头和索引, 没有任何上传请求。')}
        </Text>
      ),
    },
    {
      key: 'mkv',
      label: t('为什么 MKV 的单轨码率是空的？'),
      children: (
        <Text type="secondary">
          {t('MKV 不把每条轨的字节数集中写在索引里, 块大小散落在 Cluster 中。要精确算单轨码率得扫完整片, 这里只给总码率。MP4 的采样表里有样本大小, 所以能算出单轨。')}
        </Text>
      ),
    },
    {
      key: 'mp4',
      label: t('为什么有的 MP4 读不出轨道？'),
      children: (
        <Text type="secondary">
          {t('常见三种: 文件没下载完整; 用了分片 MP4 (moof) 而索引里没有完整轨道表; moov 损坏。页面会给出具体提示, 不会一直转圈。')}
        </Text>
      ),
    },
    {
      key: 'hdr',
      label: t('能看是不是 HDR 吗？'),
      children: (
        <Text type="secondary">
          {t('能看色彩标记: BT.2020、PQ (ST 2084) 或 HLG 会标出来, 并给一个 HDR 标记。它说明文件声明了 HDR 色彩, 不等于验证了每一帧; 杜比视界的动态元数据不在这里展开。')}
        </Text>
      ),
    },
    {
      key: 'support',
      label: t('支持哪些容器？'),
      children: (
        <Text type="secondary">
          {t('目前是 MP4、MOV、MKV 与 WebM。TS、AVI、RMVB 没有做; 如果只是想知道编码, 用桌面播放器的媒体信息面板更省事。')}
        </Text>
      ),
    },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      {contextHolder}
      <Alert
        type="info"
        showIcon
        message={t('媒体轨道信息')}
        description={t('选一个视频文件, 读出里面有几条轨、什么编码、分辨率、帧率、码率和语言。只读容器索引, 不读画面, 也不上传。')}
      />

      <Card size="small" title={t('选择文件')}>
        <Space direction="vertical" size={12} style={{ width: '100%' }}>
          <input
            ref={inputRef}
            type="file"
            accept=".mp4,.mov,.mkv,.webm,video/mp4,video/quicktime,video/x-matroska,video/webm"
            style={{ display: 'none' }}
            onChange={onInputChange}
          />
          <div
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            style={{
              border: `1px dashed ${dragging ? '#1677ff' : '#d9d9d9'}`,
              borderRadius: 8,
              padding: 20,
              textAlign: 'center',
              background: dragging ? '#f0f7ff' : 'transparent',
            }}
          >
            <Space direction="vertical" size={8} align="center">
              <Button type="primary" icon={<FileSearchOutlined />} onClick={() => inputRef.current?.click()}>
                {t('选择文件')}
              </Button>
              <Text type="secondary" style={{ fontSize: 12 }}>{t('视频文件 (.mp4 / .mov / .mkv / .webm)')}</Text>
              <Text type="secondary" style={{ fontSize: 12 }}>{t('支持 MP4、MOV、MKV 与 WebM。文件只在本机读取，不会上传。也可把文件拖到这里。')}</Text>
            </Space>
          </div>
          {loading ? (
            <Space align="center"><Spin size="small" /><Text>{t('正在解析索引...')}</Text></Space>
          ) : fileName ? (
            <Text style={{ fontSize: 12 }}>{tt('已选择: {name}', { name: fileName })}</Text>
          ) : (
            <Text type="secondary" style={{ fontSize: 12 }}>{t('还没有选择文件。')}</Text>
          )}
          {error && <Alert type="error" showIcon message={t('读不出来')} description={error} />}
        </Space>
      </Card>

      {info && (
        <>
          <Card
            size="small"
            title={t('概览')}
            extra={<Button size="small" icon={<CopyOutlined />} onClick={copyReport}>{t('复制文本信息')}</Button>}
          >
            <Descriptions size="small" bordered column={{ xs: 1, sm: 1, md: 2, lg: 2 }} items={overviewItems} />
          </Card>

          <Card size="small" title={t('轨道列表')}>
            <Table<TrackInfo>
              size="small"
              rowKey={(_, i) => String(i)}
              pagination={false}
              columns={columns}
              dataSource={info.tracks}
              locale={{ emptyText: t('索引里没有轨道') }}
              scroll={{ x: 'max-content' }}
            />
          </Card>
        </>
      )}

      <Card size="small" title={t('读什么，不读什么')}>
        <Space direction="vertical" size={8} style={{ width: '100%' }}>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('MP4 与 MOV 读 moov 里的轨道表、采样表与色彩标记; MKV 与 WebM 读 Tracks 与 Info 元素。两者都只取索引, 不解析任何一帧, 所以没有缩略图、没有逐帧码率曲线, 也不判断画质。')}
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('单轨码率: MP4 用采样表里的样本大小除以轨道时长; MKV 的块大小分散在 Cluster 里, 要读完整片才能精确统计, 所以只给总码率。帧率对 MP4 是「样本数 ÷ 时长」, 对 MKV 取 DefaultDuration, 都是平均值或标称值。')}
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('色彩一栏来自 colr 或 MKV 的 Colour 标记, 只能说明文件声明了什么, 不代表画面实际就是这样。杜比视界的逐层元数据、MaxCLL/MaxFALL 不在这里展开。')}
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('读的是容器里的索引, 不是整片画面。40 GB 的文件也只读索引, 不碰媒体数据, 所以结果出来得很快, 代价是看不到逐帧统计。')}
          </Text>
        </Space>
      </Card>

      <Card size="small" title={t('常见问题')}>
        <Collapse ghost size="small" items={faqItems} />
      </Card>
    </Space>
  );
};

export default MediaInfoPage;
