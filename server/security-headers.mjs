import {createHash} from 'node:crypto';
// Metadata is produced from trusted build config, never from request headers or
// CMS fields. Fail closed if invalid; do not allow wildcard external scripts.
function meta(html,name){return html.match(new RegExp('<meta name="'+name+'" content="([^"<>]*)"\\s*\\/?>','i'))?.[1]??''}
function secureOrigin(value){try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&!u.hash&&u.pathname==='/'&&u.origin===value?u.origin:''}catch{return ''}}
export function siteSecurityHeaders(html){
 // Only the single explicitly marked constant bootstrap script is hash-authorized.
 // No arbitrary inline script is hashed, and no unsafe-inline/eval for script-src.
 const scripts=[...html.matchAll(/<script data-kikiz-theme-bootstrap>([\s\S]*?)<\/script>/g)];
 const hash=scripts.length===1?"'sha256-"+createHash('sha256').update(scripts[0][1],'utf8').digest('base64')+"'":'';
 const api=secureOrigin(meta(html,'kikiz-data-origin')),captcha=meta(html,'kikiz-captcha-mode')==='configured'?'https://challenges.cloudflare.com':'';
 const scriptsAllowed=["'self'",hash,captcha].filter(Boolean).join(' '),connections=["'self'",api,captcha].filter(Boolean).join(' ');
 const policy=["default-src 'none'",`script-src ${scriptsAllowed}`,"script-src-attr 'none'", "style-src 'self' 'unsafe-inline'", "style-src-elem 'self'", "style-src-attr 'unsafe-inline'", "img-src 'self' blob: data:","font-src 'self' data:",`connect-src ${connections}`,`frame-src ${captcha||"'none'"}`,"frame-ancestors 'none'","object-src 'none'","base-uri 'none'","form-action 'self'","worker-src 'none'","manifest-src 'self'"].join('; ');
 return {'content-security-policy':policy,'x-frame-options':'DENY','x-content-type-options':'nosniff','permissions-policy':'camera=(), microphone=(), geolocation=(), payment=(), usb=()'};
}
