import { publicContactFields, publicSettingsFields, readWebsiteContact, readWebsiteSettings, type SettingsLocale, type WebsiteContact, type WebsiteSettings } from './website-settings'
import { validateImageFile,validateProjectMedia } from './project-media'
import type { EditorialEntry, EditorialKind, EditorialLocale, EditorialSummary, EditorialTranslation } from './editorial'

export type ProjectStatus = 'draft' | 'published' | 'archived'

export type ProjectRecord = {
  id?: string
  slug: string
  name: string
  category: string
  status: ProjectStatus
  intro: string
  challenge: string
  approach: string
  services: string[]
  outcomes: string[]
  hero_media_path: string | null
  gallery: { path: string; alt: string; caption?: string }[]
  quote: { text: string; attribution: string; role?: string } | null
  seo_title: string
  seo_description: string
  sort_order: number
  created_at?: string
  updated_at?: string
  published_at?: string | null
}

export type AuthUser = { id: string; email?: string; app_metadata?: Record<string, unknown> }
type AuthSession = { access_token: string; refresh_token: string; expires_at: number; user: AuthUser }
const URL = import.meta.env.VITE_SUPABASE_URL as string | undefined
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined
export const SESSION_KEY = 'kikiz-admin-auth-v1'
export const SESSION_INVALID_EVENT='kikiz-admin-session-invalid'
let sessionRevision=0
let refreshInFlight:Promise<string|null>|null=null

function config() {
  if (!URL || !KEY) throw new Error('اتصال دیتابیس تنظیم نشده است. متغیرهای محیطی Supabase را بررسی کنید.')
  return { url: URL.replace(/\/$/, ''), key: KEY }
}
export function readSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const session = JSON.parse(raw) as AuthSession
    return session?.user?.app_metadata?.role === 'kikiz_admin' &&
      typeof session.user.id==='string' && !!session.user.id &&
      typeof session.access_token === 'string' && !!session.access_token && typeof session.refresh_token === 'string' && !!session.refresh_token &&
      Number.isFinite(session.expires_at) ? session : null
  } catch { return null }
}
function storeSession(session: AuthSession | null) {
  sessionRevision++
  if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  else {localStorage.removeItem(SESSION_KEY);window.dispatchEvent(new Event(SESSION_INVALID_EVENT))}
}
async function authFetch(path: string, body: unknown) {
  const { url, key } = config()
  const response = await fetch(url + '/auth/v1/' + path, {
    method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.msg || data.message || data.error_description || 'ورود ناموفق بود.')
  return data
}
async function currentAccessToken() {
  const session=readSession()
  if(!session)return null
  if(session.expires_at>Math.floor(Date.now()/1000)+60)return session.access_token
  if(refreshInFlight)return refreshInFlight
  const revision=sessionRevision
  const refresh=async()=>{
    try{
      const data=await authFetch('token?grant_type=refresh_token',{refresh_token:session.refresh_token})
      // An old refresh must not overwrite logout or a newly selected session.
      if(revision!==sessionRevision||readSession()?.refresh_token!==session.refresh_token)return null
      if(data.user?.app_metadata?.role!=='kikiz_admin'||data.user.id!==session.user.id||typeof data.access_token!=='string'||typeof data.refresh_token!=='string'){
        storeSession(null);return null
      }
      storeSession({...data,expires_at:Math.floor(Date.now()/1000)+(data.expires_in||3600)})
      return data.access_token as string
    }catch{
      if(revision===sessionRevision&&readSession()?.refresh_token===session.refresh_token)storeSession(null)
      return null
    }
  }
  refreshInFlight=refresh()
  try{return await refreshInFlight}finally{refreshInFlight=null}
}

// Local storage is an untrusted cache. Verify cached admin identity at the Auth
// server before mounting any privileged workspace. RLS stays authoritative.
export async function restoreAdminSession(signal?:AbortSignal):Promise<AuthUser|null>{
  const session=readSession()
  if(!session)return null
  const token=await currentAccessToken()
  if(!token||signal?.aborted)return null
  const revision=sessionRevision
  const {url,key}=config()
  try{
    const response=await fetch(url+'/auth/v1/user',{signal,cache:'no-store',headers:{apikey:key,Authorization:'Bearer '+token}})
    const user=await response.json().catch(()=>({})) as AuthUser
    if(signal?.aborted||revision!==sessionRevision||readSession()?.access_token!==token)return null
    if(!response.ok||user.id!==session.user.id||user.app_metadata?.role!=='kikiz_admin'){storeSession(null);return null}
    return user
  }catch{
    if(!signal?.aborted&&revision===sessionRevision&&readSession()?.access_token===token)storeSession(null)
    return null
  }
}
async function revokeLocalToken(token:string):Promise<boolean>{
  try{const {url,key}=config();const response=await fetch(url+'/auth/v1/logout?scope=local',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+token}});return response.ok}
  catch{return false}
}
class SupabaseRequestError extends Error {
  constructor(message:string, readonly status:number) { super(message) }
}
async function request(path: string, init: RequestInit = {}, requireAuth = false) {
  const { url, key } = config()
  const token = requireAuth ? await currentAccessToken() : null
  if (requireAuth && !token) throw new Error('نشست شما منقضی شده است؛ دوباره وارد شوید.')
  const response = await fetch(url + path, {
    ...init,
    headers: {
      apikey: key,
      Authorization: 'Bearer ' + (token || key),
      ...(init.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...init.headers,
    },
  })
  if (response.status === 204) return null
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    if(requireAuth&&response.status===401&&readSession()?.access_token===token)storeSession(null)
    throw new SupabaseRequestError(data.message || data.msg || data.error || 'درخواست به سرور ناموفق بود.',response.status)
  }
  return data
}
export async function signIn(email: string, password: string) {
  const data = await authFetch('token?grant_type=password', { email: email.trim(), password })
  const session: AuthSession = { ...data, expires_at: Math.floor(Date.now() / 1000) + (data.expires_in || 3600) }
  if (session.user?.app_metadata?.role !== 'kikiz_admin' || !session.user.id || typeof session.access_token!=='string' || typeof session.refresh_token!=='string') {
    storeSession(null)
    if(typeof session.access_token==='string')void revokeLocalToken(session.access_token)
    throw new Error('این حساب دسترسی مدیریت کیکیز ندارد.')
  }
  storeSession(session)
  return session.user
}
export async function signOut():Promise<boolean> {
  const session=readSession()
  storeSession(null) // fail closed locally even if the network is unavailable
  return session?revokeLocalToken(session.access_token):true
}
// Keep response projections aligned with the CMS column grants. Actor IDs
// are write-only here, even for managers. Audit reads have separate RLS.
const publicProjectFields='id,slug,name,category,status,intro,challenge,approach,services,outcomes,hero_media_path,gallery,quote,seo_title,seo_description,sort_order,updated_at'
const managerProjectFields=publicProjectFields+',created_at,published_at'

