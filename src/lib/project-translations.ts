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
