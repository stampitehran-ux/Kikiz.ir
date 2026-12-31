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
// About/Services have real translated pages. Projects remains explicitly Persian.
export type CorePage='about'|'services'
export const corePath=(base:'/about'|'/services'|'/projects',locale:SiteLocale)=>base==='/projects'||locale==='fa'?base:'/'+locale+base
export function coreLocaleRoute(path:string):{page:CorePage;locale:SiteLocale}|null{
 const p=path.replace(/\/+$/,'').split('/').filter(Boolean)
 const page=p.length===1?p[0]:p.length===2?p[1]:'';const locale=p.length===1?'fa':p[0]
 return (page==='about'||page==='services')&&isSiteLocale(locale)?{page,locale}:null
}
export const languageNames:Record<SiteLocale,string>={fa:'فارسی',en:'English',ar:'العربية',zh:'中文'}
