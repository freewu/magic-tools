// 奖状生成器: 预览渲染器 (底图全部用内联 SVG 程序化绘制, 不依赖任何外部图片素材)
//
// 预览与导出使用完全相同的 DOM 节点: 导出时交给 html-to-image 光栅化, 因此所有样式
// 都写成内联样式, 不依赖外部 CSS; 底图 SVG 也可以随节点一起被克隆渲染。
import { forwardRef, type CSSProperties, type ReactNode } from 'react';
import {
  CERT_SIZES, type CertDoc, type CertField, type CertOrientation, type CertTemplate, type CertThemeId,
} from './data';
import { recipientLabel, scaleFontByLength, sealCharPositions, starPoints } from './lib';
import { cg } from './lang';
import { useLocale } from '../../hook/locale-context';

const SERIF_FONT = "'Noto Serif SC', 'Songti SC', 'SimSun', 'STSong', 'KaiTi SC', serif";
const SEAL_RED = '#d31f26';

interface Palette {
  paper: string;
  border: string;
  border2: string;
  title: string;
  text: string;
  honor: string;
  accent: string;
  soft: string;
  watermark: string;
}

const PALETTES: Record<CertThemeId, Palette> = {
  'red-gold': {
    paper: '#fffaf1', border: '#b91c1c', border2: '#c89b2c', title: '#b91c1c',
    text: '#3f2f29', honor: '#a61b1b', accent: '#c89b2c', soft: 'rgba(200,155,44,0.14)',
    watermark: 'rgba(185,28,28,0.045)',
  },
  gold: {
    paper: '#fffdf5', border: '#a97b1f', border2: '#d9b45b', title: '#8a5a12',
    text: '#433625', honor: '#a16207', accent: '#c79a36', soft: 'rgba(199,154,54,0.16)',
    watermark: 'rgba(169,123,31,0.055)',
  },
  blue: {
    paper: '#f7fbff', border: '#1e3a8a', border2: '#c9a227', title: '#1e3a8a',
    text: '#243247', honor: '#1d4ed8', accent: '#c9a227', soft: 'rgba(37,99,235,0.09)',
    watermark: 'rgba(30,58,138,0.045)',
  },
  green: {
    paper: '#f8fdf9', border: '#1f6b46', border2: '#c9a227', title: '#166534',
    text: '#243a2d', honor: '#15803d', accent: '#6b9e78', soft: 'rgba(22,101,52,0.09)',
    watermark: 'rgba(22,101,52,0.045)',
  },
  chinese: {
    paper: '#fff8f2', border: '#a51d1d', border2: '#d2a13a', title: '#a51d1d',
    text: '#3d2620', honor: '#991b1b', accent: '#c9962e', soft: 'rgba(165,29,29,0.08)',
    watermark: 'rgba(165,29,29,0.05)',
  },
  modern: {
    paper: '#ffffff', border: '#1e3a5f', border2: '#0f9d8f', title: '#1e3a5f',
    text: '#273447', honor: '#0f766e', accent: '#d9a441', soft: 'rgba(15,157,143,0.1)',
    watermark: 'rgba(30,58,95,0.04)',
  },
};

/** 四角装饰的位置 */
const corners = (w: number, h: number, offset: number): Array<[number, number, number]> => [
  [offset, offset, 0],
  [w - offset, offset, 90],
  [w - offset, h - offset, 180],
  [offset, h - offset, 270],
];

