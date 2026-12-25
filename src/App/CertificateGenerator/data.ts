// 奖状生成器: 模板、尺寸与文档类型定义

export type CertOrientation = 'horizontal' | 'vertical';

export type CertThemeId = 'red-gold' | 'gold' | 'blue' | 'green' | 'chinese' | 'modern';

export interface CertTemplate {
  /** 模板唯一 id, 如 heng-1 / shu-1 */
  id: string;
  /** zh-CN 名称 (其它语言由 lang.ts 查表) */
  name: string;
  orientation: CertOrientation;
  theme: CertThemeId;
}

export type CertField = 'title' | 'recipient' | 'honor' | 'description' | 'issuer' | 'date';

export interface CertDoc {
  /** 证书标题, 如 奖状 / 荣誉证书 */
  title: string;
  /** 获奖者姓名 (不含「同学：」后缀) */
  recipient: string;
  /** 荣誉名称, 如 三好学生 */
  honor: string;
  /** 事迹描述 */
  description: string;
  /** 颁发单位 */
  issuer: string;
  /** 颁发日期 (自由文本, 默认今天) */
  date: string;
  /** 是否在奖状上展示印章 */
  sealEnabled: boolean;
  /** 文字印章内容 (未上传印章图片时生成红色圆形文字印章) */
  sealText: string;
  /** 上传的印章图片 data URL, 空字符串表示未上传 */
  sealImage: string;
}

/** 六套主题 (横向 / 竖向各一套) */
const THEMES: CertThemeId[] = ['red-gold', 'gold', 'blue', 'green', 'chinese', 'modern'];

export const HORIZONTAL_TEMPLATES: CertTemplate[] = THEMES.map((theme, i) => ({
  id: `heng-${i + 1}`,
  name: `横向模板 ${i + 1}`,
  orientation: 'horizontal',
  theme,
}));

export const VERTICAL_TEMPLATES: CertTemplate[] = THEMES.map((theme, i) => ({
  id: `shu-${i + 1}`,
  name: `竖向模板 ${i + 1}`,
  orientation: 'vertical',
  theme,
}));

export const TEMPLATES: CertTemplate[] = [...HORIZONTAL_TEMPLATES, ...VERTICAL_TEMPLATES];

export const DEFAULT_TEMPLATE_ID = 'heng-1';

/** 设计稿尺寸 (预览按容器宽度等比缩放, 导出按设计稿 × 2 渲染) */
export const CERT_SIZES: Record<CertOrientation, { w: number; h: number }> = {
  horizontal: { w: 1000, h: 625 },
  vertical: { w: 750, h: 1000 },
};

/** 导出倍率 (像素比) */
export const EXPORT_PIXEL_RATIO = 2;

/** 印章图片体积上限 (字节) 与 data URL 字符上限 */
export const IMAGE_MAX_BYTES = 4 * 1024 * 1024;
export const IMAGE_MAX_CHARS = 4 * 1024 * 1024;

/** 印章文字最多展示字数 */
export const SEAL_MAX_CHARS = 9;
