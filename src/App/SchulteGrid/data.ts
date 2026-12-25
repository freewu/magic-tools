// 舒尔特方格: 规格 / 内容 / 顺序 / 打印设置
export type GridSize = 3 | 4 | 5 | 6 | 7;
export type GridContent = 'number' | 'letter';
export type GridOrder = 'asc' | 'desc';
export type PrintPerPage = 1 | 2 | 4;

export const SIZES: GridSize[] = [ 3, 4, 5, 6, 7 ];
/** 字母模式最大支持 5×5 (A–Y) */
export const LETTER_MAX_SIZE: GridSize = 5;
export const CONTENT_MODES: GridContent[] = [ 'number', 'letter' ];
export const ORDERS: GridOrder[] = [ 'asc', 'desc' ];
export const DEFAULT_SIZE: GridSize = 5;
export const DEFAULT_CONTENT: GridContent = 'number';
export const DEFAULT_ORDER: GridOrder = 'asc';

export const PRINT_PER_PAGE: PrintPerPage[] = [ 1, 2, 4 ];
export const DEFAULT_PRINT_PER_PAGE: PrintPerPage = 1;

export interface GridConfig {
  size: GridSize;
  content: GridContent;
  order: GridOrder;
}

export const DEFAULT_CONFIG: GridConfig = {
  size: DEFAULT_SIZE,
  content: DEFAULT_CONTENT,
  order: DEFAULT_ORDER,
};