/** 底图装饰 (按主题绘制) */
const ThemeDecor = ({ template }: { template: CertTemplate }) => {
  const { w, h } = CERT_SIZES[template.orientation];
  const p = PALETTES[template.theme];
  const r = Math.min(w, h);
  const m = r * 0.038;
  const i1 = r * 0.018;
  const i2 = r * 0.034;
  const sw = Math.max(1, r * 0.004);
  const topY = m + r * 0.082;

  const innerBorder = (inset: number, stroke: string, width: number, extra?: Record<string, string | number>) => (
    <rect x={inset} y={inset} width={w - inset * 2} height={h - inset * 2} fill="none"
      stroke={stroke} strokeWidth={width} {...extra} />
  );

  let decor: ReactNode;
  switch (template.theme) {
    case 'red-gold': {
      decor = (
        <>
          {innerBorder(m, p.border, Math.max(4, r * 0.012))}
          {innerBorder(m + i1, p.border2, Math.max(1.4, sw * 0.7))}
          {innerBorder(m + i2, p.border, Math.max(0.8, sw * 0.35), { opacity: 0.55 })}
          <circle cx={w / 2} cy={h * 0.54} r={r * 0.3} fill="none" stroke={p.watermark} strokeWidth={r * 0.05} />
          <circle cx={w / 2} cy={h * 0.54} r={r * 0.24} fill="none" stroke={p.watermark} strokeWidth={1.5} />
          {corners(w, h, m + r * 0.095).map(([x, y, rot], i) => (
            <g key={i} transform={`translate(${x} ${y}) rotate(${rot})`}>
              <circle r={r * 0.026} fill={p.soft} stroke={p.accent} strokeWidth={sw * 0.7} />
              <path d={`M0 ${-r * 0.016} L${r * 0.016} 0 L0 ${r * 0.016} L${-r * 0.016} 0 Z`} fill={p.border} />
              <circle r={r * 0.004} cx={r * 0.036} cy={0} fill={p.accent} />
              <circle r={r * 0.004} cx={-r * 0.036} cy={0} fill={p.accent} />
            </g>
          ))}
          <g transform={`translate(${w / 2} ${topY - r * 0.046})`}>
            <line x1={-r * 0.2} y1={0} x2={-r * 0.045} y2={0} stroke={p.accent} strokeWidth={sw * 0.7} />
            <line x1={r * 0.045} y1={0} x2={r * 0.2} y2={0} stroke={p.accent} strokeWidth={sw * 0.7} />
            <circle cx={-r * 0.24} cy={0} r={r * 0.005} fill={p.accent} />
            <circle cx={r * 0.24} cy={0} r={r * 0.005} fill={p.accent} />
            <path d={`M0 ${-r * 0.024} L${r * 0.03} 0 L0 ${r * 0.024} L${-r * 0.03} 0 Z`} fill={p.border} />
            <path d={`M0 ${-r * 0.012} L${r * 0.015} 0 L0 ${r * 0.012} L${-r * 0.015} 0 Z`} fill={p.accent} />
            <circle cx={-r * 0.042} cy={0} r={r * 0.008} fill={p.border} />
            <circle cx={r * 0.042} cy={0} r={r * 0.008} fill={p.border} />
          </g>
        </>
      );
      break;
    }
    case 'gold': {
      const branch = (tag: string) => (
        <g key={tag}>
          <path d={`M0 0 Q ${r * 0.05} ${r * 0.012} ${r * 0.1} ${r * 0.075}`}
            fill="none" stroke={p.accent} strokeWidth={sw * 0.8} strokeLinecap="round" />
          {[0.022, 0.048, 0.074, 0.096].map((d, k) => (
            <ellipse key={k} cx={r * d} cy={r * d * 0.55} rx={r * 0.02} ry={r * 0.008}
              fill={p.accent} opacity={0.72} transform={`rotate(${-28 - k * 8} ${r * d} ${r * d * 0.55})`} />
          ))}
        </g>
      );
      decor = (
        <>
          {innerBorder(m, p.border, Math.max(4, r * 0.011))}
          {innerBorder(m + i1, p.border2, Math.max(1.4, sw * 0.7))}
          {innerBorder(m + i2, p.border, Math.max(0.8, sw * 0.35), { opacity: 0.5 })}
          <circle cx={w / 2} cy={h * 0.53} r={r * 0.29} fill="none" stroke={p.watermark} strokeWidth={1.5} />
          {corners(w, h, m + r * 0.075).map(([x, y, rot], i) => (
            <g key={i} transform={`translate(${x} ${y}) rotate(${rot})`}>{branch(`b${i}`)}</g>
          ))}
          <g transform={`translate(${w / 2} ${topY - r * 0.048})`}>
            <line x1={-r * 0.22} y1={0} x2={-r * 0.055} y2={0} stroke={p.accent} strokeWidth={sw * 0.7} />
            <line x1={r * 0.055} y1={0} x2={r * 0.22} y2={0} stroke={p.accent} strokeWidth={sw * 0.7} />
            <circle cx={-r * 0.26} cy={0} r={r * 0.006} fill={p.accent} />
            <circle cx={r * 0.26} cy={0} r={r * 0.006} fill={p.accent} />
            <polygon points={starPoints(0, 0, r * 0.032, r * 0.013)} fill={p.accent} />
            <circle r={r * 0.012} fill={p.paper} stroke={p.border} strokeWidth={sw * 0.5} />
          </g>
          {/* 顶部放射细线 */}
          {Array.from({ length: 13 }).map((_, k) => {
            const a = ((-150 + k * 10) * Math.PI) / 180;
            const x1 = w / 2 + Math.cos(a) * r * 0.095;
            const y1 = topY - r * 0.048 + Math.sin(a) * r * 0.095;
            const x2 = w / 2 + Math.cos(a) * r * 0.13;
            const y2 = topY - r * 0.048 + Math.sin(a) * r * 0.13;
            return <line key={k} x1={x1} y1={y1} x2={x2} y2={y2} stroke={p.accent} strokeWidth={0.8} opacity={0.35} />;
          })}
        </>
      );
      break;
    }
    case 'blue': {
      decor = (
        <>
          {innerBorder(m, p.border, Math.max(3.5, r * 0.009))}
          {innerBorder(m + i1, p.border2, Math.max(1.2, sw * 0.6))}
          <circle cx={w * 0.86} cy={h * 0.16} r={r * 0.22} fill={p.watermark} />
          <circle cx={w * 0.12} cy={h * 0.86} r={r * 0.16} fill={p.watermark} />
          <path d={`M0 ${h - r * 0.14} C ${w * 0.22} ${h - r * 0.22}, ${w * 0.35} ${h - r * 0.06}, ${w * 0.58} ${h - r * 0.11} S ${w * 0.9} ${h - r * 0.18} ${w} ${h - r * 0.08} L ${w} ${h} L 0 ${h} Z`}
            fill={p.soft} />
          <path d={`M0 ${h - r * 0.07} C ${w * 0.2} ${h - r * 0.13}, ${w * 0.36} ${h - r * 0.01}, ${w * 0.6} ${h - r * 0.06} S ${w * 0.88} ${h - r * 0.11} ${w} ${h - r * 0.03} L ${w} ${h} L 0 ${h} Z`}
            fill={p.soft} opacity={0.7} />
          {corners(w, h, m + r * 0.08).map(([x, y, rot], i) => (
            <g key={i} transform={`translate(${x} ${y}) rotate(${rot})`}>
              <path d={`M0 ${r * 0.045} L0 0 L${r * 0.045} 0`} fill="none" stroke={p.border} strokeWidth={sw * 1.1} />
              <path d={`M${r * 0.012} ${r * 0.034} L${r * 0.012} ${r * 0.012} L${r * 0.034} ${r * 0.012}`}
                fill="none" stroke={p.accent} strokeWidth={sw * 0.6} />
              <polygon points={starPoints(r * 0.052, r * 0.052, r * 0.016, r * 0.007)} fill={p.accent} />
            </g>
          ))}
          <g transform={`translate(${w / 2} ${topY - r * 0.042})`}>
            <circle r={r * 0.02} fill="none" stroke={p.accent} strokeWidth={sw * 0.6} />
            <polygon points={starPoints(0, 0, r * 0.014, r * 0.006)} fill={p.border} />
            <line x1={-r * 0.17} y1={0} x2={-r * 0.055} y2={0} stroke={p.accent} strokeWidth={sw * 0.55} />
            <line x1={r * 0.055} y1={0} x2={r * 0.17} y2={0} stroke={p.accent} strokeWidth={sw * 0.55} />
          </g>
        </>
      );
      break;
    }
    case 'green': {
      const leaf = (x: number, y: number, rot: number, k: number) => (
        <g key={k} transform={`translate(${x} ${y}) rotate(${rot})`}>
          <ellipse cx={r * 0.018} cy={0} rx={r * 0.024} ry={r * 0.009} fill={p.accent} opacity={0.65} />
          <ellipse cx={r * 0.018} cy={0} rx={r * 0.024} ry={r * 0.009} fill={p.border} opacity={0.22} />
        </g>
      );
      decor = (
        <>
          {innerBorder(m, p.border, Math.max(3.5, r * 0.009))}
          {innerBorder(m + i1, p.border2, Math.max(1.2, sw * 0.6), { opacity: 0.85 })}
          <path d={`M0 ${h - r * 0.11} C ${w * 0.24} ${h - r * 0.18}, ${w * 0.38} ${h - r * 0.04}, ${w * 0.62} ${h - r * 0.09} S ${w * 0.9} ${h - r * 0.16} ${w} ${h - r * 0.06} L ${w} ${h} L 0 ${h} Z`}
            fill={p.soft} />
          {corners(w, h, m + r * 0.085).map(([x, y, rot], i) => (
            <g key={i} transform={`translate(${x} ${y}) rotate(${rot})`}>
              {leaf(0, 0, -30, 1)}
              {leaf(r * 0.012, r * 0.022, 15, 2)}
              {leaf(r * 0.03, r * 0.045, -35, 3)}
              <circle cx={r * 0.04} cy={r * 0.012} r={r * 0.008} fill={p.accent} opacity={0.75} />
              <circle cx={r * 0.048} cy={r * 0.012} r={r * 0.008} fill={p.accent} opacity={0.75} />
              <circle cx={r * 0.044} cy={r * 0.02} r={r * 0.008} fill={p.accent} opacity={0.75} />
              <circle cx={r * 0.044} cy={r * 0.012} r={r * 0.0035} fill={p.border2} />
            </g>
          ))}
          <g transform={`translate(${w / 2} ${topY - r * 0.046})`}>
            {[-1, 0, 1].map((d) => (
              <ellipse key={d} cx={d * r * 0.036} cy={0} rx={r * 0.022} ry={r * 0.009}
                fill={p.accent} opacity={0.55} transform={`rotate(${d * 28} ${d * r * 0.036} 0)`} />
            ))}
            <circle r={r * 0.011} fill={p.border} />
            <line x1={-r * 0.19} y1={0} x2={-r * 0.07} y2={0} stroke={p.border2} strokeWidth={sw * 0.55} />
            <line x1={r * 0.07} y1={0} x2={r * 0.19} y2={0} stroke={p.border2} strokeWidth={sw * 0.55} />
          </g>
        </>
      );
      break;
    }
    case 'chinese': {
      decor = (
        <>
          {innerBorder(m, p.border, Math.max(4, r * 0.011))}
          {innerBorder(m + i1, p.border2, Math.max(1.3, sw * 0.65))}
          {innerBorder(m + i2, p.border, Math.max(1.2, sw * 0.55), {
            strokeDasharray: `${r * 0.022} ${r * 0.01}`, opacity: 0.55,
          })}
          <rect x={w / 2 - r * 0.24} y={h * 0.54 - r * 0.24} width={r * 0.48} height={r * 0.48}
            fill="none" stroke={p.watermark} strokeWidth={r * 0.045} transform={`rotate(45 ${w / 2} ${h * 0.54})`} />
          <circle cx={w / 2} cy={h * 0.54} r={r * 0.18} fill="none" stroke={p.watermark} strokeWidth={1.5} />
          {corners(w, h, m + r * 0.105).map(([x, y, rot], i) => (
            <g key={i} transform={`translate(${x} ${y}) rotate(${rot})`}>
              <rect x={-r * 0.03} y={-r * 0.03} width={r * 0.06} height={r * 0.06}
                fill={p.soft} stroke={p.border} strokeWidth={sw * 0.8} />
              <rect x={-r * 0.018} y={-r * 0.018} width={r * 0.036} height={r * 0.036}
                fill="none" stroke={p.accent} strokeWidth={sw * 0.5} />
              <path d={`M${-r * 0.012} ${r * 0.012} L${-r * 0.012} ${-r * 0.012} L${r * 0.012} ${-r * 0.012}`}
                fill="none" stroke={p.border} strokeWidth={sw * 0.55} />
            </g>
          ))}
          <g transform={`translate(${w / 2} ${topY - r * 0.044})`}>
            {[-1, 1].map((d) => (
              <g key={d} transform={`scale(${d} 1)`}>
                <path d={`M${r * 0.05} 0 C ${r * 0.07} ${-r * 0.034}, ${r * 0.12} ${-r * 0.034}, ${r * 0.14} ${-r * 0.005}
                  C ${r * 0.16} ${r * 0.02}, ${r * 0.13} ${r * 0.03}, ${r * 0.11} ${r * 0.012}
                  C ${r * 0.1} ${-r * 0.002}, ${r * 0.11} ${-r * 0.012}, ${r * 0.12} ${-r * 0.004}`}
                  fill="none" stroke={p.accent} strokeWidth={sw * 0.7} strokeLinecap="round" />
              </g>
            ))}
            <path d={`M0 ${-r * 0.026} L${r * 0.026} 0 L0 ${r * 0.026} L${-r * 0.026} 0 Z`} fill={p.border} />
            <circle r={r * 0.009} fill={p.border2} />
          </g>
        </>
      );
      break;
    }
    case 'modern':
    default: {
      const block = r * 0.115;
      decor = (
        <>
          {innerBorder(m, p.border, Math.max(1.4, sw * 0.6))}
          <rect x={m} y={m} width={block} height={block} fill={p.border} />
          <rect x={m + block * 0.28} y={m + block * 0.28} width={block * 0.44} height={block * 0.44}
            fill="none" stroke={p.paper} strokeWidth={sw * 0.8} transform={`rotate(45 ${m + block * 0.5} ${m + block * 0.5})`} />
          <rect x={w - m - block} y={h - m - block} width={block} height={block} fill={p.accent} />
          <rect x={w - m - block * 0.72} y={h - m - block * 0.72} width={block * 0.44} height={block * 0.44}
            fill={p.border2} opacity={0.85} />
          {[0, 1, 2].map((k) => (
            <rect key={k} x={w - m - block * 2.2 - k * r * 0.018} y={m + block * 0.15} width={r * 0.012} height={r * 0.012}
              fill={p.border2} opacity={0.8 - k * 0.2} />
          ))}
          {[0, 1, 2].map((k) => (
            <line key={k} x1={m + block * 0.1} y1={h - m - r * 0.035 - k * r * 0.018}
              x2={m + block * 0.9} y2={h - m - r * 0.035 - k * r * 0.018}
              stroke={k === 0 ? p.border2 : p.border} strokeWidth={sw * 0.7} opacity={0.7} />
          ))}
          <g transform={`translate(${w / 2} ${topY - r * 0.048})`}>
            <line x1={-r * 0.18} y1={0} x2={r * 0.18} y2={0} stroke={p.border2} strokeWidth={sw * 0.65} />
            <circle cx={0} cy={0} r={r * 0.012} fill={p.border} />
            <circle cx={-r * 0.055} cy={0} r={r * 0.005} fill={p.accent} />
            <circle cx={r * 0.055} cy={0} r={r * 0.005} fill={p.accent} />
          </g>
        </>
      );
      break;
    }
  }

  return (
    <svg width="100%" height="100%" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none"
      style={{ display: 'block', position: 'absolute', inset: 0, width: '100%', height: '100%' }}
      aria-hidden="true">
      <rect x={0} y={0} width={w} height={h} fill={p.paper} />
      {decor}
    </svg>
  );
};

