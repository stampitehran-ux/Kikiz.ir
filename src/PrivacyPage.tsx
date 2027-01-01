import {useEffect} from 'react'
import {SkipLink} from './lib/SkipLink'
import {ThemeRail} from './lib/ThemeSwitch'
import {homePath,localizedPublicPath,localeDirection,siteLocales,type SiteLocale} from './lib/locales'
import {setSeo} from './lib/seo'
import './editorial/thinks-public.css'
import './people.css'
import './submission.css'

const notices={
 fa:{
  title:'حریم خصوصی',home:'خانه',contact:'راه ارتباط با کیکیز',
  intro:'پیش از ارسال درخواست همکاری یا عضویت در شبکهٔ استعداد، نحوهٔ استفاده از اطلاعاتتان را بخوانید.',
  sections:[
   ['بررسی درخواست','نام، راه تماس و توضیحات شما فقط برای بررسی همین درخواست و پیگیری آن در اختیار مدیران مجاز کیکیز است. اطلاعات را نمی‌فروشیم و برای تبلیغات تماس نمی‌گیریم. از درج اطلاعات حساس یا مدارک هویتی خودداری کنید.'],
   ['مهلت نگهداری و حذف','اطلاعات درخواست را تا ۱۸۰ روز پس از بسته‌شدن پرونده یا آخرین پیگیری مؤثر، هرکدام دیرتر باشد، نگه می‌داریم. تمدید فقط با نیاز مشخص یا رضایت تازه انجام می‌شود. برای درخواست حذف از راه ارتباطی زیر پیام بدهید. در پیام عمومی اطلاعات شخصی ننویسید.'],
   ['بررسی امنیتی و خدمات بیرونی','با رضایت شما و شروع بررسی، سرور یک چالش می‌فرستد. دستگاهتان آن را با ALTCHA حل می‌کند. سرویس کپچای بیرونی در کار نیست. زیرساخت فرم می‌تواند از Supabase برای پردازش و ذخیره استفاده کند. ارائه‌دهندهٔ زیرساخت ممکن است نشانی اینترنتی شما را ببیند. پیش از استفاده از خدمات بیرونی دیگر اطلاع می‌دهیم. راه تماس سایت ممکن است شما را به اینستاگرام ببرد که سیاست مستقلی دارد.'],
   ['آمار اختیاری','فقط با اجازه‌ای جداگانه، تعداد بازدید بخش‌ها و کلیک روی پیوندهای همکاری و استخدام را به‌صورت تجمیعی تا ۹۰ روز نگه می‌داریم. این آمار شناسهٔ بازدیدکننده یا محتوای فرم ندارد. رد یا لغو اجازه از تنظیمات آمار روی درخواست شما اثری ندارد.']
  ]},
 en:{
  title:'Privacy notice',home:'Home',contact:'Contact KIKIZ',
  intro:'Read how we handle your information before sending a project or talent network request.',
  sections:[
   ['Your request','Only authorized KIKIZ managers may review your name, contact details and request. We use them only to assess and follow up on your request. We do not sell your information or contact you for marketing. Leave out sensitive details and identity documents.'],
   ['Retention and deletion','We keep requests for 180 days after closure or the last substantive follow-up, whichever is later. We extend this only for a clear need or renewed consent. Use the contact link below to request deletion. Keep personal information out of public messages.'],
   ['Security and outside services','After you agree and start the check, our server sends a challenge. Your device solves it with ALTCHA without an outside CAPTCHA service. We may use Supabase to process and store requests. Infrastructure providers can see network metadata such as your IP address. We will give notice before using other external services. Contact links may open Instagram, which has its own privacy policy.'],
   ['Optional measurement','With separate permission, we keep aggregate section views and application or inquiry link clicks for up to 90 days. Counts contain no visitor identifiers or form details. Declining or withdrawing permission in measurement settings does not affect your request.']
  ]},
 ar:{
  title:'إشعار الخصوصية',home:'الرئيسية',contact:'تواصل مع كيكيز',
  intro:'تعرّف على كيفية التعامل مع بياناتك قبل إرسال طلب تعاون أو انضمام إلى شبكة المواهب.',
  sections:[
   ['مراجعة الطلب','يقتصر الاطلاع على اسمك وبيانات الاتصال وتفاصيل الطلب على مديري كيكيز المخوّلين لمراجعة طلبك ومتابعته فقط. لا نبيع بياناتك ولا نتواصل معك للتسويق. لا تُرسل معلومات حساسة أو وثائق هوية.'],
   ['الاحتفاظ والحذف','نحتفظ بالطلب لمدة ١٨٠ يومًا بعد إغلاقه أو آخر متابعة جوهرية، أيهما أحدث. لا تمديد إلا لحاجة واضحة أو بموافقة متجددة. لطلب الحذف استخدم رابط التواصل أدناه. لا تنشر بيانات شخصية في رسائل عامة.'],
   ['الأمان والخدمات الخارجية','بعد موافقتك وبدء التحقق، يرسل خادمنا تحديًا يحلّه جهازك باستخدام ALTCHA دون خدمة تحقق خارجية. قد نستخدم Supabase لمعالجة الطلب وتخزينه وقد يرى مزوّد البنية التحتية بيانات الاتصال مثل عنوان الإنترنت. سنخطرك قبل استخدام خدمات خارجية أخرى. قد تفتح روابط التواصل إنستغرام الخاضع لسياسة خصوصية مستقلة.'],
   ['إحصاءات اختيارية','بموافقة منفصلة نحتفظ بإجمالي زيارات الأقسام والنقرات على روابط التعاون والتوظيف لمدة أقصاها ٩٠ يومًا، دون معرّفات الزوار أو محتوى النماذج. رفض الإذن أو سحبه في إعدادات القياس لا يؤثر على طلبك.']
  ]},
 zh:{
  title:'隐私声明',home:'首页',contact:'联系 KIKIZ',
  intro:'提交项目合作或人才网络申请前，请了解我们如何使用您的信息。',
  sections:[
   ['申请审核','仅获授权的 KIKIZ 管理人员可查看您的姓名、联系方式和申请内容，仅用于审核和跟进本次申请。我们不会出售您的信息或向您发送营销信息。请勿提供敏感信息或身份证件。'],
   ['保留和删除','我们在申请关闭或最后一次实质性跟进（以较晚者为准）后保留申请信息 180 天。只有在有明确需要或再次获得同意时才会延长。您可通过下方联系方式申请删除，请勿在公开消息中透露个人信息。'],
   ['安全验证和外部服务','您同意并启动验证后，我们的服务器会发送验证任务，由您的设备使用 ALTCHA 在本地完成，无需外部验证码服务。我们可能使用 Supabase 处理和存储申请。基础设施提供商可能看到您的 IP 地址等网络信息。在使用其他外部服务前，我们会事先告知。联系方式可能会打开 Instagram，其隐私政策独立适用。'],
   ['可选统计','仅在另行征得同意后，我们才会汇总栏目浏览量和合作或招聘链接的点击量，最多保留 90 天。统计中不含访客标识或表单内容。拒绝统计或在统计设置中撤回同意均不影响您的申请。']
  ]}
} as const
export default function PrivacyPage({locale}:{locale:SiteLocale}){
 const t=notices[locale]
 useEffect(()=>{setSeo({locale,title:t.title+' | KIKIZ',description:t.intro,path:localizedPublicPath('/privacy',locale),indexable:false})},[locale,t])
 return <main className="thinks-public-page people-page" lang={locale} dir={localeDirection(locale)}>
  <SkipLink locale={locale}/>
  <header className="thinks-public-header">
   <a className="brand-lockup" href={homePath(locale)} dir="ltr">KIKIZ</a>
   <nav className="thinks-public-nav"><a href={homePath(locale)}>{t.home}</a></nav>
   <nav className="thinks-lang-nav" aria-label="Languages">{siteLocales.map(l=><a key={l} lang={l} aria-current={l===locale?'page':undefined} href={localizedPublicPath('/privacy',l)}>{l.toUpperCase()}</a>)}</nav>
  </header>
  <ThemeRail locale={locale}/>
  <article id="page-content" tabIndex={-1} className="people-content">
   <div className="people-marker" dir="ltr">KIKIZ / PRIVACY</div>
   <div className="people-hero"><h1>{t.title}<span>.</span></h1><p>{t.intro}</p></div>
   <div className="privacy-text">{t.sections.map(([heading,text])=><section key={heading}><h2>{heading}</h2><p>{text}</p></section>)}
    <a className="people-contact" href={homePath(locale)+'#contact'}>{t.contact}</a>
   </div>
  </article>
 </main>
}
