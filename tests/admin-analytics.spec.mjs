import {test,expect} from '@playwright/test';
const reply=(route,body,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)});
const owner={id:'analytics-owner',email:'qa@example.test',app_metadata:{role:'kikiz_admin'}};
test.beforeEach(async({page})=>{await page.route('**/rest/v1/rpc/kikiz_admin_search',r=>reply(r,{message:'not installed'},404));await page.route('**/rest/v1/rpc/kikiz_import_search',r=>reply(r,{message:'not installed'},404))});
const summary=(days,empty=false)=>({
 days,start_day:new Date(Date.UTC(2026,0,31-days)).toISOString().slice(0,10),end_exclusive:'2026-01-31',as_of:'2026-01-31T12:00:00Z',
 content:['projects','thinks','article','news','event','team'].map(kind=>({kind,draft:kind==='projects'?2:0,published:0,archived:0,missing_seo:kind==='team'?null:0})),
 submissions:['collaboration','recruitment'].map(kind=>({kind,total:!empty&&kind==='collaboration'?2:0,previous_total:0,new:!empty&&kind==='collaboration'?2:0,under_review:0,contacted:0,closed:0})),
 daily:Array.from({length:days},(_,i)=>({day:new Date(Date.UTC(2026,0,31-days+i)).toISOString().slice(0,10),collaboration:!empty&&i===0?2:0,recruitment:0}))
});
async function login(page){await page.route('**/rest/v1/rpc/kikiz_admin_followup',r=>reply(r,{message:'not installed'},404));await page.route('**/rest/v1/rpc/kikiz_admin_traffic',r=>reply(r,{message:'not installed'},404));await page.goto('/admin/analytics');await page.getByLabel('ایمیل کاری').fill('qa@example.test');await page.getByLabel('رمز عبور').fill('qa');await page.getByRole('button',{name:'ورود امن'}).click()}
test('manager aggregate analytics shows zero distinct from unavailable, date range and no traffic fiction',async({page},testInfo)=>{
 await page.route('**/auth/v1/token?grant_type=password',r=>reply(r,{access_token:'qa-token',refresh_token:'qa-refresh',expires_in:3600,user:owner}));
 let periods=[];
 await page.route('**/rest/v1/rpc/kikiz_admin_analytics',r=>{
  expect(r.request().headers().authorization).toBe('Bearer qa-token');expect(r.request().method()).toBe('POST');
  const days=r.request().postDataJSON().p_days;periods.push(days);return reply(r,summary(days,days===7))
 });
 await login(page);
 await expect(page.getByRole('heading',{name:'آمار و تحلیل',exact:true})).toBeVisible();
 await expect(page.locator('.analytics-cards article').first().locator('strong')).toHaveText('۲');
 await expect(page.getByText('هنوز منبع تأییدشده', {exact:false})).toBeVisible();
 await page.getByLabel('بازه دریافت درخواست').selectOption('7');
 await expect(page.getByText('در این بازه هیچ درخواستی ثبت نشده است.')).toBeVisible();
 await expect(page.locator('.analytics-cards article').first().locator('strong')).toHaveText('۰');
 expect(periods).toEqual([30,7]);await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');
 await page.getByText('جدول دقیق روزانه').click();await expect(page.locator('.analytics-panel table').first().locator('tbody tr')).toHaveCount(7);
 const widths=await page.evaluate(()=>({w:document.documentElement.clientWidth,s:document.documentElement.scrollWidth}));expect(widths.s).toBeLessThanOrEqual(widths.w);
 await page.screenshot({path:testInfo.outputPath('analytics-empty.png'),fullPage:true});
});
test('failed or malformed aggregate never shows fake zero or stale metrics',async({page})=>{
 await page.route('**/auth/v1/token?grant_type=password',r=>reply(r,{access_token:'qa-token',refresh_token:'qa-refresh',expires_in:3600,user:owner}));
 let requests=0;
 await page.route('**/rest/v1/rpc/kikiz_admin_analytics',r=>{requests++;return requests===1?reply(r,summary(30)):requests===2?reply(r,{days:7}):reply(r,{message:'missing RPC'},404)});
 await login(page);await expect(page.locator('.analytics-cards')).toBeVisible();
 await page.getByLabel('بازه دریافت درخواست').selectOption('7');await expect(page.getByRole('alert')).toContainText('آمار در دسترس نیست');await expect(page.locator('.analytics-cards')).toHaveCount(0);
 await page.getByRole('button',{name:'به‌روزرسانی'}).click();await expect(page.getByRole('alert')).toContainText('آمار در دسترس نیست');await expect(page.locator('.analytics-cards')).toHaveCount(0);
});
test('non-manager cannot query analytics',async({page})=>{
 await page.route('**/auth/v1/token?grant_type=password',r=>reply(r,{access_token:'qa-token',refresh_token:'qa-refresh',expires_in:3600,user:{...owner,app_metadata:{},user_metadata:{role:'kikiz_admin'}}}));
 await page.route('**/auth/v1/logout?scope=local',r=>r.fulfill({status:204}));
 let calls=0;await page.route('**/rest/v1/rpc/kikiz_admin_analytics',r=>{calls++;return reply(r,summary(30))});
 await login(page);await expect(page.getByRole('alert')).toContainText('این حساب دسترسی مدیریت کیکیز ندارد');expect(calls).toBe(0);
});

