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
// The initial server response is the authority for crawl eligibility. The
// standalone/Vite build must never make itself indexable during hydration.
function serverIndexPolicy(){
 if(previewBuild||window.location.origin!==SITE_ORIGIN||document.head.querySelector('meta[name="kikiz-build-mode"]')?.getAttribute('content')!=='release-candidate')return 'blocked'
 const policy=document.head.querySelector('meta[name="kikiz-index-policy"]')?.getAttribute('content')
 return policy==='release-indexable'||policy==='release-noindex'?policy:'blocked'
}
export function robots(indexable:boolean,privatePage=false){
 const policy=serverIndexPolicy()
 meta('robots',privatePage||policy==='blocked'?'noindex, nofollow':indexable&&policy==='release-indexable'?'index, follow':'noindex, follow')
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

export function coreMetaFor(page:'about'|'services',locale:SeoLocale):SeoOptions{
 const meta={
 about:{
 fa:{title:'درباره کیکیز | KIKIZ — Food Brand Architects',description:'با نگاه، رویکرد و روش کار KIKIZ آشنا شوید؛ همراه کسب‌وکارهای غذایی از ایده و هویت تا تجربه، عملیات و رشد.'},
 en:{title:'About KIKIZ | Food Brand Architects',description:'Get to know the KIKIZ approach: working alongside food businesses from concept and identity to guest experience, operations and growth.'},
 ar:{title:'عن كيكيز | هندسة العلامات الغذائية',description:'تعرّف على رؤية كيكيز وطريقة عملها إلى جانب المشاريع الغذائية من الفكرة والهوية إلى التجربة والتشغيل والنمو.'},
 zh:{title:'关于 KIKIZ | 餐饮品牌顾问',description:'了解 KIKIZ 的理念与工作方式：从概念和品牌识别，到顾客体验、运营和增长，与餐饮企业并肩工作。'}
 },
 services:{
 fa:{title:'خدمات کیکیز | مشاوره و راه‌اندازی رستوران و کافه',description:'حوزه‌های همکاری KIKIZ در طراحی، ساخت و رشد کسب‌وکارهای غذایی: استراتژی و کانسپت، برند، منو، بازاریابی، عملیات، منابع انسانی و کنترل عملکرد.'},
 en:{title:'KIKIZ services | Restaurant & café consulting',description:'KIKIZ food-business services: concept and strategy, brand, menu, marketing, operations, people and performance control.'},
 ar:{title:'خدمات كيكيز | استشارات المطاعم والمقاهي',description:'خدمات كيكيز للمشاريع الغذائية: المفهوم والاستراتيجية والعلامة والقائمة والتسويق والتشغيل والأفراد وضبط الأداء.'},
 zh:{title:'KIKIZ 服务 | 餐厅与咖啡馆咨询',description:'KIKIZ 餐饮业务服务：概念和战略、品牌、菜单、营销、运营、人员与绩效管理。'}
 }}[page][locale]
 const path=locale==='fa'?'/'+page:'/'+locale+'/'+page
 return {...meta,path,locale,indexable:true,alternates:seoLocales.map(l=>({locale:l,path:l==='fa'?'/'+page:'/'+l+'/'+page}))}
}
