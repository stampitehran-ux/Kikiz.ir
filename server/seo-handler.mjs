import {locales,kinds,paths,validSlug,publicProject,publicProjectTranslation,publicEditorial,publicTeam,indexPath,detailPath} from './public-seo-data.mjs';
export const origin='https://kikiz.ir';
const brand={'@context':'https://schema.org','@type':'Organization','@id':origin+'/#organization',name:'KIKIZ',url:origin+'/'};
const website={'@context':'https://schema.org','@type':'WebSite',name:'KIKIZ',url:origin+'/',inLanguage:'fa',publisher:{'@id':origin+'/#organization'}};
const staticPages={
 '/':{title:'KIKIZ | مشاوره، طراحی و راه‌اندازی رستوران و کافه',description:'کیکیـز، همراه کسب‌وکارهای غذایی در طراحی کانسپت، هویت برند، منو، تجربه مهمان، عملیات و رشد. WE CARE ABOUT YOUR BUSINESS.',heading:'KIKIZ — Food Brand Architects',schema:{'@context':'https://schema.org','@graph':[brand,website]}},
 '/about':{title:'درباره کیکیز | KIKIZ — Food Brand Architects',description:'با نگاه، رویکرد و روش کار KIKIZ آشنا شوید؛ همراه کسب‌وکارهای غذایی از ایده و هویت تا تجربه، عملیات و رشد.',heading:'درباره کیکیز'},
 '/services':{title:'خدمات کیکیز | مشاوره و راه‌اندازی رستوران و کافه',description:'حوزه‌های همکاری KIKIZ در طراحی، ساخت و رشد کسب‌وکارهای غذایی: استراتژی و کانسپت، برند، منو، بازاریابی، عملیات، منابع انسانی و کنترل عملکرد.',heading:'خدمات کیکیز'}
};
const coreLocales={
 about:{
 fa:{...staticPages['/about']},
 en:{title:'About KIKIZ | Food Brand Architects',description:'Get to know the KIKIZ approach: working alongside food businesses from concept and identity to guest experience, operations and growth.',heading:'About KIKIZ'},
 ar:{title:'عن كيكيز | هندسة العلامات الغذائية',description:'تعرّف على رؤية كيكيز وطريقة عملها إلى جانب المشاريع الغذائية من الفكرة والهوية إلى التجربة والتشغيل والنمو.',heading:'عن كيكيز'},
 zh:{title:'关于 KIKIZ | 餐饮品牌顾问',description:'了解 KIKIZ 的理念与工作方式：从概念和品牌识别，到顾客体验、运营和增长，与餐饮企业并肩工作。',heading:'关于 KIKIZ'}
 },
 services:{
 fa:{...staticPages['/services']},
 en:{title:'KIKIZ services | Restaurant & café consulting',description:'KIKIZ food-business services: concept and strategy, brand, menu, marketing, operations, people and performance control.',heading:'KIKIZ services'},
 ar:{title:'خدمات كيكيز | استشارات المطاعم والمقاهي',description:'خدمات كيكيز للمشاريع الغذائية: المفهوم والاستراتيجية والعلامة والقائمة والتسويق والتشغيل والأفراد وضبط الأداء.',heading:'خدمات كيكيز'},
 zh:{title:'KIKIZ 服务 | 餐厅与咖啡馆咨询',description:'KIKIZ 餐饮业务服务：概念和战略、品牌、菜单、营销、运营、人员与绩效管理。',heading:'KIKIZ 服务'}
 }};