export async function getProjects(includeArchived = false): Promise<ProjectRecord[]> {
  const query = new URLSearchParams({select:includeArchived ? managerProjectFields : publicProjectFields,order:'sort_order.asc,name.asc'})
  if (!includeArchived) query.set('status','eq.published')
  return request('/rest/v1/projects?' + query.toString(), {}, includeArchived) as Promise<ProjectRecord[]>
}
export type PublicProjectSummary = Pick<ProjectRecord,'id'|'slug'|'name'|'category'|'intro'|'status'|'sort_order'|'hero_media_path'|'updated_at'>
export async function getPublishedProjects(signal?:AbortSignal,homeOnly=false):Promise<PublicProjectSummary[]>{
  const filters=new URLSearchParams({select:'id,slug,name,category,intro,status,sort_order,hero_media_path,updated_at',status:'eq.published',order:'sort_order.asc,name.asc,slug.asc'})
  if(homeOnly)filters.set('limit','3')
  const rows=await request('/rest/v1/projects?'+filters.toString(),{signal,cache:'no-store'}) as PublicProjectSummary[]
  const published=rows.filter(row=>row.status==='published'&&!!row.intro?.trim()).sort((a,b)=>a.sort_order-b.sort_order||a.name.localeCompare(b.name)||a.slug.localeCompare(b.slug))
  return homeOnly?published.slice(0,3):published
}
export async function getProjectBySlug(slug:string,signal?:AbortSignal):Promise<ProjectRecord|null>{
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))return null
  const filters=new URLSearchParams({select:publicProjectFields,slug:'eq.'+slug,status:'eq.published',limit:'1'})
  const rows=await request('/rest/v1/projects?'+filters.toString(),{signal,cache:'no-store'}) as ProjectRecord[]
  return rows.find(row=>row.status==='published'&&row.slug===slug&&!!row.intro?.trim())??null
}
export async function saveProject(record: ProjectRecord): Promise<ProjectRecord> {
  const mediaError=validateProjectMedia(record)
  if(mediaError)throw new Error(mediaError)
  if(record.status==='published'&&!record.intro.trim())throw new Error('برای انتشار معرفی واقعی پروژه الزامی است.')
  const isExisting=Boolean(record.id&&record.id!=='__new__')
  const {slug,name,category,status,intro,challenge,approach,services,outcomes,hero_media_path,gallery,quote,seo_title,seo_description,sort_order,published_at}=record
  const payload={slug,name,category,status,intro,challenge,approach,services,outcomes,hero_media_path,gallery,quote,seo_title,seo_description,sort_order,published_at,updated_by:readSession()?.user.id,created_by:isExisting?undefined:readSession()?.user.id}
  const filters=new URLSearchParams({select:managerProjectFields})
  if(isExisting){
    filters.set('id','eq.'+record.id)
    if(record.updated_at)filters.set('updated_at','eq.'+record.updated_at)
  }
  const rows=await request('/rest/v1/projects?'+filters.toString(),{
    method:isExisting?'PATCH':'POST',headers:{Prefer:'return=representation'},body:JSON.stringify(payload)
  },true) as ProjectRecord[]
  if(!rows?.[0])throw new Error('پرونده ذخیره نشد. ممکن است نسخه جدیدتری وجود داشته باشد؛ فهرست را دوباره بارگیری کنید.')
  return rows[0]
}
export async function removeProject(id:string,updatedAt?:string){
  const filters=new URLSearchParams({select:'id',id:'eq.'+id})
  if(updatedAt)filters.set('updated_at','eq.'+updatedAt)
  const rows=await request('/rest/v1/projects?'+filters.toString(),{method:'DELETE',headers:{Prefer:'return=representation'}},true) as Pick<ProjectRecord,'id'>[]
  if(!rows?.[0])throw new Error('پرونده حذف نشد؛ فهرست را دوباره بارگیری کنید.')
}
export async function uploadProjectImage(file: File, slug: string) {
  const ext = await validateImageFile(file)
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))throw new Error('پیش از آپلود، شناسه معتبر پروژه را وارد کنید.')
  const { url, key } = config()
  const token = await currentAccessToken()
  if (!token) throw new Error('برای آپلود باید وارد حساب مدیر شوید.')
  const path = slug + '/' + crypto.randomUUID() + '.' + ext
  const response = await fetch(url + '/storage/v1/object/project-media/' + path.split('/').map(encodeURIComponent).join('/'), {
    method: 'POST', headers: { apikey: key, Authorization: 'Bearer ' + token, 'Content-Type': file.type, 'x-upsert': 'false', 'cache-control': 'max-age=60' }, body: file,
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.message || 'آپلود تصویر ناموفق بود.')
  }
  return path
}
// Public components use only the publishable key, even when an admin is signed in.
// Admin previews use the session token, never a public or transferable signed URL.
export async function downloadProjectMedia(path:string,admin=false,signal?:AbortSignal):Promise<Blob>{
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*\/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp|avif)$/i.test(path)) throw new Error('مسیر تصویر نامعتبر است.')
  const {url,key}=config()
  const token=admin?await currentAccessToken():null
  if(admin&&!token)throw new Error('نشست مدیریت منقضی شده است.')
  const response=await fetch(url+'/storage/v1/object/authenticated/project-media/'+path.split('/').map(encodeURIComponent).join('/'),{
    signal,cache:'no-store',headers:{apikey:key,Authorization:'Bearer '+(token||key)}
  })
  if(!response.ok){if(admin&&response.status===401&&readSession()?.access_token===token)storeSession(null);throw new Error('دریافت تصویر ممکن نیست.')}
  const blob=await response.blob()
  if(!['image/jpeg','image/png','image/webp','image/avif'].includes(blob.type)||!blob.size||blob.size>10*1024*1024)throw new Error('فایل تصویر نامعتبر است.')
  return blob
}

