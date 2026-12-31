import {test,expect} from '@playwright/test';
const preference='kikiz-theme-v1';
const modes={fa:['روشن','تاریک','سیستم'],en:['Light','Dark','System'],ar:['فاتح','داكن','النظام'],zh:['浅色','深色','系统']};
const mock=async page=>page.route('**/rest/v1/**',r=>r.fulfill({status:200,contentType:'application/json',body:'[]'}));
const current=async(page,mode)=>{await expect(page.locator('html')).toHaveAttribute('data-theme',mode);await expect(page.locator('meta[name=theme-color]')).toHaveAttribute('content',mode==='dark'?'#111b2b':'#f5f3ed');expect(await page.locator('html').evaluate(el=>getComputedStyle(el).colorScheme)).toBe(mode)};
function themeButton(page,locale,mode){return page.locator('.theme-switch').getByRole('button',{name:modes[locale][['light','dark','system'].indexOf(mode)],exact:true})}
async function contrast(page,selector){return page.locator(selector).first().evaluate(el=>{
 const parse=v=>{const a=v.match(/[\d.]+/g)?.map(Number);return a&&a.length>=3?[a[0],a[1],a[2],a[3]??1]:[0,0,0,0]};
 const over=(top,bottom)=>[0,1,2].map(i=>top[i]*top[3]+bottom[i]*(1-top[3])).concat(1);
 const layers=[];let node=el;while(node){const bg=parse(getComputedStyle(node).backgroundColor);if(bg[3])layers.push(bg);if(bg[3]===1)break;node=node.parentElement}
 let bg=[255,255,255,1];for(const layer of layers.reverse())bg=over(layer,bg);
 const fg=over(parse(getComputedStyle(el).color),bg),lum=rgb=>rgb.slice(0,3).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0),l=[lum(fg),lum(bg)].sort((a,b)=>a-b);return {ratio:(l[1]+.05)/(l[0]+.05),fg,bg};
 })}

test('home process blends paper into navy and back, with readable ink and a static reduced-motion drawing', async ({page}, testInfo) => {
  await mock(page);
  await page.emulateMedia({colorScheme:'light', reducedMotion:'reduce'});
  await page.goto('/');
  const chapter = page.locator('#projects + .process-section');
  await expect(page.locator('.process-section + #thinks')).toBeVisible();
  await expect(chapter.locator('.process-track-draw')).toHaveCSS('stroke-dasharray', 'none');
  await page.evaluate(() => document.fonts.ready);

  for (const mode of ['light', 'dark']) {
    await page.emulateMedia({colorScheme:mode});
    await current(page, mode);
    for (const selector of ['.process-opening h2', '.process-opening em', '.process-opening p',
      '.process-working-note em', '.process-step h3', '.process-step p', '.step-margin-note']) {
      const sample = await contrast(page, selector);
      expect(sample.ratio, mode + ' ' + selector).toBeGreaterThanOrEqual(4.5);
    }

    // Sample both painted margins. Checking just the computed fill would miss a hard cut.
    const png = await chapter.screenshot({scale:'css', path:testInfo.outputPath('process-' + mode + '.png')});
    const edges = await chapter.evaluate(async (section, data) => {
      const bytes = Uint8Array.from(atob(data), c => c.charCodeAt(0));
      const bitmap = await createImageBitmap(new Blob([bytes], {type:'image/png'}));
      const canvas = document.createElement('canvas');
      canvas.width = 1;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(bitmap, -Math.floor(bitmap.width / 2), 0);
      bitmap.close();
      const depth = Math.floor(parseFloat(getComputedStyle(section).paddingTop));
      const pixels = ctx.getImageData(0, 0, 1, canvas.height).data;
      return [0, canvas.height - 1].map(start => {
        const channel = Array.from({length:depth}, (_, i) => pixels[4 * (start ? start - i : i)]);
        const jumps = channel.slice(1).map((value, i) => Math.abs(value - channel[i]));
        return {outer:channel[0], inner:channel.at(-1), maxJump:Math.max(...jumps), peak:Math.max(...channel)};
      });
    }, png.toString('base64'));
    for (const edge of edges) {
      expect(edge.inner).toBeLessThan(30);
      expect(edge.maxJump).toBeLessThan(12);
      if (mode === 'light') expect(edge.outer).toBeGreaterThan(230);
      else expect(edge.peak).toBeLessThan(45);
    }
  }
});

