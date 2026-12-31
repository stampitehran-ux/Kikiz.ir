import {useEffect,useRef,useState} from 'react'
import {ArrowRight,Folder,ImagePlus,RefreshCw,Search,UploadCloud} from 'lucide-react'
import {listProjectMedia,MEDIA_PAGE_SIZE,uploadProjectImage,type MediaListItem} from '../lib/supabase'
import {ProjectMediaImage} from '../lib/ProjectMedia'
import {validateImageFile} from '../lib/project-media'
import {AdminLogin,AdminSessionCheck,AdminWorkspace,useAdminAccess} from './AdminWorkspace'
import './media-library.css'

type BrowserProps={onSelect?:(path:string)=>void;excluded?:string[];disabled?:boolean}
export function MediaBrowser({onSelect,excluded=[],disabled=false}:BrowserProps){
  const [folder,setFolder]=useState('')
  const [offset,setOffset]=useState(0)
  const [query,setQuery]=useState('')
  const [search,setSearch]=useState('')
  const [rows,setRows]=useState<MediaListItem[]>([])
  const [loading,setLoading]=useState(true)
  const [error,setError]=useState('')
  const [revision,setRevision]=useState(0)
  const [preview,setPreview]=useState<string|null>(null)
  useEffect(()=>{
    const controller=new AbortController()
    setLoading(true);setError('');setRows([]);setPreview(null)
    listProjectMedia(folder,offset,search,controller.signal).then(result=>{
      if(!controller.signal.aborted)setRows(result)
    }).catch(e=>{if(!controller.signal.aborted)setError(e instanceof Error?e.message:'دریافت فایل‌ها ناموفق بود.')})
      .finally(()=>{if(!controller.signal.aborted)setLoading(false)})
    return ()=>controller.abort()
  },[folder,offset,search,revision])
  function openFolder(path:string){
    setFolder(path);setOffset(0);setQuery('');setSearch('');setPreview(null)
  }
  return <section className="media-browser" aria-label="مرور کتابخانه رسانه">
    <div className="media-browser-tools">
      <button type="button" className="admin-secondary-button" onClick={()=>openFolder('')} disabled={!folder||disabled}><ArrowRight size={16}/> همه پوشه‌ها</button>
      <span className="media-folder-label" dir="ltr">{folder||'ROOT / MEDIA'}</span>
      <button type="button" className="admin-secondary-button" onClick={()=>setRevision(n=>n+1)} disabled={loading||disabled}><RefreshCw size={15}/> تازه‌سازی</button>
    </div>
    <form className="media-browser-search" onSubmit={e=>{e.preventDefault();setOffset(0);setSearch(query)}}>
      <label><Search size={16}/><input aria-label="جست‌وجوی فایل" value={query} onChange={e=>setQuery(e.target.value)} placeholder="جست‌وجو در پوشه…"/></label>
      <button className="admin-secondary-button" disabled={loading||disabled}>جست‌وجو</button>
    </form>
    {loading?<p>در حال دریافت فایل‌ها…</p>:error?<p className="admin-error" role="alert">{error}</p>:!rows.length?<p>فایلی در این پوشه وجود ندارد.</p>:<ul className="media-file-list">
      {rows.map(row=>{
        const path=folder?folder+'/'+row.name:row.name
        const safeFolder=row.id===null&&!folder&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(row.name)
        const safeFile=row.id!==null&&!!folder&&/^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp|avif)$/i.test(row.name)
        return <li key={path}>
          {safeFolder?<button type="button" className="media-folder-button" disabled={disabled} onClick={()=>openFolder(row.name)}><Folder size={18}/><span dir="ltr">{row.name}</span><small>پوشه</small></button>:
          safeFile?<><div className="media-file-description"><ImagePlus size={19}/><span dir="ltr">{row.name}</span><small>{typeof row.metadata?.size==='number'?Math.ceil(row.metadata.size/1024)+' KB':'تصویر'}</small></div>
          <div className="media-file-actions"><button type="button" className="admin-secondary-button" onClick={()=>setPreview(preview===path?null:path)} disabled={disabled}>{preview===path?'بستن تصویر':'پیش‌نمایش'}</button>
          {onSelect&&<button type="button" className="admin-primary-button" disabled={excluded.includes(path)||disabled} onClick={()=>onSelect(path)}>{excluded.includes(path)?'انتخاب‌شده':'انتخاب تصویر'}</button>}</div>
          {preview===path&&<div className="media-preview"><ProjectMediaImage path={path} alt={row.name} admin/></div>}</>:<span>فایل خارج از قالب پشتیبانی‌شده</span>}
        </li>
      })}
    </ul>}
    <div className="media-browser-pagination">
      <button type="button" className="admin-secondary-button" disabled={!offset||loading||disabled} onClick={()=>setOffset(n=>Math.max(0,n-MEDIA_PAGE_SIZE))}>قبلی</button>
      <span>صفحه {Math.floor(offset/MEDIA_PAGE_SIZE)+1}</span>
      <button type="button" className="admin-secondary-button" disabled={rows.length<MEDIA_PAGE_SIZE||loading||disabled} onClick={()=>setOffset(n=>n+MEDIA_PAGE_SIZE)}>بعدی</button>
    </div>
  </section>
}

export default function AdminMediaLibrary(){
  const {user,setUser,logout,checking,notice}=useAdminAccess('کتابخانه رسانه')
  const [busy,setBusy]=useState(false)
  const uploading=useRef(false)
  const [message,setMessage]=useState('')
  const [error,setError]=useState('')
  const [revision,setRevision]=useState(0)
  async function upload(file:File|undefined){
    if(!file||uploading.current)return
    uploading.current=true;setBusy(true);setMessage('');setError('')
    try{await validateImageFile(file);await uploadProjectImage(file,'library');setMessage('تصویر در پوشه library ثبت شد.');setRevision(n=>n+1)}
    catch(e){setError(e instanceof Error?e.message:'آپلود ناموفق بود.')}
    finally{uploading.current=false;setBusy(false)}
  }
  if(checking)return <AdminSessionCheck/>
  if(!user)return <AdminLogin onLogin={setUser} notice={notice}/>
  return <AdminWorkspace section="media" user={user} onLogout={()=>{if(!busy)logout()}}>
    <div className="admin-content"><div className="admin-heading"><div><span className="admin-kicker">MEDIA / STUDIO ARCHIVE</span><h1>کتابخانه رسانه</h1><p>مرور و افزودن تصاویر موجود؛ بدون حذف خودکار فایل‌ها.</p></div><label className="admin-primary-button media-upload-label" aria-disabled={busy}><UploadCloud size={16}/> آپلود تصویر<input type="file" aria-label="آپلود تصویر" accept="image/jpeg,image/png,image/webp,image/avif" disabled={busy} onChange={e=>{const file=e.target.files?.[0];e.target.value='';void upload(file)}}/></label></div>
      <p className="admin-media-warning">تا تأیید خصوصی‌سازی مخزن، فقط تصاویر غیرمحرمانه و تأییدشده برای انتشار آپلود کنید. فایل‌های استخدام و اطلاعات شخصی مجاز نیستند.</p>
      {message&&<p role="status" className="admin-success">{message}</p>}{error&&<p role="alert" className="admin-error">{error}</p>}
      <MediaBrowser key={revision} disabled={busy}/>
    </div>
  </AdminWorkspace>
}
