import {test,expect} from '@playwright/test';
const stamp=()=>new Date().toISOString();
const response=(route,body,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)});
const record=(slug,name,status='draft',order=10)=>({id:'qa-'+slug,slug,name,category:'QA fixture',status,intro:status==='published'?'Synthetic case study for tests only.':'',challenge:'',approach:'',services:[],outcomes:[],hero_media_path:null,gallery:[],quote:null,seo_title:'',seo_description:'',sort_order:order,created_at:stamp(),updated_at:stamp(),published_at:status==='published'?stamp():null});
async function mockProjects(page,initial=[],failPublic=false){
  const rows=[...initial]; const publicRequests=[];
  await page.route('**/auth/v1/token?grant_type=password',route=>response(route,{access_token:'qa-project-token',refresh_token:'qa-project-refresh',expires_in:3600,user:{id:'qa-admin',email:'qa@example.test',app_metadata:{role:'kikiz_admin'}}}));
  await page.route('**/auth/v1/user',route=>response(route,{id:'qa-admin',email:'qa@example.test',app_metadata:{role:'kikiz_admin'}}));
  await page.route('**/auth/v1/logout?scope=local',route=>route.fulfill({status:204}));
  await page.route('**/rest/v1/projects**',async route=>{
    const req=route.request(),url=new URL(req.url()),params=url.searchParams;
    // Simulate PostgREST's explicit return projection, including on writes.
    // A full response here would conceal a missing field or an unsafe wildcard.
    const fields=(params.get('select')??'').split(',');
    expect(fields).toContain('id');
    for(const field of fields)expect(field).toMatch(/^[a-z_]+$/);
    expect(fields).not.toContain('created_by');
    expect(fields).not.toContain('updated_by');
    if(req.method()==='DELETE')expect(fields).toEqual(['id']);
    else expect(fields).toContain('updated_at');
    const project=row=>Object.fromEntries(fields.filter(key=>Object.hasOwn(row,key)).map(key=>[key,row[key]]));
    if(req.method()==='GET'){
      if(params.get('status')==='eq.published'){
        expect(req.headers().authorization).toBe('Bearer '+req.headers().apikey);
        expect(fields).not.toContain('created_at');
        expect(fields).not.toContain('published_at');
        if(params.has('slug'))expect(fields).toEqual(expect.arrayContaining(['intro','gallery','quote','challenge','approach','outcomes','services','seo_title','seo_description']));
        publicRequests.push(Object.fromEntries(params.entries()));
        if(failPublic)return response(route,{message:'internal test database failure'},500);
        const slug=params.get('slug')?.slice(3);
        // Return nonpublished fixtures too to verify the client rejects them.
        return response(route,(slug?rows.filter(row=>row.slug===slug):rows).map(project));
      }
      expect(req.headers().authorization).toBe('Bearer qa-project-token');
      return response(route,rows.map(project));
    }
    expect(req.headers().authorization).toBe('Bearer qa-project-token');
    if(req.method()==='POST'){
      const created={...req.postDataJSON(),id:'qa-new',created_at:stamp(),updated_at:stamp()};
      expect(created).toMatchObject({created_by:'qa-admin',updated_by:'qa-admin'});
      rows.push(created);return response(route,[project(created)],201);
    }
    const before=rows.find(row=>params.get('id')==='eq.'+row.id);
    if(req.method()==='PATCH'){
      if(!before||params.get('updated_at')&&params.get('updated_at')!=='eq.'+before.updated_at)return response(route,[]);
      const after={...before,...req.postDataJSON(),updated_at:stamp()};
      expect(after.updated_by).toBe('qa-admin');
      rows.splice(rows.indexOf(before),1,after);return response(route,[project(after)]);
    }
    if(req.method()==='DELETE'){
      if(!before||params.get('updated_at')&&params.get('updated_at')!=='eq.'+before.updated_at)return response(route,[]);
      rows.splice(rows.indexOf(before),1);
      return response(route,[project(before)]);
    }
    return response(route,[]);
  });
  return {rows,publicRequests};
}
const login=async page=>{
  await page.getByLabel('ایمیل کاری').fill('qa@example.test');
  await page.getByLabel('رمز عبور').fill('synthetic-password');
  await page.getByRole('button',{name:'ورود امن'}).click();
};

