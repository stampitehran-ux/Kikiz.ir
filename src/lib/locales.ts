export const siteLocales=['fa','en','ar','zh'] as const
export type SiteLocale=typeof siteLocales[number]
export const isSiteLocale=(v:unknown):v is SiteLocale=>typeof v==='string'&&(siteLocales as readonly string[]).includes(v)
export const localeDirection=(locale:SiteLocale)=>locale==='fa'||locale==='ar'?'rtl':'ltr'
export const homePath=(locale:SiteLocale)=>locale==='fa'?'/':'/'+locale
export function homeLocale(path:string):SiteLocale|null{
 const normalized=path.replace(/\/+$/,'')||'/'
 if(normalized==='/')return 'fa'
 const value=normalized.slice(1)
 return isSiteLocale(value)?value:null
}
// Existing locale-specific CMS routes retain suffix language convention.
export const localizedPublicPath=(base:string,locale:SiteLocale)=>base+(locale==='fa'?'':'/'+locale)
// Core subpages still Persian in this increment; never present them as translated.
export const corePath=(base:'/about'|'/services'|'/projects',_locale:SiteLocale)=>base
export const languageNames:Record<SiteLocale,string>={fa:'فارسی',en:'English',ar:'العربية',zh:'中文'}