// All editorial writes use the same verified admin session and explicit fields.
// The database, not the browser, sets lifecycle timestamps and enforces RLS.
const publicEditorialFields='id,translation_group,locale,kind,pillar,slug,title,summary,body,seo_title,seo_description,status,event_starts_at,published_at,cover_media_path,cover_alt'
const managerEditorialFields=publicEditorialFields+',created_at,updated_at'

export async function listAdminEditorial(kind: EditorialKind): Promise<EditorialEntry[]> {
  const query = new URLSearchParams({select:managerEditorialFields,kind:'eq.'+kind,order:'updated_at.desc'})
  return request('/rest/v1/editorial_entries?'+query.toString(),{},true) as Promise<EditorialEntry[]>
}
export async function saveEditorialEntry(entry: EditorialEntry): Promise<EditorialEntry> {
  const { id, translation_group, locale, kind, pillar, slug, title, summary, body, seo_title, seo_description, status, event_starts_at, updated_at, cover_media_path, cover_alt } = entry
  const payload = { translation_group, locale, kind, pillar, slug, title, summary, body, seo_title, seo_description, status, event_starts_at, cover_media_path, cover_alt }
  const filters = new URLSearchParams({select:managerEditorialFields})
  if (id) {
    filters.set('kind','eq.'+kind)
    filters.set('id','eq.'+id)
    if (updated_at) filters.set('updated_at','eq.'+updated_at)
  }
  const rows = await request('/rest/v1/editorial_entries?'+filters.toString(), {
    method:id?'PATCH':'POST',
    headers:{Prefer:'return=representation'},
    body:JSON.stringify(payload),
  },true) as EditorialEntry[]
  if (!rows?.[0]) throw new Error('محتوا ذخیره نشد. شاید نسخه جدیدتری وجود دارد؛ فهرست را دوباره بارگیری کنید.')
  return rows[0]
}
export async function deleteEditorialEntry(entry: EditorialEntry): Promise<void> {
  if (!entry.id) throw new Error('این نوشته هنوز ذخیره نشده است.')
  const filters = new URLSearchParams({select:'id',id:'eq.'+entry.id,kind:'eq.'+entry.kind})
  if (entry.updated_at) filters.set('updated_at','eq.'+entry.updated_at)
  const rows = await request('/rest/v1/editorial_entries?'+filters.toString(),{
    method:'DELETE',headers:{Prefer:'return=representation'}
  },true) as Pick<EditorialEntry,'id'>[]
  if (!rows?.[0]) throw new Error('نوشته حذف نشد. فهرست را دوباره بارگیری کنید.')
}
export async function listPublishedEditorial(kind: EditorialKind, locale: EditorialLocale, signal?: AbortSignal): Promise<EditorialSummary[]> {
  const params = new URLSearchParams({select:'id,kind,pillar,locale,slug,title,summary,status,published_at,event_starts_at',kind:'eq.'+kind,locale:'eq.'+locale,status:'eq.published',body:'match.[^[:space:]]',order:'published_at.desc,slug.asc'})
  const rows = await request('/rest/v1/editorial_entries?'+params.toString(), {signal}) as EditorialSummary[]
  // Defensive filtering complements (never replaces) server-side RLS.
  return rows.filter(row => row.status === 'published' && row.kind === kind && row.locale === locale && (kind!=='event'||Number.isFinite(Date.parse(row.event_starts_at??''))))
}
export async function getPublishedEditorial(kind: EditorialKind, locale: EditorialLocale, slug: string, signal?: AbortSignal): Promise<EditorialEntry | null> {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 120) return null
  const params = new URLSearchParams({select:publicEditorialFields,kind:'eq.'+kind,locale:'eq.'+locale,slug:'eq.'+slug,status:'eq.published',body:'match.[^[:space:]]',limit:'1'})
  const rows = await request('/rest/v1/editorial_entries?'+params.toString(), {signal}) as EditorialEntry[]
  return rows.find(row => row.status === 'published' && row.kind === kind && row.locale === locale && row.slug === slug && !!row.body?.trim() && (kind!=='event'||Number.isFinite(Date.parse(row.event_starts_at??'')))) ?? null
}
export async function listPublishedTranslations(kind: EditorialKind, group: string, signal?: AbortSignal): Promise<EditorialTranslation[]> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(group)) return []
  const params = new URLSearchParams({select:'locale,kind,status,slug',kind:'eq.'+kind,translation_group:'eq.'+group,status:'eq.published',body:'match.[^[:space:]]',limit:'4'})
  const rows = await request('/rest/v1/editorial_entries?'+params.toString(), {signal}) as EditorialTranslation[]
  return rows.filter(row => row.status === 'published' && row.kind === kind)
}

