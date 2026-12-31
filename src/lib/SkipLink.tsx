import type {SiteLocale} from './locales'
const label={fa:'پرش به محتوای اصلی',en:'Skip to main content',ar:'تخطّ إلى المحتوى الرئيسي',zh:'跳转到主要内容'} as const
export function SkipLink({locale,target='page-content'}:{locale:SiteLocale;target?:string}){
 return <a className="site-skip-link" lang={locale} href={'#'+target} onClick={()=>document.getElementById(target)?.focus({preventScroll:true})}>{label[locale]}</a>
}