/** 模板底图 (也用于左侧模板缩略图) */
export const CertTemplateBackground = ({ template }: { template: CertTemplate }) => (
  <ThemeDecor template={template} />
);

/** 圆形文字印章 (SVG) */
export const SealMark = ({ text, size }: { text: string; size: number }) => {
  const chars = sealCharPositions(text);
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" data-testid="cert-seal" aria-hidden="true"
      style={{ display: 'block', width: '100%', height: '100%' }}>
      <circle cx={40} cy={40} r={37} fill="none" stroke={SEAL_RED} strokeWidth={2.6} />
      <circle cx={40} cy={40} r={32.5} fill="none" stroke={SEAL_RED} strokeWidth={1} />
      <polygon points={starPoints(40, 40, 7.5, 3.1)} fill={SEAL_RED} />
      {chars.map((pos, i) => (
        <text key={i} x={pos.x} y={pos.y} transform={`rotate(${pos.rotate} ${pos.x} ${pos.y})`}
          textAnchor="middle" dominantBaseline="central"
          fontFamily={SERIF_FONT} fontSize={9.5} fontWeight={700} fill={SEAL_RED}>
          {pos.ch}
        </text>
      ))}
    </svg>
  );
};

interface EditableProps {
  field: CertField;
  value: string;
  editing: CertField | null;
  onStartEdit: (field: CertField) => void;
  onEndEdit: () => void;
  onChange: (field: CertField, value: string) => void;
  style?: CSSProperties;
  inputStyle?: CSSProperties;
  suffix?: string;
  display?: string;
  inputWidth?: (value: string) => string;
  'aria-label'?: string;
}

