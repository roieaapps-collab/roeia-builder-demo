// Roeia Builder — أدوات إدارة الصفحات
// دوال نقية لتنظيف الروابط وإنشاء صفحات جديدة ونسخها، تعمل في المحرر والاختبارات.

import { getComponent } from './components.js';
import { normalizeSeo, pageLocales } from './locales.js';

export function cleanSlug(value) {
  const slug = String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'home';
}

export function uniqueSlug(base, existingSlugs = []) {
  const taken = new Set((existingSlugs || []).map((slug) => cleanSlug(slug)));
  const first = cleanSlug(base);
  if (!taken.has(first)) return first;
  for (let i = 2; i < 1000; i += 1) {
    const candidate = `${first}-${i}`;
    if (!taken.has(candidate)) return candidate;
  }
  return `${first}-${Date.now().toString(36)}`;
}

export function normalizePage(saved) {
  if (!saved || !Array.isArray(saved.components)) return null;
  return {
    title: typeof saved.title === 'string' && saved.title.trim() ? saved.title : 'صفحة جديدة',
    title_en: typeof saved.title_en === 'string' ? saved.title_en : '',
    slug: cleanSlug(saved.slug || 'home'),
    locales: pageLocales(saved),
    seo: normalizeSeo(saved.seo),
    components: saved.components
      .filter((component) => component && getComponent(component.type))
      .map((component) => ({
        uid: typeof component.uid === 'string' && component.uid ? component.uid : `c${Math.random().toString(36).slice(2, 10)}`,
        type: component.type,
        props: component.props && typeof component.props === 'object' ? JSON.parse(JSON.stringify(component.props)) : {},
      })),
  };
}

export function createBlankPage(existingSlugs = []) {
  return {
    title: 'صفحة جديدة',
    title_en: '',
    slug: uniqueSlug('page', existingSlugs),
    locales: ['ar'],
    seo: normalizeSeo(null),
    components: [],
  };
}

export function duplicatePageData(page, existingSlugs = []) {
  const source = normalizePage(page) || createBlankPage(existingSlugs);
  const copy = JSON.parse(JSON.stringify(source));
  copy.slug = uniqueSlug(`${source.slug}-copy`, existingSlugs);
  copy.title = `${source.title} نسخة`;
  copy.components = copy.components.map((component) => ({
    ...component,
    uid: `c${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`,
  }));
  return copy;
}

export function pageMeta(page, updatedAt = null) {
  const normalized = normalizePage(page) || createBlankPage();
  return {
    slug: normalized.slug,
    title: normalized.title,
    components_count: normalized.components.length,
    updated_at: updatedAt,
  };
}

// ---------- سجل النسخ ----------

// رابط نقطة سجل النسخ على الخادم: القائمة، أو نسخة، أو فرقها، أو استعادتها.
export function versionsEndpoint(pagesUrl, slug, version = null, action = null) {
  const base = `${String(pagesUrl || '').replace(/\/+$/, '')}/${encodeURIComponent(cleanSlug(slug))}/versions`;
  if (version === null || version === undefined) return base;
  return action ? `${base}/${Number(version)}/${action}` : `${base}/${Number(version)}`;
}

function componentCountLabel(count) {
  const n = Number(count) || 0;
  if (n === 1) return 'مكون واحد';
  if (n === 2) return 'مكونان';
  if (n >= 3 && n <= 10) return `${n} مكونات`;
  return `${n} مكوناً`;
}

// نص عربي واضح يلخص فرق نسخة عن المنشورة حالياً.
export function versionDiffSummary(diff) {
  const added = Number(diff?.added) || 0;
  const removed = Number(diff?.removed) || 0;
  const changed = Number(diff?.changed) || 0;
  const titleChanged = diff?.title_changed === true;
  if (!added && !removed && !changed && !titleChanged) {
    return 'مطابقة للنسخة المنشورة حالياً';
  }
  const parts = [];
  if (added) parts.push(`أُضيف ${componentCountLabel(added)}`);
  if (removed) parts.push(`حُذف ${componentCountLabel(removed)}`);
  if (changed) parts.push(`تغيّر ${componentCountLabel(changed)}`);
  if (titleChanged) parts.push('تغيّر عنوان الصفحة');
  return `مقارنة بالمنشورة حالياً: ${parts.join('، ')}`;
}

export function sortPagesByUpdated(pages = []) {
  return [...pages].sort((a, b) => {
    const aTime = a?.updated_at ? Date.parse(a.updated_at) : 0;
    const bTime = b?.updated_at ? Date.parse(b.updated_at) : 0;
    if (bTime !== aTime) return bTime - aTime;
    return String(a?.title || '').localeCompare(String(b?.title || ''), 'ar');
  });
}
