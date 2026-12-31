import type {ProjectRecord,ProjectStatus} from './supabase'
export type TranslationLocale='en'|'ar'|'zh'
export type ProjectTranslation={project_id:string;locale:TranslationLocale;name:string;category:string;intro:string;challenge:string;approach:string;services:string[];outcomes:string[];media_copy:{path:string;alt:string;caption?:string}[];quote_text:string;quote_attribution:string;quote_role:string;seo_title:string;seo_description:string;status:ProjectStatus;source_updated_at?:string;updated_at?:string;created_at?:string;published_at?:string|null}
export const translationLocales=[{id:'en',name:'English',dir:'ltr'},{id:'ar',name:'العربية',dir:'rtl'},{id:'zh',name:'中文',dir:'ltr'}] as const
export function mediaForTranslation(parent:ProjectRecord,current:ProjectTranslation['media_copy']=[]){
 return [...new Set([parent.hero_media_path,...parent.gallery.map(g=>g.path)].filter((x):x is string=>!!x))].map(path=>current.find(m=>m.path===path)??{path,alt:'',caption:''})
}
export function emptyProjectTranslation(parent:ProjectRecord,locale:TranslationLocale):ProjectTranslation{
 return {project_id:parent.id!,locale,name:'',category:'',intro:'',challenge:'',approach:'',services:[],outcomes:[],media_copy:mediaForTranslation(parent),quote_text:'',quote_attribution:'',quote_role:'',seo_title:'',seo_description:'',status:'draft'}
}
export function validateTranslation(t:ProjectTranslation,p:ProjectRecord){
 if(!p.id||!p.updated_at||t.project_id!==p.id)return 'نسخه اصلی پروژه نامعتبر است؛ دوباره بارگیری کنید.'
 if(t.quote_text.trim()&&(!p.quote?.text||!t.quote_attribution.trim()))return 'نقل‌قول نیازمند متن اصلی و نام گوینده است.'
 if(t.services.length>30||t.outcomes.length>30||t.services.some(x=>x.length>500)||t.outcomes.some(x=>x.length>1000))return 'فهرست خدمات یا نتایج بیش از حد مجاز است.'
 if(t.status==='published'){
  if(p.status!=='published')return 'ابتدا نسخه اصلی پروژه باید منتشر شود.'
  if(![t.name,t.intro,t.seo_title,t.seo_description].every(x=>x.trim()))return 'نام، معرفی، عنوان سئو و توضیح سئو برای انتشار الزامی است.'
  if(mediaForTranslation(p,t.media_copy).some(m=>!m.alt.trim()))return 'متن جایگزین همه تصاویر مشترک الزامی است.'
 }
 return ''
}

export type PublicTranslation=Pick<ProjectTranslation,'project_id'|'locale'|'name'|'category'|'intro'|'status'|'source_updated_at'|'seo_title'|'seo_description'|'media_copy'>&Partial<Pick<ProjectTranslation,'challenge'|'approach'|'services'|'outcomes'|'quote_text'|'quote_attribution'|'quote_role'>>
export type LocalizedSummary=import('./supabase').PublicProjectSummary&{translated?:boolean;heroAlt?:string;heroCaption?:string}
const nonempty=(x:unknown):x is string=>typeof x==='string'&&!!x.trim()
export function currentProjectTranslation(t:PublicTranslation,p:Pick<ProjectRecord,'id'|'status'|'updated_at'>){
 return !!t&&!!p.id&&!!p.updated_at&&p.status==='published'&&t.project_id===p.id&&t.status==='published'&&translationLocales.some(l=>l.id===t.locale)&&t.source_updated_at===p.updated_at&&[t.name,t.intro,t.seo_title,t.seo_description].every(nonempty)&&typeof t.category==='string'&&Array.isArray(t.media_copy)
}
function mediaCopy(t:PublicTranslation,path:string){return t.media_copy.find(m=>m&&m.path===path&&nonempty(m.alt)&&typeof (m.caption??'')==='string')}
export function validDetailTranslation(t:PublicTranslation,p:ProjectRecord){
 return currentProjectTranslation(t,p)&&[t.challenge,t.approach,t.quote_text,t.quote_attribution,t.quote_role].every(x=>typeof x==='string')&&Array.isArray(t.services)&&t.services.every(x=>typeof x==='string')&&Array.isArray(t.outcomes)&&t.outcomes.every(x=>typeof x==='string')&&mediaForTranslation(p).every(m=>!!mediaCopy(t,m.path))&&(!t.quote_text||!!p.quote?.text&&nonempty(t.quote_attribution))
}
export function localizeSummary(p:import('./supabase').PublicProjectSummary,t?:PublicTranslation):LocalizedSummary{
 if(!t||!currentProjectTranslation(t,p))return p
 const media=p.hero_media_path?mediaCopy(t,p.hero_media_path):undefined
 if(p.hero_media_path&&!media)return p
 return {...p,name:t.name,category:t.category,intro:t.intro,translated:true,heroAlt:media?.alt,heroCaption:media?.caption}
}
export function localizeDetail(p:ProjectRecord,t:PublicTranslation):ProjectRecord{
 return {...p,name:t.name,category:t.category,intro:t.intro,challenge:t.challenge!,approach:t.approach!,services:t.services!,outcomes:t.outcomes!,seo_title:t.seo_title,seo_description:t.seo_description,gallery:p.gallery.map(m=>({path:m.path,alt:mediaCopy(t,m.path)!.alt,caption:mediaCopy(t,m.path)!.caption})),quote:t.quote_text?{text:t.quote_text,attribution:t.quote_attribution!,role:t.quote_role}:null}
}
export function translationHeroCopy(t:PublicTranslation|undefined,path:string|null){return t&&path?mediaCopy(t,path):undefined}
