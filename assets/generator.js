// Roeia Builder — توليد كود Blade من بيانات الصفحة
// دوال نقية بدون أي تعامل مع DOM، والنتيجة ثابتة لنفس المدخلات.
//
// ملاحظة مهمة: عند النشر داخل مشروع Laravel يولّد الخادم كود Blade بنفسه
// (Roeia\Builder\Generator\BladeGenerator في PHP) وهو المصدر الرسمي للناتج،
// والمحرر يرسل بيانات الصفحة فقط. يبقى هذا المولّد في المتصفح لعرض الكود
// ونسخه وتنزيله، ولتشغيل المعاينة المستقلة (demo) بدون خادم، ويطابق
// ناتجه ناتج الخادم بايت ببايت (تتحقق اختبارات التطابق من ذلك).
//
// اللغات وSEO: options.locale تختار لغة الناتج ('ar' افتراضياً).
// النصوص المترجمة {ar,en} تُحل قبل التوليد، والصفحة ثنائية اللغة
// (page.locales تشمل 'en') تضيف قسمي lang/dir وروابط hreflang،
// وبيانات page.seo تضيف قسم meta. الصفحة العربية بلا SEO تبقى
// بناتجها القديم حرفياً.

import { getComponent, escapeBladeString, bladeText, bladeStringExpr, escapeAttr, safePageSlug } from './components.js';
import { normalizeModules } from './modules.js';
import { normalizeLocale, resolveLocalizedProps, localizedTitle, seoForLocale, isBilingual } from './locales.js';

export { escapeBladeString, bladeText, bladeStringExpr };

function safeOgImage(value) {
  const url = String(value ?? '').replace(/[\u0000-\u001F\u007F]/g, '').trim();
  if (!url) return '';
  if (/^data:image\/(svg\+xml|png|jpeg|webp|gif)[;,]/i.test(url)) return url;
  const scheme = url.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/);
  if (scheme && !['http', 'https'].includes(scheme[1].toLowerCase())) return '';
  return url;
}

function metaSection(page, locale, slug, bilingual) {
  const seo = seoForLocale(page, locale);
  if (!seo.hasSeo && !bilingual) return '';
  const lines = [];
  if (seo.description) {
    lines.push(`    <meta name="description" content="${bladeText(seo.description)}">`);
  }
  lines.push(`    <meta property="og:title" content="${bladeText(seo.title)}">`);
  if (seo.description) {
    lines.push(`    <meta property="og:description" content="${bladeText(seo.description)}">`);
  }
  lines.push('    <meta property="og:type" content="website">');
  const image = safeOgImage(seo.ogImage);
  if (image) {
    lines.push(`    <meta property="og:image" content="${escapeAttr(image)}">`);
  }
  lines.push(`    <meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}">`);
  if (slug) {
    const canonical = locale === 'en' ? `/en/${slug}` : `/${slug}`;
    lines.push(`    <link rel="canonical" href="{{ url('${canonical}') }}">`);
    if (bilingual) {
      lines.push(`    <link rel="alternate" hreflang="ar" href="{{ url('/${slug}') }}">`);
      lines.push(`    <link rel="alternate" hreflang="en" href="{{ url('/en/${slug}') }}">`);
      lines.push(`    <link rel="alternate" hreflang="x-default" href="{{ url('/${slug}') }}">`);
    }
  }
  return `@section('meta')\n${lines.join('\n')}\n@endsection\n`;
}

export function generateBlade(page, options = {}) {
  const locale = normalizeLocale(options?.locale);
  const title = bladeStringExpr(localizedTitle(page, locale));
  const layout = bladeStringExpr(options?.layout || 'layouts.app');
  const slug = safePageSlug(page?.slug);
  const bilingual = isBilingual(page);
  // عقد الوحدات: المحرر يمرر options.modules صراحةً دائماً فتُربط المكونات
  // بالوحدات المفعّلة. عند غيابها (استدعاءات قديمة واختبارات القوالب) تبقى
  // كل الوحدات متوقفة فيعمل السلوك القديم: نموذج حجز يدوي ومصدر منتجات عادي.
  const modules = options?.modules != null
    ? normalizeModules(options.modules)
    : normalizeModules(null, { defaultValue: false });
  const context = {
    modules,
    models: Array.isArray(options?.models) ? options.models : [],
    slug,
    locale,
  };
  const parts = [];
  for (const instance of page?.components ?? []) {
    const component = getComponent(instance?.type);
    if (!component) continue;
    // رقم النسخة داخل الصفحة: يجعل معرفات المكونات التفاعلية فريدة
    parts.push(component.blade(resolveLocalizedProps(instance.props ?? {}, locale), { ...context, index: parts.length }));
  }
  // وحدة الدعم المباشر: زر المحادثة يظهر في كل صفحة منشورة عند تفعيلها.
  // includeIf يعني أن غياب القالب الجزئي لا يكسر الصفحة أبداً.
  if (modules.chat) {
    parts.push("@includeIf('builder::chat.widget')");
  }
  const body = parts.length ? parts.join('\n\n') : '{{-- صفحة فارغة --}}';
  const langSections = bilingual
    ? `@section('lang', '${locale}')\n@section('dir', '${locale === 'en' ? 'ltr' : 'rtl'}')\n`
    : '';
  return `@extends(${layout})
@section('title', ${title})
${langSections}${metaSection(page, locale, slug, bilingual)}@section('content')
${body}
@endsection
`;
}
