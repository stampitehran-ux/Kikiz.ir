import {useEffect,useState} from 'react'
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
  document.title=title
  document.documentElement.lang='fa';document.documentElement.dir='rtl'
  function meta(name:string,value:string,prop=false){
    const attr=prop?'property':'name'
    let node=document.head.querySelector<HTMLMetaElement>('meta['+attr+'="'+name+'"]')
    if(!node){node=document.createElement('meta');node.setAttribute(attr,name);document.head.appendChild(node)}
    node.content=value
  }
  meta('description',description);meta('robots',indexable?'index, follow':'noindex, follow')
  meta('og:title',title,true);meta('og:description',description,true);meta('og:url','https://kikiz.ir'+path,true)
  let canonical=document.head.querySelector<HTMLLinkElement>('link[rel=canonical]')
  if(!canonical){canonical=document.createElement('link');canonical.rel='canonical';document.head.appendChild(canonical)}
  canonical.href='https://kikiz.ir'+path
}
