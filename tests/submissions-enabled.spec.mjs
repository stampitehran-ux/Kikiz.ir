import {test,expect} from '@playwright/test';
// Only the isolated configured-build CI job runs this suite. Mock widget/API
// are not a real CAPTCHA or hosted submission.
const widgetScript=`window.turnstile={render:function(el,o){window.qaAction=o.action;window.qaTheme=o.theme;const b=document.createElement('button');b.type='button';b.textContent='Synthetic CAPTCHA pass';b.addEventListener('click',()=>o.callback('qa-only-token'));el.replaceChildren(b);return 'qa-widget'},remove:function(){}};`;
async function mock(page,fail=false){
 let writes=[];
 await page.route('https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit',r=>r.fulfill({status:200,contentType:'application/javascript',body:widgetScript}));
 await page.route('**/functions/v1/submit-kikiz-inquiry',r=>{
  const req=r.request();expect(req.headers().authorization).toBeUndefined();expect(req.headers().apikey).toBeTruthy();writes.push(req.postDataJSON());
  return r.fulfill({status:fail?400:201,contentType:'application/json',body:JSON.stringify(fail?{ok:false,code:'captcha_invalid'}:{ok:true})});
 });
 return writes;
}
test('configured collaboration form submits only after consent and synthetic challenge, then shows server-confirmed result',async({page},testInfo)=>{
 const writes=await mock(page);
 await page.goto('/collaborate');
 await expect(page.getByRole('heading',{name:'درخواست همکاری.'})).toBeVisible();
 for(const width of [320,390,768,1440]){await page.setViewportSize({width,height:900});const dimensions=await page.evaluate(()=>({w:document.documentElement.clientWidth,s:document.documentElement.scrollWidth}));expect(dimensions.s).toBeLessThanOrEqual(dimensions.w);}
 await page.getByLabel('نام و نام خانوادگی').fill('QA Applicant');
 await page.getByLabel('ایمیل',{exact:true}).fill('qa@example.test');
 await page.getByLabel('شرح درخواست همکاری').fill('Synthetic collaboration QA fixture');
 await page.getByRole('checkbox').check();
 const submit=page.getByRole('button',{name:'ارسال درخواست'});await expect(submit).toBeDisabled();
 await page.getByRole('button',{name:'Synthetic CAPTCHA pass'}).click();
 await expect(submit).toBeEnabled();
 expect(await page.evaluate(()=>window.qaAction)).toBe('kikiz_collaboration');
 await submit.click();await expect(page.getByRole('heading',{name:'درخواست ثبت شد.'})).toBeVisible();
 expect(writes).toHaveLength(1);expect(writes[0]).toMatchObject({kind:'collaboration',privacy_version:'qa-policy',consent:true,captcha_token:'qa-only-token'});
 await page.screenshot({path:testInfo.outputPath('form-success-mock.png')});
});
test('configured recruitment form validates kind-specific fields and failed CAPTCHA never reports success',async({page},testInfo)=>{
 const writes=await mock(page,true);
 await page.goto('/apply/en');await page.getByLabel('Full name').fill('QA candidate');await page.getByLabel('Phone number').fill('+12025550123');await page.getByLabel('Area of expertise').selectOption('bar');await page.getByLabel('Years of experience (optional)').fill('3');await page.getByRole('checkbox').check();
 await page.getByRole('button',{name:'Synthetic CAPTCHA pass'}).click();await expect.poll(()=>page.evaluate(()=>window.qaAction)).toBe('kikiz_recruitment');
 await page.getByRole('button',{name:'Submit request'}).click();
 await expect(page.getByRole('alert')).toContainText('Security verification is required');
 await expect(page.getByRole('heading',{name:'Request received.'})).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Submit request'})).toBeDisabled();
 expect(writes[0]).toMatchObject({kind:'recruitment',discipline:'bar',experience_years:3});
 await page.screenshot({path:testInfo.outputPath('form-error-mock.png'),fullPage:true});
});

test('theme changes re-render configured synthetic challenge with matching theme and invalidate old token',async({page})=>{
 const writes=await mock(page);await page.emulateMedia({colorScheme:'light'});await page.goto('/collaborate/en');await expect.poll(()=>page.evaluate(()=>window.qaTheme)).toBe('light');await page.getByLabel('Full name').fill('QA Applicant');await page.getByLabel('Email',{exact:true}).fill('qa@example.test');await page.getByLabel('Project inquiry details').fill('Synthetic collaboration QA fixture');await page.getByRole('checkbox').check();const submit=page.getByRole('button',{name:'Submit request'});await page.getByRole('button',{name:'Synthetic CAPTCHA pass'}).click();await expect(submit).toBeEnabled();await page.locator('.theme-switch').getByRole('button',{name:'Dark',exact:true}).click();await expect.poll(()=>page.evaluate(()=>window.qaTheme)).toBe('dark');await expect(submit).toBeDisabled();expect(writes).toHaveLength(0);await expect(page.getByLabel('Full name')).toHaveValue('QA Applicant');await page.getByRole('button',{name:'Synthetic CAPTCHA pass'}).click();await expect(submit).toBeEnabled();
});

test('configured mock CAPTCHA and form request pass actual portable CSP without broad script permissions',async({page})=>{
 const {createNodeSeoServer}=await import('../server/node-adapter.mjs'),{readFile}=await import('node:fs/promises');const dist=new URL('../dist/',import.meta.url),html=await readFile(new URL('index.html',dist),'utf8');const server=createNodeSeoServer({html,source:null,releaseEnabled:false,dist:dist.pathname});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 const writes=await mock(page);await page.addInitScript(()=>{window.qaCsp=[];document.addEventListener('securitypolicyviolation',e=>window.qaCsp.push({directive:e.violatedDirective,blocked:e.blockedURI}))});
 try{await page.goto(base+'/collaborate/en');await page.getByLabel('Full name').fill('QA Applicant');await page.getByLabel('Email',{exact:true}).fill('qa@example.test');await page.getByLabel('Project inquiry details').fill('Synthetic collaboration QA fixture');await page.getByRole('checkbox').check();await page.getByRole('button',{name:'Synthetic CAPTCHA pass'}).click();await page.getByRole('button',{name:'Submit request'}).click();await expect(page.getByRole('heading',{name:'Request received.'})).toBeVisible();expect(writes).toHaveLength(1);expect(await page.evaluate(()=>window.qaCsp)).toEqual([])}finally{await new Promise(r=>server.close(r))}
});
