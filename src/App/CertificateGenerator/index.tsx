// 奖状生成器: 页面 (底图选择 / 内容表单 / 落款与印章 / 预览 / 导出 PNG / 打印)
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Button, Card, Input, Segmented, Space, Switch, message, theme } from 'antd';
import { DeleteOutlined, DownloadOutlined, PrinterOutlined, UploadOutlined } from '@ant-design/icons';
import { toPng } from 'html-to-image';
import { useLocale } from '../../hook/locale-context';
import { savePngFile } from '../../lib/tauri';
import { printHtml } from '../../lib/print';
import {
  CERT_SIZES, DEFAULT_TEMPLATE_ID, EXPORT_PIXEL_RATIO, IMAGE_MAX_BYTES, IMAGE_MAX_CHARS, SEAL_MAX_CHARS,
  TEMPLATES, type CertDoc, type CertField, type CertOrientation, type CertTemplate,
} from './data';
import {
  certFileName, defaultCertDoc, firstTemplateId, templateById, templatesByOrientation,
} from './lib';
import { cg, cgT } from './lang';
import { CertPreview, CertTemplateBackground } from './preview';

/** 预览缩放大厅: 设计稿保持固定像素, 按容器宽度等比缩放 (导出节点不受外层 transform 影响) */
const PreviewStage = ({ width, height, children }: { width: number; height: number; children: ReactNode }) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => {
      const cw = (el.clientWidth || 0) - 2;
      setScale(cw > 0 ? Math.min(1, cw / width) : 1);
    };
    measure();
    let ro: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measure);
      ro.observe(el);
    }
    window.addEventListener('resize', measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [width]);

  return (
    <div ref={wrapRef} style={{ width: '100%', overflow: 'hidden' }}>
      <div style={{ width: width * scale, height: height * scale, margin: '0 auto' }}>
        <div style={{ width, height, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
          {children}
        </div>
      </div>
    </div>
  );
};

const CertificateGenerator = () => {
  const { locale } = useLocale();
  const t = (zh: string) => cg(locale, zh);
  const tt = (zh: string, v?: Record<string, string | number>) => cgT(locale, zh, v);
  const { token } = theme.useToken();

  const [doc, setDoc] = useState<CertDoc>(() => defaultCertDoc());
  const [templateId, setTemplateId] = useState<string>(DEFAULT_TEMPLATE_ID);
  const [customBackground, setCustomBackground] = useState('');
  const [useCustomBackground, setUseCustomBackground] = useState(false);
  const [editing, setEditing] = useState<CertField | null>(null);
  const [exporting, setExporting] = useState(false);
  const [printing, setPrinting] = useState(false);

  const shotRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bgInputRef = useRef<HTMLInputElement>(null);

  const template = useMemo<CertTemplate>(
    () => templateById(templateId) ?? TEMPLATES[0],
    [templateId],
  );
  const templates = useMemo(() => templatesByOrientation(template.orientation), [template.orientation]);
  const size = CERT_SIZES[template.orientation];
  const selectedCustom = useCustomBackground && customBackground !== '';

  const patch = (p: Partial<CertDoc>) => setDoc((prev) => ({ ...prev, ...p }));

  const switchOrientation = (orientation: CertOrientation) => {
    if (orientation === template.orientation) return;
    setTemplateId(firstTemplateId(orientation));
    setEditing(null);
  };

  const readImageFile = (file: File | undefined, onDone: (dataUrl: string) => void) => {
    if (!file) return;
    if (!file.type.startsWith('image/') && !/\.(png|jpe?g|webp|gif|bmp)$/i.test(file.name)) {
      message.error(t('仅支持图片文件'));
      return;
    }
    if (file.size > IMAGE_MAX_BYTES) {
      message.error(tt('图片过大 (超过 {size} MB), 请压缩后重试', { size: Math.round(IMAGE_MAX_BYTES / 1024 / 1024) }));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') return;
      if (result.length > IMAGE_MAX_CHARS) {
        message.error(tt('图片过大 (超过 {size} MB), 请压缩后重试', { size: Math.round(IMAGE_MAX_BYTES / 1024 / 1024) }));
        return;
      }
      onDone(result);
    };
    reader.onerror = () => message.error(t('读取图片失败'));
    reader.readAsDataURL(file);
  };

  const onPickSeal = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    readImageFile(file, (dataUrl) => patch({ sealImage: dataUrl }));
  };

  const onPickBackground = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    readImageFile(file, (dataUrl) => {
      setCustomBackground(dataUrl);
      setUseCustomBackground(true);
      setEditing(null);
    });
  };

  const doExport = async () => {
    const node = shotRef.current;
    if (!node || exporting) return;
    setExporting(true);
    try {
      const dataUrl = await toPng(node, { pixelRatio: EXPORT_PIXEL_RATIO, cacheBust: false });
      const ok = await savePngFile(certFileName(doc), dataUrl);
      if (ok) message.success(t('已导出图片'));
    } catch (e) {
      message.error(tt('导出失败: {msg}', { msg: e instanceof Error ? e.message : String(e) }));
    } finally {
      setExporting(false);
    }
  };

  const doPrint = async () => {
    const node = shotRef.current;
    if (!node || printing) return;
    setPrinting(true);
    try {
      const dataUrl = await toPng(node, { pixelRatio: EXPORT_PIXEL_RATIO, cacheBust: false });
      const landscape = template.orientation === 'horizontal';
      const pw = landscape ? '297mm' : '210mm';
      const ph = landscape ? '210mm' : '297mm';
      const css = `
@page { size: A4 ${landscape ? 'landscape' : 'portrait'}; margin: 0; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; background: #fff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.pg { width: ${pw}; height: ${ph}; display: flex; align-items: center; justify-content: center; overflow: hidden; }
.pg img { max-width: 100%; max-height: 100%; object-fit: contain; display: block; }
`;
      const body = `<div class="pg"><img src="${dataUrl}" alt="" /></div>`;
      const ok = printHtml(body, { title: certFileName(doc).replace(/\.png$/, ''), css });
      if (!ok) {
        message.error(t('打印失败: 当前环境不支持打印'));
        return;
      }
      message.success(t('已打开打印对话框'));
    } catch (e) {
      message.error(tt('打印失败: {msg}', { msg: e instanceof Error ? e.message : String(e) }));
    } finally {
      setPrinting(false);
    }
  };

  const labelStyle: CSSProperties = {
    color: token.colorTextSecondary,
    fontSize: 12,
    marginBottom: 4,
  };
  const fieldBox: CSSProperties = { marginBottom: 10 };

  return (
    <div style={{ width: '100%', maxWidth: 1240 }}>
      <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <div style={{ flex: '0 1 360px', minWidth: 280, maxWidth: '100%' }}>
          <Card size="small" title={t('选择底图')} style={{ marginBottom: 12 }}>
            <Segmented
              block
              value={template.orientation}
              onChange={(v) => switchOrientation(v as CertOrientation)}
              options={[
                { label: t('横向'), value: 'horizontal' },
                { label: t('竖向'), value: 'vertical' },
              ]}
            />
            <div style={{ margin: '8px 0', color: token.colorTextSecondary, fontSize: 12 }}>
              {tt('当前：{name}', { name: selectedCustom ? t('自定义底图') : t(template.name) })}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
              {templates.map((tpl) => {
                const selected = !selectedCustom && tpl.id === template.id;
                const ts = CERT_SIZES[tpl.orientation];
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    data-testid={`cert-template-${tpl.id}`}
                    aria-label={t(tpl.name)}
                    title={t(tpl.name)}
                    aria-pressed={selected}
                    onClick={() => { setTemplateId(tpl.id); setUseCustomBackground(false); setEditing(null); }}
                    style={{
                      display: 'flex', flexDirection: 'column', gap: 4, padding: 4,
                      border: `1px solid ${selected ? token.colorPrimary : token.colorBorderSecondary}`,
                      borderRadius: 6, cursor: 'pointer',
                      background: selected ? token.colorPrimaryBg : token.colorBgContainer,
                    }}
                  >
                    <div style={{
                      position: 'relative', width: '100%', aspectRatio: `${ts.w} / ${ts.h}`,
                      overflow: 'hidden', borderRadius: 4, border: '1px solid rgba(0,0,0,0.06)',
                    }}>
                      <CertTemplateBackground template={tpl} />
                    </div>
                    <span style={{
                      fontSize: 11, lineHeight: 1.3, textAlign: 'center', whiteSpace: 'nowrap',
                      color: selected ? token.colorPrimary : token.colorTextSecondary,
                    }}>
                      {t(tpl.name)}
                    </span>
                  </button>
                );
              })}
            </div>

            <div style={{ marginTop: 10, paddingTop: 10, borderTop: `1px dashed ${token.colorBorderSecondary}` }}>
              <div style={labelStyle}>{t('自定义底图')}</div>
              <input
                ref={bgInputRef}
                data-testid="input-bg-image"
                type="file"
                accept="image/png,image/jpeg,image/*"
                style={{ display: 'none' }}
                onChange={onPickBackground}
              />
              {customBackground ? (
                <button
                  type="button"
                  data-testid="cert-template-custom"
                  aria-label={t('自定义底图')}
                  title={t('自定义底图')}
                  aria-pressed={selectedCustom}
                  onClick={() => { setUseCustomBackground(true); setEditing(null); }}
                  style={{
                    width: 'calc((100% - 16px) / 3)', display: 'flex', flexDirection: 'column', gap: 4, padding: 4,
                    border: `1px solid ${selectedCustom ? token.colorPrimary : token.colorBorderSecondary}`,
                    borderRadius: 6, cursor: 'pointer',
                    background: selectedCustom ? token.colorPrimaryBg : token.colorBgContainer,
                  }}
                >
                  <div style={{
                    position: 'relative', width: '100%', aspectRatio: `${size.w} / ${size.h}`,
                    overflow: 'hidden', borderRadius: 4, border: '1px solid rgba(0,0,0,0.06)',
                  }}>
                    <img
                      src={customBackground}
                      alt={t('自定义底图')}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  </div>
                  <span style={{
                    fontSize: 11, lineHeight: 1.3, textAlign: 'center', whiteSpace: 'nowrap',
                    color: selectedCustom ? token.colorPrimary : token.colorTextSecondary,
                  }}>
                    {t('自定义底图')}
                  </span>
                </button>
              ) : null}
              <Space wrap size={8} style={{ marginTop: customBackground ? 8 : 0 }}>
                <Button size="small" icon={<UploadOutlined />} onClick={() => bgInputRef.current?.click()}>
                  {customBackground ? t('更换底图') : t('上传底图')}
                </Button>
                {customBackground ? (
                  <Button
                    size="small"
                    danger
                    icon={<DeleteOutlined />}
                    onClick={() => { setCustomBackground(''); setUseCustomBackground(false); setEditing(null); }}
                  >
                    {t('清除')}
                  </Button>
                ) : null}
              </Space>
              <div style={{ marginTop: 6, fontSize: 12, color: token.colorTextTertiary, lineHeight: 1.5 }}>
                {t('支持 PNG/JPG，建议使用与当前画布比例一致的图片')}
              </div>
            </div>
          </Card>

          <Card size="small" title={t('填写内容')} style={{ marginBottom: 12 }}>
            <div style={fieldBox}>
              <div style={labelStyle}>{t('证书标题')}</div>
              <Input
                data-testid="input-title"
                value={doc.title}
                placeholder={t('例如：奖状')}
                onChange={(e) => patch({ title: e.target.value })}
              />
            </div>
            <div style={fieldBox}>
              <div style={labelStyle}>{t('获奖者姓名')}</div>
              <Input
                data-testid="input-recipient"
                value={doc.recipient}
                placeholder={t('例如：张三')}
                onChange={(e) => patch({ recipient: e.target.value })}
              />
            </div>
            <div style={fieldBox}>
              <div style={labelStyle}>{t('荣誉名称')}</div>
              <Input
                data-testid="input-honor"
                value={doc.honor}
                placeholder={t('例如：三好学生')}
                onChange={(e) => patch({ honor: e.target.value })}
              />
            </div>
            <div style={fieldBox}>
              <div style={labelStyle}>{t('事迹描述')}</div>
              <Input.TextArea
                data-testid="input-description"
                value={doc.description}
                placeholder={t('例如：在 2025—2026 学年度第一学期表现优秀，被评为：')}
                autoSize={{ minRows: 3, maxRows: 5 }}
                onChange={(e) => patch({ description: e.target.value })}
              />
            </div>
            <div style={fieldBox}>
              <div style={labelStyle}>{t('颁发单位')}</div>
              <Input
                data-testid="input-issuer"
                value={doc.issuer}
                placeholder={t('例如：XX学校')}
                onChange={(e) => patch({ issuer: e.target.value })}
              />
            </div>
            <div style={{ ...fieldBox, marginBottom: 0 }}>
              <div style={labelStyle}>{t('颁发日期')}</div>
              <Input
                data-testid="input-date"
                value={doc.date}
                placeholder={t('例如：2026年09月11日')}
                onChange={(e) => patch({ date: e.target.value })}
              />
            </div>
          </Card>

          <Card size="small" title={t('落款设置')}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <Switch
                data-testid="switch-seal-enabled"
                checked={doc.sealEnabled}
                onChange={(checked) => patch({ sealEnabled: checked })}
              />
              <span style={{ fontSize: 12, color: token.colorTextSecondary }}>
                {t('开启后可在奖状上添加红色印章')}
              </span>
            </div>
            <div style={labelStyle}>{t('印章图片')}</div>
            <input
              ref={fileInputRef}
              data-testid="input-seal-image"
              type="file"
              accept="image/png,image/jpeg,image/*"
              style={{ display: 'none' }}
              onChange={onPickSeal}
            />
            <Space wrap size={8}>
              <Button size="small" icon={<UploadOutlined />} onClick={() => fileInputRef.current?.click()}>
                {doc.sealImage ? t('重新上传') : t('上传印章')}
              </Button>
              {doc.sealImage ? (
                <Button size="small" danger icon={<DeleteOutlined />} onClick={() => patch({ sealImage: '' })}>
                  {t('清除')}
                </Button>
              ) : null}
            </Space>
            <div style={{ marginTop: 6, fontSize: 12, color: token.colorTextTertiary, lineHeight: 1.5 }}>
              {t('支持 PNG/JPG，建议上传透明背景的印章图片')}
            </div>
            {doc.sealImage ? (
              <div style={{ marginTop: 8 }}>
                <div style={labelStyle}>{t('印章预览')}</div>
                <img
                  src={doc.sealImage}
                  alt={t('印章预览')}
                  style={{
                    maxWidth: 96, maxHeight: 96, objectFit: 'contain', border: `1px solid ${token.colorBorderSecondary}`,
                    borderRadius: 4, padding: 4, background: '#fff',
                  }}
                />
              </div>
            ) : (
              <div style={{ marginTop: 10 }}>
                <div style={labelStyle}>{t('印章文字')}</div>
                <Input
                  size="small"
                  data-testid="input-sealText"
                  value={doc.sealText}
                  maxLength={SEAL_MAX_CHARS}
                  placeholder={t('例如：XX学校')}
                  onChange={(e) => patch({ sealText: e.target.value })}
                />
                <div style={{ marginTop: 6, fontSize: 12, color: token.colorTextTertiary, lineHeight: 1.5 }}>
                  {t('未上传图片时，将生成红色圆形文字印章')}
                </div>
              </div>
            )}
          </Card>
        </div>

        <div style={{ flex: '1 1 520px', minWidth: 0 }}>
          <Card size="small" title={t('预览效果')}>
            <div style={{ fontSize: 12, color: token.colorTextTertiary, marginBottom: 8 }}>
              {t('点击文字可直接编辑，左侧表单同步更新')}
            </div>
            <PreviewStage width={size.w} height={size.h}>
              <CertPreview
                ref={shotRef}
                doc={doc}
                template={template}
                backgroundImage={selectedCustom ? customBackground : undefined}
                editing={editing}
                onEditingChange={setEditing}
                onFieldChange={(field, value) => setDoc((prev) => ({ ...prev, [field]: value }))}
              />
            </PreviewStage>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center', marginTop: 12 }}>
              <Button type="primary" icon={<DownloadOutlined />} loading={exporting} disabled={printing} onClick={doExport}>
                {t('导出图片')}
              </Button>
              <Button icon={<PrinterOutlined />} loading={printing} disabled={exporting} onClick={doPrint}>
                {t('打印')}
              </Button>
            </div>
          </Card>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 16 }}>
        <Card size="small" title={t('工具介绍')} style={{ flex: '1 1 420px', minWidth: 0 }}>
          <div style={{ fontSize: 13, lineHeight: 1.8, color: token.colorTextSecondary }}>
            {t('奖状证书生成器提供多种精美的奖状与证书底图模板，支持横向和竖向版式；可自定义标题、获奖者、荣誉名称、事迹描述、颁发单位与日期，支持上传自定义底图、上传印章图片或自动生成红色圆形文字印章，一键导出高清 PNG 或直接打印。')}
          </div>
        </Card>
        <Card size="small" title={t('使用说明')} style={{ flex: '1 1 420px', minWidth: 0 }}>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.9, color: token.colorTextSecondary }}>
            <li>{t('• 点击预览中的文字可直接编辑，左侧表单与预览图双向同步')}</li>
            <li>{t('• 点击空白区域退出编辑模式')}</li>
            <li>{t('• 点击「导出图片」下载高清 PNG，或点击「打印」直接打印')}</li>
            <li>{t('• 全部在本地浏览器完成，不上传任何内容')}</li>
          </ul>
        </Card>
      </div>
    </div>
  );
};

export default CertificateGenerator;
