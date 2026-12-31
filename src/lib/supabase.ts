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

type AuthUser = { id: string; email?: string; app_metadata?: Record<string, unknown> }
type AuthSession = { access_token: string; refresh_token: string; expires_at: number; user: AuthUser }
const URL = import.meta.env.VITE_SUPABASE_URL as string | undefined
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined
const SESSION_KEY = 'kikiz-admin-auth-v1'

function config() {
  if (!URL || !KEY) throw new Error('اتصال دیتابیس تنظیم نشده است. متغیرهای محیطی Supabase را بررسی کنید.')
  return { url: URL.replace(/\/$/, ''), key: KEY }
}
export function readSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    return raw ? JSON.parse(raw) as AuthSession : null
  } catch { return null }
}
function storeSession(session: AuthSession | null) {
  if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  else localStorage.removeItem(SESSION_KEY)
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
  const session = readSession()
  if (!session) return null
  if (session.expires_at > Math.floor(Date.now() / 1000) + 60) return session.access_token
  try {
    const data = await authFetch('token?grant_type=refresh_token', { refresh_token: session.refresh_token })
    storeSession({ ...data, expires_at: Math.floor(Date.now() / 1000) + (data.expires_in || 3600) })
    return data.access_token as string
  } catch {
    storeSession(null)
    return null
  }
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
  if (!response.ok) throw new Error(data.message || data.msg || data.error || 'درخواست به سرور ناموفق بود.')
  return data
}
export async function signIn(email: string, password: string) {
  const data = await authFetch('token?grant_type=password', { email: email.trim(), password })
  const session: AuthSession = { ...data, expires_at: Math.floor(Date.now() / 1000) + (data.expires_in || 3600) }
  if (session.user?.app_metadata?.role !== 'kikiz_admin') {
    storeSession(null)
    throw new Error('این حساب دسترسی مدیریت کیکیز ندارد.')
  }
  storeSession(session)
  return session.user
}
export function signOut() { storeSession(null) }
export async function getProjects(includeArchived = false): Promise<ProjectRecord[]> {
  const query = includeArchived ? 'select=*&order=sort_order.asc,name.asc' : 'select=*&status=neq.archived&order=sort_order.asc,name.asc'
  return request('/rest/v1/projects?' + query, {}, includeArchived) as Promise<ProjectRecord[]>
}
export async function getProjectBySlug(slug: string): Promise<ProjectRecord | null> {
  const rows = await request('/rest/v1/projects?select=*&slug=eq.' + encodeURIComponent(slug) + '&status=eq.published&limit=1') as ProjectRecord[]
  return rows[0] ?? null
}
export async function saveProject(record: ProjectRecord): Promise<ProjectRecord> {
  const isExisting = Boolean(record.id && record.id !== '__new__')
  const { id: _localId, ...fields } = record
  const payload = { ...fields, updated_by: readSession()?.user.id, created_by: isExisting ? undefined : readSession()?.user.id }
  const headers = { Prefer: 'return=representation' }
  const rows = await request('/rest/v1/projects' + (isExisting ? '?id=eq.' + encodeURIComponent(record.id as string) : ''), {
    method: isExisting ? 'PATCH' : 'POST', headers, body: JSON.stringify(payload),
  }, true) as ProjectRecord[]
  return rows[0]
}
export async function removeProject(id: string) {
  await request('/rest/v1/projects?id=eq.' + encodeURIComponent(id), { method: 'DELETE' }, true)
}
export async function uploadProjectImage(file: File, slug: string) {
  if (!['image/jpeg','image/png','image/webp','image/avif'].includes(file.type)) throw new Error('فقط JPG، PNG، WebP و AVIF مجاز هستند.')
  if (file.size > 10 * 1024 * 1024) throw new Error('حداکثر حجم هر تصویر ۱۰ مگابایت است.')
  const { url, key } = config()
  const token = await currentAccessToken()
  if (!token) throw new Error('برای آپلود باید وارد حساب مدیر شوید.')
  const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg'
  const path = slug + '/' + crypto.randomUUID() + '.' + ext
  const response = await fetch(url + '/storage/v1/object/project-media/' + path.split('/').map(encodeURIComponent).join('/'), {
    method: 'POST', headers: { apikey: key, Authorization: 'Bearer ' + token, 'Content-Type': file.type, 'x-upsert': 'false' }, body: file,
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.message || 'آپلود تصویر ناموفق بود.')
  }
  return path
}
export function publicMediaUrl(path: string | null) {
  if (!path) return ''
  const { url } = config()
  return url + '/storage/v1/object/public/project-media/' + path.split('/').map(encodeURIComponent).join('/')
}
