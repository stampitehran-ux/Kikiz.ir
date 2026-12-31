import {useEffect,useRef,useState} from 'react'
import {downloadProjectMedia} from './supabase'

function useMedia(path:string,admin:boolean,enabled=true){
  const [result,setResult]=useState<{path:string;admin:boolean;url:string;failed:boolean}|null>(null)
  useEffect(()=>{
    if(!enabled)return
    const controller=new AbortController()
    let objectUrl=''
    downloadProjectMedia(path,admin,controller.signal).then(blob=>{
      if(controller.signal.aborted)return
      objectUrl=URL.createObjectURL(blob)
      setResult({path,admin,url:objectUrl,failed:false})
    }).catch(()=>{
      if(!controller.signal.aborted)setResult({path,admin,url:'',failed:true})
    })
    return ()=>{controller.abort();if(objectUrl)URL.revokeObjectURL(objectUrl)}
  },[path,admin,enabled])
  return enabled&&result?.path===path&&result.admin===admin?result:null
}

const mediaCopy={fa:['در حال دریافت تصویر…','دریافت تصویر ممکن نیست.'],en:['Loading image…','Image unavailable.'],ar:['جارٍ تحميل الصورة…','الصورة غير متاحة.'],zh:['正在加载图片…','无法加载图片。']} as const
export function ProjectMediaImage({path,alt,admin=false,loading='lazy',locale='fa'}:{path:string;alt:string;admin?:boolean;loading?:'lazy'|'eager';locale?:keyof typeof mediaCopy}){
  const [nearViewport,setNearViewport]=useState(false),placeholder=useRef<HTMLSpanElement>(null)
  const enabled=admin||loading==='eager'||nearViewport
  useEffect(()=>{
    if(enabled)return
    if(!('IntersectionObserver' in window)){setNearViewport(true);return}
    const target=placeholder.current;if(!target)return
    const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){setNearViewport(true);observer.disconnect()}},{rootMargin:'700px 0px'})
    observer.observe(target);return()=>observer.disconnect()
  },[enabled,path])
  const result=useMedia(path,admin,enabled)
  if(!result||result.failed)return <span ref={placeholder} className="project-media-state">{mediaCopy[locale][result?.failed?1:0]}</span>
  return <img src={result.url} alt={alt} loading={loading} decoding="async"/>
}

export function ProjectMediaLink({path}:{path:string}){
  const result=useMedia(path,true)
  const name=path.split('/').pop()
  return result?.url?<a href={result.url} target="_blank" rel="noreferrer">{name}</a>:<span title={result?.failed?'دریافت تصویر ممکن نیست.':'در حال دریافت تصویر'}>{name}</span>
}
