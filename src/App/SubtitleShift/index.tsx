import { Alert, Button, Card, Collapse, Descriptions, InputNumber, Space, Tag, Typography, message } from 'antd';
import { DownloadOutlined, UploadOutlined } from '@ant-design/icons';
import { useMemo, useRef, useState } from 'react';
import { useLocale } from '../../hook/locale-context';
import { saveBytesFile } from '../../lib/tauri';
import { ss, ssT } from './lang';
import {
  decodeSubtitleBytes,
  encodeSubtitleText,
  formatOffset,
  formatRangeTime,
  shiftSubtitle,
  suggestFileName,
} from './lib';
import type { SubFormat } from './lib';

const { Text } = Typography;

const PREVIEW_LINES = 60;
const QUICK_OFFSETS = [ -5, -1, -0.5, 0.5, 1, 5 ];
const FORMAT_LABEL: Record<SubFormat, string> = {
  srt: 'SRT',
  vtt: 'WebVTT',
  ass: 'ASS / SSA',
};

const readFileBytes = async (f: File): Promise<Uint8Array> => {
  if (typeof f.arrayBuffer === 'function') return new Uint8Array(await f.arrayBuffer());
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(new Uint8Array(fr.result as ArrayBuffer));
    fr.onerror = () => reject(fr.error ?? new Error('读取文件失败'));
    fr.readAsArrayBuffer(f);
  });
};

