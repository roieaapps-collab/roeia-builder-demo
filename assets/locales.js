// Roeia Builder — الصفحات ثنائية اللغة (عربي/English)
// دوال نقية بدون أي تعامل مع DOM.
//
// نموذج البيانات:
// - page.title هو العنوان العربي دائماً، وpage.title_en العنوان الإنجليزي.
// - page.locales قائمة اللغات المنشورة: ['ar'] أو ['ar', 'en'].
// - page.seo: { title, description, og_image, title_en, description_en }.
// - أي نص داخل خصائص المكونات قد يكون نصاً عادياً (عربي، وهو السلوك
//   القديم) أو كائناً { ar: '...', en: '...' }. عند التوليد بلغة معينة
//   يُستبدل الكائن بنص تلك اللغة، مع الرجوع للعربي عند غياب الإنجليزي.
//   بهذا تعمل الصفحات القديمة أحادية اللغة كما هي دون أي تغيير.

export const LOCALES = ['ar', 'en'];

export function normalizeLocale(value) {
  return value === 'en' ? 'en' : 'ar';
}

// كائن نص مترجم: مفاتيحه ar/en فقط وقيمه نصوص.
export function isLocalizedValue(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const keys = Object.keys(value);
  if (!keys.length) return false;
  return keys.every((key) => LOCALES.includes(key) && typeof value[key] === 'string');
}

// نص قيمة واحدة بلغة معينة (نص عادي يبقى كما هو).
export function getLocalizedText(value, locale = 'ar') {
  if (isLocalizedValue(value)) {
    const lang = normalizeLocale(locale);
    if (typeof value[lang] === 'string' && value[lang] !== '') return value[lang];
    return value.ar ?? value.en ?? '';
  }
  return value ?? '';
}

// كتابة نص بلغة معينة مع الحفاظ على اللغة الأخرى.
// عند الكتابة بالعربية دون وجود إنجليزي يبقى النص عادياً كما كان.
export function setLocalizedText(value, locale, text) {
  const lang = normalizeLocale(locale);
  const next = String(text ?? '');
  if (lang === 'ar' && !isLocalizedValue(value)) return next;
  const current = isLocalizedValue(value)
    ? { ar: value.ar ?? '', en: value.en ?? '' }
    : { ar: String(value ?? ''), en: '' };
  current[lang] = next;
  if (current.en === '') return current.ar;
  return current;
}

// حل كل النصوص المترجمة داخل قيمة بعمق (خصائص وقوائم عناصرها).
export function resolveLocalizedValue(value, locale = 'ar') {
  if (isLocalizedValue(value)) return getLocalizedText(value, locale);
  if (Array.isArray(value)) return value.map((item) => resolveLocalizedValue(item, locale));
  if (value && typeof value === 'object') {
    const resolved = {};
    for (const [key, item] of Object.entries(value)) {
      resolved[key] = resolveLocalizedValue(item, locale);
    }
    return resolved;
  }
  return value;
}

export function resolveLocalizedProps(props, locale = 'ar') {
  return resolveLocalizedValue(props && typeof props === 'object' ? props : {}, locale);
}

// لغات الصفحة المنشورة: العربية دائماً، والإنجليزية عند اختيارها.
export function pageLocales(page) {
  const locales = Array.isArray(page?.locales) ? page.locales : [];
  const result = ['ar'];
  if (locales.includes('en')) result.push('en');
  return result;
}

export function isBilingual(page) {
  return pageLocales(page).includes('en');
}

export function localizedTitle(page, locale = 'ar') {
  if (normalizeLocale(locale) === 'en') {
    const english = String(page?.title_en ?? '');
    if (english.trim() !== '') return english;
  }
  return String(page?.title ?? '');
}

// بيانات SEO للغة معينة مع الرجوع لعنوان الصفحة عند الحاجة.
export function seoForLocale(page, locale = 'ar') {
  const seo = page?.seo && typeof page.seo === 'object' ? page.seo : {};
  const lang = normalizeLocale(locale);
  const title = lang === 'en'
    ? String(seo.title_en ?? '') || String(seo.title ?? '') || localizedTitle(page, 'en')
    : String(seo.title ?? '') || localizedTitle(page, 'ar');
  const description = lang === 'en'
    ? String(seo.description_en ?? '') || String(seo.description ?? '')
    : String(seo.description ?? '');
  return {
    title,
    description,
    ogImage: String(seo.og_image ?? ''),
    hasSeo: Boolean(String(seo.title ?? '').trim() || String(seo.title_en ?? '').trim()
      || String(seo.description ?? '').trim() || String(seo.description_en ?? '').trim()
      || String(seo.og_image ?? '').trim()),
  };
}

export function normalizeSeo(seo) {
  const source = seo && typeof seo === 'object' && !Array.isArray(seo) ? seo : {};
  return {
    title: typeof source.title === 'string' ? source.title : '',
    description: typeof source.description === 'string' ? source.description : '',
    og_image: typeof source.og_image === 'string' ? source.og_image : '',
    title_en: typeof source.title_en === 'string' ? source.title_en : '',
    description_en: typeof source.description_en === 'string' ? source.description_en : '',
  };
}
