// Local-only reproducible lab: no hosted traffic, provider, or real CMS data.
// Usage: node scripts/performance-lab.mjs --dist dist --runs 5 [--chromium /path/to/chromium]
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createNodeSeoServer} from '../server/node-adapter.mjs';
const args=process.argv.slice(2),arg=(key,fallback)=>{const i=args.indexOf(key);return i<0?fallback:args[i+1]};
const dist=resolve(arg('--dist','dist')),runs=Number(arg('--runs','5')),executablePath=arg('--chromium',process.env.KIKIZ_LOCAL_CHROMIUM);
if(!Number.isInteger(runs)||runs<1||runs>10)throw Error('runs must be 1–10');
const html=await readFile(resolve(dist,'index.html'),'utf8');
// Canonical release gate stays false. Adapter serves the real built assets on localhost.
const server=createNodeSeoServer({html,source:null,releaseEnabled:false,dist});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const profiles=[{name:'home-fa',path:'/',selector:'.hero-title'},{name:'thinks-en',path:'/thinks/en',selector:'.thinks-hero-composition h1'},{name:'admin-login',path:'/admin/projects',selector:'.admin-login-card h1'}];
let browser;const rows=[];
try{
 browser=await chromium.launch(executablePath?{executablePath,args:['--no-sandbox']}:{headless:true});
 for(const profile of profiles){
  for(let i=0;i<runs;i++){
   const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,colorScheme:'light'});
   try{
    const page=await context.newPage();
    // Fail closed on all external URLs. The published CMS fixture is empty.
    await page.route('**/*',route=>{const url=new URL(route.request().url());if(url.origin===origin)return route.continue();if(url.pathname.startsWith('/rest/v1/'))return route.fulfill({status:200,contentType:'application/json',body:'[]'});return route.abort()});
    const cdp=await context.newCDPSession(page);await cdp.send('Network.enable');await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
    await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:100,downloadThroughput:200000,uploadThroughput:93750,connectionType:'cellular4g'});
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
    await page.addInitScript(()=>{
     window.lab={lcp:null,cls:0,longTasks:[],events:[],shiftWindow:null};
     for(const type of ['largest-contentful-paint','layout-shift','longtask','event'])try{new PerformanceObserver(list=>{for(const e of list.getEntries()){
      if(type==='largest-contentful-paint')window.lab.lcp=e.startTime;
      if(type==='layout-shift'&&!e.hadRecentInput){let w=window.lab.shiftWindow;if(!w||e.startTime-w.last>=1000||e.startTime-w.first>=5000)w={first:e.startTime,last:e.startTime,total:0};w.last=e.startTime;w.total+=e.value;window.lab.shiftWindow=w;window.lab.cls=Math.max(window.lab.cls,w.total)}
      if(type==='longtask')window.lab.longTasks.push({start:e.startTime,duration:e.duration});
      if(type==='event'&&e.interactionId)window.lab.events.push({name:e.name,duration:e.duration});
     }}).observe({type,buffered:true,...(type==='event'?{durationThreshold:16}:{})})}catch{}
    });
    await page.goto(origin+profile.path,{waitUntil:'load',timeout:45000});await page.locator(profile.selector).waitFor({state:'visible',timeout:45000});await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(1000);
    const sample=await page.evaluate(()=>{const n=performance.getEntriesByType('navigation')[0];const f=performance.getEntriesByName('first-contentful-paint')[0]?.startTime??null;const resources=performance.getEntriesByType('resource').filter(r=>r.name.startsWith(location.origin+'/assets/'));const by=type=>resources.filter(r=>new URL(r.name).pathname.endsWith(type)).reduce((sum,r)=>sum+r.transferSize,0);const now=performance.now();return {fcp:f,lcp:window.lab.lcp,cls:window.lab.cls,ttfb:n.responseStart,load:n.loadEventEnd,observedUntil:now,tbtAfterFcpProxy:f===null?null:window.lab.longTasks.filter(t=>t.start>=f).reduce((sum,t)=>sum+Math.max(0,t.duration-50),0),jsWire:by('.js'),cssWire:by('.css'),fontWire:by('.woff2')+by('.woff'),assetWire:resources.reduce((sum,r)=>sum+r.transferSize,0),assetCount:resources.length}});
    // One ordinary interaction sample, not field INP; never infer a zero when the Event Timing threshold hides it.
    const button=page.locator('.theme-switch button').nth(1);const started=Date.now();await button.click();await page.locator('html[data-theme=dark]').waitFor();await page.waitForTimeout(150);const event=await page.evaluate(()=>window.lab.events.length?Math.max(...window.lab.events.map(e=>e.duration)):null);
    rows.push({profile:profile.name,run:i+1,...sample,themeInteractionEventMs:event,themeSwitchWallMs:Date.now()-started-150});
   }finally{await context.close()}
  }
 }
 const median=v=>{const a=v.filter(Number.isFinite).sort((a,b)=>a-b);if(!a.length)return null;return Math.round((a[Math.floor((a.length-1)/2)]+a[Math.ceil((a.length-1)/2)])/2*1000)/1000};
 const summary=Object.fromEntries(profiles.map(p=>{const set=rows.filter(r=>r.profile===p.name);return [p.name,Object.fromEntries(Object.keys(set[0]).filter(k=>!['profile','run'].includes(k)).map(k=>[k,median(set.map(r=>r[k]))]))]}));
 console.log(JSON.stringify({method:{runs,viewport:'390x844',latencyMs:100,downloadKbps:1600,uploadKbps:750,cpuThrottle:4,chromium:browser.version(),cms:'intercepted empty public fixture; all other external requests blocked',releaseEnabled:false,metricNote:'Lab median; no field INP or real-user Core Web Vitals. TBT proxy only through 1s settling window; event timing sample only.'},summary,rows},null,2));
}finally{await browser?.close();await new Promise(r=>server.close(r))}
