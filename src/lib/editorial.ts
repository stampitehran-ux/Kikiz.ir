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
  event_starts_at?: string | null
  created_at?: string
  updated_at?: string
  published_at?: string | null
}
export function emptyThinksEntry(pillar: EditorialPillar = 'perspective', locale: EditorialLocale = 'fa'): EditorialEntry {
  return { kind: 'thinks', pillar, locale, slug: '', title: '', summary: '', body: '', seo_title: '', seo_description: '', status: 'draft' }
}
export function validateEditorial(entry: EditorialEntry): string | null {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.slug) || entry.slug.length > 120) {
    return 'شناسه صفحه باید با حروف انگلیسی کوچک، عدد یا خط تیره و حداکثر ۱۲۰ کاراکتر باشد.'
  }
  if (entry.kind === 'thinks' && !editorialPillars.some(p => p.id === entry.pillar)) return 'دسته نوشته را انتخاب کنید.'
  if (entry.status === 'published' && (!entry.title.trim() || !entry.summary.trim() || !entry.body.trim())) {
    return 'برای انتشار، عنوان، خلاصه و متن نوشته باید کامل باشند.'
  }
  if (entry.title.length > 200 || entry.summary.length > 600 || entry.body.length > 100000 || entry.seo_title.length > 200 || entry.seo_description.length > 320) {
    return 'یکی از فیلدها از طول مجاز بیشتر است.'
  }
  return null
}

export type EditorialSummary = Pick<EditorialEntry, 'id' | 'kind' | 'pillar' | 'locale' | 'slug' | 'title' | 'summary' | 'status' | 'published_at'>
export type EditorialTranslation = Pick<EditorialEntry, 'locale' | 'kind' | 'status' | 'slug'>
export function thinksIndexPath(locale: EditorialLocale = 'fa') {
  return locale === 'fa' ? '/thinks' : '/thinks/' + locale
}
export function thinksEntryPath(locale: EditorialLocale, slug: string) {
  return '/thinks/' + locale + '/' + encodeURIComponent(slug)
}
export function isEditorialLocale(value: string): value is EditorialLocale {
  return editorialLocales.some(locale => locale.id === value)
}
export function isEditorialPillar(value: string): value is EditorialPillar {
  return editorialPillars.some(pillar => pillar.id === value)
}