const EditableText = ({
  field, value, editing, onStartEdit, onEndEdit, onChange, style, inputStyle, suffix, display = 'inline-block',
  inputWidth, ...rest
}: EditableProps) => {
  const isEditing = editing === field;
  const base: CSSProperties = { display, cursor: 'text', borderRadius: 4, ...style };
  if (isEditing) {
    return (
      <input
        data-field={field}
        data-testid={`cert-field-input-${field}`}
        aria-label={rest['aria-label']}
        autoFocus
        value={value}
        onChange={(e) => onChange(field, e.target.value)}
        onClick={(e) => e.stopPropagation()}
        onBlur={onEndEdit}
        onKeyDown={(e) => { if (e.key === 'Escape' || e.key === 'Enter') onEndEdit(); }}
        style={{
          ...base,
          display: display === 'inline-block' ? 'inline-block' : 'block',
          font: 'inherit',
          color: 'inherit',
          letterSpacing: 'inherit',
          lineHeight: 'inherit',
          textAlign: 'inherit',
          border: 'none',
          borderBottom: '1px dashed currentColor',
          outline: 'none',
          background: 'rgba(255,255,255,0.55)',
          padding: '0 2px',
          margin: 0,
          boxSizing: 'border-box',
          width: inputWidth ? inputWidth(value) : '100%',
          maxWidth: '100%',
          ...inputStyle,
        }}
      />
    );
  }
  return (
    <span
      data-field={field}
      data-testid={`cert-field-${field}`}
      role="button"
      tabIndex={0}
      title={rest['aria-label']}
      onClick={(e) => { e.stopPropagation(); onStartEdit(field); }}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onStartEdit(field); } }}
      style={base}
    >
      {value}{suffix ?? ''}
    </span>
  );
};

