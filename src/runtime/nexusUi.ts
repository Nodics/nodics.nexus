import { useOptionalNexusRuntimeConfig } from './NexusRuntimeConfigContext';
import { nexusLocale } from './nexusLocale';
/** Interface labels only. Published business copy remains CMS-owned. */
export function nexusUi(locale: string) {
  const ar = locale.split('-')[0] === 'ar';
  return {
    rtl: ar,
    preparingNexus: ar ? 'جارٍ تجهيز Nodics Nexus…' : 'Preparing Nodics Nexus…',
    nexusUnavailable: ar
      ? 'Nexus غير متاح مؤقتًا.'
      : 'Nexus is temporarily unavailable.',
    cannotOpenSite: ar
      ? 'لا يمكن فتح الموقع الآن. يرجى المحاولة مرة أخرى بعد قليل.'
      : 'We cannot open the site right now. Please try again shortly.',
    pauseRotation: ar ? 'إيقاف التدوير التلقائي' : 'Pause automatic rotation',
    resumeRotation: ar
      ? 'استئناف التدوير التلقائي'
      : 'Resume automatic rotation',
    loadingArticles: ar ? 'جارٍ تحميل المقالات…' : 'Loading articles…',
    articlesUnavailable: ar
      ? 'المقالات غير متاحة مؤقتًا.'
      : 'Articles are temporarily unavailable.',
    retry: ar ? 'حاول مرة أخرى' : 'Try again',
    primaryNavigation: ar ? 'التنقل الرئيسي' : 'Primary navigation',
    toggleNavigation: ar
      ? 'فتح أو إغلاق التنقل الرئيسي'
      : 'Toggle primary navigation',
    skipContent: ar ? 'انتقل إلى المحتوى' : 'Skip to content',
    principles: ar ? 'مبادئ Nodics' : 'Nodics principles',
    exploreProducts: ar ? 'استكشف منتجات Nodics' : 'Explore Nodics products',
    previousTestimonial: ar ? 'الشهادة السابقة' : 'Previous testimonial',
    nextTestimonial: ar ? 'الشهادة التالية' : 'Next testimonial',
    chooseTestimonial: ar ? 'اختر شهادة' : 'Choose testimonial',
    showTestimonial: ar ? 'عرض الشهادة' : 'Show testimonial',
    noPublishedTestimonials: ar
      ? 'لا توجد شهادات منشورة.'
      : 'No testimonials have been published.',
    previous: ar ? 'السابق' : 'Previous',
    next: ar ? 'التالي' : 'Next',
    open: ar ? 'افتح' : 'Open',
    news: ar ? 'أخبار' : 'News',
    blog: ar ? 'مقال' : 'Blog',
    readMore: ar ? 'اقرأ المزيد' : 'Read more',
    socialChannels: ar ? 'قنوات Nodics الاجتماعية' : 'Nodics social channels',
    socialOn: ar ? 'Nodics على' : 'Nodics on',
    submissionUnavailable: ar
      ? 'إرسال الطلب غير متاح حاليًا. يرجى المحاولة مرة أخرى بعد قليل.'
      : 'Submission is not available right now. Please try again shortly.',
    testimonialName: ar ? 'الاسم' : 'Name',
    testimonialEmail: ar ? 'البريد الإلكتروني للعمل' : 'Business email',
    testimonialRole: ar ? 'المسمى الوظيفي' : 'Role',
    testimonialOrganization: ar ? 'المؤسسة' : 'Organization',
    testimonialExperience: ar ? 'تجربتك مع Nodics' : 'Your Nodics moment',
    shareTestimonial: ar ? 'مشاركة تجربتك' : 'Share testimonial',
    testimonialInvitation: ar
      ? 'أخبرنا عن تجربتك مع Nodics'
      : 'Tell us about your experience with Nodics',
    testimonialNote: ar
      ? 'يمكنك البدء بوصف موجز لتجربتك.'
      : 'Start with a short account of your experience.',
    testimonialReview: ar
      ? 'تبقى ملاحظتك خاصة. إرسالها لا يعني الموافقة على نشرها.'
      : 'Your note stays private. Sending it does not give permission to publish it.',
    testimonialReceived: ar
      ? 'شكرًا لك. استلمنا ملاحظتك الخاصة.'
      : 'Thank you. We received your private note.',
    requestReceived: ar ? 'تم استلام الطلب.' : 'Request received.',
    reference: ar ? 'المرجع:' : 'Reference:',
  };
}
/** Read the site’s current interface copy and language controls. */
export function useNexusUi() {
  const runtime = useOptionalNexusRuntimeConfig();
  return nexusUi(
    runtime?.config.defaultLocale ||
      nexusLocale(
        'en',
        typeof window === 'undefined' ? '' : window.location.search,
      ),
  );
}
/** Retains the selected public language on internal article links; explicit reader destinations take precedence. */
export function nexusLocaleHref(href: string, locale?: string): string {
  if (!href.startsWith('/') || href.startsWith('//')) return href;
  const fallback =
    typeof window === 'undefined'
      ? ''
      : nexusLocale('', window.location.search);
  const selectedLocale = locale ?? fallback;
  if (!selectedLocale || (locale === 'en' && !fallback)) return href;
  const base = 'https://nexus.invalid';
  const url = new URL(href, base);
  if (
    url.origin !== base ||
    (locale === undefined && url.searchParams.has('lang'))
  )
    return href;
  url.searchParams.set('lang', selectedLocale);
  return url.pathname + url.search + url.hash;
}
