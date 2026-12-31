import type {ProjectRecord} from './supabase'
export const MAX_PROJECT_IMAGES=3
export const MAX_PROJECT_IMAGE_BYTES=10*1024*1024
export const imageExtensions:Record<string,string>={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/avif':'avif'}
export function projectImageCount(record:Pick<ProjectRecord,'hero_media_path'|'gallery'>){
  return (record.hero_media_path?.trim()?1:0)+record.gallery.length
}
export function validateProjectMedia(record:Pick<ProjectRecord,'hero_media_path'|'gallery'>):string|null{
  if(projectImageCount(record)>MAX_PROJECT_IMAGES)return 'هر پروژه حداکثر ۳ تصویر (مجموع تصویر اصلی و گالری) دارد.'
  if(record.gallery.some(item=>!item.path?.trim()))return 'مسیر یکی از تصاویر گالری معتبر نیست.'
  return null
}
export async function validateImageFile(file:File):Promise<string>{
  const extension=imageExtensions[file.type]
  if(!extension)throw new Error('فقط JPG، PNG، WebP و AVIF مجاز هستند.')
  if(file.size===0||file.size>MAX_PROJECT_IMAGE_BYTES)throw new Error('حجم تصویر باید بیشتر از صفر و حداکثر ۱۰ مگابایت باشد.')
  const bytes=new Uint8Array(await file.slice(0,40).arrayBuffer())
  const ascii=(start:number,end:number)=>String.fromCharCode(...bytes.slice(start,end))
  const valid=extension==='jpg' ? bytes[0]===0xff&&bytes[1]===0xd8&&bytes[2]===0xff :
    extension==='png' ? [137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v) :
    extension==='webp' ? ascii(0,4)==='RIFF'&&ascii(8,12)==='WEBP' :
    ascii(4,8)==='ftyp'&&(ascii(8,12)==='avif'||ascii(8,12)==='avis'||ascii(16,40).includes('avif')||ascii(16,40).includes('avis'))
  if(!valid)throw new Error('ساختار فایل با فرمت تصویر انتخاب‌شده مطابقت ندارد.')
  return extension
}