test('traffic report shows recorded events not visitors, no zero claim for unrecorded periods',async({page})=>{
 await page.route('**/auth/v1/token?grant_type=password',r=>reply(r,{access_token:'qa-token',refresh_token:'qa-refresh',expires_in:3600,user:owner}));
 await page.route('**/rest/v1/rpc/kikiz_admin_analytics',r=>reply(r,summary(r.request().postDataJSON().p_days,true)));
 await page.route('**/rest/v1/rpc/kikiz_admin_followup',r=>reply(r,{message:'not installed'},404));await page.goto('/admin/analytics');
 await page.route('**/rest/v1/rpc/kikiz_admin_traffic',r=>{
  expect(r.request().headers().authorization).toBe('Bearer qa-token');
  const days=r.request().postDataJSON().p_days;return reply(r,{days,start_day:summary(days).start_day,end_exclusive:'2026-01-31',recorded_days:days===7?0:1,records:days===7?[]:[{section:'home',action:'view',hits:123},{section:'home',action:'apply_link',hits:3}]});
 });
 await page.getByLabel('ایمیل کاری').fill('qa@example.test');await page.getByLabel('رمز عبور').fill('qa');await page.getByRole('button',{name:'ورود امن'}).click()
 const panel=page.getByRole('region',{name:'بازدید ثبت‌شده'});await expect(panel.getByText('۱۲۳',{exact:true}).first()).toBeVisible();
 await expect(panel.getByText('نه بازدیدکننده یکتا',{exact:false})).toBeVisible();
 await page.getByLabel('بازه دریافت درخواست').selectOption('7');await expect(panel.getByText('در این دوره رویدادی ثبت نشده است؛ این به معنی نبود بازدید نیست.')).toBeVisible();await expect(panel.getByText('۱۲۳',{exact:true})).toHaveCount(0);
});

test('default review build never loads collector even after consent was stored',async({page})=>{
 let calls=0;await page.addInitScript(()=>localStorage.setItem('kikiz-measurement-choice-v1','qa-traffic:yes'));
 await page.route('**/functions/v1/record-kikiz-traffic',r=>{calls++;return r.fulfill({status:204})});await page.route('**/rest/v1/**',r=>reply(r,[]));await page.goto('/about');
 await expect(page.locator('.traffic-choice')).toHaveCount(0);expect(calls).toBe(0);
});