// Storage is the source of truth for file IDs, MIME and size; no duplicate metadata rows.
export type MediaListItem={name:string;id:string|null;metadata?:{size?:number;mimetype?:string}|null;created_at?:string|null}
export const MEDIA_PAGE_SIZE=24
export async function listProjectMedia(folder:string,offset=0,search='',signal?:AbortSignal):Promise<MediaListItem[]>{
  if(folder&&!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(folder))throw new Error('پوشه نامعتبر است.')
  const rows=await request('/storage/v1/object/list/project-media',{
    method:'POST',signal,body:JSON.stringify({prefix:folder,limit:MEDIA_PAGE_SIZE,offset,sortBy:{column:'name',order:'asc'},search:search.trim().slice(0,120)})
  },true)
  if(!Array.isArray(rows))throw new Error('پاسخ کتابخانه رسانه نامعتبر است.')
  return rows.filter(row=>row&&typeof row.name==='string'&&(row.id===null||typeof row.id==='string'))
}

const publicTeamFields='id,slug,locale,name,role_title,bio,portrait_path,portrait_alt,sort_order,status'
const managerTeamFields=publicTeamFields+',created_at,updated_at,published_at'

export async function listTeamMembers(signal?:AbortSignal):Promise<import('./team').TeamMember[]>{
  const query=new URLSearchParams({select:managerTeamFields,order:'locale.asc,sort_order.asc,name.asc,slug.asc'})
  return request('/rest/v1/team_members?'+query.toString(),{signal},true)
}
export async function getPublishedTeam(locale:EditorialLocale,signal?:AbortSignal,homeOnly=false):Promise<import('./team').TeamMember[]>{
  const filters=new URLSearchParams({select:publicTeamFields,locale:'eq.'+locale,status:'eq.published',order:'sort_order.asc,name.asc,slug.asc'})
  if(homeOnly)filters.set('limit','6')
  const rows=await request('/rest/v1/team_members?'+filters.toString(),{signal,cache:'no-store'}) as import('./team').TeamMember[]
  const published=rows.filter(t=>t.locale===locale&&t.status==='published'&&!!t.name?.trim()&&!!t.role_title?.trim())
    .sort((a,b)=>a.sort_order-b.sort_order||a.name.localeCompare(b.name)||a.slug.localeCompare(b.slug))
  return homeOnly?published.slice(0,6):published
}
export async function saveTeamMember(t:import('./team').TeamMember):Promise<import('./team').TeamMember>{
  const {id,slug,locale,name,role_title,bio,portrait_path,portrait_alt,sort_order,status,updated_at}=t
  const filters=new URLSearchParams({select:managerTeamFields})
  if(id){filters.set('id','eq.'+id);if(updated_at)filters.set('updated_at','eq.'+updated_at)}
  const data=await request('/rest/v1/team_members?'+filters.toString(),{method:id?'PATCH':'POST',headers:{Prefer:'return=representation'},body:JSON.stringify({slug,locale,name,role_title,bio,portrait_path,portrait_alt,sort_order,status})},true)
  if(!data?.[0])throw new Error('پرونده ذخیره نشد؛ ممکن است نسخه جدیدتری وجود داشته باشد.')
  return data[0]
}
export async function deleteTeamMember(t:import('./team').TeamMember){
  if(!t.id)throw new Error('پرونده هنوز ذخیره نشده است.')
  const filters=new URLSearchParams({select:'id',id:'eq.'+t.id})
  if(t.updated_at)filters.set('updated_at','eq.'+t.updated_at)
  const data=await request('/rest/v1/team_members?'+filters.toString(),{method:'DELETE',headers:{Prefer:'return=representation'}},true)
  if(!data?.[0])throw new Error('حذف تأیید نشد؛ فهرست را دوباره بارگیری کنید.')
}

