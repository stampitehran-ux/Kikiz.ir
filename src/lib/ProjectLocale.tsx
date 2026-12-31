import {ThemeSwitch} from './ThemeSwitch'
import {useHomeLocale} from './HomeLocale'
import {projectText} from './project-copy'
import {projectPath,siteLocales,languageNames} from './locales'
export function useProjectLocale(){
 const home=useHomeLocale()
 return {...home,tr:(s:string)=>projectText(s,home.locale),path:(slug?:string)=>projectPath(home.locale,slug)}
}
export function ProjectLanguageRail({slug}:{slug?:string}){
 const {locale,t}=useProjectLocale()
 return <div className="site-utility-rail"><ThemeSwitch locale={locale}/><nav className="home-language-rail" aria-label={t('language')}><span>{t('language')}</span><div dir="ltr">{siteLocales.map(lang=><a key={lang} href={projectPath(lang,slug)} hrefLang={lang} lang={lang} aria-label={languageNames[lang]} aria-current={lang===locale?'page':undefined}>{lang.toUpperCase()}</a>)}</div></nav></div>
}