test('mature followup cohort shows aligned contact numerator, no denominator zero rate and no fake conversion',async({page})=>{
 await page.route('**/auth/v1/token?grant_type=password',r=>reply(r,{access_token:'qa-token',refresh_token:'qa-refresh',expires_in:3600,user:owner}));
 await page.route('**/rest/v1/rpc/kikiz_admin_analytics',r=>reply(r,summary(r.request().postDataJSON().p_days,true)));
 await page.route('**/rest/v1/rpc/kikiz_admin_traffic',r=>reply(r,{message:'not installed'},404));
 let requests=0;
 await page.route('**/rest/v1/rpc/kikiz_admin_followup',r=>{
  expect(r.request().headers().authorization).toBe('Bearer qa-token');
  const days=r.request().postDataJSON().p_days;requests++;
  return reply(r,{days,start_day:new Date(Date.UTC(2026,0,24-days)).toISOString().slice(0,10),end_exclusive:'2026-01-24',observation_days:7,records:[{kind:'collaboration',received:4,contacted_within_7d:days===7?5:2},{kind:'recruitment',received:0,contacted_within_7d:0}]})
 });
 await page.goto('/admin/analytics');await page.getByLabel('ایمیل کاری').fill('qa@example.test');await page.getByLabel('رمز عبور').fill('qa');await page.getByRole('button',{name:'ورود امن'}).click();
 const panel=page.getByRole('region',{name:'پیگیری درخواست‌ها'});
 await expect(panel.getByText('۵۰٪',{exact:true})).toBeVisible();
 await expect(panel.getByText('ناموجود (بدون درخواست)')).toBeVisible();
 await expect(panel.getByText('نه نرخ تبدیل بازدیدکننده',{exact:false})).toBeVisible();
 await page.getByLabel('بازه دریافت درخواست').selectOption('7');
 await expect(panel.getByText('منبع آمار پیگیری در دسترس نیست',{exact:false})).toBeVisible();
 await expect(panel.getByText('۵۰٪',{exact:true})).toHaveCount(0);expect(requests).toBe(2);
 const widths=await page.evaluate(()=>({w:document.documentElement.clientWidth,s:document.documentElement.scrollWidth}));expect(widths.s).toBeLessThanOrEqual(widths.w);
});


test('Search Console import accepts only daily totals after explicit confirmation and reports partial coverage',async({page})=>{
 await page.route('**/auth/v1/token?grant_type=password',r=>reply(r,{access_token:'qa-token',refresh_token:'qa-refresh',expires_in:3600,user:owner}));
 await page.route('**/rest/v1/rpc/kikiz_admin_analytics',r=>reply(r,summary(r.request().postDataJSON().p_days,true)));
 await page.route('**/rest/v1/rpc/kikiz_admin_traffic',r=>reply(r,{message:'not installed'},404));
 await page.route('**/rest/v1/rpc/kikiz_admin_followup',r=>reply(r,{message:'not installed'},404));
 let stored=[],writes=0,recognize=false;
 await page.route('**/rest/v1/rpc/kikiz_admin_search',r=>{const days=r.request().postDataJSON().p_days;return reply(r,{days,start_day:new Date(Date.UTC(2026,0,24-days)).toISOString().slice(0,10),end_exclusive:'2026-01-24',source:'manager_import',timezone:'America/Los_Angeles',records:stored,imported_at:stored.length?'2026-01-24T05:00:00Z':null})});
 await page.route('**/rest/v1/rpc/kikiz_import_search',r=>{
  writes++;expect(r.request().headers().authorization).toBe('Bearer qa-token');
  const body=r.request().postDataJSON();expect(body).toEqual({p_rows:[{day:'2026-01-17',clicks:2,impressions:20},{day:'2026-01-21',clicks:0,impressions:0}]});
  if(!recognize)return reply(r,{source:'manager_import',imported:1});
  stored=body.p_rows;return reply(r,{source:'manager_import',imported:2})
 });
 await page.goto('/admin/analytics');await page.getByLabel('ایمیل کاری').fill('qa@example.test');await page.getByLabel('رمز عبور').fill('qa');await page.getByRole('button',{name:'ورود امن'}).click();
 const panel=page.getByRole('region',{name:'عملکرد جست‌وجو'});
 await expect(panel.getByText('در بازه انتخاب‌شده داده‌ای وارد نشده',{exact:false})).toBeVisible();
 await panel.getByText('ورود فایل روزانه Search Console').click();
 const input=panel.getByLabel('فایل CSV روزانه');
 const upload=async(data)=>{await input.setInputFiles({name:'qa.csv',mimeType:'text/csv',buffer:Buffer.from(data)})};
 await upload('Date,Clicks,Impressions,Query\n2026-01-17,2,20,private');await expect(panel.getByRole('alert')).toContainText('فایل معتبر نیست');
 await upload('Date,Clicks,Impressions\n2026-01-17,2,20\n2026-01-17,3,20');await expect(panel.getByRole('alert')).toBeVisible();expect(writes).toBe(0);
 await upload('Date,Clicks,Impressions\n2026-01-17,2,20\n2026-01-21,0,0');
 const save=panel.getByRole('button',{name:'ذخیره آمار واردشده'});
 await expect(save).toBeDisabled();await panel.getByRole('checkbox').check();await save.click();await expect(panel.getByRole('alert')).toContainText('ذخیره تأیید نشد');
 recognize=true;await save.click();await expect(panel.getByText('۲ روز با موفقیت ذخیره شد.')).toBeVisible();await expect(panel.getByText('آمار ناقص است',{exact:false})).toBeVisible();await expect(panel.getByText('۱۰٪',{exact:true})).toBeVisible();expect(writes).toBe(2);
 const widths=await page.evaluate(()=>({w:document.documentElement.clientWidth,s:document.documentElement.scrollWidth}));expect(widths.s).toBeLessThanOrEqual(widths.w);
});

