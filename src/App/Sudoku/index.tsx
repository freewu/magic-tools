// 数独: 支持 4×4 / 6×6 / 9×9 棋盘, 四档难度 / 候选标记 / 提示 / 撤销 / 最佳用时 / 全屏
// 说明: 规则与计算逻辑全在 lib.ts (纯函数), 本文件只做渲染与键盘 / 定时 / 全屏等副作用
import {
  Alert, Button, Card, Divider, Segmented, Space, Tag, Tooltip, Typography, message, theme,
} from 'antd';
import {
  FullscreenExitOutlined, FullscreenOutlined, ReloadOutlined,
} from '@ant-design/icons';
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppContext } from '../../hook/app-context';
import { useLocale } from '../../hook/locale-context';
import {
  BOX_SHAPE, CELL_SIZE_CSS, CELL_SIZE_CSS_FULL, DIFFICULTIES, DIFFICULTY_LABEL, GRID_SIZES, SIZE_LABEL,
  SUDOKU_CSS, UNDO_LIMIT, type Difficulty, type GridSize,
} from './data';
import {
  clearCellNotes, conflictSet, countValue, createState, emptyCount, eraseCell, fillCell, formatBest, formatTime,
  generatePuzzle, getBestTime, getDefaultOptions, hintCell, isGiven, loadState, peerIndices, saveState,
  setBestTime, toggleNote, type GameState,
} from './lib';
import { u, uT } from './lang';
import SudokuIntro from './intro';

const { Text } = Typography;

type FullscreenElement = HTMLDivElement & { webkitRequestFullscreen?: () => Promise<void> | void };
type FullscreenDocument = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};

const isTypingTarget = (target: HTMLElement | null): boolean => {
  if (!target) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
};

