// 工具界面三语词条小工具: 各工具 lang.ts 用 createLangPack 组装
// 词条表以 zh-CN 原文为 key, 值为 [zh-TW, en]; 未命中时回退 zh 原文
import type { LangPack, LocaleId } from '../i18n/lang';

export type UiRows = Record<string, [string, string]>;

export interface LangPackBundle {
  pack: LangPack;
  u: (locale: LocaleId | string, zh: string) => string;
  uT: (locale: LocaleId | string, zhTpl: string, vars?: Record<string, string | number>) => string;
}

/** 生成 default 导出语言包 + 取词函数 (u / uT) */
export function createLangPack(appNameTw: string, appNameEn: string, rows: UiRows): LangPackBundle {
  const pack: LangPack = {
    default: 'zh-CN',
    'zh-TW': { appName: appNameTw },
    en: { appName: appNameEn },
  };
  const u = (locale: LocaleId | string, zh: string): string => {
    const hit = rows[zh];
    if (!hit) return zh;
    return locale === 'zh-TW' ? hit[0] : locale === 'en' ? hit[1] : zh;
  };
  const uT = (locale: LocaleId | string, zhTpl: string, vars?: Record<string, string | number>): string => {
    let out = u(locale, zhTpl);
    if (vars) out = out.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
    return out;
  };
  return { pack, u, uT };
}