export function clearLocalAdminSession(){storeSession(null)}

export async function listAdminSubmissions(kind:import('./submissions').SubmissionKind,status:import('./submissions').SubmissionStatus|'all',offset:number,signal?:AbortSignal):Promise<import('./submissions').SubmissionRecord[]>{
 const filters=new URLSearchParams({select:'id,kind,locale,full_name,email,phone,city,business_name,discipline,experience_years,message,privacy_version,consent_at,status,created_at,updated_at',kind:'eq.'+kind,order:'created_at.desc,id.desc',limit:'30',offset:String(offset)})
 if(status!=='all')filters.set('status','eq.'+status)
 const rows=await request('/rest/v1/kikiz_submissions?'+filters.toString(),{signal},true) as import('./submissions').SubmissionRecord[]
 return rows.filter(r=>r.kind===kind&&(status==='all'||r.status===status))
}
export async function updateAdminSubmissionStatus(record:import('./submissions').SubmissionRecord,status:import('./submissions').SubmissionStatus):Promise<import('./submissions').SubmissionRecord>{
 if(!['new','under_review','contacted','closed'].includes(status))throw Error('وضعیت درخواست معتبر نیست.')
 const filters=new URLSearchParams({id:'eq.'+record.id,kind:'eq.'+record.kind,updated_at:'eq.'+record.updated_at})
 const rows=await request('/rest/v1/kikiz_submissions?'+filters.toString(),{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify({status})},true) as import('./submissions').SubmissionRecord[]
 if(!rows?.[0]||rows[0].id!==record.id||rows[0].kind!==record.kind||rows[0].status!==status)throw Error('وضعیت درخواست تأیید نشد؛ فهرست را دوباره بارگیری کنید.')
 return rows[0]
}