test('home process stroke follows the visible drawing in both scroll directions', async ({page}) => {
  await mock(page);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/');
  const track = page.locator('.process-track');
  await expect(track).toBeAttached();
  await page.evaluate(() => document.fonts.ready);
  const position = fraction => track.evaluate((el, f) => {
    window.scrollBy({top:el.getBoundingClientRect().top - innerHeight * f, behavior:'instant'});
  }, fraction);
  const drawn = () => track.locator('.process-track-draw').evaluate(el => parseFloat(getComputedStyle(el).strokeDasharray));
  await position(0.7);
  await expect.poll(drawn).toBeGreaterThan(0.25);
  await expect.poll(drawn).toBeLessThan(0.65);
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(track.locator('.process-track-draw')).toHaveCSS('stroke-dasharray', 'none');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await position(0.2);
  await expect.poll(drawn).toBeGreaterThan(0.98);
  await position(1.05);
  await expect.poll(drawn).toBeLessThan(0.02);
});

test('theme selection is accessible, follows live OS in System and persists across locales and navigation',async({page},testInfo)=>{
 await mock(page);await page.emulateMedia({colorScheme:'dark'});await page.goto('/');await current(page,'dark');await expect(themeButton(page,'fa','system')).toHaveAttribute('aria-pressed','true');
 await themeButton(page,'fa','light').click();await current(page,'light');await expect(themeButton(page,'fa','light')).toHaveAttribute('aria-pressed','true');
 await page.emulateMedia({colorScheme:'light'});await page.emulateMedia({colorScheme:'dark'});await current(page,'light');
 await page.goto('/en/about');await current(page,'light');await expect(themeButton(page,'en','light')).toHaveAttribute('aria-pressed','true');
 await themeButton(page,'en','dark').focus();await page.keyboard.press('Enter');await current(page,'dark');await expect(themeButton(page,'en','dark')).toHaveAttribute('aria-pressed','true');
 await page.goto('/ar/projects');await current(page,'dark');await expect(themeButton(page,'ar','dark')).toHaveAttribute('aria-pressed','true');await expect(page.locator('html')).toHaveAttribute('dir','rtl');
 await page.goto('/news/zh');await current(page,'dark');await expect(themeButton(page,'zh','dark')).toHaveAttribute('aria-pressed','true');await expect(page.locator('html')).toHaveAttribute('dir','ltr');
 await themeButton(page,'zh','system').click();await current(page,'dark');await page.emulateMedia({colorScheme:'light'});await current(page,'light');await expect(themeButton(page,'zh','system')).toHaveAttribute('aria-pressed','true');
 expect(await page.evaluate(k=>localStorage.getItem(k),preference)).toBe('system');await page.reload();await current(page,'light');await page.emulateMedia({colorScheme:'dark'});await current(page,'dark');
 await page.screenshot({path:testInfo.outputPath('editorial-dark.png')});
});
test('prepaint theme bootstrap validates local preference without waiting for React; admin also respects preference without requiring a session',async({page})=>{
 await page.emulateMedia({colorScheme:'light'});await page.addInitScript(k=>{localStorage.setItem(k,'dark')},preference);
 await page.route('**/assets/*.js',r=>r.abort());await page.goto('/');await current(page,'dark');await expect(page.locator('.theme-switch')).toHaveCount(0);
 await page.goto('/admin/projects');await current(page,'dark');expect(await page.evaluate(k=>localStorage.getItem(k),preference)).toBe('dark');
 await page.unroute('**/assets/*.js');await page.goto('/en');await current(page,'dark');await expect(themeButton(page,'en','dark')).toHaveAttribute('aria-pressed','true');
});
test('all public route families retain authored dark surfaces, contrast and mobile width',async({page},testInfo)=>{
 await mock(page);await page.addInitScript(k=>localStorage.setItem(k,'dark'),preference);await page.emulateMedia({colorScheme:'light',reducedMotion:'reduce'});
 const routes=[['/','.hero-bottom-copy p'],['/en/about','.about-hero-description'],['/ar/services','.services-hero-description'],['/zh/projects','.projects-page-description'],['/en/projects/huqqa-lounge','.project-detail-empty-copy p'],['/thinks/ar','.thinks-hero-composition p'],['/articles/en','.thinks-hero-composition p'],['/news/zh','.thinks-hero-composition p'],['/events','.thinks-hero-composition p'],['/team/en','.people-hero p'],['/talent/ar','.people-hero p'],['/collaborate/zh','.people-hero p'],['/apply/en','.people-hero p']];
 for(const [route,selector] of routes){await page.goto(route);await expect(page.locator('.theme-switch')).toHaveCount(1);await current(page,'dark');await expect(page.locator(selector).first()).toBeVisible();await page.evaluate(()=>document.fonts.ready);const sample=await contrast(page,selector);expect(sample.ratio,route+' body colour '+JSON.stringify(sample)).toBeGreaterThanOrEqual(4.5);
  for(const width of [320,390,768,1440]){await page.setViewportSize({width,height:900});await expect.poll(async()=>{return page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)}, {message:route+' '+width}).toBeLessThanOrEqual(0)}
  if(['/','/en/about','/ar/services','/zh/projects','/thinks/ar','/apply/en'].includes(route)){await page.setViewportSize({width:testInfo.project.name.includes('mobile')?390:1440,height:900});await page.screenshot({path:testInfo.outputPath((route.replaceAll('/','-')||'home')+'-dark.png')})}
 }
 await page.goto('/');const note=await contrast(page,'.art-note-two');expect(note.ratio).toBeGreaterThanOrEqual(4.5);await themeButton(page,'fa','light').click();await current(page,'light');const body=await contrast(page,'.hero-bottom-copy p');expect(body.ratio).toBeGreaterThanOrEqual(4.5);await page.screenshot({path:testInfo.outputPath('home-light.png')});
});

