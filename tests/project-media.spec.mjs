import {test,expect} from '@playwright/test';
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0yQAAAAASUVORK5CYII=','base64');
const image=(name)=>({name,mimeType:'image/png',buffer:png});
const response=(route,body,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)});
const project=(id)=>({id,slug:id,name:'QA project '+id,category:'test',status:'draft',intro:'Synthetic QA intro',challenge:'',approach:'',services:[],outcomes:[],hero_media_path:null,gallery:[],quote:null,seo_title:'',seo_description:'',sort_order:10,updated_at:'2026-01-01T00:00:00Z',created_at:'2026-01-01T00:00:00Z',published_at:null});
async function setup(page,{failAt=0,delay=0}={}){
  const rows=[project('qa-media'),project('qa-other')],uploads=[],writes=[];
  await page.route('**/auth/v1/token?grant_type=password',route=>response(route,{access_token:'qa-media-token',refresh_token:'qa-media-refresh',expires_in:3600,user:{id:'qa-admin',email:'qa@example.test',app_metadata:{role:'kikiz_admin'}}}));
  await page.route('**/auth/v1/user',route=>response(route,{id:'qa-admin',email:'qa@example.test',app_metadata:{role:'kikiz_admin'}}));
  await page.route('**/auth/v1/logout?scope=local',route=>route.fulfill({status:204}));
  await page.route('**/rest/v1/projects?*',async route=>{
    const req=route.request(),url=new URL(req.url());
    if(req.method()==='GET')return response(route,rows);
    if(req.method()==='PATCH'){
      const id=url.searchParams.get('id').slice(3);
      const idx=rows.findIndex(r=>r.id===id);
      const payload=req.postDataJSON();
      writes.push(payload);
      rows[idx]={...rows[idx],...payload,updated_at:new Date().toISOString()};
      return response(route,[rows[idx]]);
    }
    return response(route,[]);
  });
  await page.route('**/storage/v1/object/project-media/**',async route=>{
    const req=route.request();
    expect(req.method()).toBe('POST');
    expect(req.headers().authorization).toBe('Bearer qa-media-token');
    const path=new URL(req.url()).pathname;
    uploads.push(path);
    expect(path).toContain('/qa-media/');
    expect(path.endsWith('.png')).toBeTruthy();
    if(delay)await new Promise(r=>setTimeout(r,delay));
    if(failAt===uploads.length)return response(route,{message:'QA upload failure'},400);
    return response(route,{Key:path},200);
  });
  await page.route('**/storage/v1/object/authenticated/project-media/**',route=>{expect(route.request().headers().authorization).toBe('Bearer qa-media-token');return route.fulfill({status:200,contentType:'image/png',body:png})});
  await page.goto('/admin/projects');
  await page.getByLabel('ایمیل کاری').fill('qa@example.test');
  await page.getByLabel('رمز عبور').fill('testing-only');
  await page.getByRole('button',{name:'ورود امن'}).click();
  await expect(page.getByLabel('نام پروژه')).toHaveValue('QA project qa-media');
  return {rows,uploads,writes};
}