export interface CertPreviewProps {
  doc: CertDoc;
  template: CertTemplate;
  /** 自定义底图 data URL; 传入后覆盖内置模板底图 */
  backgroundImage?: string;
  editing: CertField | null;
  onEditingChange: (field: CertField | null) => void;
  onFieldChange: (field: CertField, value: string) => void;
}

/** 奖状预览 (设计稿尺寸; 外层负责等比缩放) */
export const CertPreview = forwardRef<HTMLDivElement, CertPreviewProps>(({
  doc, template, backgroundImage, editing, onEditingChange, onFieldChange,
}, ref) => {
  const { locale } = useLocale();
  const p = PALETTES[template.theme];
  const { w, h } = CERT_SIZES[template.orientation];
  const orientation: CertOrientation = template.orientation;
  const vertical = orientation === 'vertical';
  const suffix = cg(locale, '同学：');
  const displayRecipient = recipientLabel(doc.recipient);

  const startEdit = (field: CertField) => onEditingChange(field);
  const endEdit = () => onEditingChange(null);
  const changeField = (field: CertField, value: string) => onFieldChange(field, value);

  const editableProps = {
    editing,
    onStartEdit: startEdit,
    onEndEdit: endEdit,
    onChange: changeField,
  };

  const titleSize = scaleFontByLength(doc.title, vertical ? 46 : 48, vertical ? 8 : 10);
  const honorSize = scaleFontByLength(doc.honor, vertical ? 42 : 44, vertical ? 7 : 9);
  const recipientSize = scaleFontByLength(displayRecipient, vertical ? 24 : 24, vertical ? 12 : 14);
  const descSize = vertical ? 18 : 18.5;
  const footerSize = vertical ? 19 : 19;
  const sealSize = vertical ? 112 : 120;
  const padding = vertical
    ? { top: h * 0.185, left: w * 0.14, right: w * 0.14, bottom: h * 0.075 }
    : { top: h * 0.185, left: w * 0.115, right: w * 0.115, bottom: h * 0.085 };

  const sealVisible = doc.sealEnabled && (doc.sealImage !== '' || doc.sealText.trim() !== '');
  const sealStyle: CSSProperties = {
    position: 'absolute',
    width: sealSize,
    height: sealSize,
    right: vertical ? '12%' : '12.5%',
    bottom: vertical ? '7.5%' : '8%',
    transform: 'rotate(-12deg)',
    pointerEvents: 'none',
    zIndex: 3,
  };

  const widthByChars = (value: string, min = 4) => `${Math.max(min, Array.from(value).length + 1)}em`;

  return (
    <div
      ref={ref}
      data-testid="cert-preview"
      data-template={backgroundImage ? 'custom' : template.id}
      data-orientation={orientation}
      onClick={() => onEditingChange(null)}
      style={{
        position: 'relative',
        width: w,
        height: h,
        flex: '0 0 auto',
        overflow: 'hidden',
        backgroundColor: p.paper,
        color: p.text,
        fontFamily: SERIF_FONT,
        userSelect: 'none',
      }}
    >
      {backgroundImage ? (
        <img
          src={backgroundImage}
          alt=""
          data-testid="cert-bg-image"
          style={{
            position: 'absolute', inset: 0, width: '100%', height: '100%',
            objectFit: 'cover', display: 'block', pointerEvents: 'none', userSelect: 'none',
          }}
        />
      ) : (
        <ThemeDecor template={template} />
      )}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          paddingTop: padding.top,
          paddingLeft: padding.left,
          paddingRight: padding.right,
          paddingBottom: padding.bottom,
          boxSizing: 'border-box',
          zIndex: 2,
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: vertical ? 16 : 12 }}>
          <EditableText
            {...editableProps}
            field="title"
            value={doc.title}
            aria-label="certificate title"
            style={{
              fontSize: titleSize,
              fontWeight: 700,
              color: p.title,
              letterSpacing: '0.3em',
              textIndent: '0.3em',
              lineHeight: 1.25,
              minWidth: '3em',
              textAlign: 'center',
              textShadow: template.theme === 'red-gold' || template.theme === 'chinese'
                ? '0 1px 0 rgba(255,255,255,0.8)' : 'none',
            }}
            inputStyle={{ textAlign: 'center', fontSize: titleSize, fontWeight: 700, color: p.title, letterSpacing: '0.3em' }}
            inputWidth={() => '100%'}
          />
        </div>

        <div style={{ textAlign: 'left', marginBottom: vertical ? 12 : 10 }}>
          <span
            role="button"
            tabIndex={0}
            data-testid="cert-recipient-wrap"
            onClick={(e) => { e.stopPropagation(); startEdit('recipient'); }}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); startEdit('recipient'); } }}
            style={{ display: 'inline-block', cursor: 'text', fontSize: recipientSize, fontWeight: 600, lineHeight: 1.5 }}
          >
            {editing === 'recipient' ? (
              <input
                data-field="recipient"
                data-testid="cert-field-input-recipient"
                autoFocus
                value={doc.recipient}
                onChange={(e) => changeField('recipient', e.target.value)}
                onClick={(e) => e.stopPropagation()}
                onBlur={endEdit}
                onKeyDown={(e) => { if (e.key === 'Escape' || e.key === 'Enter') endEdit(); }}
                style={{
                  font: 'inherit', color: 'inherit', fontSize: recipientSize, fontWeight: 600,
                  border: 'none', borderBottom: '1px dashed currentColor', outline: 'none',
                  background: 'rgba(255,255,255,0.55)', padding: '0 2px', margin: 0, boxSizing: 'border-box',
                  width: widthByChars(doc.recipient, 3), maxWidth: '100%',
                }}
              />
            ) : (
              <span data-field="recipient" data-testid="cert-field-recipient">{doc.recipient}</span>
            )}
            <span>{suffix}</span>
          </span>
        </div>

        <div style={{ textAlign: 'left', marginBottom: vertical ? 16 : 12 }}>
          <EditableText
            {...editableProps}
            field="description"
            value={doc.description}
            aria-label="citation"
            display="block"
            style={{
              fontSize: descSize,
              lineHeight: 1.85,
              color: p.text,
              maxWidth: '96%',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
            }}
            inputStyle={{ fontSize: descSize, lineHeight: 1.85, color: p.text }}
            inputWidth={() => '100%'}
          />
        </div>

        <div style={{ textAlign: 'center', marginTop: vertical ? 12 : 6, marginBottom: vertical ? 18 : 14 }}>
          <EditableText
            {...editableProps}
            field="honor"
            value={doc.honor}
            aria-label="award title"
            style={{
              fontSize: honorSize,
              fontWeight: 700,
              color: p.honor,
              letterSpacing: '0.24em',
              textIndent: '0.24em',
              lineHeight: 1.4,
              textAlign: 'center',
              minWidth: '4em',
            }}
            inputStyle={{ textAlign: 'center', fontSize: honorSize, fontWeight: 700, color: p.honor, letterSpacing: '0.24em' }}
            inputWidth={() => '100%'}
          />
        </div>

        <div style={{ textAlign: 'left' }}>
          <span style={{ fontSize: vertical ? 17.5 : 18, color: p.text, letterSpacing: '0.04em' }}>
            {locale === 'zh-CN' ? '特发此状，以资鼓励。' : locale === 'zh-TW' ? '特發此狀，以資鼓勵。' : 'This certificate is awarded in recognition of the achievement.'}
          </span>
        </div>

        <div style={{
          marginTop: 'auto', alignSelf: 'flex-end', textAlign: 'right',
          fontSize: footerSize, lineHeight: 1.9, position: 'relative', zIndex: 2,
        }}>
          <div>
            <EditableText
              {...editableProps}
              field="issuer"
              value={doc.issuer}
              aria-label="issued by"
              style={{ fontSize: footerSize, fontWeight: 600, color: p.text }}
              inputStyle={{ fontSize: footerSize, fontWeight: 600, color: p.text }}
              inputWidth={(v) => widthByChars(v, 5)}
            />
          </div>
          <div style={{ marginTop: 4 }}>
            <EditableText
              {...editableProps}
              field="date"
              value={doc.date}
              aria-label="date"
              style={{ fontSize: vertical ? 17.5 : 18, color: p.text }}
              inputStyle={{ fontSize: vertical ? 17.5 : 18, color: p.text }}
              inputWidth={(v) => widthByChars(v, 8)}
            />
          </div>
        </div>
      </div>

      {sealVisible ? (
        <div style={sealStyle}>
          {doc.sealImage ? (
            <img
              src={doc.sealImage}
              alt="seal"
              data-testid="cert-seal"
              style={{
                width: '100%', height: '100%', objectFit: 'contain', display: 'block',
                mixBlendMode: 'multiply',
              }}
            />
          ) : (
            <SealMark text={doc.sealText} size={sealSize} />
          )}
        </div>
      ) : null}
    </div>
  );
});

CertPreview.displayName = 'CertPreview';
