// 舒尔特方格: 3×3 ~ 7×7 随机数字 / 字母方格, 在线计时训练 + 最佳成绩 + A4 练习纸打印
import { Button, Card, Segmented, Space, Switch, Tag, Typography, message, theme } from 'antd';
import { AppstoreOutlined, PrinterOutlined, ReloadOutlined } from '@ant-design/icons';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocale } from '../../hook/locale-context';
import { printHtml } from '../../lib/print';
import {
  CONTENT_MODES, DEFAULT_CONTENT, DEFAULT_ORDER, DEFAULT_PRINT_PER_PAGE, DEFAULT_SIZE, LETTER_MAX_SIZE, ORDERS,
  PRINT_PER_PAGE, SIZES,
  type GridConfig, type GridContent, type GridOrder, type GridSize, type PrintPerPage,
} from './data';
import {
  bestKey, buildPrintCss, buildPrintHtml, cellCount, formatTime, generateGrid, loadBestScores,
  printDocumentTitle, saveBestScore, targetSequence,
} from './lib';
import { sg, sgT } from './lang';

const { Text } = Typography;

const INITIAL_CONFIG: GridConfig = {
  size: DEFAULT_SIZE,
  content: DEFAULT_CONTENT,
  order: DEFAULT_ORDER,
};

