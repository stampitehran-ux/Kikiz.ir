import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
// A standalone SPA build is not the release SEO server. Keep all raw build
// output crawl-disabled until the actual HTML/sitemap adapter is approved.
export default defineConfig(()=>{
 let mode='qa',dataOrigin='',captchaMode='off'
 return {plugins:[react(),{
 name:'kikiz-static-qa-guard',
 configResolved(config){
  const env=config.env
  const configuredOrigin=/^(https:\/\/[a-zA-Z0-9.-]+(?::[0-9]{1,5})?)\/?$/.exec(env.VITE_SUPABASE_URL??'');if(configuredOrigin)dataOrigin=configuredOrigin[1].toLowerCase()
  if(env.VITE_KIKIZ_SUBMISSIONS_ENABLED==='true'&&env.VITE_KIKIZ_TURNSTILE_SITE_KEY&&env.VITE_KIKIZ_PRIVACY_VERSION&&env.VITE_KIKIZ_PRIVACY_URL)captchaMode='configured'
  if(env.VITE_KIKIZ_RELEASE_CANDIDATE==='true'&&env.VITE_KIKIZ_REVIEW_PREVIEW==='false'&&env.VITE_KIKIZ_TRAFFIC_CONSENT_VERSION!=='qa-traffic'&&env.VITE_KIKIZ_TURNSTILE_SITE_KEY!=='qa-site-key-not-real')mode='release-candidate'
 },
 transformIndexHtml(html){return html.replace('</head>','<meta name="robots" content="noindex, nofollow" />\n    <meta name="kikiz-build-mode" content="'+mode+'" />\n    <meta name="kikiz-data-origin" content="'+dataOrigin+'" />\n    <meta name="kikiz-captcha-mode" content="'+captchaMode+'" />\n  </head>')},
 generateBundle(){this.emitFile({type:'asset',fileName:'robots.txt',source:'User-agent: *\nDisallow: /\n'});this.emitFile({type:'asset',fileName:'sitemap.xml',source:'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>'})}
 }]}
})
