import {createContext,useContext,type ReactNode} from 'react'
import {homePath,localeDirection,localizedPublicPath,type SiteLocale} from './locales'
import {translateHome,type HomeKey} from './home-copy'
const LocaleContext=createContext<SiteLocale>('fa')
export function HomeLocaleProvider({locale,children}:{locale:SiteLocale;children:ReactNode}){return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>}
export function useHomeLocale(){
 const locale=useContext(LocaleContext)
 return {locale,dir:localeDirection(locale),home:homePath(locale),t:(key:HomeKey)=>translateHome(locale,key),localized:(base:string)=>localizedPublicPath(base,locale)}
}