const SchulteGrid: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => sg(locale, zh);
  const tT = (zh: string, v: Record<string, string | number>) => sgT(locale, zh, v);
  const { token } = theme.useToken();

  const [ config, setConfig ] = useState<GridConfig>(INITIAL_CONFIG);
  const [ grid, setGrid ] = useState<string[]>(() => generateGrid(INITIAL_CONFIG));
  const [ perPage, setPerPage ] = useState<PrintPerPage>(DEFAULT_PRINT_PER_PAGE);
  const [ hideClicked, setHideClicked ] = useState(false);
  const [ centerDot, setCenterDot ] = useState(false);

  const [ progress, setProgress ] = useState(0);
  const [ errors, setErrors ] = useState(0);
  const [ started, setStarted ] = useState(false);
  const [ finished, setFinished ] = useState(false);
  const [ elapsed, setElapsed ] = useState(0);
  const [ wrongCell, setWrongCell ] = useState<number | null>(null);
  const [ newRecord, setNewRecord ] = useState(false);
  const [ bestScores, setBestScores ] = useState<Record<string, number>>(() => loadBestScores());

  const startRef = useRef<number | null>(null);
  const wrongTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const total = cellCount(config.size);
  const targets = useMemo(() => targetSequence(config), [ config ]);
  const currentTarget = targets[Math.min(progress, targets.length - 1)];
  const foundSet = useMemo(() => new Set(targets.slice(0, progress)), [ targets, progress ]);
  const bestMs = bestScores[bestKey(config)] ?? null;
  const percent = total > 0 ? Math.round((progress / total) * 100) : 0;

  /** 清空本次训练进度 (保留当前排列) */
  const resetRun = () => {
    startRef.current = null;
    if (wrongTimerRef.current) {
      clearTimeout(wrongTimerRef.current);
      wrongTimerRef.current = null;
    }
    setProgress(0);
    setErrors(0);
    setStarted(false);
    setFinished(false);
    setElapsed(0);
    setWrongCell(null);
    setNewRecord(false);
  };

  const rebuild = (next: GridConfig) => {
    setConfig(next);
    setGrid(generateGrid(next));
    resetRun();
  };

  const changeSize = (n: GridSize) => {
    if (n === config.size) return;
    const content: GridContent = config.content === 'letter' && n > LETTER_MAX_SIZE ? 'number' : config.content;
    rebuild({ ...config, size: n, content });
  };

  const changeContent = (content: GridContent) => {
    if (content === config.content) return;
    if (content === 'letter' && config.size > LETTER_MAX_SIZE) return;
    rebuild({ ...config, content });
  };

  /** 切换顺序只反转目标方向, 保留当前排列 (与参考工具一致) */
  const changeOrder = (order: GridOrder) => {
    if (order === config.order) return;
    setConfig({ ...config, order });
    resetRun();
  };

  const newGrid = () => {
    setGrid(generateGrid(config));
    resetRun();
  };

  const restart = () => resetRun();

  // 计时器: 首次点击后每 30ms 刷新显示
  useEffect(() => {
    if (!started || finished) return;
    const id = setInterval(() => {
      if (startRef.current !== null) setElapsed(Date.now() - startRef.current);
    }, 30);
    return () => clearInterval(id);
  }, [ started, finished ]);

  // 卸载时清理错误闪红定时器
  useEffect(() => () => {
    if (wrongTimerRef.current) clearTimeout(wrongTimerRef.current);
  }, []);

  const onCellClick = (index: number, value: string) => {
    if (finished) return;
    const now = Date.now();
    if (!started) {
      startRef.current = now;
      setStarted(true);
    }
    const target = targets[Math.min(progress, targets.length - 1)];
    if (value === target) {
      const next = progress + 1;
      setProgress(next);
      if (next >= targets.length) {
        const finalMs = Math.max(0, now - (startRef.current ?? now));
        setElapsed(finalMs);
        setFinished(true);
        const key = bestKey(config);
        const prev = bestScores[key];
        if (prev === undefined || finalMs < prev) {
          setBestScores(saveBestScore(config, finalMs));
          setNewRecord(true);
        } else {
          setNewRecord(false);
        }
      }
    } else {
      setErrors((n) => n + 1);
      setWrongCell(index);
      if (wrongTimerRef.current) clearTimeout(wrongTimerRef.current);
      wrongTimerRef.current = setTimeout(() => {
        setWrongCell(null);
        wrongTimerRef.current = null;
      }, 300);
    }
  };

  const onPrint = () => {
    const ok = printHtml(buildPrintHtml(config, perPage, locale), {
      title: printDocumentTitle(config, locale),
      css: buildPrintCss(perPage),
    });
    if (!ok) message.error(t('打印失败: 当前环境不支持打印'));
    else message.success(t('已打开打印对话框, 选择打印机即可打印'));
  };

  const settingRow = (label: string, children: React.ReactNode) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 10 }}>
      <Text style={{ width: 88, flex: '0 0 auto', color: token.colorTextSecondary }}>{label}</Text>
      {children}
    </div>
  );

  const statBox = (label: string, value: string, testId: string, accent = false) => (
    <div
      style={{
        padding: '8px 10px', borderRadius: 8, background: token.colorFillQuaternary,
        border: `1px solid ${token.colorBorderSecondary}`, minWidth: 0,
      }}
    >
      <div style={{ fontSize: 11, color: token.colorTextTertiary, marginBottom: 2 }}>{label}</div>
      <div
        data-testid={testId}
        style={{
          fontSize: 18, fontWeight: 700, lineHeight: 1.25,
          color: accent ? token.colorPrimary : token.colorText,
          fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap',
        }}
      >
        {value}
      </div>
    </div>
  );

  return (
    <div style={{ maxWidth: 1180, margin: '0 auto' }}>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        <div style={{ flex: '1 1 360px', minWidth: 0 }}>
          <Card size="small" title={t('方格设置')} style={{ marginBottom: 12 }}>
            {settingRow(t('方格大小'), (
              <Segmented
                value={config.size}
                onChange={(v) => changeSize(Number(v) as GridSize)}
                options={SIZES.map((n) => ({ value: n, label: `${n}×${n}` }))}
              />
            ))}

            {settingRow(t('内容'), (
              <>
                <Segmented
                  value={config.content}
                  onChange={(v) => changeContent(v as GridContent)}
                  options={CONTENT_MODES.map((m) => ({
                    value: m,
                    label: m === 'number' ? t('数字 1–N') : t('字母 A–Z'),
                    disabled: m === 'letter' && config.size > LETTER_MAX_SIZE,
                  }))}
                />
                {config.size > LETTER_MAX_SIZE ? (
                  <Text type="secondary" style={{ fontSize: 12 }}>{t('字母模式最大支持 5×5（A–Y）')}</Text>
                ) : null}
              </>
            ))}

            {settingRow(t('顺序'), (
              <Segmented
                value={config.order}
                onChange={(v) => changeOrder(v as GridOrder)}
                options={ORDERS.map((o) => ({
                  value: o,
                  label: o === 'asc' ? t('正序') : t('倒序'),
                }))}
              />
            ))}

            <Space wrap size={[ 16, 8 ]} style={{ marginBottom: 8 }}>
              <Space size={8}>
                <Switch
                  size="small"
                  checked={hideClicked}
                  onChange={setHideClicked}
                  aria-label={t('隐藏已点击')}
                />
                <span>{t('隐藏已点击')}</span>
              </Space>
              <Space size={8}>
                <Switch
                  size="small"
                  checked={centerDot}
                  onChange={setCenterDot}
                  aria-label={t('中央注视点')}
                />
                <span>{t('中央注视点')}</span>
              </Space>
            </Space>

            <div style={{ fontSize: 12, color: token.colorTextTertiary, lineHeight: 1.6, marginBottom: 10 }}>
              {t('切换方格大小、内容会重置计时并生成新题；切换顺序只反转寻找方向，保留当前排列。')}
            </div>

            <Space wrap size={8}>
              <Button type="primary" icon={<AppstoreOutlined />} onClick={newGrid}>
                {t('生成新方格')}
              </Button>
              <Button icon={<ReloadOutlined />} onClick={restart}>
                {t('重新开始')}
              </Button>
            </Space>
          </Card>

          <Card size="small" title={t('打印练习纸')} style={{ marginBottom: 12 }}>
            {settingRow(t('每页'), (
              <Segmented
                value={perPage}
                onChange={(v) => setPerPage(Number(v) as PrintPerPage)}
                options={PRINT_PER_PAGE.map((n) => ({ value: n, label: `${n} ${t('格')}` }))}
              />
            ))}
            <Button icon={<PrinterOutlined />} onClick={onPrint}>
              {t('打印练习纸')}
            </Button>
            <div style={{ marginTop: 6, fontSize: 12, color: token.colorTextTertiary, lineHeight: 1.6 }}>
              {t('打印时每张表格都会独立随机排列，避免练习纸雷同；包含姓名、用时与训练说明栏。')}
            </div>
          </Card>
        </div>

        <div style={{ flex: '1 1 520px', minWidth: 0 }}>
          <Card size="small" title={t('注意力训练')}>
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              flexWrap: 'wrap', gap: 8, marginBottom: 10,
            }}>
              <Space wrap size={6}>
                <Tag color="blue" style={{ marginInlineEnd: 0 }}>{config.size} × {config.size}</Tag>
                <Tag style={{ marginInlineEnd: 0 }}>{t(config.content === 'number' ? '数字' : '字母')}</Tag>
                <Tag style={{ marginInlineEnd: 0 }}>{t(config.order === 'asc' ? '正序' : '倒序')}</Tag>
              </Space>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {tT('点击顺序：{from} → {to}', { from: targets[0], to: targets[targets.length - 1] })}
              </Text>
            </div>

            <div style={{
              display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(96px, 1fr))',
              gap: 8, marginBottom: 12,
            }}>
              {statBox(t('当前目标'), currentTarget, 'schulte-target', true)}
              {statBox(t('当前用时'), `${formatTime(elapsed)} ${t('秒')}`, 'schulte-timer')}
              {statBox(t('最佳成绩'), bestMs === null ? '—' : `${formatTime(bestMs)} ${t('秒')}`, 'schulte-best')}
              {statBox(t('错误次数'), String(errors), 'schulte-errors')}
              {statBox(t('进度'), `${progress} / ${total}`, 'schulte-progress')}
            </div>

            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={progress}
              style={{
                height: 8, borderRadius: 999, overflow: 'hidden',
                background: token.colorFillSecondary, marginBottom: 14,
              }}
            >
              <div
                data-testid="schulte-progress-bar"
                style={{
                  height: '100%', width: `${percent}%`, borderRadius: 999,
                  background: percent >= 100 ? token.colorSuccess : token.colorPrimary,
                  transition: 'width 0.18s ease',
                }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <div
                data-testid="schulte-grid"
                data-size={config.size}
                data-content={config.content}
                data-order={config.order}
                style={{
                  position: 'relative', display: 'grid',
                  gridTemplateColumns: `repeat(${config.size}, minmax(0, 1fr))`,
                  gridTemplateRows: `repeat(${config.size}, minmax(0, 1fr))`,
                  gap: config.size >= 6 ? 4 : 6,
                  width: '100%', maxWidth: 430, aspectRatio: '1 / 1', padding: 8,
                  borderRadius: 10, background: token.colorFillQuaternary,
                  border: `1px solid ${token.colorBorderSecondary}`, boxSizing: 'border-box',
                }}
              >
                {grid.map((value, index) => {
                  const isWrong = wrongCell === index;
                  const isFound = foundSet.has(value);
                  const hidden = hideClicked && isFound;
                  const state = isWrong ? 'wrong' : isFound ? 'found' : 'idle';
                  const bg = isWrong ? '#fff1f0' : isFound ? '#f6ffed' : token.colorBgContainer;
                  const borderColor = isWrong ? '#ff4d4f' : isFound ? '#52c41a' : token.colorBorder;
                  const color = isWrong ? '#cf1322' : isFound ? '#389e0d' : token.colorText;
                  return (
                    <button
                      key={value}
                      type="button"
                      data-testid={`schulte-cell-${index}`}
                      data-value={value}
                      data-state={state}
                      data-hidden={hidden ? '1' : '0'}
                      aria-label={value}
                      disabled={finished}
                      onClick={() => onCellClick(index, value)}
                      style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        padding: 0, minWidth: 0, width: '100%', height: '100%',
                        borderRadius: config.size >= 6 ? 4 : 6,
                        border: `1px solid ${borderColor}`,
                        background: bg, color,
                        fontSize: config.size <= 4 ? 28 : config.size === 5 ? 24 : config.size === 6 ? 20 : 18,
                        fontWeight: 700, lineHeight: 1, cursor: finished ? 'default' : 'pointer',
                        userSelect: 'none', opacity: hidden ? 0.2 : 1,
                        transition: 'background 0.12s, border-color 0.12s, color 0.12s, opacity 0.15s',
                      }}
                    >
                      {value}
                    </button>
                  );
                })}
                {centerDot ? (
                  <span
                    data-testid="schulte-center-dot"
                    style={{
                      position: 'absolute', left: '50%', top: '50%', width: 10, height: 10,
                      transform: 'translate(-50%, -50%)', borderRadius: '50%',
                      background: '#ef4444', pointerEvents: 'none', zIndex: 3,
                      boxShadow: `0 0 0 2px ${token.colorBgContainer}`,
                    }}
                  />
                ) : null}
              </div>
            </div>

            <div
              data-testid="schulte-status"
              style={{
                marginTop: 12, textAlign: 'center', fontSize: 13, lineHeight: 1.6,
                color: finished ? token.colorSuccess : token.colorTextSecondary,
              }}
            >
              {finished ? (
                <>
                  {tT('完成！用时 {time} 秒，错误 {errors} 次', { time: formatTime(elapsed), errors })}
                  {newRecord ? <> <Tag color="gold">{t('刷新最佳成绩！')}</Tag></> : null}
                </>
              ) : started ? (
                tT('正在训练：已找到 {found} 个，下一个目标是 {target}', { found: progress, target: currentTarget })
              ) : (
                t('准备好后直接点击方格开始，首次点击即开始计时。')
              )}
            </div>
            <div style={{ marginTop: 4, textAlign: 'center', fontSize: 12, color: token.colorTextTertiary }}>
              {t('首次点击开始计时，点错会记录错误次数')}
            </div>
          </Card>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 16 }}>
        <Card size="small" title={t('工具介绍')} style={{ flex: '1 1 420px', minWidth: 0 }}>
          <div style={{ fontSize: 13, lineHeight: 1.8, color: token.colorTextSecondary }}>
            {t('舒尔特方格是经典的注意力训练工具：在打乱排列的数字或字母方格中，按指定顺序依次找到并点击每一个目标，用时越短说明视觉搜索和注意力越集中。')}
          </div>
        </Card>
        <Card size="small" title={t('使用说明')} style={{ flex: '1 1 620px', minWidth: 0 }}>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.8, color: token.colorTextSecondary }}>
            <li>{t('• 支持 3×3（9 格）、4×4（16 格）、5×5（25 格，标准规格）、6×6（36 格）和 7×7（49 格）五种大小；数字模式使用 1–N，字母模式使用 A 起连续字母（最大 5×5，即 A–Y）。')}</li>
            <li>{t('• 正序从 1 到 N（或 A 到最后一个字母）找，倒序反向找；倒序对注意力和反应速度要求更高，适合进阶练习。')}</li>
            <li>{t('• 首次点击任意方格即开始计时；点对目标后该格变绿，点错会短暂闪红并累计错误次数，进度条显示当前完成比例。')}</li>
            <li>{t('• 开启「隐藏已点击」后，已经找到的格子会淡化，减少重复干扰；开启「中央注视点」会在方格中心显示红点，训练时眼睛注视红点、用余光寻找目标。')}</li>
            <li>{t('• 每个方格大小 + 内容 + 顺序组合的最佳成绩会保存在本机浏览器中，下次打开自动读取，不会上传到服务器。')}</li>
            <li>{t('• 点击「打印练习纸」可打开 A4 排版打印页，支持每页 1 / 2 / 4 张独立随机方格，包含姓名、用时与训练说明栏，适合课堂发放或家庭练习。')}</li>
            <li>{t('• 所有方格生成、计时与成绩记录都在浏览器本地完成，无需注册登录，不上传任何内容。')}</li>
          </ul>
        </Card>
      </div>
    </div>
  );
};

export default SchulteGrid;
