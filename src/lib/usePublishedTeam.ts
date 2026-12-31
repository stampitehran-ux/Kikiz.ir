import {useEffect,useState} from 'react'
import {getPublishedTeam} from './supabase'
import type {EditorialLocale} from './editorial'
import type {TeamMember} from './team'
export function usePublishedTeam(locale:EditorialLocale,enabled=true,homeOnly=false){
 const [rows,setRows]=useState<TeamMember[]>([]),[state,setState]=useState<'loading'|'ready'|'error'>('loading'),[retry,setRetry]=useState(0)
 useEffect(()=>{
  if(!enabled)return
  const controller=new AbortController();setState('loading')
  getPublishedTeam(locale,controller.signal,homeOnly).then(result=>{if(!controller.signal.aborted){setRows(result);setState('ready')}}).catch(()=>{if(!controller.signal.aborted){setRows([]);setState('error')}})
  return ()=>controller.abort()
 },[locale,enabled,retry,homeOnly])
 return {rows,state,reload:()=>setRetry(n=>n+1)}
}