test('project media accepts up to three total images, rejects excess and mismatched file types before upload',async({page},testInfo)=>{
  const {rows,uploads,writes}=await setup(page);
  const gallery=page.getByLabel('افزودن به گالری',{exact:true});
  const cover=page.getByLabel('انتخاب تصویر اصلی',{exact:true});
  await gallery.setInputFiles([image('a.png'),image('b.png'),image('c.png'),image('d.png')]);
  await expect(page.getByRole('alert')).toContainText('حداکثر ۳ تصویر');
  expect(uploads).toHaveLength(0);
  await gallery.setInputFiles({name:'invalid.html',mimeType:'text/html',buffer:Buffer.from('<html>QA</html>')});
  await expect(page.getByRole('alert')).toContainText('فقط JPG');
  expect(uploads).toHaveLength(0);
  await gallery.setInputFiles({name:'fake.png',mimeType:'image/png',buffer:Buffer.from('not PNG')});
  await expect(page.getByRole('alert')).toContainText('ساختار فایل');
  expect(uploads).toHaveLength(0);
  await gallery.setInputFiles([image('a.png'),image('b.png')]);
  await expect(page.locator('.admin-media-count')).toContainText('2 از 3');
  expect(uploads).toHaveLength(2);
  // A misleading filename cannot change trusted MIME-derived storage extension.
  await cover.setInputFiles(image('cover.html'));
  await expect(page.locator('.admin-media-count')).toContainText('3 از 3');
  await expect(gallery).toBeDisabled();
  await expect(cover).toBeEnabled();
  expect(uploads).toHaveLength(3);
  await cover.setInputFiles(image('replacement.png'));
  await expect(page.getByRole('status')).toContainText('تصویر در کتابخانه رسانه ذخیره شد');
  await expect(page.locator('.admin-media-count')).toContainText('3 از 3');
  expect(uploads).toHaveLength(4);
  await page.getByRole('button',{name:'حذف تصویر اصلی'}).click();
  await expect(page.locator('.admin-media-count')).toContainText('2 از 3');
  await gallery.setInputFiles(image('third.png'));
  await expect(page.locator('.admin-media-count')).toContainText('3 از 3');
  await expect(cover).toBeDisabled();
  await page.getByRole('button',{name:'ذخیره پیش‌نویس'}).click();
  await expect(page.getByRole('status')).toContainText('پیش‌نویس در دیتابیس ذخیره شد');
  expect(writes.at(-1).gallery).toHaveLength(3);
  expect(rows[0].hero_media_path).toBeNull();
  await page.locator('.admin-media-count').scrollIntoViewIfNeeded();
  await page.screenshot({path:testInfo.outputPath('media-limit.png')});
});

test('batch partial failure retains uploaded images and locks project selection during the request',async({page})=>{
  const {uploads,writes}=await setup(page,{failAt:2,delay:150});
  await page.getByLabel('افزودن به گالری',{exact:true}).setInputFiles([image('first.png'),image('second.png')]);
  await expect(page.getByRole('button',{name:'پروژه جدید',exact:true})).toBeDisabled();
  await expect(page.locator('.admin-project-item').filter({hasText:'qa-other'})).toBeDisabled();
  await expect(page.getByRole('alert')).toContainText('1 تصویر موفق بود');
  expect(uploads).toHaveLength(2);
  await expect(page.locator('.admin-media-count')).toContainText('1 از 3');
  await page.getByRole('button',{name:'ذخیره پیش‌نویس'}).click();
  await expect(page.getByRole('status')).toContainText('پیش‌نویس در دیتابیس ذخیره شد');
  expect(writes.at(-1).gallery).toHaveLength(1);
});

