export const editorialPillars = [
  { id: 'perspective', name: 'KIKIZ Perspective', fa: 'نگاه کیکیز' },
  { id: 'the-why-behind', name: 'The Why Behind', fa: 'چرایی پشت تصمیم‌ها' },
  { id: 'trend-radar', name: 'Trend Radar', fa: 'رصد روندها' },
  { id: 'interactive-insights', name: 'Interactive Insights', fa: 'بینش‌های تعاملی' },
] as const
export const editorialLocales = [
  { id: 'fa', name: 'فارسی', dir: 'rtl' },
  { id: 'en', name: 'English', dir: 'ltr' },
  { id: 'ar', name: 'العربية', dir: 'rtl' },
  { id: 'zh', name: '中文', dir: 'ltr' },
] as const
export const editorialStatuses = { draft: 'پیش‌نویس', published: 'منتشرشده', archived: 'بایگانی' } as const
export type EditorialPillar = typeof editorialPillars[number]['id']
export type EditorialLocale = typeof editorialLocales[number]['id']
export type EditorialStatus = keyof typeof editorialStatuses
export type EditorialKind = 'thinks' | 'article' | 'news' | 'event'
export type EditorialEntry = {
  id?: string
  translation_group?: string
  locale: EditorialLocale
  kind: EditorialKind
  pillar: EditorialPillar | null
  slug: string
  title: string
  summary: string
  body: string
  seo_title: string
  seo_description: string
  status: EditorialStatus
  cover_media_path?: string | null
  cover_alt?: string
  event_starts_at?: string | null
  created_at?: string
  updated_at?: string
  published_at?: string | null
}
export const editorialModules = {
  thinks: { route:'/thinks',admin:'/admin/thinks',label:'KIKIZ THINKS', title:'نوشته', marker:'EDITORIAL' },
  article: { route:'/articles',admin:'/admin/articles',label:'مقالات', title:'مقاله', marker:'ARTICLES' },
  news: { route:'/news',admin:'/admin/news',label:'اخبار', title:'خبر', marker:'NEWS' },
  event: { route:'/events',admin:'/admin/events',label:'رویدادها', title:'رویداد', marker:'EVENTS' },
} as const
export function emptyEditorialEntry(kind:EditorialKind, pillar:EditorialPillar='perspective', locale:EditorialLocale='fa'): EditorialEntry {
  return { kind, pillar:kind==='thinks'?pillar:null, locale, slug:'', title:'',summary:'',body:'',seo_title:'',seo_description:'',status:'draft',event_starts_at:null, cover_media_path:null,cover_alt:'' }
}
export function emptyThinksEntry(pillar: EditorialPillar = 'perspective', locale: EditorialLocale = 'fa'): EditorialEntry {
  return emptyEditorialEntry('thinks',pillar,locale)
}
export function validateEditorial(entry: EditorialEntry): string | null {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.slug) || entry.slug.length > 120) {
    return 'شناسه صفحه باید با حروف انگلیسی کوچک، عدد یا خط تیره و حداکثر ۱۲۰ کاراکتر باشد.'
  }
  if (entry.kind === 'thinks' && !editorialPillars.some(p => p.id === entry.pillar)) return 'دسته نوشته را انتخاب کنید.'
  if (entry.kind !== 'thinks' && entry.pillar !== null) return 'دسته THINKS تنها برای نوشته‌های THINKS مجاز است.'
  if(entry.cover_media_path&&(!/^[a-z0-9]+(?:-[a-z0-9]+)*\/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp|avif)$/i.test(entry.cover_media_path)||entry.status==='published'&&!entry.cover_alt?.trim()))return 'برای انتشار تصویر، مسیر معتبر و توضیح جایگزین تصویر الزامی است.'
  if((entry.cover_alt?.length??0)>300)return 'توضیح جایگزین تصویر حداکثر ۳۰۰ کاراکتر است.'
  if (entry.kind === 'event' && entry.status === 'published' && (!entry.event_starts_at || !Number.isFinite(Date.parse(entry.event_starts_at)))) return 'برای انتشار رویداد، زمان شروع معتبر لازم است.'
  if (entry.status === 'published' && (!entry.title.trim() || !entry.summary.trim() || !entry.body.trim())) {
    return 'برای انتشار، عنوان، خلاصه و متن نوشته باید کامل باشند.'
  }
  if (entry.title.length > 200 || entry.summary.length > 600 || entry.body.length > 100000 || entry.seo_title.length > 200 || entry.seo_description.length > 320) {
    return 'یکی از فیلدها از طول مجاز بیشتر است.'
  }
  return null
}

export type EditorialSummary = Pick<EditorialEntry, 'id' | 'kind' | 'pillar' | 'locale' | 'slug' | 'title' | 'summary' | 'status' | 'published_at' | 'event_starts_at'>
export type EditorialTranslation = Pick<EditorialEntry, 'locale' | 'kind' | 'status' | 'slug'>
export function editorialIndexPath(kind:EditorialKind, locale:EditorialLocale='fa') {
  const base=editorialModules[kind].route
  return locale==='fa'?base:base+'/'+locale
}
export function editorialEntryPath(kind:EditorialKind, locale:EditorialLocale, slug:string) {
  return editorialModules[kind].route+'/'+locale+'/'+encodeURIComponent(slug)
}
export function thinksIndexPath(locale:EditorialLocale='fa'){return editorialIndexPath('thinks',locale)}
export function thinksEntryPath(locale:EditorialLocale,slug:string){return editorialEntryPath('thinks',locale,slug)}
export function toLocalDateInput(value:string|null|undefined) {
  if(!value)return ''
  const date=new Date(value)
  if(!Number.isFinite(date.getTime()))return ''
  const pad=(n:number)=>String(n).padStart(2,'0')
  return date.getFullYear()+'-'+pad(date.getMonth()+1)+'-'+pad(date.getDate())+'T'+pad(date.getHours())+':'+pad(date.getMinutes())
}
export function fromLocalDateInput(value:string):string|null{
  if(!value)return null
  const date=new Date(value)
  if(!Number.isFinite(date.getTime()) || toLocalDateInput(date.toISOString())!==value)return null
  return date.toISOString()
}
export function isEditorialLocale(value: string): value is EditorialLocale {
  return editorialLocales.some(locale => locale.id === value)
}
export function isEditorialPillar(value: string): value is EditorialPillar {
  return editorialPillars.some(pillar => pillar.id === value)
}