const corePath=(kind,locale)=>(locale==='fa'?'':'/'+locale)+'/'+kind;
const homeLocales={
 fa:{...staticPages['/'],path:'/',locale:'fa'},
 en:{title:'KIKIZ | Restaurant & café consulting, design and launch',description:'KIKIZ works alongside food businesses on concept design, brand identity, menus, guest experience, operations and growth. WE CARE ABOUT YOUR BUSINESS.',heading:'KIKIZ — Food Brand Architects',path:'/en',locale:'en'},
 ar:{title:'KIKIZ | استشارات وتصميم وافتتاح المطاعم والمقاهي',description:'كيكيز تعمل إلى جانب المشاريع الغذائية في تصميم المفهوم والهوية والقائمة وتجربة الضيوف والتشغيل والنمو.',heading:'KIKIZ — كيكيز',path:'/ar',locale:'ar'},
 zh:{title:'KIKIZ | 餐厅与咖啡馆咨询、设计及开业',description:'KIKIZ 与餐饮企业并肩开展概念设计、品牌识别、菜单、顾客体验、运营和增长工作。',heading:'KIKIZ',path:'/zh',locale:'zh'}
};
const homeNav={
 fa:['درباره ما','خدمات','پروژه‌ها','KIKIZ THINKS','مقالات','اخبار','رویدادها','تیم','شبکه استعداد'],
 en:['About','Services','Projects','KIKIZ THINKS','Articles','News','Events','Team','Talent Network'],
 ar:['من نحن','الخدمات','المشاريع','KIKIZ THINKS','المقالات','الأخبار','الفعاليات','الفريق','شبكة المواهب'],
 zh:['关于我们','服务','项目','KIKIZ THINKS','文章','新闻','活动','团队','人才网络']
};
const talent={
 fa:['شبکه استعداد کیکیز','برای ارتباط حرفه‌ای با نیروهای حوزه رستوران و مهمان‌نوازی؛ نه یک سایت عمومی آگهی استخدام.'],
 en:['KIKIZ Talent Network','A professional connection for restaurant and hospitality talent, not a public job board.'],
 ar:['شبكة مواهب كيكيز','للتواصل المهني مع مواهب المطاعم والضيافة، وليس منصة عامة لإعلانات الوظائف.'],
 zh:['KIKIZ 人才网络','连接餐饮与酒店服务行业的专业人才，而非公开招聘广告平台。']
};
const labels={
 thinks:{fa:'KIKIZ THINKS',en:'KIKIZ THINKS',ar:'KIKIZ THINKS',zh:'KIKIZ THINKS'},
 article:{fa:'مقالات',en:'Articles',ar:'المقالات',zh:'文章'},
 news:{fa:'اخبار',en:'News',ar:'الأخبار',zh:'新闻'},
 event:{fa:'رویدادها',en:'Events',ar:'الفعاليات',zh:'活动'},
 team:{fa:'تیم کیکیز',en:'KIKIZ Team',ar:'فريق كيكيز',zh:'KIKIZ 团队'}
};
const indexMeta={
 thinks:{fa:'یادداشت‌ها و دیدگاه‌های کیکیز در حوزه کسب‌وکارهای غذایی.',en:'KIKIZ perspectives and field notes on food businesses.',ar:'أفكار وملاحظات كيكيز حول الأعمال الغذائية.',zh:'KIKIZ 关于餐饮业务的观点与观察。'},
 article:{fa:'مقالات منتشرشده کیکیز درباره کسب‌وکارهای غذایی.',en:'Published KIKIZ articles about food businesses.',ar:'مقالات كيكيز المنشورة حول الأعمال الغذائية.',zh:'KIKIZ 已发布的餐饮行业文章。'},
 news:{fa:'اخبار منتشرشده کیکیز.',en:'Published news from KIKIZ.',ar:'أخبار كيكيز المنشورة.',zh:'KIKIZ 已发布的新闻。'},
 event:{fa:'رویدادهای منتشرشده کیکیز.',en:'Published KIKIZ events.',ar:'فعاليات كيكيز المنشورة.',zh:'KIKIZ 已发布的活动。'},
 team:{fa:'معرفی آدم‌ها و تخصص‌هایی که پشت کار کیکیز هستند.',en:'Meet the people and expertise behind KIKIZ.',ar:'تعرّف على الأشخاص والخبرات وراء كيكيز.',zh:'认识 KIKIZ 背后的团队与专业能力。'}
};
const publicNav=[['/','KIKIZ'],['/about','درباره ما'],['/services','خدمات'],['/projects','پروژه‌ها'],['/thinks','KIKIZ THINKS'],['/articles','مقالات'],['/news','اخبار'],['/events','رویدادها'],['/team','تیم'],['/talent','Talent Network']];
const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const xml=esc;
const clean=v=>typeof v==='string'?v.trim():'';
function pathFor(base,locale){return base+(locale==='fa'?'':'/'+locale)}
function languageLinks(base){return locales.map(locale=>({locale,path:pathFor(base,locale)}))}
function attrs(o){return 'lang="'+o.locale+'" dir="'+(['fa','ar'].includes(o.locale)?'rtl':'ltr')+'"'}
function page(o){return {status:200,locale:'fa',indexable:true,heading:o.title,...o}}
function errorPage(status){return page({status,indexable:false,title:status===404?'صفحه پیدا نشد | KIKIZ':'صفحه در دسترس نیست | KIKIZ',description:status===404?'این صفحه در سایت کیکیز موجود نیست.':'دریافت اطلاعات در حال حاضر ممکن نیست.',heading:status===404?'این صفحه پیدا نشد.':'دریافت اطلاعات ممکن نیست.'})}
const paragraph=v=>clean(v).split(/\n\s*\n/).filter(Boolean).map(x=>'<p>'+esc(x)+'</p>').join('');
const link=(path,label)=>'<a href="'+esc(path)+'">'+esc(label)+'</a>';
function articleSchema(r,path){return {'@context':'https://schema.org','@type':r.kind==='news'?'NewsArticle':'Article',headline:r.title,description:r.summary,inLanguage:r.locale,datePublished:r.published_at,mainEntityOfPage:origin+path,publisher:{'@type':'Organization',name:'KIKIZ',url:origin+'/'}}}
function alternatesForRecord(r,rows){
 const unique=new Map([[r.locale,detailPath(r)]]);
 for(const x of rows)if(publicEditorial(x)&&x.kind===r.kind&&x.translation_group===r.translation_group&&!unique.has(x.locale))unique.set(x.locale,detailPath(x));
 return [...unique].map(([locale,path])=>({locale,path}));
}
function alternateMarkup(o){
 if(!o.indexable||!o.alternates||o.alternates.length<2||!o.alternates.some(x=>x.locale===o.locale&&x.path===o.path))return '';
 let result=o.alternates.map(a=>'<link rel="alternate" hreflang="'+esc(a.locale)+'" href="'+origin+esc(a.path)+'">').join('');
 const fa=o.alternates.find(x=>x.locale==='fa');if(fa)result+='<link rel="alternate" hreflang="x-default" href="'+origin+esc(fa.path)+'">';return result;
}
export async function resolvePage(path,source,query=''){
 if(path==='/'||/^\/(fa|en|ar|zh)$/.test(path)){
  const locale=path==='/'?'fa':path.slice(1),m=homeLocales[locale],nav=['/about','/services','/projects','/thinks','/articles','/news','/events','/team','/talent'];
  let settings;
  try{settings=await source?.websiteMeta?.(locale)}catch{/* Keep approved metadata when settings are unavailable. */}
  const title=clean(settings?.seo_title),description=clean(settings?.seo_description);
  const published=settings?.locale===locale&&settings.status==='published';
  return page({...m,title:published&&title&&[...title].length<=160?title:m.title,
   description:published&&description&&[...description].length<=320?description:m.description,
   alternates:locales.map(l=>({locale:l,path:homeLocales[l].path})),schema:locale==='fa'?m.schema:{'@context':'https://schema.org','@graph':[brand,{...website,inLanguage:locales}]},body:nav.map((base,i)=>'<p>'+link(i<3?corePath(base.slice(1),locale):pathFor(base,locale),homeNav[locale][i])+'</p>').join('')+locales.map(l=>'<p>'+link(homeLocales[l].path,l.toUpperCase())+'</p>').join('')});
 }
 const core=path.match(/^\/(?:(fa|en|ar|zh)\/)?(about|services)$/);
 if(core){const locale=core[1]??'fa',kind=core[2],m=coreLocales[kind][locale],nav=['/about','/services','/projects','/thinks','/articles','/news','/events','/team','/talent'];
 return page({...m,locale,path:corePath(kind,locale),alternates:locales.map(l=>({locale:l,path:corePath(kind,l)})),body:'<p>'+link(homeLocales[locale].path,'KIKIZ')+'</p>'+nav.map((base,i)=>'<p>'+link(i<3?corePath(base.slice(1),locale):pathFor(base,locale),homeNav[locale][i])+'</p>').join('')});}
 if(Object.hasOwn(staticPages,path))return page({...staticPages[path],path,body:publicNav.filter(([p])=>p!==path).map(([p,label])=>'<p>'+link(p,label)+'</p>').join('')});
 const raw=path.split('/').filter(Boolean);
 const projectLang=locales.includes(raw[0])&&raw[1]==='projects'?raw[0]:'fa';
 const part=locales.includes(raw[0])&&raw[1]==='projects'?raw.slice(1):raw,base=part[0],locale=part[1]??'fa';
 const originalProjectNote={fa:'',en:'Original case content; an approved translation for this language is not yet published.',ar:'المحتوى الأصلي للملف؛ لم تُنشر ترجمة معتمدة بهذه اللغة بعد.',zh:'案例原始内容；尚未发布此语言的经审核译文。'};
 const translationUnavailable={fa:'',en:'Translations are temporarily unavailable; original content is shown.',ar:'الترجمات غير متاحة مؤقتًا؛ يُعرض المحتوى الأصلي.',zh:'暂时无法获取译文；正在显示原始内容。'};
 const projectTitle={fa:'پروژه‌های کیکیز | KIKIZ — پرونده‌های همکاری',en:'KIKIZ Projects | Case files',ar:'مشاريع كيكيز | ملفات التعاون',zh:'KIKIZ 项目 | 合作案例'};
 const projectDescription={fa:'مرور پرونده‌های منتخب KIKIZ در طراحی، راه‌اندازی، تجربه، عملیات و رشد کسب‌وکارهای غذایی؛ با اطلاعات و تصاویر تأییدشده.',en:'Explore published KIKIZ case files from food and hospitality projects, with verified collaboration details.',ar:'تصفّح ملفات مشاريع كيكيز المنشورة في قطاع الأغذية والضيافة، مع تفاصيل التعاون المعتمدة.',zh:'浏览 KIKIZ 已发布的餐饮与酒店服务项目档案及经审核的合作详情。'};

 if(base==='admin')return page({indexable:false,private:true,title:'مدیریت کیکیز',description:'فضای مدیریت خصوصی',heading:'فضای مدیریت کیکیز'});
 if(base==='privacy'&&part.length<=2&&locales.includes(locale)){
  const heading={fa:'حریم خصوصی',en:'Privacy notice',ar:'إشعار الخصوصية',zh:'隐私声明'}[locale];
  return page({locale,indexable:false,title:heading+' | KIKIZ',heading,description:heading,path:pathFor('/privacy',locale)});
 }
 if((base==='apply'||base==='collaborate')&&part.length<=2&&locales.includes(locale))return page({locale,indexable:false,title:'KIKIZ',description:'فرم ارتباط با کیکیز',heading:'KIKIZ',path:pathFor('/'+base,locale)});
 if(base==='talent'&&part.length<=2&&locales.includes(locale)){
  const [title,description]=talent[locale];return page({locale,title:locale==='fa'?'شبکه استعداد کیکیز | جذب نیروی رستوران و کافه':title+' | KIKIZ',heading:title,description:locale==='fa'?'شبکه استعداد KIKIZ برای ارتباط حرفه‌ای و مسیر جذب و استخدام نیروهای رستوران، کافه و مهمان‌نوازی؛ نه سایت عمومی آگهی استخدام و نه تضمین شغل.':description,path:pathFor('/talent',locale),alternates:languageLinks('/talent')});
 }
 if(base==='projects'){
  const loadTranslations=async rows=>{try{return {copies:source.projectTranslations?await source.projectTranslations(rows):[],error:false}}catch{return {copies:[],error:true}}};
  if(part.length===1){const rows=(await (source.projectsIndex?source.projectsIndex():source.projects())).filter(publicProject),{copies,error}=await loadTranslations(rows);
   const matched=copies.filter(t=>rows.some(p=>publicProjectTranslation(t,p))),available=rows.length?['fa',...new Set(matched.map(t=>t.locale))]:[];
   const indexed=available.includes(projectLang),body=rows.map(r=>{const t=matched.find(t=>t.project_id===r.id&&t.locale===projectLang);return '<article><h2>'+link(corePath('projects',projectLang)+'/'+r.slug,t?.name??r.name)+'</h2>'+paragraph(t?.intro??r.intro)+(projectLang!=='fa'&&!t?paragraph(error?translationUnavailable[projectLang]:originalProjectNote[projectLang]):'')+'</article>'}).join('');
   return page({locale:projectLang,path:indexed?corePath('projects',projectLang):'/projects',routePath:corePath('projects',projectLang),title:projectTitle[projectLang],description:projectDescription[projectLang],heading:projectTitle[projectLang],indexable:indexed,alternates:available.map(l=>({locale:l,path:corePath('projects',l)})),body});
  }
  if(part.length!==2||!validSlug(part[1]))return errorPage(404);
  const r=await source.project(part[1]);if(!publicProject(r)||r.slug!==part[1])return errorPage(404);
  const {copies,error}=await loadTranslations([r]),matched=copies.filter(t=>publicProjectTranslation(t,r,true)),t=matched.find(t=>t.locale===projectLang),content=t??r,indexed=projectLang==='fa'||!!t;
  const linkPath=l=>corePath('projects',l)+'/'+r.slug;
  const body=(projectLang!=='fa'&&!t?paragraph(error?translationUnavailable[projectLang]:originalProjectNote[projectLang]):'')+paragraph(content.intro)+paragraph(content.challenge)+paragraph(content.approach)+(Array.isArray(content.services)?content.services.map(paragraph).join(''):'')+(Array.isArray(content.outcomes)?content.outcomes.map(paragraph).join(''):'')+(t?.quote_text?'<blockquote>'+paragraph(t.quote_text)+'<cite>'+esc(t.quote_attribution)+'</cite></blockquote>':'');
  return page({locale:projectLang,path:indexed?linkPath(projectLang):linkPath('fa'),routePath:linkPath(projectLang),title:indexed?(clean(content.seo_title)||content.name+' | KIKIZ'):r.name+' | KIKIZ',description:indexed?(clean(content.seo_description)||content.intro):(error?translationUnavailable[projectLang]:originalProjectNote[projectLang]),heading:content.name,indexable:indexed,alternates:['fa',...new Set(matched.map(t=>t.locale))].map(l=>({locale:l,path:linkPath(l)})),body});
 }
 if(base==='team'&&part.length<=2&&locales.includes(locale)){
  const rows=(await source.team(locale)).filter(r=>publicTeam(r)&&r.locale===locale);
  return page({locale,path:pathFor('/team',locale),title:labels.team[locale]+' | KIKIZ',description:indexMeta.team[locale],heading:labels.team[locale],indexable:rows.length>0,body:rows.map(r=>'<article><h2>'+esc(r.name)+'</h2><p>'+esc(r.role_title)+'</p>'+paragraph(r.bio)+'</article>').join('')});
 }
 if(Object.hasOwn(kinds,base)&&part.length<=3&&locales.includes(locale)){
  const kind=kinds[base];
  if(part.length<=2){
   const rows=(await source.editorial(kind,locale)).filter(r=>publicEditorial(r)&&r.kind===kind&&r.locale===locale);
   const filtered=kind==='thinks'&&new URLSearchParams(query).has('pillar');
   return page({locale,path:indexPath(kind,locale),title:'KIKIZ | '+labels[kind][locale],description:indexMeta[kind][locale],heading:labels[kind][locale],indexable:rows.length>0&&!filtered,body:rows.map(r=>'<article><h2>'+link(detailPath(r),r.title)+'</h2>'+paragraph(r.summary)+'</article>').join('')});
  }
  if(!validSlug(part[2]))return errorPage(404);
  const r=await source.article(kind,locale,part[2]);
  if(!publicEditorial(r)||r.kind!==kind||r.locale!==locale||r.slug!==part[2]||!clean(r.body))return errorPage(404);
  const canonical=detailPath(r);
  let alternatives=[];try{alternatives=alternatesForRecord(r,await source.translations(kind,r.translation_group))}catch{/* optional translations */}
  return page({locale,path:canonical,title:(clean(r.seo_title)||r.title)+' | '+(kind==='thinks'?'KIKIZ THINKS':'KIKIZ '+labels[kind][locale]),description:clean(r.seo_description)||r.summary,heading:r.title,article:kind!=='event',alternates:alternatives,schema:kind==='event'?undefined:articleSchema(r,canonical),body:paragraph(r.summary)+paragraph(r.body)});
 }
 return errorPage(404);
}
export function renderPage(html,o){
 // Only render inside the trusted Vite shell. All CMS content is escaped,
 // including JSON-LD closing-tag injection. No snapshots of unpublished rows.
 const robots=o.private?'noindex, nofollow':o.indexable?'index, follow':'noindex, follow';
 const indexPolicy=o.release===true&&!o.private&&o.status===200?(o.indexable?'release-indexable':'release-noindex'):'blocked';
 let head='<meta name="kikiz-index-policy" content="'+indexPolicy+'"><title>'+esc(o.title)+'</title><meta name="description" content="'+esc(o.description)+'"><meta name="robots" content="'+robots+'">';
 for(const [name,value] of [['og:title',o.title],['og:description',o.description],['og:type',o.article?'article':'website'],['og:site_name','KIKIZ']])head+='<meta property="'+name+'" content="'+esc(value)+'">';
 for(const [name,value] of [['twitter:card','summary'],['twitter:title',o.title],['twitter:description',o.description]])head+='<meta name="'+name+'" content="'+esc(value)+'">';
 if(o.path)head+='<link rel="canonical" href="'+origin+esc(o.path)+'"><meta property="og:url" content="'+origin+esc(o.path)+'">';
 head+=alternateMarkup(o);
 if(o.indexable&&o.schema)head+='<script type="application/ld+json" data-kikiz-seo="true">'+JSON.stringify(o.schema).replace(/</g,'\\u003c')+'</script>';
 const fallback='<main '+attrs(o)+'><h1>'+esc(o.heading)+'</h1><p>'+esc(o.description)+'</p>'+(o.body??'')+'</main>';
 return html.replace(/<html\b[^>]*>/i,'<html '+attrs(o)+'>')
  .replace(/<meta\b[^>]*name="referrer"[^>]*>/gi,'<meta name="referrer" content="'+(o.private?'no-referrer':'strict-origin-when-cross-origin')+'">')
  .replace(/<title>[^<]*<\/title>/gi,'')
  .replace(/<meta\b[^>]*(?:name="(?:description|robots|kikiz-index-policy|twitter:[^"]+)"|property="og:[^"]+")[^>]*>/gi,'')
  .replace(/<link\b[^>]*rel="(?:canonical|alternate)"[^>]*>/gi,'')
  .replace('</head>',()=>head+'</head>').replace(/<div id="root"><\/div>/,()=>'<div id="root">'+fallback+'</div>');
}
export async function renderSitemap(source){
 const [projects,editorial,team]=await Promise.all([source.projects(),source.editorialAll(),source.teamAll()]);
 const urls=new Set(Object.keys(staticPages));for(const l of locales){urls.add(pathFor('/talent',l));urls.add(homeLocales[l].path);urls.add(corePath('about',l));urls.add(corePath('services',l))}
 const publicProjects=projects.filter(publicProject),copies=source.projectTranslations?await source.projectTranslations(publicProjects):[];
 for(const r of publicProjects){urls.add('/projects');urls.add('/projects/'+r.slug);for(const t of copies.filter(t=>publicProjectTranslation(t,r))){urls.add(corePath('projects',t.locale));if(publicProjectTranslation(t,r,true))urls.add(corePath('projects',t.locale)+'/'+r.slug)}}
 for(const r of editorial.filter(publicEditorial)){urls.add(indexPath(r.kind,r.locale));urls.add(detailPath(r))}
 for(const r of team.filter(publicTeam))urls.add(pathFor('/team',r.locale));
 return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+[...urls].sort().map(p=>'<url><loc>'+xml(origin+p)+'</loc></url>').join('')+'</urlset>';
}
export function createSeoHandler({html,source,releaseEnabled=false}){
 return async request=>{
  const u=new URL(request.url),path=u.pathname.replace(/\/+$/,'')||'/';
  const live=releaseEnabled===true&&u.origin===origin&&/<meta name="kikiz-build-mode" content="release-candidate"\s*\/?>/.test(html);
  const noindex={'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff'};
  const respond=(body,status,type,heads={})=>new Response(request.method==='HEAD'?null:body,{status,headers:{'Content-Type':type,...heads}});
  if(request.method!=='GET'&&request.method!=='HEAD')return respond('',405,'text/plain',noindex);
  if(path==='/robots.txt')return respond(live?'User-agent: *\nDisallow:\nSitemap: '+origin+'/sitemap.xml\n':'User-agent: *\nDisallow: /\n',200,'text/plain; charset=utf-8',{'Cache-Control':'no-store'});
  if(path==='/sitemap.xml'){
   if(!live)return respond('',404,'text/plain',noindex);
   try{return respond(await renderSitemap(source),200,'application/xml; charset=utf-8',{'Cache-Control':'no-store'})}catch{return respond('',503,'text/plain',noindex)}
  }
  if(!live)return respond(renderPage(html,{...errorPage(200),private:true,title:'KIKIZ — پیش‌نمایش',description:'پیش‌نمایش خصوصی کیکیز',heading:'KIKIZ'}),200,'text/html; charset=utf-8',noindex);
  let pageInfo;try{pageInfo=await resolvePage(path,source,u.search)}catch{pageInfo=errorPage(503)}
  // Alias normalization only for a known real route. Preserve query filters.
  if(pageInfo.status===200&&pageInfo.path&&u.pathname!==(pageInfo.routePath??pageInfo.path))return new Response(null,{status:308,headers:{Location:origin+(pageInfo.routePath??pageInfo.path)+u.search,'Cache-Control':'no-store'}});
  return respond(renderPage(html,{...pageInfo,release:true}),pageInfo.status,'text/html; charset=utf-8',pageInfo.indexable?{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}:{...noindex,'X-Robots-Tag':pageInfo.private?'noindex, nofollow':'noindex, follow'});
 };
}
