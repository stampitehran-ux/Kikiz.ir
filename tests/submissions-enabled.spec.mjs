import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {createSubmissionHandler} from '../supabase/functions/submit-kikiz-inquiry/handler.mjs';
import {createNodeSeoServer} from '../server/node-adapter.mjs';

// Real ALTCHA issuer, Vite worker and verifier. Intercept the synthetic origin
// in-process. Database outcomes are fixtures here and real in the Deno job.
async function isolate(page,options={}){
 const calls=[],writes=[],unexpected=[],workers=[];
 const proofSecret=crypto.randomUUID(),hmacSecret=crypto.randomUUID();
 page.on('worker',worker=>workers.push(worker.url()));
 await page.addInitScript(()=>{
  localStorage.setItem('kikiz-admin-auth-v1',JSON.stringify({access_token:'isolated-admin-token'}));
  window.qaCsp=[];
  document.addEventListener('securitypolicyviolation',e=>window.qaCsp.push(e.violatedDirective));
 });
 await page.route('**/*',async route=>{
  const request=route.request(),url=new URL(request.url());
  if(url.hostname==='127.0.0.1')return route.continue();
  if(url.origin!=='https://qa-api.example.test'||url.pathname!=='/functions/v1/submit-kikiz-inquiry'){
   unexpected.push(url.origin);return route.abort();
  }
  const headers=request.headers();
  expect(headers.authorization).toBeUndefined();expect(headers.referer).toBeUndefined();
  expect(headers.apikey).toBe('sb_publishable_synthetic_qa_only');
  const origin=new URL(page.url()).origin;
  expect(headers.origin).toBe(origin);
  const body=request.postDataJSON();calls.push(body);
  if(body.op==='challenge'){
   expect(body).toEqual({op:'challenge',kind:body.kind,privacy_version:'qa-policy',website:'',consent:true});
   if(options.block)return route.abort();
   if(options.delay)await options.delay;
  }
  const handler=createSubmissionHandler({enabled:true,origins:[origin],proofSecret,hmacSecret,privacyVersion:'qa-policy',
   reserve:async()=>!options.limited,submit:async row=>{writes.push(row);return options.reject?'captcha_invalid':'accepted'}});
  const response=await handler(new Request(request.url(),{method:'POST',headers,body:JSON.stringify(body)}));
  const result=await response.json();
  if(options.invalid&&result.challenge)result.challenge.parameters.cost=99999999;
  return route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),json:result});
 });
 return {calls,writes,workers,unexpected};
}
const check=page=>page.locator('.submission-check');
const submit=page=>page.locator('.submission-submit');
const consent=page=>page.locator('input[name=consent]');
async function solve(page){
 await consent(page).check();await check(page).click();
 await expect(submit(page)).toBeEnabled({timeout:15000});
}
async function collaboration(page){
 await page.locator('[name=full_name]').fill('QA Applicant');
 await page.locator('[name=email]').fill('qa@example.test');
 await page.locator('[name=message]').fill('Synthetic collaboration QA fixture');
}
async function axe(page){
 await page.addScriptTag({path:fileURLToPath(import.meta.resolve('axe-core/axe.min.js'))});
 const violations=await page.evaluate(async()=>(await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice']}})).violations.map(v=>[v.id,v.nodes.map(n=>n.target)]));
 expect(violations).toEqual([]);
}

test('RTL collaboration needs consent and explicitly started local proof, no external CAPTCHA calls',async({page},info)=>{
 const {calls,writes,workers,unexpected}=await isolate(page);
 await page.goto('/collaborate');
 await expect(page.getByRole('heading',{name:'درخواست همکاری.'})).toBeVisible();
 for(const width of [320,390,768,1440]){
  await page.setViewportSize({width,height:900});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);
 }
 await page.setViewportSize(info.project.use.viewport);
 await collaboration(page);
 await expect(check(page)).toBeDisabled();await expect(submit(page)).toBeDisabled();
 await page.locator('form').evaluate(form=>form.dispatchEvent(new Event('submit',{cancelable:true,bubbles:true})));
 expect(calls).toEqual([]);expect(workers).toEqual([]);expect(unexpected).toEqual([]);
 await consent(page).focus();await page.keyboard.press('Space');await expect(check(page)).toBeEnabled();
 expect(calls).toEqual([]);expect(workers).toEqual([]);
 await check(page).focus();await page.keyboard.press('Enter');
 await expect(submit(page)).toBeEnabled({timeout:15000});
 expect(calls).toHaveLength(1);expect(writes).toHaveLength(0);
 expect(workers).toHaveLength(1);expect(workers[0]).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/assets\/submission\.worker-/);
 await axe(page);
 await page.screenshot({path:info.outputPath('rtl-ready.png'),fullPage:true,scale:'css'});
 await submit(page).click();await expect(page.getByRole('heading',{name:'درخواست ثبت شد.'})).toBeVisible();
 expect(writes).toHaveLength(1);expect(writes[0]).toMatchObject({kind:'collaboration',privacy_version:'qa-policy'});
 expect(calls[1]).toMatchObject({consent:true});expect(unexpected).toEqual([]);
 expect(await page.evaluate(()=>JSON.stringify([localStorage,sessionStorage]))).not.toContain('qa@example.test');
});
test('recruitment errors require a new proof, never report success',async({page})=>{
 const {writes,unexpected}=await isolate(page,{reject:true});
 await page.goto('/apply/en');await page.getByLabel('Full name').fill('QA candidate');await page.getByLabel('Phone number').fill('+12025550123');await page.getByLabel('Area of expertise').selectOption('bar');await page.getByLabel('Years of experience (optional)').fill('3');
 await solve(page);await submit(page).click();
 await expect(page.getByRole('alert')).toContainText('Security verification is required');
 await expect(page.getByRole('heading',{name:'Request received.'})).toHaveCount(0);
 await expect(submit(page)).toBeDisabled();expect(unexpected).toEqual([]);
 expect(writes[0]).toMatchObject({kind:'recruitment',discipline:'bar',experience_years:3});
});
test('withdrawal, re-consent, clock expiry and theme invalidate prior proof without losing fields',async({page})=>{
 const {calls,writes,unexpected}=await isolate(page);
 await page.clock.install();
 await page.emulateMedia({colorScheme:'light'});await page.goto('/collaborate/en');await collaboration(page);
 await solve(page);await consent(page).uncheck();await expect(submit(page)).toBeDisabled();
 await consent(page).check();await expect(submit(page)).toBeDisabled();expect(calls).toHaveLength(1);
 await solve(page);await page.locator('.theme-switch').getByRole('button',{name:'Dark',exact:true}).click();
 await expect(submit(page)).toBeDisabled();await expect(page.getByLabel('Full name')).toHaveValue('QA Applicant');
 await solve(page);await page.clock.fastForward(181000);
 await expect(submit(page)).toBeDisabled();await expect(page.getByRole('status')).toContainText('expired');
 expect(writes).toHaveLength(0);expect(unexpected).toEqual([]);
 expect(new Set(calls.map(x=>x.op))).toEqual(new Set(['challenge']));
});
test('slow check is cancellable. Late completion, outage, excessive work and rate denial fail closed',async({page},info)=>{
 let resume;
 const options={delay:new Promise(r=>{resume=r})};
 const {calls,writes,workers,unexpected}=await isolate(page,options);
 await page.goto('/apply/en');await consent(page).check();await check(page).click();
 await expect(page.getByRole('status')).toContainText('longer');
 await expect(check(page)).toHaveText('Cancel check');await expect(submit(page)).toBeDisabled();
 await page.screenshot({path:info.outputPath('slow.png'),fullPage:true,scale:'css'});
 await consent(page).uncheck();resume();await expect(check(page)).toBeDisabled();
 await consent(page).check();
 options.block=true;await check(page).click();await expect(page.getByRole('status')).toContainText('incomplete');
 options.block=false;options.limited=true;await check(page).click();await expect(page.getByRole('status')).toContainText('Too many');
 expect(workers).toHaveLength(0);
 options.limited=false;options.invalid=true;await check(page).click();
 await expect(page.getByRole('status')).toContainText('incomplete');
 expect(calls).toHaveLength(4);expect(writes).toHaveLength(0);expect(unexpected).toEqual([]);await expect(submit(page)).toBeDisabled();
});
test('portable CSP permits the local worker only on forms and retains privacy noindex and frame denial',async({page})=>{
 const dist=new URL('../dist/',import.meta.url),html=await readFile(new URL('index.html',dist),'utf8');
 const server=createNodeSeoServer({html,source:null,releaseEnabled:false,dist:dist.pathname});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port;
 const {writes,workers,unexpected}=await isolate(page);
 try{
  const response=await page.goto(base+'/collaborate/en');
  const policy=response.headers()['content-security-policy'];
  expect(policy).toContain("worker-src 'self'");expect(policy).toContain("frame-src 'none'");
  expect(policy).not.toMatch(/cloudflare|altcha\.org|unsafe-eval/);
  await collaboration(page);await solve(page);await submit(page).click();
  await expect(page.getByRole('heading',{name:'Request received.'})).toBeVisible();
  expect(writes).toHaveLength(1);expect(await page.evaluate(()=>window.qaCsp)).toEqual([]);
  expect(workers).toHaveLength(1);
  expect(new URL(workers[0]).origin).toBe(base);
  const asset=await page.request.get(workers[0]);
  expect(asset.headers()['content-security-policy']).toContain("connect-src 'none'");
  expect(await asset.text()).toContain('Copyright (c) 2023-2026 Daniel Regeci');
  const privacy=await page.goto(base+'/privacy/en');
  expect(privacy.headers()['content-security-policy']).toContain("worker-src 'none'");
  await expect(page.getByRole('heading',{name:'Privacy notice.'})).toBeVisible();
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content',/noindex/);
  expect(unexpected).toEqual([]);
 }finally{
  // Chromium may keep speculative connections open after all assertions.
  await new Promise(resolve=>{server.close(resolve);server.closeAllConnections()});
 }
});
test('four-language privacy notice fits small screens and never loads a challenge',async({page},info)=>{
 const {calls,workers,unexpected}=await isolate(page);
 await page.setViewportSize({width:320,height:844});
 await page.emulateMedia({colorScheme:'dark',reducedMotion:'reduce'});
 for(const locale of ['fa','ar','en','zh']){
  const path='/privacy'+(locale==='fa'?'':'/'+locale);
  await page.goto('/apply/'+locale);
  await expect(page.locator('.submission-consent a')).toHaveAttribute('href',path);
  await page.goto(path);
  await expect(page.locator('html')).toHaveAttribute('lang',locale);
  await expect(page.locator('main')).toHaveAttribute('dir',['ar','fa'].includes(locale)?'rtl':'ltr');
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content',/noindex/);
  await expect(page.locator('article section')).toHaveCount(4);
  await expect(page.locator('article')).toContainText(/۱۸۰|١٨٠|180/);
  await expect(page.locator('article')).toContainText(/۹۰|٩٠|90/);
  await expect(page.locator('article a')).toHaveAttribute('href',/#contact$/);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);
  if(locale==='fa'){await axe(page);await page.screenshot({path:info.outputPath('privacy-fa.png'),fullPage:true,scale:'css'})}
 }
 expect(calls).toEqual([]);expect(workers).toEqual([]);expect(unexpected).toEqual([]);
});

test('recruitment succeeds under simulated CPU slowdown, without tracking or extra workers',async({page})=>{
 const {writes,workers,unexpected}=await isolate(page);
 const session=await page.context().newCDPSession(page);
 await session.send('Emulation.setCPUThrottlingRate',{rate:4});
 try{
  await page.goto('/apply/ar');
  await page.locator('[name=full_name]').fill('QA Candidate');
  await page.locator('[name=email]').fill('recruit@example.test');
  await page.locator('[name=discipline]').selectOption('service');
  await solve(page);await submit(page).click();
  await expect(page.locator('form')).toHaveCount(0);
  await expect(page.locator('.submission-unavailable h2')).toHaveText('تم استلام الطلب.');
  expect(writes).toHaveLength(1);expect(workers).toHaveLength(1);expect(unexpected).toEqual([]);
 }finally{await session.send('Emulation.setCPUThrottlingRate',{rate:1});await session.detach()}
});

test('timeout, cancel and page exit discard the pending operation',async({page})=>{
 let finish;
 const options={delay:new Promise(resolve=>{finish=resolve})};
 const {calls,writes,workers,unexpected}=await isolate(page,options);
 await page.clock.install();await page.goto('/apply/en');
 await consent(page).check();await check(page).click();
 await expect.poll(()=>calls.length).toBe(1);
 await check(page).click();await expect(check(page)).toHaveText('Start security check');
 await check(page).click();await expect.poll(()=>calls.length).toBe(2);
 await page.clock.fastForward(21000);
 await expect(page.getByRole('status')).toContainText('incomplete');await expect(submit(page)).toBeDisabled();
 await check(page).click();await expect.poll(()=>calls.length).toBe(3);
 await page.goto('/privacy/en');finish();
 await expect(page.locator('article')).toBeVisible();
 expect(workers).toHaveLength(0);expect(writes).toEqual([]);expect(unexpected).toEqual([]);
});
