export type SeoLocale='fa'|'en'|'ar'|'zh'
export type SeoAlternate={locale:SeoLocale;path:string}
type SeoOptions={locale?:SeoLocale;title:string;description:string;path?:string;indexable:boolean;article?:boolean;alternates?:SeoAlternate[];schema?:Record<string,unknown>}
export const SITE_ORIGIN='https://kikiz.ir'
export const previewBuild=import.meta.env.VITE_KIKIZ_REVIEW_PREVIEW==='true'
export const seoLocales=['fa','en','ar','zh'] as const
const validPath=(v:string)=>v==='/'||/^\/[a-z0-9-]+(?:\/[a-z0-9-]+)*$/.test(v)
function meta(name:string,value:string,prop=false){
 const attr=prop?'property':'name'
 let el=document.head.querySelector<HTMLMetaElement>('meta['+attr+'="'+name+'"]')
 if(!el){el=document.createElement('meta');el.setAttribute(attr,name);document.head.appendChild(el)}
 el.content=value
}
export function robots(indexable:boolean,privatePage=false){
 meta('robots',previewBuild||privatePage?'noindex, nofollow':indexable?'index, follow':'noindex, follow')
}
export function alternatesFor(base:string):SeoAlternate[]{
 return seoLocales.map(locale=>({locale,path:locale==='fa'?base:base+'/'+locale}))
}
export function setSeo(o:SeoOptions){
 const locale=o.locale??'fa',indexable=o.indexable&&!previewBuild
 document.documentElement.lang=locale;document.documentElement.dir=locale==='fa'||locale==='ar'?'rtl':'ltr'
 document.title=o.title
 meta('description',o.description);robots(o.indexable)
 meta('og:title',o.title,true);meta('og:description',o.description,true);meta('og:type',o.article?'article':'website',true);meta('og:site_name','KIKIZ',true)
 meta('twitter:card','summary');meta('twitter:title',o.title);meta('twitter:description',o.description)
 const previous=document.head.querySelector<HTMLLinkElement>('link[rel=canonical]')
 if(o.path&&validPath(o.path)){
  const link=previous??document.createElement('link');link.rel='canonical';link.href=SITE_ORIGIN+o.path
  if(!previous)document.head.appendChild(link)
  meta('og:url',link.href,true)
 }else{previous?.remove();document.head.querySelector('meta[property="og:url"]')?.remove()}
 document.head.querySelectorAll('link[rel="alternate"][hreflang]').forEach(x=>x.remove())
 if(indexable&&o.path){
  const unique=new Map<SeoLocale,string>()
  for(const a of o.alternates??[]){if(seoLocales.includes(a.locale)&&validPath(a.path))unique.set(a.locale,a.path)}
  if(unique.get(locale)===o.path&&unique.size>1){
   for(const [lang,path] of unique){const link=document.createElement('link');link.rel='alternate';link.hreflang=lang;link.href=SITE_ORIGIN+path;document.head.appendChild(link)}
   if(unique.has('fa')){const link=document.createElement('link');link.rel='alternate';link.hreflang='x-default';link.href=SITE_ORIGIN+unique.get('fa');document.head.appendChild(link)}
  }
 }
 document.head.querySelectorAll('script[data-kikiz-seo]').forEach(x=>x.remove())
 if(indexable&&o.schema){const el=document.createElement('script');el.type='application/ld+json';el.dataset.kikizSeo='true';el.textContent=JSON.stringify(o.schema);document.head.appendChild(el)}
}
export const organizationSchema={'@context':'https://schema.org','@type':'Organization','@id':SITE_ORIGIN+'/#organization',name:'KIKIZ',url:SITE_ORIGIN+'/'}
export const websiteSchema={'@context':'https://schema.org','@type':'WebSite',name:'KIKIZ',url:SITE_ORIGIN+'/',inLanguage:'fa',publisher:{'@id':SITE_ORIGIN+'/#organization'}}
export const homeMeta={title:'KIKIZ | مشاوره، طراحی و راه‌اندازی رستوران و کافه',description:'کیکیـز، همراه کسب‌وکارهای غذایی در طراحی کانسپت، هویت برند، منو، تجربه مهمان، عملیات و رشد. WE CARE ABOUT YOUR BUSINESS.',path:'/',indexable:true,schema:{'@context':'https://schema.org','@graph':[organizationSchema,websiteSchema]}}

export function homeMetaFor(locale:SeoLocale):SeoOptions{
 const meta={
 fa:{title:homeMeta.title,description:homeMeta.description},
 en:{title:'KIKIZ | Restaurant & café consulting, design and launch',description:'KIKIZ works alongside food businesses on concept design, brand identity, menus, guest experience, operations and growth. WE CARE ABOUT YOUR BUSINESS.'},
 ar:{title:'KIKIZ | استشارات وتصميم وافتتاح المطاعم والمقاهي',description:'كيكيز تعمل إلى جانب المشاريع الغذائية في تصميم المفهوم والهوية والقائمة وتجربة الضيوف والتشغيل والنمو.'},
 zh:{title:'KIKIZ | 餐厅与咖啡馆咨询、设计及开业',description:'KIKIZ 与餐饮企业并肩开展概念设计、品牌识别、菜单、顾客体验、运营和增长工作。'}
 }[locale]
 const path=locale==='fa'?'/':'/'+locale
 return {...meta,path,locale,indexable:true,alternates:seoLocales.map(l=>({locale:l,path:l==='fa'?'/':'/'+l})),schema:locale==='fa'?homeMeta.schema:{'@context':'https://schema.org','@graph':[organizationSchema,{...websiteSchema,inLanguage:['fa','en','ar','zh']}]}}
}
