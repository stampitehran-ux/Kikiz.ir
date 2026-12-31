import {useEffect,useState} from 'react'
import {Sun,Moon,Monitor} from 'lucide-react'
import type {SiteLocale} from './locales'
export type ThemePreference='light'|'dark'|'system'
const key='kikiz-theme-v1'
const modes=['light','dark','system'] as const
const isPreference=(value:unknown):value is ThemePreference=>modes.includes(value as ThemePreference)
const labels={fa:{title:'حالت نمایش',light:'روشن',dark:'تاریک',system:'سیستم'},en:{title:'Appearance',light:'Light',dark:'Dark',system:'System'},ar:{title:'المظهر',light:'فاتح',dark:'داكن',system:'النظام'},zh:{title:'外观',light:'浅色',dark:'深色',system:'系统'}} as const
const icons={light:Sun,dark:Moon,system:Monitor}
function readPreference():ThemePreference{try{const stored=localStorage.getItem(key);return isPreference(stored)?stored:'system'}catch{return 'system'}}
function apply(preference:ThemePreference){
 const dark=preference==='dark'||(preference==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches)
 const theme=dark?'dark':'light',root=document.documentElement,changed=root.dataset.theme!==theme
 root.dataset.theme=theme;root.dataset.themePreference=preference
 document.querySelector('meta[name="theme-color"]')?.setAttribute('content',dark?'#111b2b':'#f5f3ed')
 if(changed)window.dispatchEvent(new Event('kikiz-theme-change'))
}
export function ThemeSwitch({locale}:{locale:SiteLocale}){
 const [preference,setPreference]=useState<ThemePreference>(()=>{const initial=document.documentElement.dataset.themePreference;return isPreference(initial)?initial:readPreference()})
 const copy=labels[locale]
 useEffect(()=>{
  const media=window.matchMedia('(prefers-color-scheme: dark)')
  const change=()=>apply(preference)
  const storage=(event:StorageEvent)=>{if(event.key===key||event.key===null){const next=readPreference();setPreference(next);apply(next)}}
  change();media.addEventListener('change',change);window.addEventListener('storage',storage)
  return()=>{media.removeEventListener('change',change);window.removeEventListener('storage',storage)}
 },[preference])
 function choose(mode:ThemePreference){setPreference(mode);try{localStorage.setItem(key,mode)}catch{/* explicit choice still works for this page */}apply(mode)}
 return <div className="theme-switch" role="group" aria-label={copy.title} lang={locale}>
  <span className="theme-switch-label">{copy.title}</span><div className="theme-switch-options">{modes.map(mode=>{const Icon=icons[mode];return <button key={mode} type="button" aria-pressed={preference===mode} aria-label={copy[mode]} title={copy[mode]} onClick={()=>choose(mode)}><Icon aria-hidden="true" size={14} strokeWidth={1.7}/><span>{copy[mode]}</span></button>})}</div>
 </div>
}
export function ThemeRail({locale}:{locale:SiteLocale}){return <div className="theme-rail" dir={locale==='fa'||locale==='ar'?'rtl':'ltr'}><ThemeSwitch locale={locale}/></div>}

export function useEffectiveTheme(){
 const read=()=>document.documentElement.dataset.theme==='dark'?'dark' as const:'light' as const
 const [theme,setTheme]=useState(read)
 useEffect(()=>{const update=()=>setTheme(read());update();window.addEventListener('kikiz-theme-change',update);return()=>window.removeEventListener('kikiz-theme-change',update)},[])
 return theme
}
