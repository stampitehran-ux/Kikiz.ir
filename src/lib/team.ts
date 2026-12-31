import type {EditorialLocale,EditorialStatus} from './editorial'
export type TeamMember={
 id?:string;slug:string;locale:EditorialLocale;name:string;role_title:string;bio:string;
 portrait_path:string|null;portrait_alt:string;sort_order:number;status:EditorialStatus;
 created_at?:string;updated_at?:string;published_at?:string|null
}
export function emptyTeamMember():TeamMember{return {slug:'',locale:'fa',name:'',role_title:'',bio:'',portrait_path:null,portrait_alt:'',sort_order:0,status:'draft'}}
export function validateTeamMember(t:TeamMember){
 if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(t.slug)||t.slug.length>120)return 'شناسه باید با حروف انگلیسی کوچک، عدد یا خط تیره باشد.'
 if(!Number.isInteger(t.sort_order)||Math.abs(t.sort_order)>2147483647)return 'ترتیب نمایش معتبر نیست.'
 if(t.status==='published'&&(!t.name.trim()||!t.role_title.trim()))return 'نام و سمت برای انتشار الزامی است.'
 if(t.status==='published'&&t.portrait_path&&!t.portrait_alt.trim())return 'توضیح جایگزین تصویر برای انتشار الزامی است.'
 if(t.name.length>160||t.role_title.length>160||t.bio.length>3000||t.portrait_alt.length>300)return 'طول یکی از فیلدها بیش از حد مجاز است.'
 return null
}
export function teamRoute(locale:EditorialLocale){return locale==='fa'?'/team':'/team/'+locale}
