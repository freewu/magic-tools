import { createLangPack } from '../../lib/ui-lang';

const { pack, u, uT } = createLangPack('路由優先級對比', 'Route Preference Comparison', {
  '路由优先级对比': ['路由優先級對比', 'Route Preference Comparison'],
  '思科 AD 与华为优先级对比，可拖拽排序。': ['思科 AD 與華為優先級對比，可拖曳排序。', 'Compare Cisco AD and Huawei preference, with drag-and-drop ordering.'],
  '路由来源': ['路由來源', 'Route source'],
  '思科 AD': ['思科 AD', 'Cisco AD'],
  '华为优先级': ['華為優先級', 'Huawei preference'],
  '说明': ['說明', 'Note'],
  '不支持': ['不支援', 'Unsupported'],
  '按思科 AD 排序': ['依思科 AD 排序', 'Sort by Cisco AD'],
  '按华为优先级排序': ['依華為優先級排序', 'Sort by Huawei preference'],
  '恢复默认顺序': ['恢復預設順序', 'Reset order'],
  '提示: 数值越小越优先；拖动行可自定义排序。': ['提示: 數值越小越優先；拖曳列可自訂排序。', 'Tip: smaller values win; drag rows to reorder manually.'],
  '等价优先级': ['等價優先級', 'Equal priorities'],
});
export default pack;
export { u, uT };
