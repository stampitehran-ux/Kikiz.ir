import {clearLocalAdminSession} from './supabase'
const URL=import.meta.env.VITE_SUPABASE_URL as string|undefined
const KEY=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string|undefined
function config(){
 if(!URL||!KEY)throw Error('Auth configuration unavailable')
 return {url:URL.replace(/\/$/,''),key:KEY}
}
async function authFetch(path:string,body:unknown){
 const {url,key}=config()
 const response=await fetch(url+'/auth/v1/'+path,{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify(body)})
 if(!response.ok)throw Error('Auth request not confirmed')
 return response.json().catch(()=>({}))
}
async function revokeLocalToken(token:string):Promise<boolean>{
 try{const {url,key}=config();return (await fetch(url+'/auth/v1/logout?scope=local',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+token}})).ok}
 catch{return false}
}
// Password recovery deliberately uses PKCE and a dedicated in-memory recovery
// token, never the administrator session store. No password is sent outside
// the project's Auth endpoint. Open the email in the same browser profile.
const RECOVERY_KEY='kikiz-admin-recovery-pkce-v1'
const RECOVERY_TTL=30*60*1000
function base64url(bytes:Uint8Array){return btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
export async function beginAdminRecovery(email:string){
  const clean=email.trim()
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)||clean.length>254)throw new Error('ایمیل معتبر وارد کنید.')
  const random=crypto.getRandomValues(new Uint8Array(32))
  const verifier=base64url(random)
  const challenge=base64url(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))))
  localStorage.setItem(RECOVERY_KEY,JSON.stringify({verifier,created:Date.now()}))
  try{
    await authFetch('recover?redirect_to='+encodeURIComponent(window.location.origin+'/admin/recover/'),{email:clean,code_challenge:challenge,code_challenge_method:'s256'})
  }catch{
    try{if(JSON.parse(localStorage.getItem(RECOVERY_KEY)??'{}').verifier===verifier)localStorage.removeItem(RECOVERY_KEY)}catch{}
    throw new Error('ارسال ایمیل بازیابی در حال حاضر ممکن نیست. دوباره امتحان کنید.')
  }
}
export async function exchangeAdminRecovery(code:string):Promise<string>{
  let saved:{verifier?:string;created?:number}={}
  try{saved=JSON.parse(localStorage.getItem(RECOVERY_KEY)??'{}')}catch{saved={}}finally{localStorage.removeItem(RECOVERY_KEY)}
  if(!saved.verifier||!/^[A-Za-z0-9_-]{43}$/.test(saved.verifier)||!Number.isFinite(saved.created)||Date.now()-Number(saved.created)>RECOVERY_TTL||Date.now()<Number(saved.created)||!code||code.length>512){
    throw new Error('این لینک بازیابی معتبر نیست. درخواست را در همین مرورگر دوباره شروع کنید.')
  }
  let token=''
  try{
    const data=await authFetch('token?grant_type=pkce',{auth_code:code,code_verifier:saved.verifier})
    token=typeof data.access_token==='string'?data.access_token:''
    if(!token||data.user?.app_metadata?.role!=='kikiz_admin'||!data.user.id)throw Error('denied')
    const {url,key}=config()
    const result=await fetch(url+'/auth/v1/user',{cache:'no-store',headers:{apikey:key,Authorization:'Bearer '+token}})
    const user=await result.json().catch(()=>({}))
    if(!result.ok||user.id!==data.user.id||user.app_metadata?.role!=='kikiz_admin')throw Error('denied')
    return token
  }catch{
    if(token)void revokeLocalToken(token)
    throw new Error('تأیید لینک بازیابی ممکن نشد. در همین مرورگر دوباره درخواست بدهید.')
  }
}
export async function updateRecoveredPassword(token:string,password:string){
  if(!token||password.length<12||password.length>72||new TextEncoder().encode(password).byteLength>72)throw new Error('رمز باید حداقل ۱۲ کاراکتر و حداکثر ۷۲ بایت باشد.')
  const {url,key}=config()
  const response=await fetch(url+'/auth/v1/user',{method:'PUT',headers:{apikey:key,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({password})})
  if(!response.ok)throw new Error('تغییر رمز تأیید نشد. در صورت منقضی شدن لینک، دوباره درخواست بازیابی بدهید.')
  clearLocalAdminSession()
  return revokeLocalToken(token)
}

export async function cancelAdminRecovery(token:string){if(token)await revokeLocalToken(token)}