test('media cap is visible and the project editor fits phone-sized viewports',async({page})=>{
  await setup(page);
  for(const width of [320,390,768,1024,1440]){
    await page.setViewportSize({width,height:900});
    const dim=await page.evaluate(()=>({view:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));
    expect(dim.scroll,width+' horizontal overflow').toBeLessThanOrEqual(dim.view);
  }
  await expect(page.locator('.admin-media-warning')).toContainText('تا تأیید عملی دسترسی فایل در محیط مورد استفاده، تصاویر محرمانه اضافه نکنید');
  await expect(page.locator('.admin-media-count')).toContainText('0 از 3');
});

test('published images use anonymous RLS downloads even with an admin session; denial does not fall back',async({page})=>{
  const publicProject={...project('qa-public'),status:'published',hero_media_path:'qa-public/cover.png',gallery:[{path:'qa-public/gallery.png',alt:'QA gallery'}]};
  const draft={...project('qa-draft'),hero_media_path:'qa-draft/cover.png'};
  const reads=[];
  await page.addInitScript(()=>localStorage.setItem('kikiz-admin-auth-v1',JSON.stringify({access_token:'never-leak-admin',refresh_token:'never-leak-refresh',expires_at:Math.floor(Date.now()/1000)+3600,user:{id:'qa-admin',app_metadata:{role:'kikiz_admin'}}})));
  await page.route('**/rest/v1/projects?*',route=>{
    expect(route.request().headers().authorization).not.toContain('never-leak-admin');
    return response(route,[publicProject,draft]);
  });
  await page.route('**/storage/v1/object/**',route=>{
    const req=route.request();
    reads.push(new URL(req.url()).pathname);
    expect(req.headers().authorization).not.toContain('never-leak-admin');
    expect(req.method()).toBe('GET');
    expect(req.url()).toContain('/object/authenticated/project-media/');
    if(req.url().endsWith('gallery.png'))return response(route,{message:'denied'},403);
    return route.fulfill({status:200,contentType:'image/png',body:png});
  });
  await page.goto('/projects/qa-public');
  await expect(page.getByAltText('QA project qa-public')).toHaveAttribute('src',/^blob:/);
  await expect(page.getByText('دریافت تصویر ممکن نیست.',{exact:true})).toBeVisible();
  expect(reads.every(path=>!path.includes('qa-draft'))).toBeTruthy();
  await page.goto('/projects/qa-draft');
  await expect(page.getByRole('heading',{name:'این پرونده پیدا نشد.'})).toBeVisible();
  expect(reads.every(path=>!path.includes('qa-draft'))).toBeTruthy();
});

test('shared media library requires admin and lists folder files with existing metadata',async({page},testInfo)=>{
  const items=[{id:'one-file',name:'existing.png',metadata:{size:1024,mimetype:'image/png'}}];
  let listCalls=0,uploaded=0;
  await page.route('**/auth/v1/token?grant_type=password',route=>response(route,{access_token:'qa-library-token',refresh_token:'qa-library-refresh',expires_in:3600,user:{id:'qa-admin',email:'qa@example.test',app_metadata:{role:'kikiz_admin'}}}));
  await page.route('**/storage/v1/object/list/project-media',route=>{
    expect(route.request().headers().authorization).toBe('Bearer qa-library-token');
    listCalls++;
    const query=route.request().postDataJSON();expect(query.limit).toBe(24);
    return response(route,query.prefix==='library'?items:[{id:null,name:'library',metadata:null}]);
  });
  await page.route('**/storage/v1/object/project-media/library/**',route=>{
    uploaded++;expect(route.request().headers().authorization).toBe('Bearer qa-library-token');
    return response(route,{Key:'project-media/library/new.png'});
  });
  await page.route('**/storage/v1/object/authenticated/project-media/library/**',route=>{
    expect(route.request().headers().authorization).toBe('Bearer qa-library-token');
    return route.fulfill({status:200,contentType:'image/png',body:png});
  });
  await page.goto('/admin/media');
  await expect(page.getByRole('heading',{name:'ورود به مدیریت کیکیز'})).toBeVisible();
  expect(listCalls).toBe(0);
  await page.getByLabel('ایمیل کاری').fill('qa@example.test');
  await page.getByLabel('رمز عبور').fill('testing-only');
  await page.getByRole('button',{name:'ورود امن'}).click();
  await page.getByRole('button',{name:'library پوشه'}).click();
  await expect(page.getByText('existing.png',{exact:true})).toBeVisible();
  await expect(page.getByText('1 KB',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'پیش‌نمایش',exact:true}).click();
  await expect(page.getByAltText('existing.png')).toHaveAttribute('src',/^blob:/);
  await page.getByLabel('آپلود تصویر').setInputFiles(image('upload.png'));
  await expect(page.getByRole('status')).toContainText('تصویر در پوشه library ثبت شد');
  expect(uploaded).toBe(1);
  await page.screenshot({path:testInfo.outputPath('media-library.png')});
});

test('project uses an existing library image without reuploading or duplicate selection',async({page})=>{
  const {writes,uploads}=await setup(page);
  await page.route('**/storage/v1/object/list/project-media',route=>{
    expect(route.request().headers().authorization).toBe('Bearer qa-media-token');
    return response(route,route.request().postDataJSON().prefix==='library'?[{id:'one-file',name:'existing.png',metadata:{size:1024,mimetype:'image/png'}}]:[{id:null,name:'library',metadata:null}]);
  });
  await page.getByRole('button',{name:'انتخاب تصویر اصلی از کتابخانه'}).click();
  await page.getByRole('button',{name:'library پوشه'}).click();
  await page.getByRole('button',{name:'انتخاب تصویر',exact:true}).click();
  await expect(page.locator('.admin-media-count')).toContainText('1 از 3');
  await page.getByRole('button',{name:'افزودن از کتابخانه'}).click();
  await page.getByRole('button',{name:'library پوشه'}).click();
  await expect(page.getByRole('button',{name:'انتخاب‌شده'})).toBeDisabled();
  await page.getByRole('button',{name:'افزودن از کتابخانه'}).click();
  await page.getByRole('button',{name:'ذخیره پیش‌نویس'}).click();
  await expect(page.getByRole('status')).toContainText('پیش‌نویس در دیتابیس ذخیره شد');
  expect(writes.at(-1).hero_media_path).toBe('library/existing.png');
  expect(uploads).toHaveLength(0);
});