const Sudoku: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tT = (zh: string, vars: Record<string, string | number>) => uT(locale, zh, vars);
  const { token } = theme.useToken();
  // 页面在 KeepAlive 容器中常驻: 只有当前显示本应用时才响应全局键盘 / 全屏状态
  const appCtx = useContext(AppContext);
  const active = appCtx ? appCtx.app === 'Sudoku' : true;

  /** 默认设置 (打开页面时读取一次; 修改默认设置后重开页面生效) */
  const [ opts ] = useState(() => getDefaultOptions());
  const [ state, setState ] = useState<GameState>(() => {
    const saved = loadState();
    return saved ?? createState(generatePuzzle(opts.difficulty, opts.size));
  });
  const [ history, setHistory ] = useState<GameState[]>([]);
  const [ selected, setSelected ] = useState<[number, number] | null>(null);
  const [ notesMode, setNotesMode ] = useState(false);
  const [ full, setFull ] = useState(false);
  const [ hintAt, setHintAt ] = useState<number | null>(null);
  const [ best, setBest ] = useState<number | null>(() => getBestTime(state.difficulty, state.size));
  const [ newRecord, setNewRecord ] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const hintTimer = useRef<number | null>(null);
  /** 本局是否已记录过最佳用时 (避免读档 / 重渲染重复记录) */
  const recordedRef = useRef(state.solved);

  // 对局存档: 每次状态变化写入 localStorage
  useEffect(() => {
    saveState(state);
  }, [ state ]);

  // 计时: 未完成且页面处于前台时每秒 +1
  useEffect(() => {
    if (!active || state.solved) return;
    const id = window.setInterval(() => {
      setState((s) => (s.solved ? s : { ...s, elapsed: s.elapsed + 1 }));
    }, 1000);
    return () => window.clearInterval(id);
  }, [ active, state.solved ]);

  // 通关: 记录最佳用时 (仅本局首次, 按棋盘规格 + 难度分别记录)
  useEffect(() => {
    if (!state.solved || recordedRef.current) return;
    recordedRef.current = true;
    const sec = Math.max(1, state.elapsed);
    const isNew = setBestTime(state.difficulty, sec, state.size);
    setNewRecord(isNew);
    setBest(getBestTime(state.difficulty, state.size));
  }, [ state.solved, state.elapsed, state.difficulty, state.size ]);

  useEffect(() => () => {
    if (hintTimer.current !== null) window.clearTimeout(hintTimer.current);
  }, []);

  const flashHint = useCallback((idx: number) => {
    if (hintTimer.current !== null) window.clearTimeout(hintTimer.current);
    setHintAt(idx);
    hintTimer.current = window.setTimeout(() => {
      hintTimer.current = null;
      setHintAt(null);
    }, 700);
  }, []);

  const pushHistory = useCallback((snapshot: GameState) => {
    setHistory((h) => [ ...h.slice(-(UNDO_LIMIT - 1)), snapshot ]);
  }, []);

  /** 开新一局 (切换规格 / 难度 / 点新游戏) */
  const startNew = useCallback((difficulty: Difficulty, size: GridSize) => {
    recordedRef.current = false;
    setNewRecord(false);
    setState(createState(generatePuzzle(difficulty, size)));
    setHistory([]);
    setSelected(null);
    setNotesMode(false);
    setHintAt(null);
    setBest(getBestTime(difficulty, size));
  }, []);

  // ---- 全屏 ----
  const exitFull = useCallback(() => {
    setFull(false);
    const doc = document as FullscreenDocument;
    if (!doc.fullscreenElement && !doc.webkitFullscreenElement) return;
    try {
      Promise.resolve(doc.exitFullscreen?.() ?? doc.webkitExitFullscreen?.()).catch(() => undefined);
    } catch {
      /* 忽略: 已退到窗口内全屏 */
    }
  }, []);

  useEffect(() => {
    if (!full) return;
    const el = stageRef.current as FullscreenElement | null;
    const request = el?.requestFullscreen?.bind(el) ?? el?.webkitRequestFullscreen?.bind(el);
    if (!request) return;
    try {
      Promise.resolve(request()).catch(() => undefined);
    } catch {
      /* 忽略 */
    }
  }, [ full ]);

  useEffect(() => {
    const onChange = () => {
      const doc = document as FullscreenDocument;
      if (!doc.fullscreenElement && !doc.webkitFullscreenElement) setFull(false);
    };
    document.addEventListener('fullscreenchange', onChange);
    document.addEventListener('webkitfullscreenchange', onChange);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      document.removeEventListener('webkitfullscreenchange', onChange);
    };
  }, []);

  useEffect(() => {
    if (!active && full) exitFull();
  }, [ active, full, exitFull ]);

  // ---- 操作 ----
  const enterValue = useCallback((v: number) => {
    if (!selected || state.solved) return;
    const [ r, c ] = selected;
    if (isGiven(state, r, c)) return;
    const next = notesMode && state.grid[r][c] === 0
      ? toggleNote(state, r, c, v)
      : fillCell(state, r, c, v);
    if (next === state) return;
    pushHistory(state);
    setState(next);
  }, [ selected, state, notesMode, pushHistory ]);

  const eraseAt = useCallback((r: number, c: number) => {
    if (state.solved) return;
    if (isGiven(state, r, c)) return;
    let next = state;
    if (state.grid[r][c] !== 0) next = eraseCell(state, r, c);
    if (next === state && state.notes[r][c] !== 0) next = clearCellNotes(state, r, c);
    if (next === state) return;
    pushHistory(state);
    setState(next);
  }, [ state, pushHistory ]);

  const eraseSelected = useCallback(() => {
    if (!selected) return;
    eraseAt(selected[0], selected[1]);
  }, [ selected, eraseAt ]);

  const doHint = useCallback(() => {
    if (state.solved) return;
    const res = hintCell(state, Math.random);
    if (!res.cell) {
      message.info(t('没有可提示的格子'));
      return;
    }
    pushHistory(state);
    setState(res.state);
    setSelected(res.cell);
    flashHint(res.cell[0] * state.size + res.cell[1]);
  }, [ state, pushHistory, flashHint, locale ]);

  const undo = useCallback(() => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory(history.slice(0, -1));
    setState(prev);
    setNewRecord(false);
    setHintAt(null);
    message.info(t('已撤销上一步'));
  }, [ history, locale ]);

  const moveSelection = useCallback((dr: number, dc: number) => {
    setSelected((prev) => {
      if (!prev) return [ 0, 0 ];
      const r = Math.min(state.size - 1, Math.max(0, prev[0] + dr));
      const c = Math.min(state.size - 1, Math.max(0, prev[1] + dc));
      return [ r, c ];
    });
  }, [ state.size ]);

  // 键盘: 数字 / 方向 / 擦除 / 候选 / 提示 / 撤销 / Esc 退出全屏
  useEffect(() => {
    if (!active) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && full) {
        const doc = document as FullscreenDocument;
        if (!doc.fullscreenElement && !doc.webkitFullscreenElement) exitFull();
        return;
      }
      if (isTypingTarget(e.target as HTMLElement | null)) return;
      if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) {
        e.preventDefault();
        undo();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key >= '1' && e.key <= '9') {
        const v = Number(e.key);
        if (v > state.size) return;
        e.preventDefault();
        enterValue(v);
        return;
      }
      if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        e.preventDefault();
        eraseSelected();
        return;
      }
      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        setNotesMode((m) => !m);
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        doHint();
        return;
      }
      if (e.key === 'u' || e.key === 'U') {
        e.preventDefault();
        undo();
        return;
      }
      const dirs: Record<string, [number, number]> = {
        ArrowUp: [ -1, 0 ], ArrowDown: [ 1, 0 ], ArrowLeft: [ 0, -1 ], ArrowRight: [ 0, 1 ],
      };
      const d = dirs[e.key];
      if (d) {
        e.preventDefault();
        moveSelection(d[0], d[1]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [ active, full, exitFull, enterValue, eraseSelected, doHint, undo, moveSelection, state.size ]);

  // ---- 派生数据 ----
  const size = state.size;
  const box = BOX_SHAPE[size];
  const conflicts = useMemo(() => conflictSet(state.grid), [ state.grid ]);
  const peerSet = useMemo(() => {
    if (!selected) return new Set<number>();
    return new Set(peerIndices(selected[0], selected[1], size));
  }, [ selected, size ]);
  const selectedIdx = selected ? selected[0] * size + selected[1] : -1;
  const selectedVal = selected ? state.grid[selected[0]][selected[1]] : 0;
  const solvedTime = Math.max(1, state.elapsed);

  const stat = (id: string, label: string, value: React.ReactNode) => (
    <div
      data-testid={ `sd-stat-${id}` }
      style={ {
        minWidth: 84,
        padding: '4px 12px',
        borderRadius: token.borderRadius,
        background: token.colorFillSecondary,
        textAlign: 'center',
      } }
    >
      <div style={ { fontSize: 12, color: token.colorTextSecondary, lineHeight: '16px' } }>{ label }</div>
      <div style={ { fontSize: 18, fontWeight: 700, lineHeight: '24px' } }>{ value }</div>
    </div>
  );

  const boardNode = (
    <div className="sd-scroll">
      <div className="sd-board" data-testid="sd-board" style={ { '--sd-cols': size } as React.CSSProperties }>
        { state.grid.map((row, r) => row.map((value, c) => {
          const idx = r * size + c;
          const given = state.puzzle[r][c] !== 0;
          const mask = state.notes[r][c];
          const cls = [ 'sd-cell' ];
          if (given) cls.push('sd-given');
          if (c === size - 1) cls.push('sd-edge-r');
          else if ((c + 1) % box.cols === 0) cls.push('sd-rbox');
          if (r === size - 1) cls.push('sd-edge-b');
          else if ((r + 1) % box.rows === 0) cls.push('sd-bbox');
          if (idx === selectedIdx) cls.push('sd-selected');
          else {
            if (opts.highlightPeers && peerSet.has(idx)) cls.push('sd-peer');
            if (opts.highlightSame && selectedVal !== 0 && value === selectedVal) cls.push('sd-same');
          }
          if (conflicts.has(idx)) cls.push('sd-conflict');
          if (idx === hintAt) cls.push('sd-hint');

          let content: React.ReactNode = '';
          if (value !== 0) {
            content = String(value);
          } else if (mask !== 0) {
            content = (
              <span
                className="sd-notes"
                style={ {
                  gridTemplateColumns: `repeat(${size === 4 ? 2 : 3}, 1fr)`,
                  gridTemplateRows: `repeat(${size === 9 ? 3 : 2}, 1fr)`,
                } }
              >
                { Array.from({ length: size }, (_, i) => {
                  const d = i + 1;
                  const has = (mask & (1 << i)) !== 0;
                  return (
                    <span
                      key={ d }
                      className={ `sd-note${has && selectedVal === d ? ' sd-note-hit' : ''}` }
                    >
                      { has ? d : '' }
                    </span>
                  );
                }) }
              </span>
            );
          }

          return (
            <button
              key={ idx }
              type="button"
              className={ cls.join(' ') }
              data-cell={ idx }
              data-value={ value }
              data-given={ given ? 1 : 0 }
              data-notes={ mask }
              data-conflict={ conflicts.has(idx) ? 1 : 0 }
              onClick={ () => setSelected([ r, c ]) }
              onContextMenu={ (e) => {
                e.preventDefault();
                if (state.solved) return;
                setSelected([ r, c ]);
                if (!given && state.grid[r][c] !== 0) eraseAt(r, c);
              } }
            >
              { content }
            </button>
          );
        })) }
      </div>
    </div>
  );

  const padNode = (
    <div className="sd-pad" data-testid="sd-pad">
      { Array.from({ length: size }, (_, i) => i + 1).map((v) => {
        const done = countValue(state.grid, v) >= size;
        const cls = [ 'sd-pad-btn' ];
        if (done) cls.push('sd-pad-done');
        if (selectedVal === v) cls.push('sd-pad-hit');
        return (
          <Button key={ v } data-digit={ v } className={ cls.join(' ') } onClick={ () => enterValue(v) }>
            { v }
          </Button>
        );
      }) }
    </div>
  );

  const actionsNode = (
    <Space size={ 8 } wrap style={ { justifyContent: 'center' } }>
      <Tooltip title={ t(notesMode ? '候选模式: 开启' : '候选模式: 关闭') }>
        <Button type={ notesMode ? 'primary' : 'default' } onClick={ () => setNotesMode((m) => !m) }>
          { t('候选') }
        </Button>
      </Tooltip>
      <Button onClick={ eraseSelected }>{ t('擦除') }</Button>
      <Button onClick={ doHint }>{ t('提示') }</Button>
      <Tooltip title="U / Ctrl+Z">
        <Button onClick={ undo } disabled={ history.length === 0 }>{ t('撤销') }</Button>
      </Tooltip>
    </Space>
  );

  const alertsNode = state.solved ? (
    <Alert
      type="success"
      showIcon
      message={ t('恭喜完成!') }
      description={ newRecord
        ? tT('用时 {t}, 刷新了「{d}」的最佳纪录', {
          t: formatTime(solvedTime),
          d: `${SIZE_LABEL[state.size]} ${t(DIFFICULTY_LABEL[state.difficulty])}`,
        })
        : tT('用时 {t}, 目前最佳 {b}', {
          t: formatTime(solvedTime), b: formatBest(best),
        }) }
      action={
        <Button size="small" type="primary" onClick={ () => startNew(state.difficulty, state.size) }>
          { t('再来一局') }
        </Button>
      }
    />
  ) : null;

  const sizeSegment = (
    <Segmented
      data-testid="sd-size"
      size="small"
      value={ state.size }
      onChange={ (v) => startNew(state.difficulty, v as GridSize) }
      options={ GRID_SIZES.map((s) => ({ value: s, label: SIZE_LABEL[s] })) }
    />
  );

  const difficultySegment = (
    <Segmented
      data-testid="sd-difficulty"
      size="small"
      value={ state.difficulty }
      onChange={ (v) => startNew(v as Difficulty, state.size) }
      options={ DIFFICULTIES.map((d) => ({ value: d, label: t(DIFFICULTY_LABEL[d]) })) }
    />
  );

  const statsNode = (
    <>
      { stat('time', t('用时'), formatTime(state.elapsed)) }
      { stat('best', t('最佳用时'), formatBest(best)) }
      { stat('empty', t('剩余空格'), emptyCount(state)) }
    </>
  );

  const footerHints = (
    <Space direction="vertical" size={ 2 } style={ { textAlign: 'center' } }>
      <Text type="secondary" style={ { fontSize: 12 } }>
        { t('方向键移动选中格 · 数字键填数 · 右击已填数字清除 · Backspace / 0 擦除 · N 候选 · H 提示 · U / Ctrl+Z 撤销') }
      </Text>
      <Text type="secondary" style={ { fontSize: 12 } }>
        { t('同行 / 同列 / 同宫的重复数字会标红提示') }
      </Text>
    </Space>
  );

  // ---- 全屏: 只留统计 / 棋盘 / 操作 ----
  if (full) {
    return (
      <>
        <style>{ SUDOKU_CSS }</style>
        <div
          ref={ stageRef }
          className="sd-stage sd-full"
          data-testid="sd-full"
          style={ { '--sd-bg': token.colorBgContainer, '--sd-cell': CELL_SIZE_CSS_FULL[state.size] } as React.CSSProperties }
        >
          <div className="sd-bar">
            { statsNode }
            { sizeSegment }
            { difficultySegment }
            <Button size="small" type="primary" icon={ <ReloadOutlined /> } onClick={ () => startNew(state.difficulty, state.size) }>
              { t('新游戏') }
            </Button>
            <Button size="small" icon={ <FullscreenExitOutlined /> } onClick={ exitFull }>
              { t('退出全屏') }
            </Button>
          </div>
          { alertsNode }
          { boardNode }
          { padNode }
          { actionsNode }
          { footerHints }
          <Text type="secondary" style={ { fontSize: 12 } }>{ t('Esc 退出全屏') }</Text>
        </div>
      </>
    );
  }

  return (
    <div className="sd-stage" style={ { '--sd-cell': CELL_SIZE_CSS[state.size] } as React.CSSProperties }>
      <style>{ SUDOKU_CSS }</style>
      <Space direction="vertical" size={ 16 } style={ { width: '100%' } }>
        <Card
          size="small"
          title={ t('数独') }
          extra={
            <Space size={ 8 } wrap>
              <Button size="small" type="primary" icon={ <ReloadOutlined /> } onClick={ () => startNew(state.difficulty, state.size) }>
                { t('新游戏') }
              </Button>
              <Button size="small" icon={ <FullscreenOutlined /> } onClick={ () => setFull(true) }>
                { t('全屏') }
              </Button>
            </Space>
          }
        >
          <Space direction="vertical" size={ 12 } style={ { width: '100%', alignItems: 'center' } }>
            <Space size={ 12 } wrap align="center" style={ { justifyContent: 'center' } }>
              { statsNode }
            </Space>
            <Space size={ 8 } wrap align="center" style={ { justifyContent: 'center' } }>
              <Text type="secondary" style={ { fontSize: 12 } }>{ t('棋盘规格') }</Text>
              { sizeSegment }
              <Text type="secondary" style={ { fontSize: 12 } }>{ t('难度') }</Text>
              { difficultySegment }
              { notesMode ? <Tag color="blue">{ t('候选模式') }</Tag> : null }
            </Space>

            { alertsNode }

            { boardNode }

            { padNode }

            { actionsNode }

            { footerHints }

            <Text type="secondary" style={ { fontSize: 12 } }>
              { t('所有题目均为唯一解, 填错不会锁死, 可以随时改成正确数字') }
            </Text>
            <Text type="secondary" style={ { fontSize: 12 } }>
              { t('题目与进度保存在本机浏览器, 刷新或重开后会继续当前对局') }
            </Text>
          </Space>
        </Card>

        <Divider>{ t('数独说明') }</Divider>
        <SudokuIntro />
      </Space>
    </div>
  );
};

export default Sudoku;
