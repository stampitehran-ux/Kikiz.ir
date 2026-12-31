import {useEffect,useState} from 'react'
import {setSeo} from './seo'
import {getPublishedProjects,listPublicProjectTranslations} from './supabase'
import {currentProjectTranslation,localizeSummary,type LocalizedSummary,type PublicTranslation} from './project-translations'
import {type SiteLocale} from './locales'
export const isProjectReviewPreview = import.meta.env.VITE_KIKIZ_REVIEW_PREVIEW === 'true'
export function usePublishedProjects(locale:SiteLocale='fa',homeOnly=false){
 const [records,setRecords]=useState<LocalizedSummary[]>([])
 const [state,setState]=useState<'loading'|'ready'|'error'>('loading')
 const [translationError,setTranslationError]=useState(false),[availableLocales,setAvailableLocales]=useState<SiteLocale[]>([])
 const [retry,setRetry]=useState(0)
 useEffect(()=>{
  const controller=new AbortController();setState('loading');setRecords([]);setAvailableLocales([]);setTranslationError(false)
  const load=async()=>{
   const parents=await getPublishedProjects(controller.signal,homeOnly)
   let translations:PublicTranslation[]=[];let error=false
   try{if(!homeOnly||locale!=='fa')translations=await listPublicProjectTranslations(parents.flatMap(p=>p.id?[p.id]:[]),false,controller.signal,homeOnly&&locale!=='fa'?locale:undefined)}catch{error=true}
   if(controller.signal.aborted)return
   const parentById=new Map(parents.map(p=>[p.id,p])),matching=new Map<string,PublicTranslation>();
   for(const t of translations){const p=parentById.get(t.project_id);if(p&&currentProjectTranslation(t,p)&&localizeSummary(p,t).translated)matching.set(t.project_id+':'+t.locale,t)}
   setAvailableLocales(parents.length?['fa',...new Set([...matching.values()].map(t=>t.locale))]:[])
   setRecords(parents.map(p=>localizeSummary(p,matching.get(p.id+':'+locale))))
   setTranslationError(error);setState('ready')
  }
  load().catch(()=>{if(!controller.signal.aborted)setState('error')})
  return ()=>controller.abort()
 },[retry,locale,homeOnly])
 return {records,state,translationError,availableLocales,reload:()=>setRetry(n=>n+1)}
}
export function setProjectMeta(title:string,description:string,path:string,indexable:boolean){setSeo({title,description,path,indexable})}