export async function getAdminAnalytics(period:import('./analytics').AnalyticsPeriod,signal?:AbortSignal):Promise<import('./analytics').AnalyticsSummary>{
  const {parseAnalytics}=await import('./analytics')
  return parseAnalytics(await request('/rest/v1/rpc/kikiz_admin_analytics',{method:'POST',body:JSON.stringify({p_days:period}),signal,cache:'no-store'},true),period)
}

export async function getAdminTraffic(period:import('./analytics').AnalyticsPeriod,signal?:AbortSignal):Promise<import('./traffic').TrafficSummary>{
 const {parseTraffic}=await import('./traffic')
 return parseTraffic(await request('/rest/v1/rpc/kikiz_admin_traffic',{method:'POST',body:JSON.stringify({p_days:period}),signal,cache:'no-store'},true),period)
}

const translationSummaryFields='project_id,locale,name,category,intro,status,source_updated_at,seo_title,seo_description,media_copy'
const translationDetailFields=translationSummaryFields+',challenge,approach,services,outcomes,quote_text,quote_attribution,quote_role'

// Authenticated manager workflow. The RPC locks and compares the source
// revision in the same transaction as the write, plus optimistic copy revision.
export async function listAdminProjectTranslations(projectId:string,signal?:AbortSignal):Promise<import('./project-translations').ProjectTranslation[]>{
 const query=new URLSearchParams({select:translationDetailFields+',created_at,updated_at,published_at',project_id:'eq.'+projectId,order:'locale.asc'})
 return request('/rest/v1/project_translations?'+query.toString(),{signal},true)
}
export async function saveProjectTranslation(t:import('./project-translations').ProjectTranslation,parentRevision:string):Promise<import('./project-translations').ProjectTranslation>{
 const {project_id,locale,name,category,intro,challenge,approach,services,outcomes,media_copy,quote_text,quote_attribution,quote_role,seo_title,seo_description,status,updated_at}=t
 const row=await request('/rest/v1/rpc/save_kikiz_project_translation',{method:'POST',headers:{Accept:'application/vnd.pgrst.object+json'},body:JSON.stringify({p_project_id:project_id,p_locale:locale,p_expected_source_updated_at:parentRevision,p_expected_translation_updated_at:updated_at??null,p_fields:{name,category,intro,challenge,approach,services,outcomes,media_copy,quote_text,quote_attribution,quote_role,seo_title,seo_description,status}})},true)
 if(!row||row.project_id!==project_id||row.locale!==locale||row.status!==status||!row.updated_at)throw new Error('ذخیره تأیید نشد؛ بازخوانی کنید.')
 return row
}
export async function deleteProjectTranslation(t:import('./project-translations').ProjectTranslation){
 if(!t.updated_at)throw new Error('ترجمه هنوز ذخیره نشده است.')
 const q=new URLSearchParams({select:'project_id,locale',project_id:'eq.'+t.project_id,locale:'eq.'+t.locale,updated_at:'eq.'+t.updated_at})
 const rows=await request('/rest/v1/project_translations?'+q.toString(),{method:'DELETE',headers:{Prefer:'return=representation'}},true)
 if(!Array.isArray(rows)||rows.length!==1||rows[0].project_id!==t.project_id||rows[0].locale!==t.locale)throw new Error('حذف تأیید نشد؛ بازخوانی کنید.')
}