test('evidence notes use actual response counts, distinguish hypotheses from AI and clear stale signals',async({page},testInfo)=>{
 await page.route('**/auth/v1/token?grant_type=password',r=>reply(r,{access_token:'qa-token',refresh_token:'qa-refresh',expires_in:3600,user:owner}));
 await page.route('**/rest/v1/rpc/kikiz_admin_analytics',r=>{
  const days=r.request().postDataJSON().p_days,s=summary(days,true);
  if(days===30){s.content[0].published=5;s.content[0].missing_seo=2;s.submissions[0].total=10;s.submissions[0].previous_total=20;s.submissions[0].new=10;s.daily[0].collaboration=10}
  return reply(r,s)
 });
 await page.route('**/rest/v1/rpc/kikiz_admin_followup',r=>{const days=r.request().postDataJSON().p_days;return reply(r,{days,start_day:new Date(Date.UTC(2026,0,24-days)).toISOString().slice(0,10),end_exclusive:'2026-01-24',observation_days:7,records:[{kind:'collaboration',received:days===30?10:0,contacted_within_7d:days===30?6:0},{kind:'recruitment',received:0,contacted_within_7d:0}]})});
 await page.route('**/rest/v1/rpc/kikiz_admin_search',r=>{const days=r.request().postDataJSON().p_days;return reply(r,{days,start_day:new Date(Date.UTC(2026,0,24-days)).toISOString().slice(0,10),end_exclusive:'2026-01-24',source:'manager_import',timezone:'America/Los_Angeles',records:days===30?Array.from({length:14},(_,i)=>({day:new Date(Date.UTC(2026,0,10+i)).toISOString().slice(0,10),clicks:i<7?5:1,impressions:20})):[],imported_at:days===30?'2026-01-24T05:00:00Z':null})});
 await page.route('**/rest/v1/rpc/kikiz_admin_traffic',r=>{const days=r.request().postDataJSON().p_days;return reply(r,{days,start_day:summary(days).start_day,end_exclusive:'2026-01-31',recorded_days:0,records:[]})});
 await page.goto('/admin/analytics');await page.getByLabel('ایمیل کاری').fill('qa@example.test');await page.getByLabel('رمز عبور').fill('qa');await page.getByRole('button',{name:'ورود امن'}).click();
 const panel=page.getByRole('region',{name:'بینش مبتنی بر داده'});
 await expect(panel.locator('.insight-card')).toHaveCount(4);await expect(panel.getByText('نه هوش مصنوعی فعال',{exact:false})).toBeVisible();
 await expect(panel.getByRole('heading',{name:'متادیتای ناقص: پروژه‌ها'})).toBeVisible();await expect(panel.getByRole('heading',{name:'کاهش درخواست همکاری'})).toBeVisible();
 await expect(panel.getByText('۶ از ۱۰',{exact:true})).toBeVisible();await expect(panel.getByRole('heading',{name:'افت نرخ کلیک جست‌وجو در دو هفته مقایسه‌شده'})).toBeVisible();
 await expect(panel.getByText('سرویس مدل فعال نشده است',{exact:false})).toBeVisible();
 await panel.screenshot({path:testInfo.outputPath('insights-evidence.png')});
 await page.getByLabel('بازه دریافت درخواست').selectOption('7');await expect(panel.locator('.insight-card')).toHaveCount(0);await expect(panel.getByText('این به معنی عملکرد بدون مشکل نیست',{exact:false})).toBeVisible();
 const widths=await page.evaluate(()=>({w:document.documentElement.clientWidth,s:document.documentElement.scrollWidth}));expect(widths.s).toBeLessThanOrEqual(widths.w);
});
