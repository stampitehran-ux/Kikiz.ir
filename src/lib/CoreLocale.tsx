import {useState,type ReactNode} from 'react'
import {ArrowUpLeft} from 'lucide-react'
import {useHomeLocale} from './HomeLocale'
import {translateCore} from './core-copy'
import {corePath,homePath,languageNames,siteLocales,type CorePage} from './locales'
export function useCoreLocale(){
 const home=useHomeLocale()
 return {...home,tr:(source:string)=>translateCore(source,home.locale)}
}
export function CoreLanguageRail({page}:{page:CorePage}){
 const {locale,t}=useCoreLocale()
 return <nav className="home-language-rail" aria-label={t('language')}><span>{t('language')}</span><div dir="ltr">{siteLocales.map(lang=><a key={lang} href={corePath('/'+page as '/about'|'/services',lang)} hrefLang={lang} lang={lang} aria-label={languageNames[lang]} aria-current={lang===locale?'page':undefined}>{lang.toUpperCase()}</a>)}</div></nav>
}
export function CoreHeader({page,brand}:{page:CorePage;brand:ReactNode}){
 const {locale,dir,t,localized,tr}=useCoreLocale()
 const [menuOpen,setMenuOpen]=useState(false)
 const current=corePath('/'+page as '/about'|'/services',locale)
 const links=[{label:t('home'),href:homePath(locale)},{label:t(page==='about'?'navServices':'navAbout'),href:corePath(page==='about'?'/services':'/about',locale)},{label:t('navProjects'),href:'/projects',persian:true},{label:'KIKIZ THINKS',href:localized('/thinks')},{label:t('navTalent'),href:localized('/talent')},{label:tr('تماس'),href:homePath(locale)+'#contact'}]
 const label=t(page==='about'?'navAbout':'navServices'),menu=page+'-mobile-navigation'
 const fallback=(v:{persian?:boolean})=>v.persian&&locale!=='fa'?<small className="home-fa-badge" title={t('persianOnly')} aria-label={t('persianOnly')}>FA</small>:null
 return <><header className={'site-header '+page+'-header'} dir={dir}>
  <a className="brand-lockup" href={homePath(locale)} aria-label={'KIKIZ – '+t('home')} onClick={()=>setMenuOpen(false)}>{brand}<span className="brand-name">KIKIZ</span></a>
  <nav className="main-nav" aria-label={t('navLabel')}><a className="is-current" href={current} aria-current="page">{label}</a>{links.slice(1).map(l=><a key={l.href} href={l.href} hrefLang={l.persian?'fa':locale}>{l.label}{fallback(l)}</a>)}</nav>
  <a className="header-contact" href={homePath(locale)+'#contact'}><span>{t('contact')}</span><ArrowUpLeft size={15} strokeWidth={1.7}/></a>
  <div className="mobile-header-actions"><a className="mobile-contact" href={homePath(locale)+'#contact'} aria-label={t('contact')}><ArrowUpLeft size={19}/></a><button className={menuOpen?'mobile-menu-button is-open':'mobile-menu-button'} type="button" aria-label={menuOpen?t('menuClose'):t('menuOpen')} aria-expanded={menuOpen} aria-controls={menu} onClick={()=>setMenuOpen(v=>!v)}><span/><span/></button></div>
  {menuOpen&&<nav id={menu} className="mobile-nav" aria-label={t('mobileNav')}><a href={current} aria-current="page" onClick={()=>setMenuOpen(false)}><span>01</span>{label}<ArrowUpLeft size={15}/></a>{links.map((l,i)=><a key={l.href} href={l.href} hrefLang={l.persian?'fa':locale} onClick={()=>setMenuOpen(false)}><span>0{i+2}</span>{l.label}{fallback(l)}<ArrowUpLeft size={15}/></a>)}</nav>}
 </header><CoreLanguageRail page={page}/></>
}