// Public API only: use publishable key even for a signed-in manager. Restrict
// each bounded request to explicitly fetched, valid published project IDs.
export async function listPublicProjectTranslations(ids:string[],detail=false,signal?:AbortSignal,onlyLocale?:'en'|'ar'|'zh'):Promise<import('./project-translations').PublicTranslation[]>{
 const valid=[...new Set(ids.filter(id=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)))];
 const result:import('./project-translations').PublicTranslation[]=[]
 const select=detail?translationDetailFields:translationSummaryFields
 for(let i=0;i<valid.length;i+=40){const batch=valid.slice(i,i+40),q=new URLSearchParams({select,project_id:'in.('+batch.join(',')+')',status:'eq.published',order:'project_id.asc,locale.asc',limit:String(batch.length*3)})
  if(onlyLocale)q.set('locale','eq.'+onlyLocale)
  const controller=new AbortController(),abort=()=>controller.abort()
  if(signal?.aborted)abort();else signal?.addEventListener('abort',abort,{once:true})
  const timer=setTimeout(abort,6000)
  let rows:unknown;try{rows=await request('/rest/v1/project_translations?'+q.toString(),{signal:controller.signal,cache:'no-store'})}finally{clearTimeout(timer);signal?.removeEventListener('abort',abort)}
  if(!Array.isArray(rows)||rows.length>batch.length*3)throw new Error('پاسخ ترجمه‌ها نامعتبر است.')
  result.push(...rows.filter(x=>x&&batch.includes(x.project_id)&&(!onlyLocale||x.locale===onlyLocale)))
 }
 return result
}

export async function getAdminFollowup(period:import('./analytics').AnalyticsPeriod,signal?:AbortSignal):Promise<import('./analytics').FollowupSummary>{
 const {parseFollowup}=await import('./analytics')
 return parseFollowup(await request('/rest/v1/rpc/kikiz_admin_followup',{method:'POST',body:JSON.stringify({p_days:period}),signal,cache:'no-store'},true),period)
}

export async function getAdminSearch(period:import('./analytics').AnalyticsPeriod,signal?:AbortSignal):Promise<import('./search-console').SearchSummary>{
 const {parseSearchSummary}=await import('./search-console')
 return parseSearchSummary(await request('/rest/v1/rpc/kikiz_admin_search',{method:'POST',body:JSON.stringify({p_days:period}),signal,cache:'no-store'},true),period)
}
export async function importAdminSearch(rows:import('./search-console').SearchDay[],signal?:AbortSignal):Promise<number>{
 const result=await request('/rest/v1/rpc/kikiz_import_search',{method:'POST',body:JSON.stringify({p_rows:rows}),signal,cache:'no-store'},true)
 if(!result||result.source!=='manager_import'||result.imported!==rows.length)throw Error('ذخیره آمار جست‌وجو تأیید نشد.')
 return result.imported
}

export type WebsiteEntry = WebsiteSettings | WebsiteContact
export type VersionedWebsiteEntry<T extends WebsiteEntry = WebsiteEntry> = T & {updated_at:string}
export const settingsConflict = 'نسخه در سرور تغییر کرده است. متن خود را نگه دارید و پیش از تلاش دوباره بازخوانی کنید.'