const SubtitleShiftPage: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => ss(locale, zh);
  const tt = (zh: string, v?: Record<string, string | number>) => ssT(locale, zh, v);

  const inputRef = useRef<HTMLInputElement>(null);
  const [ fileName, setFileName ] = useState('');
  const [ encoding, setEncoding ] = useState('');
  const [ bom, setBom ] = useState(false);
  const [ text, setText ] = useState<string | null>(null);
  const [ offset, setOffset ] = useState(0);
  const [ error, setError ] = useState<string | null>(null);
  const [ dragging, setDragging ] = useState(false);
  const [ notice, contextHolder ] = message.useMessage();

  const result = useMemo(
    () => (text === null ? null : shiftSubtitle(text, offset, fileName)),
    [ text, offset, fileName ],
  );

  const analyze = async (f: File) => {
    setError(null);
    setText(null);
    try {
      const bytes = await readFileBytes(f);
      const decoded = decodeSubtitleBytes(bytes);
      setFileName(f.name);
      setEncoding(decoded.encoding);
      setBom(decoded.bom);
      setText(decoded.text);
    } catch (err) {
      setFileName(f.name);
      setError(String((err as Error)?.message ?? err));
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

  const download = async () => {
    if (!result || !result.text) return;
    const ext = fileName.toLowerCase().match(/\.(srt|vtt|ass|ssa)$/)?.[1] ?? '';
    const ok = await saveBytesFile(
      suggestFileName(fileName || 'subtitle', offset),
      encodeSubtitleText(result.text, bom),
      { title: t('保存偏移后的文件'), filterName: t('字幕文件'), extensions: ext ? [ ext ] : [ 'srt', 'ass', 'vtt' ] },
    );
    if (ok) notice.success(t('已导出偏移后的文件'));
  };

  const summaryText = (): string => {
    if (!result) return '';
    if (result.total === 0) return t('没有找到时间码, 确认选的是 SRT / VTT / ASS 字幕文件');
    if (result.dropped > 0 && result.clamped > 0) {
      return tt('删除 {dropped} 条, 起点截到 0 共 {clamped} 条', { dropped: result.dropped, clamped: result.clamped });
    }
    if (result.dropped > 0) return tt('删除 {dropped} 条 (整条落到 0 之前)', { dropped: result.dropped });
    if (result.clamped > 0) return tt('起点截到 0 共 {clamped} 条', { clamped: result.clamped });
    return t('没有字幕被截断或删除');
  };

  const rangeText = result && result.firstStartMs !== null && result.lastEndMs !== null
    ? `${formatRangeTime(result.firstStartMs)} – ${formatRangeTime(result.lastEndMs)}`
    : '—';

  const resultItems = result ? [
    {
      key: 'format',
      label: t('格式'),
      children: (
        <Space size={6} wrap>
          <Tag color="blue">{FORMAT_LABEL[result.format]}</Tag>
          {encoding && <Text type="secondary" style={{ fontSize: 12 }}>{tt('原编码: {enc}', { enc: encoding })}</Text>}
        </Space>
      ),
    },
    { key: 'total', label: t('字幕条数'), children: <Text style={{ fontFamily: 'monospace' }}>{String(result.total)}</Text> },
    { key: 'range', label: t('偏移后范围'), children: <Text style={{ fontFamily: 'monospace' }}>{rangeText}</Text> },
    {
      key: 'offset',
      label: t('偏移量'),
      children: <Text style={{ fontFamily: 'monospace' }}>{tt('{v} 秒', { v: formatOffset(offset) })}</Text>,
    },
    {
      key: 'tip',
      label: t('提示'),
      span: 2,
      children: <Text type={result.total === 0 ? 'danger' : undefined}>{summaryText()}</Text>,
    },
  ] : [];

  const preview = result ? result.text.split('\n').slice(0, PREVIEW_LINES).join('\n') : '';

  const faqItems = [
    {
      key: 'missing',
      label: t('为什么有的字幕不见了？'),
      children: (
        <Text type="secondary">
          {t('偏移量是负数并且比某条字幕的终点还大, 那一条就整条落到 0 之前, 只能删除。结果栏会报条数; 如果删得太多, 说明偏移量填反了或填大了。')}
        </Text>
      ),
    },
    {
      key: 'fps',
      label: t('和换帧率是一回事吗？'),
      children: (
        <Text type="secondary">
          {t('不是。这里只是给所有时间码加减一个常数, 适合「整体差几秒」。如果是 23.976 和 25 帧之间的速度差, 越到后面偏得越多, 要按帧率比例换算。')}
        </Text>
      ),
    },
    {
      key: 'ass',
      label: t('ASS 的字幕偏移后样式还在吗？'),
      children: (
        <Text type="secondary">
          {t('在。原文件按原格式输出, 只改时间码, 样式表、定位和特效都不动。')}
        </Text>
      ),
    },
    {
      key: 'upload',
      label: t('文件会上传吗？'),
      children: (
        <Text type="secondary">
          {t('不会。读取和计算都在浏览器里完成, 页面不发上传请求。')}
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
        message={t('字幕时间轴偏移')}
        description={t('字幕比画面早了或晚了几秒时，给整条时间轴加减同一个数。文件在浏览器里处理，原格式输出，不上传。')}
      />

      <Card size="small" title={t('文件与偏移量')}>
        <Space direction="vertical" size={12} style={{ width: '100%' }}>
          <input
            ref={inputRef}
            type="file"
            accept=".srt,.ass,.ssa,.vtt,text/plain"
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
              <Button type="primary" icon={<UploadOutlined />} onClick={() => inputRef.current?.click()}>
                {t('选择字幕文件')}
              </Button>
              <Text type="secondary" style={{ fontSize: 12 }}>{t('字幕文件（.srt / .ass / .ssa / .vtt）')}</Text>
              <Text type="secondary" style={{ fontSize: 12 }}>{t('UTF-8、GBK、带 BOM 的文件都能读；输出保持原格式。也可把文件拖到这里。')}</Text>
            </Space>
          </div>
          {fileName ? (
            <Text style={{ fontSize: 12 }}>{tt('已选择: {name}', { name: fileName })}</Text>
          ) : (
            <Text type="secondary" style={{ fontSize: 12 }}>{t('还没有选择文件。')}</Text>
          )}
          {error && <Alert type="error" showIcon message={t('读不出来')} description={error} />}

          <Space size={8} wrap>
            <Text strong>{t('偏移量（秒）')}</Text>
            <InputNumber
              value={offset}
              step={0.1}
              onChange={(v) => setOffset(typeof v === 'number' ? v : 0)}
              style={{ width: 150 }}
              addonAfter="s"
            />
            <Space size={4} wrap>
              {QUICK_OFFSETS.map((v) => (
                <Button key={v} size="small" onClick={() => setOffset(v)}>
                  {v > 0 ? `+${v}` : String(v)}
                </Button>
              ))}
            </Space>
          </Space>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('正数把字幕往后推，负数提前。字幕比声音晚出现就填负数。')}
          </Text>
        </Space>
      </Card>

      <Card
        size="small"
        title={t('结果')}
        extra={<Button size="small" type="primary" icon={<DownloadOutlined />} onClick={download}>{t('下载偏移后的文件')}</Button>}
      >
        {result ? (
          <Descriptions size="small" bordered column={{ xs: 1, sm: 1, md: 2, lg: 2 }} items={resultItems} />
        ) : (
          <Text type="secondary">{t('选择字幕文件后这里会显示偏移结果。')}</Text>
        )}
      </Card>

      {result && (
        <Card size="small" title={t('预览')}>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('下面是偏移结果的前 60 行，完整文件点「下载」。')}
          </Text>
          <pre style={{ marginTop: 8, maxHeight: 420, overflow: 'auto', fontSize: 12, fontFamily: 'monospace' }}>
            {preview}
          </pre>
        </Card>
      )}

      <Card size="small" title={t('怎么算的')}>
        <Space direction="vertical" size={8} style={{ width: '100%' }}>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('每一条字幕的起点和终点都加上同一个偏移量，其余内容不动：顺序不变，原本重叠的仍然重叠，样式（ASS）原样保留。')}
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('偏移到 0 之前的部分会被处理掉：起点变成负数的截到 0，整条都在 0 之前的直接删除。结果栏会写清楚截了几条、删了几条，不会悄悄丢。')}
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('时间码精度跟原文件一致：SRT 和 VTT 是毫秒，ASS 是厘秒（10 毫秒）。输出统一为 UTF-8，原来带 BOM 的会保留 BOM。')}
          </Text>
        </Space>
      </Card>

      <Card size="small" title={t('常见问题')}>
        <Collapse ghost size="small" items={faqItems} />
      </Card>
    </Space>
  );
};

export default SubtitleShiftPage;