test('a 14th project follows actual dashboard draft, publish, unpublish and delete routes without static allowlist',async({page},testInfo)=>{
  const drafts=Array.from({length:13},(_,i)=>record('qa-draft-'+(i+1),'QA draft '+(i+1),'draft',i*10));
  const {rows,publicRequests}=await mockProjects(page,drafts);
  await page.goto('/admin/projects');await login(page);
  await expect(page.locator('.admin-project-item')).toHaveCount(13);
  await page.getByRole('button',{name:'پروژه جدید'}).click();
  await page.getByLabel('نام پروژه').fill('QA project fourteen');
  await page.getByLabel('شناسه صفحه (slug)').fill('qa-fourteenth-project');
  await page.getByLabel('معرفی کوتاه').fill('Synthetic fixture for QA.');
  await page.getByRole('button',{name:'ذخیره پیش‌نویس'}).click();
  await expect(page.getByRole('status')).toContainText('پیش‌نویس در دیتابیس ذخیره شد');
  expect(rows).toHaveLength(14);expect(rows[13].status).toBe('draft');
  await page.goto('/projects');
  await expect(page.getByRole('status')).toContainText('هنوز پرونده‌ای');
  await expect(page.locator('.projects-index-row')).toHaveCount(0);
  await page.goto('/projects/qa-fourteenth-project');
  await expect(page.getByRole('heading',{name:'این پرونده پیدا نشد.'})).toBeVisible();
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');
  await page.goto('/admin/projects');
  await page.locator('.admin-project-item').filter({hasText:'QA project fourteen'}).click();
  await page.getByRole('button',{name:'انتشار',exact:true}).click();
  await expect(page.getByRole('status')).toContainText('پروژه منتشر شد');
  expect(rows[13].status).toBe('published');
  await page.goto('/projects');
  await expect(page.locator('.projects-index-row')).toHaveCount(1);
  await expect(page.locator('.projects-index-row')).toContainText('QA project fourteen');
  await expect(page.locator('.projects-index-row')).toHaveAttribute('href','/projects/qa-fourteenth-project');
  await page.locator('.projects-index-row').click();
  await expect(page.locator('.project-detail-title-wrap h1')).toContainText('QA project fourteen');
  await expect(page.locator('.project-detail-story')).toContainText('Synthetic fixture for QA.');
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://kikiz.ir/projects/qa-fourteenth-project');
  await page.screenshot({path:testInfo.outputPath('real-project-detail.png'),fullPage:true});
  await page.goto('/');await expect(page.locator('.v8-project-card')).toHaveCount(1);
  await expect(page.locator('.v8-project-card h3')).toContainText('QA project fourteen');
  await expect(page.locator('.v8-project-drawing svg')).toHaveCount(0);
  await expect(page.locator('.v8-project-real-media')).toContainText('تصویری برای این پرونده ثبت نشده');
  await page.goto('/admin/projects');
  await page.locator('.admin-project-item').filter({hasText:'QA project fourteen'}).click();
  await page.getByRole('button',{name:'لغو انتشار'}).click();
  await expect(page.getByRole('status')).toContainText('پروژه از انتشار خارج شد');
  await page.goto('/projects/qa-fourteenth-project');
  await expect(page.getByRole('heading',{name:'این پرونده پیدا نشد.'})).toBeVisible();
  await page.goto('/admin/projects');
  await page.locator('.admin-project-item').filter({hasText:'QA project fourteen'}).click();
  page.once('dialog',d=>d.accept());
  await page.getByRole('button',{name:'حذف',exact:true}).click();
  await expect(page.getByRole('status')).toContainText('پرونده حذف شد');
  expect(rows).toHaveLength(13);
  await page.goto('/projects');
  await expect(page.locator('.projects-index-row')).toHaveCount(0);
  expect(publicRequests.some(q=>q.order==='sort_order.asc,name.asc,slug.asc')).toBeTruthy();
});
test('public archive and homepage respect CMS order and exclude review, draft and archived placeholders',async({page},testInfo)=>{
  const {publicRequests}=await mockProjects(page,[record('qa-2','QA second','published',20),record('qa-archived','QA archived','archived'),record('qa-1','QA first','published',10),record('huqqa-lounge','Huqqa Lounge','draft')]);
  await page.goto('/projects');
  await expect(page.locator('.projects-index-row')).toHaveCount(2);
  await expect(page.locator('.projects-index-row h3').nth(0)).toContainText('QA first');
  await expect(page.locator('.projects-index-row h3').nth(1)).toContainText('QA second');
  await expect(page.locator('.projects-featured-heading h2')).toContainText('QA first');
  await expect(page.getByText('Huqqa Lounge')).toHaveCount(0);
  await page.screenshot({path:testInfo.outputPath('published-project-archive.png'),fullPage:true});
  expect(publicRequests[0].select).not.toContain('outcomes');
  await page.goto('/');
  await expect(page.locator('.v8-project-card')).toHaveCount(2);
  await expect(page.locator('.v8-project-card h3').first()).toContainText('QA first');
  expect(publicRequests.at(-1).limit).toBe('3');
  await expect(page.locator('.v8-project-drawing svg')).toHaveCount(0);
});
test('public project archive error is distinct from empty and review placeholders are not shown',async({page})=>{
  await mockProjects(page,[],true);
  await page.goto('/projects');
  await expect(page.getByRole('alert')).toContainText('در حال حاضر پروژه‌ها در دسترس نیستند');
  await expect(page.locator('.projects-index-row')).toHaveCount(0);
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');
  await page.goto('/projects/huqqa-lounge');
  await expect(page.getByRole('heading',{name:'در حال حاضر دریافت پرونده ممکن نیست.'})).toBeVisible();
  await expect(page.locator('.project-detail-content')).toHaveCount(0);
});
test('project editor rejects stale update or deletion instead of reporting a false success',async({page})=>{
  const original=record('qa-stale','QA stale');
  const {rows}=await mockProjects(page,[original]);
  await page.goto('/admin/projects');await login(page);
  await expect(page.getByLabel('نام پروژه')).toHaveValue('QA stale');
  rows[0]={...original,name:'QA newer',updated_at:'2027-01-01T00:00:00Z'};
  await page.getByLabel('نام پروژه').fill('QA stale edit');
  await page.getByRole('button',{name:'ذخیره پیش‌نویس'}).click();
  await expect(page.getByRole('alert')).toContainText('پرونده ذخیره نشد');
  expect(rows[0].name).toBe('QA newer');
  page.once('dialog',d=>d.accept());
  await page.getByRole('button',{name:'حذف',exact:true}).click();
  await expect(page.getByRole('alert')).toContainText('پرونده حذف نشد');
  expect(rows).toHaveLength(1);
});
test('published project pages and homepage stay usable at compact and wide widths',async({page})=>{
  await mockProjects(page,[record('qa-persian','پرونده آزمایشی با عنوان طولانی برای تست واکنش‌گرایی','published')]);
  for(const path of ['/','/projects','/projects/qa-persian']){
    await page.goto(path);
    await expect(page.locator(path==='/'?'.v8-project-card':path==='/projects'?'.projects-index-row':'.project-detail-content').first()).toBeVisible();
    for(const width of [320,390,768,1024,1440]){
      await page.setViewportSize({width,height:900});
      const size=await page.evaluate(()=>({view:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));
      expect(size.scroll,path+' overflow at '+width).toBeLessThanOrEqual(size.view);
    }
  }
});

test('below-fold project media defers network download until near the viewport and stays anonymous',async({page})=>{
 const p={...record('qa-deferred','QA deferred','published',1),hero_media_path:'qa-deferred/cover.png'};
 await mockProjects(page,[p]);let reads=0;
 await page.route('**/storage/v1/object/authenticated/project-media/qa-deferred/cover.png',r=>{reads++;expect(r.request().headers().authorization).not.toContain('qa-project-token');return r.fulfill({status:200,contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0yQAAAAASUVORK5CYII=','base64')})});
 await page.goto('/');await expect(page.locator('.v8-project-card h3')).toContainText('QA deferred');await expect(page.locator('.v8-project-card .project-media-state')).toBeAttached();expect(reads).toBe(0);
 await page.locator('.v8-project-card').scrollIntoViewIfNeeded();await expect(page.getByAltText('QA deferred')).toHaveAttribute('src',/^blob:/);expect(reads).toBe(1);
});

test('translated projects, editorial alternates and team use only public columns with a manager session present',async({page})=>{
  const id='00000000-0000-4000-8000-000000000018';
  const parent={...record('qa-projection','QA original','published'),id};
  await mockProjects(page,[parent]);
  await page.addInitScript(()=>localStorage.setItem('kikiz-admin-auth-v1',JSON.stringify({
    access_token:'qa-project-token',refresh_token:'qa-project-refresh',expires_at:9876543210,
    user:{id:'qa-admin',app_metadata:{role:'kikiz_admin'}}
  })));
  const story={id,translation_group:id,locale:'fa',kind:'article',pillar:null,slug:'qa-story',
    title:'QA story',summary:'QA summary',body:'QA content',status:'published',published_at:stamp(),
    event_starts_at:null,seo_title:'QA title',seo_description:'QA description',cover_media_path:null,cover_alt:''};
  const fixtures={
    project_translations:[{project_id:id,locale:'en',name:'QA translated',category:'QA',intro:'QA intro',
      challenge:'QA challenge',approach:'QA approach',services:[],outcomes:[],media_copy:[],
      quote_text:'',quote_attribution:'',quote_role:'',seo_title:'QA title',seo_description:'QA description',
      source_updated_at:parent.updated_at,status:'published'}],
    editorial_entries:[story,{...story,locale:'en',slug:'qa-english'}],
    team_members:[{id,slug:'qa-profile',locale:'fa',name:'QA profile',role_title:'QA role',bio:'QA bio',
      portrait_path:null,portrait_alt:'',sort_order:10,status:'published'}]
  };
  for(const [table,records] of Object.entries(fixtures)){
    await page.route('**/rest/v1/'+table+'?*',route=>{
      const request=route.request(),params=new URL(request.url()).searchParams;
      expect(request.method()).toBe('GET');
      expect(request.headers().authorization).toBe('Bearer '+request.headers().apikey);
      expect(params.get('status')).toBe('eq.published');
      const fields=(params.get('select')??'').split(',');
      for(const field of fields)expect(Object.hasOwn(records[0],field),table+'.'+field).toBe(true);
      const rows=records.filter(row=>!params.has('slug')||params.get('slug')==='eq.'+row.slug);
      return response(route,rows.map(row=>Object.fromEntries(fields.map(key=>[key,row[key]]))));
    });
  }
  await page.goto('/en/projects/qa-projection');
  await expect(page.locator('.project-detail-title-wrap h1')).toContainText('QA translated');
  await expect(page.locator('.project-detail-content')).toContainText('QA challenge');
  await page.goto('/articles/fa/qa-story');
  await expect(page.locator('link[hreflang=en]')).toHaveAttribute('href','https://kikiz.ir/articles/en/qa-english');
  await page.goto('/team');
  await expect(page.getByRole('heading',{name:'QA profile'})).toBeVisible();
});