test('private workspace, login and recovery use the same local theme without changing authentication',async({page},testInfo)=>{
 await mock(page);await page.emulateMedia({colorScheme:'dark'});await page.goto('/admin/projects');await expect(page.getByRole('heading',{name:'ورود به مدیریت کیکیز'})).toBeVisible();await current(page,'dark');
 await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');const label=await contrast(page,'.admin-login-card form label');expect(label.ratio).toBeGreaterThanOrEqual(4.5);await expect(page.locator('.admin-login-card input[type=password]')).toBeVisible();
 await themeButton(page,'fa','light').click();await current(page,'light');await page.goto('/admin/recover');await current(page,'light');await expect(page.getByRole('heading',{name:'بازیابی رمز مدیریت'})).toBeVisible();await themeButton(page,'fa','dark').click();await current(page,'dark');await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');await page.screenshot({path:testInfo.outputPath('admin-recovery-dark.png')});
 const user={id:'qa-admin',app_metadata:{role:'kikiz_admin'}};
 await page.addInitScript(u=>localStorage.setItem('kikiz-admin-auth-v1',JSON.stringify({access_token:'qa-theme-token',refresh_token:'qa-theme-refresh',expires_at:Math.floor(Date.now()/1000)+3600,user:u})),user);
 await page.route('**/auth/v1/user',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(user)}));await page.goto('/admin/projects');await expect(page.getByRole('heading',{name:'پروژه‌ها',exact:true})).toBeVisible();await current(page,'dark');await expect(page.locator('.theme-switch')).toHaveCount(1);const heading=await contrast(page,'.admin-heading h1');expect(heading.ratio).toBeGreaterThanOrEqual(4.5);await expect(page.locator('.admin-sidebar')).toBeVisible();
 for(const width of [320,390,768,1440]){await page.setViewportSize({width,height:900});await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(0)}
 await page.setViewportSize({width:testInfo.project.name.includes('mobile')?390:1440,height:900});await page.screenshot({path:testInfo.outputPath('admin-dark.png')});await themeButton(page,'fa','system').click();await current(page,'dark');await page.emulateMedia({colorScheme:'light'});await current(page,'light');expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('kikiz-admin-auth-v1')).access_token)).toBe('qa-theme-token');
});
