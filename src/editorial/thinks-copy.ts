import type { EditorialLocale, EditorialPillar } from '../lib/editorial'
type ThinksCopy = {
  home: string; journal: string; contact: string; lang: string; skip: string
  headline: string; introduction: string; margin: string; all: string; filter: string
  latest: string; count: string; read: string; empty: string; loading: string; error: string; retry: string; missing: string; back: string
  related: string; footer: string; meta: string; pillars: Record<EditorialPillar, string>
}
export const thinksCopy: Record<EditorialLocale, ThinksCopy> = {
  fa: {
    home:'خانه', journal:'فهرست نوشته‌ها', contact:'شروع گفتگو', lang:'زبان تحریریه', skip:'رفتن به نوشته‌ها',
    headline:'فکرهایی که از دل کار می‌آیند.', introduction:'درباره‌ی تصمیم‌ها، تجربه‌ها و تغییراتی که به کسب‌وکارهای غذایی شکل می‌دهند. نه برای پر کردن یک وبلاگ؛ برای بهتر فکر کردن.',
    margin:'از مشاهده تا تصمیم.', all:'همه نوشته‌ها', filter:'دسته‌بندی نوشته‌ها', latest:'آخرین نوشته‌ها', count:'نوشته', read:'خواندن نوشته',
    empty:'هنوز نوشته‌ای در این بخش منتشر نشده است.', loading:'در حال دریافت نوشته‌ها…', error:'نوشته‌ها در حال حاضر در دسترس نیستند.', retry:'تلاش دوباره', missing:'این نوشته پیدا نشد یا هنوز منتشر نشده است.', back:'بازگشت به فهرست نوشته‌ها',
    related:'نسخه‌های منتشرشده این نوشته', footer:'فکرها وقتی ارزش پیدا می‌کنند که به کار گرفته شوند.', meta:'دیدگاه‌ها، چرایی تصمیم‌ها، روندها و بینش‌های کیکیز درباره صنعت غذا و مهمان‌نوازی.',
    pillars:{perspective:'نگاه کیکیز به تصمیم‌های مهم', 'the-why-behind':'چرایی پشت انتخاب‌ها', 'trend-radar':'تغییرات بازار و رفتار مهمان', 'interactive-insights':'بینش‌هایی برای تصمیم‌گیری'},
  },
  en: {
    home:'Home',journal:'The journal',contact:'Start a conversation',lang:'Journal language',skip:'Skip to stories',
    headline:'Ideas that come from the work.',introduction:'Notes on the decisions, experiences and shifts that shape food businesses. Not to fill a blog. To think better.',
    margin:'From observation to decision.',all:'All stories',filter:'Editorial categories',latest:'Latest stories',count:'stories',read:'Read the story',
    empty:'No stories have been published in this section yet.',loading:'Loading stories…',error:'The stories are not available right now.',retry:'Try again',missing:'This story could not be found or has not been published.',back:'Back to the journal',
    related:'Published languages of this story',footer:'Ideas matter when they are put to work.',meta:'KIKIZ perspectives, reasoning, trends and insights for food and hospitality businesses.',
    pillars:{perspective:'Our point of view on important decisions','the-why-behind':'The reasoning behind choices','trend-radar':'Market and guest behaviour shifts','interactive-insights':'Insights for better decisions'},
  },
  ar: {
    home:'الرئيسية',journal:'المجلة',contact:'لنبدأ الحوار',lang:'لغة المجلة',skip:'الانتقال إلى المقالات',
    headline:'أفكار تنبع من صميم العمل.',introduction:'ملاحظات حول القرارات والتجارب والتحولات التي تشكّل أعمال الأغذية والضيافة. ليست لمجرد ملء مدونة، بل للتفكير بشكل أفضل.',
    margin:'من الملاحظة إلى القرار.',all:'كل المقالات',filter:'أقسام المجلة',latest:'أحدث المقالات',count:'مقال',read:'قراءة المقال',
    empty:'لم تُنشر مقالات في هذا القسم بعد.',loading:'جارٍ تحميل المقالات…',error:'المقالات غير متاحة حالياً.',retry:'إعادة المحاولة',missing:'لم نجد هذا المقال أو لم يُنشر بعد.',back:'العودة إلى المجلة',
    related:'اللغات المنشورة لهذا المقال',footer:'تكتسب الأفكار قيمتها حين نضعها موضع التنفيذ.',meta:'رؤى كيكيز وقراءة الاتجاهات وأسباب القرارات في قطاع الأغذية والضيافة.',
    pillars:{perspective:'وجهة نظر كيكيز في القرارات المهمة','the-why-behind':'الأسباب وراء الاختيارات','trend-radar':'تحولات السوق وسلوك الضيوف','interactive-insights':'رؤى تساعد على اتخاذ القرار'},
  },
  zh: {
    home:'首页',journal:'专栏',contact:'联系我们',lang:'专栏语言',skip:'跳转至文章',
    headline:'源自实际工作的思考。',introduction:'记录影响餐饮与酒店业的决策、经验和变化。不只是为了写博客，而是为了更好地思考。',
    margin:'从观察到决策。',all:'全部文章',filter:'文章分类',latest:'最新文章',count:'篇文章',read:'阅读文章',
    empty:'此栏目暂未发布文章。',loading:'正在加载文章…',error:'目前无法读取文章。',retry:'重试',missing:'未找到该文章，或文章尚未发布。',back:'返回专栏',
    related:'该文章已发布的语言版本',footer:'只有付诸实践，想法才有价值。',meta:'KIKIZ 关于餐饮与酒店业的观点、决策、行业趋势与洞察。',
    pillars:{perspective:'关于关键决策的观点','the-why-behind':'选择背后的原因','trend-radar':'市场与客人行为的变化','interactive-insights':'助力决策的洞察'},
  },
}

