import {useEffect,useState} from 'react'
import {setSeo} from './seo'
import { getPublishedProjects, type PublicProjectSummary } from './supabase'
export const isProjectReviewPreview = import.meta.env.VITE_KIKIZ_REVIEW_PREVIEW === 'true'
export function usePublishedProjects(){
  const [records,setRecords]=useState<PublicProjectSummary[]>([])
  const [state,setState]=useState<'loading'|'ready'|'error'>('loading')
  const [retry,setRetry]=useState(0)
  useEffect(()=>{
    const controller=new AbortController()
    setState('loading')
    getPublishedProjects(controller.signal).then(result=>{
      if(!controller.signal.aborted){setRecords(result);setState('ready')}
    }).catch(()=>{if(!controller.signal.aborted)setState('error')})
    return ()=>controller.abort()
  },[retry])
  return {records,state,reload:()=>setRetry(n=>n+1)}
}
export function setProjectMeta(title:string,description:string,path:string,indexable:boolean){
  setSeo({title,description,path,indexable})
}
