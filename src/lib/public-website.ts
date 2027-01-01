import { useEffect, useState } from 'react'
import { publicContactFields, publicSettingsFields, readWebsiteContact, readWebsiteSettings,
  type SettingsLocale, type WebsiteContact, type WebsiteSettings } from './website-settings'

export type PublicWebsite = {
  settings: WebsiteSettings | null
  contacts: WebsiteContact[]
}
const emptyWebsite:PublicWebsite={settings:null,contacts:[]}

export async function readPublicWebsite(locale:SettingsLocale, signal?:AbortSignal):Promise<PublicWebsite> {
  const base=import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/,'')
  const key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
  if (!base || typeof key!=='string' || !/^sb_publishable_[\w-]+$/.test(key)) return emptyWebsite
  async function read(table:string,select:string,limit:string) {
    const params=new URLSearchParams({select,locale:'eq.'+locale,status:'eq.published',limit})
    if(table==='website_contacts')params.set('order','owner_key.asc,contact_key.asc')
    const response=await fetch(base+'/rest/v1/'+table+'?'+params,{
      headers:{apikey:key,Authorization:'Bearer '+key},cache:'no-store',credentials:'omit',signal
    })
    if(!response.ok)throw new Error('Website settings unavailable')
    const rows:unknown=await response.json()
    if(!Array.isArray(rows)||rows.length>Number(limit))throw new Error('Invalid website settings')
    return rows
  }
  const [settings,contacts]=await Promise.allSettled([
    read('website_settings',publicSettingsFields,'1'),
    read('website_contacts',publicContactFields,'200')
  ])
  const setting=settings.status==='fulfilled'?readWebsiteSettings(settings.value[0],'published'):null
  return {
    settings:setting?.locale===locale?setting:null,
    contacts:contacts.status==='fulfilled'?contacts.value.flatMap(row=>{
      const contact=readWebsiteContact(row,'published')
      return contact?.locale===locale?[contact]:[]
    }):[]
  }
}

export function usePublicWebsite(locale:SettingsLocale|null):PublicWebsite {
  const [loaded,setLoaded]=useState<{locale:SettingsLocale,data:PublicWebsite}|null>(null)
  useEffect(()=>{
    if(!locale)return
    const controller=new AbortController()
    const deadline=window.setTimeout(()=>controller.abort(),6000)
    void readPublicWebsite(locale,controller.signal).then(data=>{
      if(!controller.signal.aborted)setLoaded({locale,data})
    }).finally(()=>window.clearTimeout(deadline))
    return ()=>{window.clearTimeout(deadline);controller.abort()}
  },[locale])
  return loaded?.locale===locale ? loaded.data : emptyWebsite
}

export const defaultSocial='https://www.instagram.com/kikiz.fam/'
export function primarySocial(data:PublicWebsite) {
  return data.contacts.find(row=>row.owner_key==='brand'&&row.channel==='social')
}
export function websiteContactHref(row:WebsiteContact) {
  if(row.channel==='email'){
    const [name,domain]=row.destination.split('@')
    return 'mailto:'+encodeURIComponent(name)+'@'+domain
  }
  return row.channel==='phone'?'tel:'+row.destination:row.destination
}