import type { EditorialKind } from '../lib/editorial'
type PublicationStrings = { label:string; headline:string; introduction:string; latest:string; meta:string; eventTime:string }
const publicationStrings: Record<Exclude<EditorialKind,'thinks'>,Record<EditorialLocale,PublicationStrings>> = {
  article:{
    fa:{label:'مقالات',headline:'مسئله‌ها را عمیق‌تر بخوانیم.',introduction:'مقاله‌های کیکیز درباره‌ی طراحی، راه‌اندازی، تجربه و رشد کسب‌وکارهای غذایی؛ برای خواندن، یادگیری و تصمیم‌گیری.',latest:'آخرین مقالات',meta:'مقالات کیکیز درباره طراحی، راه‌اندازی و مدیریت کسب‌وکارهای غذایی.',eventTime:'به وقت تهران'},
    en:{label:'Articles',headline:'A closer look at the questions.',introduction:'KIKIZ articles on building, designing and growing food businesses, for reading, learning and making decisions.',latest:'Latest articles',meta:'KIKIZ articles about food-business design, launch and operations.',eventTime:'Tehran time'},
    ar:{label:'المقالات',headline:'نقرأ المسائل بعمق أكبر.',introduction:'مقالات كيكيز عن تصميم أعمال الأغذية وإطلاقها ونموها، للقراءة والتعلّم واتخاذ القرار.',latest:'أحدث المقالات',meta:'مقالات كيكيز عن تصميم أعمال الأغذية وإطلاقها وإدارتها.',eventTime:'بتوقيت طهران'},
    zh:{label:'文章',headline:'深入理解餐饮问题。',introduction:'KIKIZ 关于餐饮设计、开业、体验与增长的文章，帮助阅读、学习和决策。',latest:'最新文章',meta:'KIKIZ 关于餐饮设计、开业及运营的文章。',eventTime:'德黑兰时间'},
  },
  news:{
    fa:{label:'اخبار',headline:'آنچه در کیکیز می‌گذرد.',introduction:'خبرهای رسمی کیکیز درباره‌ی فعالیت‌ها، به‌روزرسانی‌ها و اتفاق‌های قابل‌تأیید.',latest:'آخرین اخبار',meta:'خبرها و اطلاعیه‌های رسمی کیکیز.',eventTime:'به وقت تهران'},
    en:{label:'News',headline:'What is happening at KIKIZ.',introduction:'Official KIKIZ news, announcements and verified updates.',latest:'Latest news',meta:'Official news and announcements from KIKIZ.',eventTime:'Tehran time'},
    ar:{label:'الأخبار',headline:'ما يحدث في كيكيز.',introduction:'الأخبار والإعلانات والتحديثات الرسمية المؤكدة من كيكيز.',latest:'آخر الأخبار',meta:'أخبار وإعلانات كيكيز الرسمية.',eventTime:'بتوقيت طهران'},
    zh:{label:'新闻',headline:'KIKIZ 最新动态。',introduction:'KIKIZ 官方新闻、公告及已确认的动态。',latest:'最新新闻',meta:'KIKIZ 官方新闻和公告。',eventTime:'德黑兰时间'},
  },
  event:{
    fa:{label:'رویدادها',headline:'جایی برای دیدار و گفتگو.',introduction:'رویدادهای کیکیز و فرصت‌هایی برای یادگیری و گفتگوی حرفه‌ای؛ با زمان و جزئیات تأییدشده.',latest:'رویدادها',meta:'رویدادهای رسمی و زمان‌بندی‌شده کیکیز.',eventTime:'به وقت تهران'},
    en:{label:'Events',headline:'A place to meet and talk.',introduction:'KIKIZ events and opportunities for learning and professional conversation, with confirmed details and dates.',latest:'Events',meta:'Official scheduled KIKIZ events.',eventTime:'Tehran time'},
    ar:{label:'الفعاليات',headline:'مساحة للقاء والحوار.',introduction:'فعاليات كيكيز وفرص التعلّم والحوار المهني بمواعيد وتفاصيل مؤكدة.',latest:'الفعاليات',meta:'فعاليات كيكيز الرسمية ومواعيدها.',eventTime:'بتوقيت طهران'},
    zh:{label:'活动',headline:'相聚与交流的空间。',introduction:'KIKIZ 的活动及专业交流与学习机会，包含已确认的时间和详情。',latest:'活动',meta:'KIKIZ 官方活动及日程。',eventTime:'德黑兰时间'},
  },
}
export function publicationLabel(kind:EditorialKind,locale:EditorialLocale){
  return kind==='thinks'?'KIKIZ THINKS':publicationStrings[kind][locale].label
}
export function editorialCopy(kind:EditorialKind,locale:EditorialLocale):ThinksCopy & {label:string;eventTime:string}{
  if(kind==='thinks')return {...thinksCopy[locale],label:'KIKIZ THINKS',eventTime:''}
  const sub=publicationStrings[kind][locale]
  const persian=locale==='fa'?{
    count:kind==='article'?'مقاله':kind==='news'?'خبر':'رویداد',
    read:kind==='event'?'جزئیات رویداد':kind==='news'?'خواندن خبر':'خواندن مقاله',
    filter:'بخش‌های نشریه',
    empty:kind==='event'?'هنوز رویدادی منتشر نشده است.':kind==='news'?'هنوز خبری منتشر نشده است.':'هنوز مقاله‌ای منتشر نشده است.'
  }:{}
  return {...thinksCopy[locale],...sub,...persian, journal:sub.label,back:locale==='fa'?'بازگشت به '+sub.label:locale==='en'?'Back to '+sub.label:locale==='ar'?'العودة إلى '+sub.label:'返回'+sub.label,margin:locale==='fa'?'از یادداشت تا عمل.':locale==='en'?'From note to action.':locale==='ar'?'من الملاحظة إلى العمل.':'从记录到行动。'}
}
