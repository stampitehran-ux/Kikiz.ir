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
// Core pages have real localized interfaces; published project data is separately managed.
export type CorePage='about'|'services'|'projects'
export const corePath=(base:'/about'|'/services'|'/projects',locale:SiteLocale)=>locale==='fa'?base:'/'+locale+base
export function coreLocaleRoute(path:string):{page:CorePage;locale:SiteLocale}|null{
 const p=path.replace(/\/+$/,'').split('/').filter(Boolean)
 const page=p.length===1?p[0]:p.length===2?p[1]:'';const locale=p.length===1?'fa':p[0]
 return (page==='about'||page==='services')&&isSiteLocale(locale)?{page,locale}:null
}
export const languageNames:Record<SiteLocale,string>={fa:'فارسی',en:'English',ar:'العربية',zh:'中文'}

export function projectPath(locale:SiteLocale,slug?:string){return corePath('/projects',locale)+(slug?'/'+encodeURIComponent(slug):'')}
export function projectLocaleRoute(path:string):{locale:SiteLocale;slug?:string}|null{
 const p=path.replace(/\/+$/,'').split('/').filter(Boolean)
 const offset=p[0]==='projects'?0:isSiteLocale(p[0])&&p[1]==='projects'?1:-1
 if(offset<0||p.length>offset+2)return null
 const slug=p[offset+1]
 if(slug&&(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)||slug.length>120))return null
 return {locale:offset? p[0] as SiteLocale:'fa',slug}
}
