import {useEffect,useRef,useState} from 'react'
import {postInquiry,SubmissionError,type SubmissionKind} from './submissions'
import {TTL_SECONDS} from '../../supabase/functions/submit-kikiz-inquiry/proof-contract.mjs'

type Status='idle'|'checking'|'slow'|'verified'|'expired'|'failed'|'limited'
export function useSubmissionProof(kind:SubmissionKind,policy:string){
 const [consent,setConsent]=useState(false)
 const [status,setStatus]=useState<Status>('idle')
 const proof=useRef<{token:string;until:number}|null>(null)
 const active=useRef<AbortController|null>(null)
 function clear(next:Status='idle'){
  active.current?.abort()
  active.current=null
  proof.current=null
  setStatus(next)
 }
 useEffect(()=>{
  const invalidate=()=>clear()
  window.addEventListener('kikiz-theme-change',invalidate)
  window.addEventListener('pagehide',invalidate)
  return ()=>{
   window.removeEventListener('kikiz-theme-change',invalidate)
   window.removeEventListener('pagehide',invalidate)
   active.current?.abort()
   active.current=null
   proof.current=null
  }
 },[kind,policy])
 function choose(value:boolean){clear();setConsent(value)}
 function consume(){
  const current=proof.current
  if(!consent||!current)return ''
  if(current.until<=Date.now()){clear('expired');return ''}
  clear()
  return current.token
 }
 async function start(form:HTMLFormElement){
  if(!consent||active.current||!new FormData(form).has('consent'))return
  if(!window.isSecureContext||!window.Worker||!crypto.subtle){clear('failed');return}
  const controller=new AbortController()
  active.current=controller
  const {signal}=controller,started=Date.now()
  let worker:Worker|undefined
  const slow=window.setTimeout(()=>setStatus('slow'),2000)
  const limit=window.setTimeout(()=>clear('failed'),20000)
  const stop=()=>{worker?.terminate();window.clearTimeout(slow);window.clearTimeout(limit)}
  signal.addEventListener('abort',stop,{once:true})
  setStatus('checking')
  try{
   if(new FormData(form).get('website')!=='')throw Error('invalid')
   const challenge=await postInquiry({op:'challenge',kind,privacy_version:policy,consent:true,website:''},signal)
   if(signal.aborted)return
   worker=new Worker(new URL('./submission.worker.ts',import.meta.url),{type:'module'})
   worker.onerror=worker.onmessageerror=()=>{if(!signal.aborted)clear('failed')}
   worker.onmessage=({data:token})=>{
    if(signal.aborted)return
    stop()
    if(typeof token!=='string'||!token||token.length>2048){clear('failed');return}
    // Start the client timer before issuance. Edge and SQL recheck expiry.
    const until=started+(TTL_SECONDS-2)*1000
    if(Date.now()>=until){clear('expired');return}
    proof.current={token,until}
    setStatus('verified')
    const expiry=window.setTimeout(()=>clear('expired'),until-Date.now())
    signal.addEventListener('abort',()=>window.clearTimeout(expiry),{once:true})
   }
   worker.postMessage({challenge,context:{origin:location.origin,kind,policy}})
  }catch(e){
   if(!signal.aborted)clear(e instanceof SubmissionError&&e.code==='rate_limited'?'limited':'failed')
  }
 }
 return {consent,choose,status,start,consume,cancel:()=>clear()}
}
