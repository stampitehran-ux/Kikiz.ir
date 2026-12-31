// Local axe-core audit harness; exact dev-only axe-core@4.10.3.
// Usage: AXE_PATH=/tmp/.../axe.min.js node scripts/accessibility-audit.mjs --dist dist --chromium /tmp/chromium
import {chromium} from 'playwright';import {readFile} from 'node:fs/promises';import {resolve} from 'node:path';import {fileURLToPath} from 'node:url';import {createNodeSeoServer} from '../server/node-adapter.mjs';
const args=process.argv.slice(2),arg=(k,d)=>args.includes(k)?args[args.indexOf(k)+1]:d;
const dist=resolve(arg('--dist','dist')),axe=arg('--axe',process.env.AXE_PATH)||fileURLToPath(import.meta.resolve('axe-core/axe.min.js')),executablePath=arg('--chromium',process.env.KIKIZ_LOCAL_CHROMIUM),only=arg('--only','');if(!axe)throw Error('Provide pinned local axe-core@4.10.3 script via AXE_PATH');
const html=await readFile(resolve(dist,'index.html'),'utf8'),server=createNodeSeoServer({html,source:null,releaseEnabled:false,dist});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const parent={id:'00000000-0000-4000-8000-000000000221',slug:'qa-audit',name:'QA fixture',category:'QA',intro:'Synthetic accessibility fixture for test only.',challenge:'QA challenge',approach:'QA approach',services:['QA service'],outcomes:['QA outcome'],status:'published',sort_order:0,hero_media_path:null,gallery:[],quote:null,seo_title:'QA fixture',seo_description:'QA fixture only',updated_at:'2026-01-02T00:00:00Z'};
const user={id:'qa-a11y',email:'qa@example.test',app_metadata:{role:'kikiz_admin'}};
const routes=[['/',false],['/en',false],['/ar',false],['/zh',false],['/about',false],['/en/services',false],['/ar/projects',false],['/zh/projects/qa-audit',false],['/thinks/en',false],['/articles/ar/qa-audit',false],['/news/zh',false],['/events',false],['/team/en',false],['/talent/ar',false],['/apply/zh',false],['/collaborate',false],['/admin/projects',false],['/admin/recover',false],['/admin/team',true],['/admin/project-translations',true]];
const rows=[];let browser;
try{browser=await chromium.launch(executablePath?{executablePath,args:['--no-sandbox']}:{headless:true});
 for(const [index,[path,authenticated]] of routes.entries()){
  if(only&&!path.includes(only))continue;
  for(const [i,mode] of ['light','dark'].entries()){
   const mobile=(index+i)%2===0,viewport=mobile?{width:390,height:844}:{width:1440,height:900};
   // CSP is audited separately with a normal browser. Injection here is an isolated test utility.
   const context=await browser.newContext({viewport,deviceScaleFactor:1,colorScheme:mode,reducedMotion:'reduce',isMobile:mobile,hasTouch:mobile,bypassCSP:true});
   try{const page=await context.newPage();await page.addInitScript(({user,authenticated,mode})=>{localStorage.setItem('kikiz-theme-v1',mode);if(authenticated)localStorage.setItem('kikiz-admin-auth-v1',JSON.stringify({access_token:'qa-only',refresh_token:'qa-only',expires_at:Math.floor(Date.now()/1000)+3600,user}))},{authenticated,user,mode});
    await page.route('**/*',route=>{const u=new URL(route.request().url());if(u.origin===origin)return route.continue();const json=data=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(data)});if(u.pathname==='/auth/v1/user')return json(user);if(u.pathname==='/rest/v1/projects')return json([parent]);if(u.pathname==='/rest/v1/team_members'){const loc=u.searchParams.get('locale')?.slice(3)??'fa';return json([{id:'qa-team',slug:'qa-team',locale:loc,name:'QA Team',role_title:'QA role',bio:'QA biography',status:'published',sort_order:0,portrait_path:null,portrait_alt:''}])}if(u.pathname==='/rest/v1/editorial_entries'&&u.searchParams.get('slug')==='eq.qa-audit')return json([{id:'qa-story',slug:'qa-audit',kind:'article',locale:'ar',title:'QA story',summary:'QA summary',body:'QA body',status:'published',published_at:'2026-01-02T00:00:00Z',translation_group:'00000000-0000-4000-8000-000000000001'}]);if(u.pathname.startsWith('/rest/v1/'))return json([]);return route.abort()});
    await page.goto(origin+path,{waitUntil:'load'});await page.locator(authenticated?'.admin-main h1':'.theme-switch').first().waitFor({state:'visible',timeout:15000});await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(150);await page.addScriptTag({path:axe});
    const result=await page.evaluate(async()=>{const r=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice']}});return {version:r.testEngine.version,passes:r.passes.length,incomplete:r.incomplete.map(x=>({id:x.id,count:x.nodes.length,nodes:x.nodes.map(n=>({target:n.target,summary:n.failureSummary,html:n.html.slice(0,200)}))})),violations:r.violations.map(v=>({id:v.id,impact:v.impact,description:v.description,helpUrl:v.helpUrl,tags:v.tags,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary,html:n.html.slice(0,200)}))}))}});
    if(result.version!=='4.10.3')throw Error('Unexpected axe version '+result.version);rows.push({path,authenticated,mode,viewport,...result});console.error(path,mode,mobile?'mobile':'desktop','violations',result.violations.map(v=>v.id+':'+v.nodes.length).join(',')||'none');
   }finally{await context.close()}
  }
 }
 console.log(JSON.stringify({method:'Local synthetic public/admin data, axe WCAG A/AA + best-practice, light/dark, alternating 390/1440 viewport, external traffic blocked; manual and field accessibility remain separate',rows},null,2));
 if(args.includes('--assert')&&rows.some(r=>r.violations.length))process.exitCode=1;
}finally{await browser?.close();await new Promise(r=>server.close(r))}
