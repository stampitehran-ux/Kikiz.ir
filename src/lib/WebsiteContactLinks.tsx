import { websiteContactHref } from './public-website'
import type { WebsiteContact } from './website-settings'

export function WebsiteContactLinks({contacts,owner,exclude}:{
  contacts:WebsiteContact[]
  owner:WebsiteContact['owner_key']
  exclude?:string
}) {
  const entries=contacts.filter(row=>row.owner_key===owner&&row.contact_key!==exclude)
  if(!entries.length)return null
  return <ul className="website-contact-links">
    {entries.map(row=><li key={row.contact_key}><a href={websiteContactHref(row)} dir="auto"
      rel={row.channel==='social'?'noreferrer':undefined}>{row.label}</a></li>)}
  </ul>
}
