import {useEffect,useState} from 'react'
import {downloadProjectMedia} from './supabase'

function useMedia(path:string,admin:boolean){
  const [result,setResult]=useState<{path:string;admin:boolean;url:string;failed:boolean}|null>(null)
  useEffect(()=>{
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
  },[path,admin])
  return result?.path===path&&result.admin===admin?result:null
}

export function ProjectMediaImage({path,alt,admin=false,loading='lazy'}:{path:string;alt:string;admin?:boolean;loading?:'lazy'|'eager'}){
  const result=useMedia(path,admin)
  if(!result||result.failed)return <span className="project-media-state">{result?.failed?'دریافت تصویر ممکن نیست.':'در حال دریافت تصویر…'}</span>
  return <img src={result.url} alt={alt} loading={loading} decoding="async"/>
}

export function ProjectMediaLink({path}:{path:string}){
  const result=useMedia(path,true)
  const name=path.split('/').pop()
  return result?.url?<a href={result.url} target="_blank" rel="noreferrer">{name}</a>:<span title={result?.failed?'دریافت تصویر ممکن نیست.':'در حال دریافت تصویر'}>{name}</span>
}