function websiteTable(entry:WebsiteEntry) {
  return 'owner_key' in entry ? 'website_contacts' : 'website_settings'
}
function websiteProjection(table:'website_contacts'|'website_settings') {
  return (table==='website_contacts' ? publicContactFields : publicSettingsFields) + ',updated_at'
}
function parseWebsiteVersion(row:unknown, table:'website_contacts'|'website_settings'):VersionedWebsiteEntry {
  if (!row || typeof row!=='object' || !('status' in row) || !('updated_at' in row) ||
      (row.status!=='draft' && row.status!=='published') || typeof row.updated_at!=='string' ||
      !Number.isFinite(Date.parse(row.updated_at))) throw new Error('پاسخ تنظیمات معتبر نیست.')
  const entry=table==='website_contacts' ? readWebsiteContact(row,row.status) : readWebsiteSettings(row,row.status)
  if (!entry) throw new Error('پاسخ تنظیمات معتبر نیست.')
  return {...entry,updated_at:row.updated_at}
}
function websiteIdentity(entry:WebsiteEntry) {
  const keys={locale:'eq.'+entry.locale,status:'eq.'+entry.status}
  return 'owner_key' in entry ? {...keys,owner_key:'eq.'+entry.owner_key,contact_key:'eq.'+entry.contact_key} : keys
}
export async function listWebsiteVersions(locale:SettingsLocale,signal?:AbortSignal,only?:WebsiteEntry['status']) {
  const tables=['website_settings','website_contacts'] as const
  const groups=await Promise.all(tables.map(async table=>{
    const q=new URLSearchParams({locale:'eq.'+locale,select:websiteProjection(table)})
    if(only)q.set('status','eq.'+only)
    const rows:unknown=await request('/rest/v1/'+table+'?'+q,{signal,cache:'no-store'},true)
    if (!Array.isArray(rows)) throw new Error('پاسخ تنظیمات معتبر نیست.')
    return rows.map(row=>parseWebsiteVersion(row,table))
  }))
  return groups.flat()
}

async function writeWebsiteVersion(entry:WebsiteEntry, revision:string|null, remove=false) {
  const table=websiteTable(entry)
  const q=new URLSearchParams({select:websiteProjection(table)})
  if (revision) {
    for (const [key,value] of Object.entries(websiteIdentity(entry))) if(value) q.set(key,value)
    q.set('updated_at','eq.'+revision)
  }
  const validated='owner_key' in entry ? readWebsiteContact(entry,entry.status) : readWebsiteSettings(entry,entry.status)
  if (!validated) throw new Error('عنوان، متن یا نشانی تماس معتبر نیست.')
  // Identity and publication state belong to the row key and cannot be PATCHed.
  const changes='owner_key' in validated
    ? {label:validated.label,channel:validated.channel,destination:validated.destination}
    : {brand_name:validated.brand_name,brand_copy:validated.brand_copy,seo_title:validated.seo_title,seo_description:validated.seo_description}
  try {
    const rows:unknown=await request('/rest/v1/'+table+'?'+q,{
      method: remove ? 'DELETE' : revision ? 'PATCH' : 'POST',
      headers:{Prefer:'return=representation'},cache:'no-store',
      ...(remove ? {} : {body:JSON.stringify(revision ? changes : validated)})
    },true)
    if (!Array.isArray(rows)) throw new Error('پاسخ ذخیره‌سازی معتبر نیست.')
    if (rows.length===0) throw new Error(settingsConflict)
    if (rows.length!==1) throw new Error('پاسخ ذخیره‌سازی معتبر نیست.')
    return parseWebsiteVersion(rows[0],table)
  } catch(error) {
    if(error instanceof SupabaseRequestError && error.status===409) throw new Error(settingsConflict)
    throw error
  }
}
export function saveWebsiteDraft(entry:WebsiteEntry,revision:string|null) {
  return writeWebsiteVersion({...entry,status:'draft'},revision)
}
export async function publishWebsiteVersion(draft:VersionedWebsiteEntry,publication:VersionedWebsiteEntry|null) {
  if (draft.status!=='draft') throw new Error('ابتدا پیش‌نویس را ذخیره کنید.')
  try {
    const result=await request('/rest/v1/rpc/publish_website_version',{
      method:'POST',cache:'no-store',
      body:JSON.stringify({
        p_locale:draft.locale,
        p_owner_key:'owner_key' in draft ? draft.owner_key : null,
        p_contact_key:'contact_key' in draft ? draft.contact_key : null,
        p_draft_revision:draft.updated_at,p_published_revision:publication?.updated_at??null
      })
    },true)
    const table=websiteTable(draft)
    const published=parseWebsiteVersion(result?.publication,table)
    if(published.status!=='published'||published.locale!==draft.locale||
      ('owner_key' in draft && (!('owner_key' in published)||published.owner_key!==draft.owner_key||
        published.contact_key!==draft.contact_key))) throw new Error('پاسخ انتشار معتبر نیست.')
    return {published,draft:parseWebsiteVersion({...draft,updated_at:result.draft_revision},table)}
  } catch(error) {
    if(error instanceof SupabaseRequestError && error.status===409) throw new Error(settingsConflict)
    throw error
  }
}
export function removeWebsiteVersion(row:VersionedWebsiteEntry) {
  return writeWebsiteVersion(row,row.updated_at,true)
}
