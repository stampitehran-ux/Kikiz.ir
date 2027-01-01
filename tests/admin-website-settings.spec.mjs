import { test, expect } from '@playwright/test';

const manager = {id:'qa-settings-manager', email:'qa@example.invalid', app_metadata:{role:'kikiz_admin'}};
async function session(page) {
  await page.addInitScript(user=>localStorage.setItem('kikiz-admin-auth-v1', JSON.stringify({
    user,access_token:'qa-manager-token',refresh_token:'qa-refresh',expires_at:Math.floor(Date.now()/1000)+3600
  })),manager);
}
test('settings drafts, explicit publication, withdrawal and stale edits', async ({page})=>{
  await session(page);
  await page.route('**/auth/v1/user',route=>route.fulfill({json:manager}));
  const rows={website_settings:[],website_contacts:[]};
  let rejectPatch=false;
  let serial=0;
  const mutations=[];
  await page.route('**/rest/v1/website_*?*', async route=>{
    const req=route.request(), url=new URL(req.url()), table=url.pathname.split('/').at(-1);
    expect(req.headers().authorization).toBe('Bearer qa-manager-token');
    const all=rows[table];
    const matches=all.filter(row=>['locale','status','owner_key','contact_key','updated_at'].every(key=>
      !url.searchParams.has(key)||url.searchParams.get(key)==='eq.'+row[key]));
    if(req.method()==='GET')return route.fulfill({json:matches});
    const payload=req.method()==='DELETE'?null:req.postDataJSON();
    mutations.push({table,method:req.method(),payload,query:url.searchParams});
    if(req.method()==='POST'){
      const row={...payload,updated_at:new Date(Date.UTC(2027,0,1,0,0,serial++)).toISOString()};
      all.push(row);
      return route.fulfill({json:[row]});
    }
    if(rejectPatch&&req.method()==='PATCH')return route.fulfill({json:[]});
    if(req.method()==='DELETE') rows[table]=all.filter(row=>!matches.includes(row));
    return route.fulfill({json:matches.map(row=>({...row,...payload}))});
  });
  let conflict=true;
  await page.route('**/rest/v1/rpc/publish_website_version',async route=>{
    const req=route.request(),body=req.postDataJSON();
    expect(req.method()).toBe('POST');
    expect(req.headers().authorization).toBe('Bearer qa-manager-token');
    const draft=rows.website_settings[0];
    expect(body).toEqual({p_locale:'fa',p_owner_key:null,p_contact_key:null,
      p_draft_revision:draft.updated_at,p_published_revision:rows.website_settings[1]?.updated_at??null});
    if(conflict)return route.fulfill({status:409,json:{code:'PT409'}});
    draft.updated_at=new Date(Date.UTC(2027,0,1,0,0,serial++)).toISOString();
    const publication={...draft,status:'published',updated_at:new Date(Date.UTC(2027,0,1,0,0,serial++)).toISOString()};
    rows.website_settings[1]=publication;
    return route.fulfill({json:{publication,draft_revision:draft.updated_at}});
  });
  page.on('dialog',dialog=>dialog.accept());
  await page.goto('/admin/settings');
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');
  await page.getByLabel('نام برند').fill('Synthetic Settings');
  await page.getByRole('button',{name:'ذخیره پیش‌نویس'}).click();
  await expect(page.getByRole('status')).toHaveText('پیش‌نویس ذخیره شد.');
  expect(rows.website_settings.map(r=>r.status)).toEqual(['draft']);
  await page.getByRole('button',{name:'انتشار نسخهٔ ذخیره‌شده'}).click();
  await expect(page.getByRole('alert')).toContainText('نسخه در سرور تغییر کرده است');
  expect(rows.website_settings).toHaveLength(1);
  conflict=false;
  for(let i=0;i<2;i++){
    await page.getByRole('button',{name:'انتشار نسخهٔ ذخیره‌شده'}).click();
    await expect(page.getByRole('status')).toHaveText('نسخهٔ ذخیره‌شده منتشر شد.');
  }
  await page.getByRole('button',{name:'لغو انتشار'}).click();
  await expect(page.getByRole('status')).toHaveText('انتشار لغو شد.');
  expect(mutations.at(-1).query.get('status')).toBe('eq.published');
  expect(mutations.at(-1).query.get('updated_at')).toMatch(/^eq\./);
  rejectPatch=true;
  await page.getByLabel('نام برند').fill('Unsaved edit');
  await page.getByRole('button',{name:'ذخیره پیش‌نویس'}).click();
  await expect(page.getByRole('alert')).toContainText('نسخه در سرور تغییر کرده است');
  await expect(page.getByLabel('نام برند')).toHaveValue('Unsaved edit');
  expect(mutations.at(-1).query.get('status')).toBe('eq.draft');
  expect(mutations.at(-1).query.get('updated_at')).toBe('eq.'+rows.website_settings[0].updated_at);
  expect(mutations.at(-1).payload).not.toHaveProperty('status');
  await page.getByLabel('زبان تنظیمات').selectOption('ar');
  for(const owner of ['ardalan','erfan']){
    await page.getByRole('button',{name:'افزودن راه تماس'}).click();
    await page.getByLabel('مالک تماس').selectOption(owner);
    await page.getByLabel('شناسهٔ تماس').fill('email');
    await page.getByLabel('عنوان تماس').fill('Synthetic contact');
    await page.getByLabel('نشانی تماس').fill('qa@example.invalid');
    await page.getByRole('button',{name:'ذخیره پیش‌نویس'}).click();
    await expect(page.getByRole('status')).toHaveText('پیش‌نویس ذخیره شد.');
  }
  expect(rows.website_contacts.map(row=>[row.locale,row.owner_key,row.status])).toEqual([['ar','ardalan','draft'],['ar','erfan','draft']]);
  await expect(page.getByLabel('عنوان تماس')).toHaveAttribute('dir','rtl');
  const dimensions=await page.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.clientWidth]);
  expect(dimensions[0]).toBeLessThanOrEqual(dimensions[1]);
});

test('ordinary user is denied before private settings are requested',async({page})=>{
  let reads=0;
  await session(page);
  await page.route('**/auth/v1/user',route=>route.fulfill({json:{...manager,app_metadata:{},user_metadata:{role:'kikiz_admin'}}}));
  await page.route('**/rest/v1/website_*?*',route=>{reads++;return route.fulfill({json:[]})});
  await page.goto('/admin/settings');
  await expect(page.locator('.admin-login-card')).toBeVisible();
  await expect(page.getByLabel('نام برند')).toHaveCount(0);
  expect(reads).toBe(0);
});
