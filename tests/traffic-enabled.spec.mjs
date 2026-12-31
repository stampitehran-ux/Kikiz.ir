import {test,expect} from '@playwright/test';
const reply=(route,body,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)});
test('opt-in only, taxonomy only, link click, revoke and no admin collection',async({page},testInfo)=>{
 const events=[];
 await page.route('**/functions/v1/record-kikiz-traffic',r=>{
  const req=r.request();events.push(req.postDataJSON());expect(req.headers().authorization).toBeUndefined();expect(req.headers().referer).toBeUndefined();return r.fulfill({status:204});
 });
 await page.route('**/rest/v1/**',r=>reply(r,[]));
 await page.goto('/talent/en?private=not-sent');
 await expect(page.getByRole('heading',{name:'Privacy choices'})).toBeVisible();
 await page.screenshot({path:testInfo.outputPath('traffic-consent.png')});
 expect(events).toHaveLength(0);
 await page.getByRole('button',{name:'Allow counts'}).click();
 await expect.poll(()=>events.length).toBe(1);
 expect(events[0]).toEqual({section:'talent',action:'view',consent:true,version:'qa-traffic'});
 const link=page.locator('a[href^="/apply"]').first();await expect(link).toBeVisible();await link.click();
 await expect.poll(()=>events.some(e=>e.action==='apply_link'&&e.section==='talent')).toBe(true);
 await expect.poll(()=>events.some(e=>e.action==='view'&&e.section==='apply')).toBe(true);
 await page.getByRole('button',{name:'Measurement settings'}).click();await page.getByRole('button',{name:'Decline'}).click();
 const count=events.length;await page.goto('/about?email=not-sent');await expect(page.getByRole('button',{name:'تنظیمات آمار'})).toBeVisible();expect(events.length).toBe(count);
 await page.goto('/admin/analytics');await expect(page.locator('.traffic-choice')).toHaveCount(0);expect(events.length).toBe(count);
});
test('privacy signals suppress all collection even with stored opt-in',async({page})=>{
 let calls=0;await page.route('**/functions/v1/record-kikiz-traffic',r=>{calls++;return r.fulfill({status:204})});
 await page.addInitScript(()=>{Object.defineProperty(navigator,'globalPrivacyControl',{get:()=>true});localStorage.setItem('kikiz-measurement-choice-v1','qa-traffic:yes')});
 await page.route('**/rest/v1/**',r=>reply(r,[]));
 await page.goto('/team/ar');await expect(page.locator('.traffic-choice')).toHaveCount(0);expect(calls).toBe(0);
});

test('measurement consent styling follows explicit theme while theme changes collect nothing',async({page})=>{
 let calls=0;await page.route('**/functions/v1/record-kikiz-traffic',r=>{calls++;return r.fulfill({status:204})});await page.route('**/rest/v1/**',r=>reply(r,[]));await page.emulateMedia({colorScheme:'light'});await page.goto('/talent/en');const panel=page.locator('.traffic-choice-panel');await expect(panel).toBeVisible();await page.locator('.theme-switch').getByRole('button',{name:'Dark',exact:true}).click();await expect(panel).toHaveCSS('background-color','rgb(21, 35, 61)');await page.emulateMedia({colorScheme:'dark'});await page.locator('.theme-switch').getByRole('button',{name:'Light',exact:true}).click();await expect(panel).toHaveCSS('background-color','rgb(255, 255, 255)');expect(calls).toBe(0);await expect(page.getByRole('heading',{name:'Privacy choices'})).toBeVisible();
});
