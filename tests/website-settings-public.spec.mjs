import { test, expect } from '@playwright/test';

test('public locale keeps approved fallback and displays only valid published contact settings',async({page})=>{
 let state='published';
 await page.route('**/rest/v1/**',async route=>{
  const url=new URL(route.request().url());
  if(!url.pathname.includes('/website_'))return route.fulfill({json:[]});
  expect(route.request().headers().authorization).toMatch(/^Bearer sb_publishable_/);
  expect(url.searchParams.get('status')).toBe('eq.published');
  expect(url.searchParams.get('locale')).toBe('eq.en');
  expect(url.searchParams.get('select')).not.toMatch(/updated_at|actor|\*/);
  if(state==='failed')return route.fulfill({status:503,json:{}});
  if(state==='missing')return route.fulfill({json:[]});
  if(url.pathname.endsWith('website_settings'))return route.fulfill({json:[
   {locale:'en',status:'published',brand_name:'Synthetic brand',brand_copy:'Synthetic brand copy',
    seo_title:'Synthetic SEO title',seo_description:'Synthetic SEO description'}
  ]});
  const contact={locale:'en',status:'published',owner_key:'ardalan',contact_key:'business-email',
    label:'Synthetic Ardalan contact',channel:'email',destination:'qa@example.invalid'};
  return route.fulfill({json:[
   contact,{...contact,owner_key:'erfan',label:'Synthetic Erfan contact'},
   {...contact,status:'draft',contact_key:'private',label:'Synthetic secret draft'},
   {...contact,locale:'fa',contact_key:'wrong-locale',label:'Synthetic wrong locale'},
   {...contact,channel:'social',contact_key:'unsafe',destination:'javascript:alert(1)',label:'Synthetic unsafe'},
   {...contact,owner_key:'brand',channel:'social',contact_key:'social',destination:'https://example.invalid/social',label:'Synthetic social'}
  ]});
 });
 await page.goto('/en/about?draft=true');
 await expect(page.getByRole('link',{name:'Synthetic Ardalan contact'})).toHaveAttribute('href','mailto:qa@example.invalid');
 await expect(page.getByRole('link',{name:'Synthetic Erfan contact'})).toBeVisible();
 await expect(page.getByRole('link',{name:'Synthetic social'})).toHaveAttribute('href','https://example.invalid/social');
 await expect(page.getByText('Synthetic brand copy')).toBeVisible();
 await expect(page.getByText(/Synthetic secret draft|Synthetic wrong locale|Synthetic unsafe/)).toHaveCount(0);
 await page.goto('/en');
 await expect(page).toHaveTitle('Synthetic SEO title');
 await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://kikiz.ir/en');
 for(const fallback of ['missing','failed']){
  state=fallback;
  const response=page.waitForResponse(r=>r.url().includes('/website_settings?'));
  await page.reload();
  await response;
  await expect(page).toHaveTitle(/Restaurant/);
  await expect(page.getByText('Synthetic brand copy')).toHaveCount(0);
 }
});

test('only the server-confirmed manager can open an inert draft snapshot',async({page})=>{
 const user={id:'preview-qa',app_metadata:{role:'kikiz_admin'}};
 await page.addInitScript(user=>localStorage.setItem('kikiz-admin-auth-v1',JSON.stringify({
  user,access_token:'qa-token',refresh_token:'qa-refresh',expires_at:Math.floor(Date.now()/1000)+3600
 })),user);
 let auth=0,drafts=0,authorized=true;
 await page.route('**/auth/v1/user',route=>{
  auth++;
  return route.fulfill({json:authorized?user:{...user,app_metadata:{},user_metadata:{role:'kikiz_admin'}}});
 });
 await page.route('**/rest/v1/website_*?*',route=>{
  const url=new URL(route.request().url());
  expect(route.request().headers().authorization).toBe('Bearer qa-token');
  if(url.searchParams.get('status')==='eq.draft')drafts++;
  const common={locale:'fa',status:'draft',updated_at:'2027-01-01T00:00:00Z'};
  return route.fulfill({json:[url.pathname.endsWith('website_settings')?
   {...common,brand_name:'Synthetic private name',brand_copy:'',seo_title:'',seo_description:''}:
   {...common,owner_key:'erfan',contact_key:'social',label:'Synthetic private URL',channel:'social',destination:'https://example.invalid/draft'}]});
 });
 await page.goto('/admin/settings');
 await page.getByRole('button',{name:'پیش‌نمایش پیش‌نویس'}).click();
 const preview=page.getByRole('region',{name:'پیش‌نمایش خصوصی پیش‌نویس'});
 await expect(preview.getByText('Synthetic private name')).toBeVisible();
 await expect(preview.getByRole('link')).toHaveCount(0);
 await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');
 expect(auth).toBe(2);
 expect(drafts).toBe(2);
 await page.getByRole('button',{name:'بستن پیش‌نمایش'}).click();
 authorized=false;
 await page.getByRole('button',{name:'پیش‌نمایش پیش‌نویس'}).click();
 await expect(preview).toHaveCount(0);
 await expect(page.locator('.admin-login-card')).toBeVisible();
 expect(drafts).toBe(2);
});
