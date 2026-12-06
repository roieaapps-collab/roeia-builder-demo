// Roeia Builder — تعريفات المكونات
// كل مكون له: حقول تحرير، قيم افتراضية، عرض للمعاينة (render)، وكود Blade نظيف (blade).

import { bookingBinding, effectiveProductModel, moduleEnabled } from './modules.js';
import { normalizeFormFields, normalizeFormKey, defaultFormFields } from './forms.js';

// ---------- أدوات الهروب الآمن ----------

// هروب HTML/خصائص: بجانب العلامات المعتادة نُرمّز الأقواس المعقوفة و@
// (عندما يتبعها حرف) ككيانات HTML، حتى لا يفسّر مترجم Blade أي قيمة
// داخل خاصية (href/alt/...) كتعبير {{ }} أو توجيه @if عند تجميع الصفحة.
// المتصفح يفك الكيانات فيعيد القيمة الأصلية تماماً.
export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/\{/g, '&#123;')
    .replace(/\}/g, '&#125;')
    .replace(/@(?=[A-Za-z_])/g, '&#64;');
}

export const escapeAttr = escapeHtml;

// هروب نص داخل سلسلة Blade أحادية الاقتباس: الشرطة المائلة ثم الاقتباس المفرد
export function escapeBladeString(value) {
  return String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');
}

// تعبير PHP آمن يحمل النص حرفياً داخل Blade.
// النص النظيف يبقى سلسلة أحادية الاقتباس كما كان دائماً.
// أما النص الذي يحتوي تسلسلات قد يفسّرها مترجم Blade خارج السلسلة
// (إغلاق تعبير }}، أو {!!، أو توجيه @if، أو وسم <?php، أو اقتباس مزدوج
// يكسر خاصية مكوّن) فتُفصل حروفه الخطرة وتُكتب بـ chr() حتى يصل النص
// إلى المتصفح كما هو دون أن ينفّذ أي جزء منه ككود.
export function bladeStringExpr(value) {
  const text = String(value ?? '');
  if (!/[{}"]/.test(text) && !/@[A-Za-z_]/.test(text) && !text.includes('<?')) {
    return `'${escapeBladeString(text)}'`;
  }
  const parts = [];
  let literal = '';
  const flush = () => {
    if (literal) {
      parts.push(`'${escapeBladeString(literal)}'`);
      literal = '';
    }
  };
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1] ?? '';
    const dangerous = ch === '{' || ch === '}' || ch === '"'
      || (ch === '@' && /[A-Za-z_]/.test(next))
      || (ch === '<' && next === '?');
    if (dangerous) {
      flush();
      parts.push(`chr(${ch.codePointAt(0)})`);
    } else {
      literal += ch;
    }
  }
  flush();
  return parts.length ? parts.join(' . ') : `''`;
}

// نص آمن داخل Blade: {{ '...' }}
export function bladeText(value) {
  return `{{ ${bladeStringExpr(value)} }}`;
}

// رابط آمن: نزيل حروف التحكم (المتصفح يتجاهلها داخل البروتوكول،
// فبدون إزالتها يمرّ "java\tscript:" كرابط خطر)، ونسمح فقط ببروتوكولات
// معروفة أو روابط نسبية. أي بروتوكول آخر يتحول إلى #.
function safeUrl(value) {
  const url = String(value ?? '').replace(/[\u0000-\u001F\u007F]/g, '').trim();
  if (!url) return '#';
  const scheme = url.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/);
  if (scheme && !['http', 'https', 'mailto', 'tel'].includes(scheme[1].toLowerCase())) {
    return '#';
  }
  return url;
}

// رابط صورة آمن: يسمح بصور data:image فقط (للصور الافتراضية المدمجة)
function safeImageUrl(value) {
  const url = String(value ?? '').replace(/[\u0000-\u001F\u007F]/g, '').trim();
  if (!url) return '#';
  if (/^data:image\/(svg\+xml|png|jpeg|webp|gif)[;,]/i.test(url)) return url;
  return safeUrl(url);
}

// صورة افتراضية مدمجة (SVG) تعمل دون اتصال حتى يستبدلها المستخدم بصورته
const PLACEHOLDER_PALETTES = [
  ['#0B1F4A', '#12306E', '#B4003A'],
  ['#12306E', '#0E5E52', '#FF6DB5'],
  ['#B4003A', '#7A0027', '#0B1F4A'],
  ['#0E5E52', '#0B1F4A', '#F5B544'],
];

export function placeholderImage(seed = 0) {
  const [a, b, c] = PLACEHOLDER_PALETTES[Math.abs(Number(seed) || 0) % PLACEHOLDER_PALETTES.length];
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='800' height='600' viewBox='0 0 800 600'>`
    + `<defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='${a}'/><stop offset='1' stop-color='${b}'/></linearGradient></defs>`
    + `<rect width='800' height='600' fill='url(#g)'/>`
    + `<circle cx='640' cy='120' r='180' fill='${c}' opacity='0.35'/>`
    + `<circle cx='120' cy='500' r='140' fill='#FFFFFF' opacity='0.12'/>`
    + `<rect x='250' y='240' width='300' height='120' rx='24' fill='#FFFFFF' opacity='0.14'/>`
    + `<circle cx='330' cy='300' r='26' fill='#FFFFFF' opacity='0.5'/>`
    + `<path d='M270 340 L360 290 L430 325 L490 295 L540 340 Z' fill='#FFFFFF' opacity='0.35'/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

// لون آمن للاستخدام داخل style: hex أو rgb/hsl أو اسم لون بسيط فقط
function safeColor(value) {
  const color = String(value ?? '').trim();
  if (!color) return '';
  if (/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(color)) return color;
  if (/^(rgb|hsl)a?\([\d\s.,%]+\)$/i.test(color)) return color;
  if (/^[a-z]+$/i.test(color)) return color;
  return '';
}

// لون التمييز مع قيمة احتياطية عند غياب لون صالح
function accentOf(props) {
  return safeColor(props.accent) || '#B4003A';
}

function paddingOf(props) {
  const n = Number(props.paddingY ?? 64);
  if (!Number.isFinite(n)) return 64;
  return Math.min(200, Math.max(0, Math.round(n)));
}

function alignOf(props, fallback = 'start') {
  return ['start', 'center', 'end'].includes(props.align) ? props.align : fallback;
}

// خصائص style المشتركة (خلفية، لون نص، مسافة علوية وسفلية)
function sectionStyle(props) {
  const parts = [];
  const bg = safeColor(props.bg);
  const text = safeColor(props.textColor);
  if (bg) parts.push(`background-color:${bg}`);
  if (text) parts.push(`color:${text}`);
  const py = paddingOf(props);
  parts.push(`padding-top:${py}px`, `padding-bottom:${py}px`);
  return parts.join(';');
}

function textColorClass(props) {
  return safeColor(props.textColor) ? ' rb-has-text-color' : '';
}

function multilineHtml(value) {
  return escapeHtml(value).replace(/\n/g, '<br>');
}

function linesOf(value) {
  return String(value ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

// كلاسات Tailwind للمحاذاة داخل Blade (الصفحة RTL: البداية = اليمين)
function bladeAlignClass(props, fallback = 'start') {
  const align = alignOf(props, fallback);
  if (align === 'center') return 'text-center';
  if (align === 'end') return 'text-left';
  return 'text-right';
}

function bladeJustifyClass(props, fallback = 'start') {
  const align = alignOf(props, fallback);
  if (align === 'center') return 'justify-center';
  if (align === 'end') return 'justify-end';
  return 'justify-start';
}

function bladeHeadingColor(props) {
  return safeColor(props.textColor) ? '' : ' text-[#0B1F4A]';
}

function bladeMutedColor(props) {
  return safeColor(props.textColor) ? ' opacity-80' : ' text-slate-600';
}

// ---------- ربط البيانات الحقيقية ----------

export const DATA_SOURCE_FIELD = {
  key: 'dataSource',
  label: 'مصدر المحتوى',
  type: 'select',
  default: 'manual',
  options: [
    { value: 'manual', label: 'يدوي' },
    { value: 'database', label: 'من قاعدة البيانات' },
  ],
};

export const DATA_ORDER_FIELD = {
  key: 'order',
  label: 'ترتيب العرض',
  type: 'select',
  default: 'latest',
  options: [
    { value: 'latest', label: 'الأحدث أولاً' },
    { value: 'oldest', label: 'الأقدم أولاً' },
    { value: 'title', label: 'حسب العنوان' },
  ],
  visibleWhen: { key: 'dataSource', value: 'database' },
};

const DEFAULT_MODEL_LABELS = {
  products: 'المنتجات',
  'store-products': 'منتجات المتجر',
  articles: 'المقالات',
};

export function safeModelKey(value, fallback = 'products') {
  const key = String(value ?? '').trim().toLowerCase();
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(key) ? key : fallback;
}

// رابط صفحة آمن للاستخدام داخل الروابط المولدة (فارغ عند أي قيمة غريبة)
export function safePageSlug(value) {
  const slug = String(value ?? '').trim().toLowerCase();
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ? slug : '';
}

export function safeLimit(value, fallback = 8) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(24, Math.max(1, Math.round(number)));
}

export function safeOrder(value) {
  return ['latest', 'oldest', 'title'].includes(value) ? value : 'latest';
}

export function isDatabaseMode(props) {
  return props?.dataSource === 'database';
}

export function modelLabelFor(props, context = {}, fallbackKey = 'products') {
  const key = safeModelKey(props?.model, fallbackKey);
  const models = Array.isArray(context?.models) ? context.models : [];
  const found = models.find((model) => safeModelKey(model?.key, '') === key);
  if (found?.label) return String(found.label);
  return DEFAULT_MODEL_LABELS[key] || key;
}

function dataBadgeHtml(props, context, fallbackKey) {
  return `<p class="rb-c-data-badge">بيانات حقيقية من: ${escapeHtml(modelLabelFor(props, context, fallbackKey))}</p>`;
}

function dynamicBladeTag(componentName, props, fallbackKey, defaultButtonText, modelOverride) {
  const model = modelOverride !== undefined ? safeModelKey(modelOverride, fallbackKey) : safeModelKey(props?.model, fallbackKey);
  const limit = safeLimit(props?.limit, 8);
  const order = safeOrder(props?.order);
  const buttonText = String(props?.buttonText || defaultButtonText);
  return `<x-builder::${componentName} model="${model}" limit="${limit}" order="${order}" :button-text="${bladeStringExpr(buttonText)}" />`;
}

// ---------- أدوات المكونات التفاعلية (المرحلة السابعة) ----------
// كل دالة هنا لها مقابل مطابق في BladeEscaper.php حتى يبقى ناتج
// JavaScript وPHP متطابقاً بايت ببايت. السكربتات المولّدة ثابتة
// النص تماماً ولا تحمل أي نص من المستخدم: تمرر لها الأرقام
// والمعرفات المنظفة فقط عبر سمات data-*.

export function listOf(props, key) {
  return Array.isArray(props?.[key]) ? props[key] : [];
}

export function itemProp(item, key) {
  return item && typeof item === 'object' ? item[key] : undefined;
}

// عدد صحيح منظف داخل حدود: الغائب وغير الرقمي يرجعان للقيمة الاحتياطية
export function safeInt(value, fallback, min, max) {
  const number = Number(value ?? NaN);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, Math.round(number)));
}

export function isYes(value) {
  return value === 'yes';
}

// نص داخل خاصية بعد قصّه: فارغ يعني لا محتوى يستحق العرض
function hasText(value) {
  return String(value ?? '').trim() !== '';
}

// تاريخ ووقت العد التنازلي: يقبل YYYY-MM-DDTHH:MM(:SS) ويتحقق من
// صحة التاريخ فعلياً (أيام الشهر والسنة الكبيسة) ثم يعيد الصيغة
// الموحدة 'YYYY-MM-DD HH:MM:SS' أو فارغاً عند أي قيمة غير سليمة.
export function parseCountdownTarget(value) {
  const text = String(value ?? '').trim();
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (!match) return '';
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = match[6] === undefined ? 0 : Number(match[6]);
  if (year < 1970 || year > 2100 || month < 1 || month > 12) return '';
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysInMonth = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
  if (day < 1 || day > daysInMonth || hour > 23 || minute > 59 || second > 59) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${match[1]}-${pad(month)}-${pad(day)} ${pad(hour)}:${pad(minute)}:${pad(second)}`;
}

// المتبقي للعد التنازلي في المعاينة (وقت محلي): أصفار عند الانتهاء
export function countdownParts(target) {
  const normalized = parseCountdownTarget(target);
  if (!normalized) return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
  const [datePart, timePart] = normalized.split(' ');
  const [y, mo, d] = datePart.split('-').map(Number);
  const [h, mi, s] = timePart.split(':').map(Number);
  const diff = Math.max(0, Math.floor((new Date(y, mo - 1, d, h, mi, s).getTime() - Date.now()) / 1000));
  return {
    days: Math.floor(diff / 86400),
    hours: Math.floor((diff % 86400) / 3600),
    minutes: Math.floor((diff % 3600) / 60),
    seconds: diff % 60,
    expired: diff <= 0,
  };
}

// تضمين الفيديو الآمن: يوتيوب وفيميو بمعرفات مُتحقق منها فقط،
// وMP4 برابط آمن. أي مضيف أو صيغة أخرى تعيد null فتظهر رسالة بديلة.
export function videoEmbed(provider, url) {
  const raw = String(url ?? '').replace(/[\u0000-\u001F\u007F]/g, '').trim();
  if (!raw) return null;
  if (provider === 'mp4') {
    const src = safeUrl(raw);
    return src !== '#' && /\.mp4($|[?#])/i.test(raw) ? { kind: 'video', src } : null;
  }
  if (provider !== 'youtube' && provider !== 'vimeo') return null;
  const hostMatch = raw.match(/^https?:\/\/([^/?#]+)/i);
  let rest = raw;
  let host = '';
  if (hostMatch) {
    host = hostMatch[1].toLowerCase().replace(/:\d+$/, '').replace(/\.$/, '');
    rest = raw.slice(hostMatch[0].length);
  }
  if (provider === 'youtube') {
    let id = '';
    if (!host && /^[A-Za-z0-9_-]{6,20}$/.test(raw)) id = raw;
    else if (host === 'youtu.be') id = (rest.match(/^\/([A-Za-z0-9_-]{6,20})(?![A-Za-z0-9_-])/) || [])[1] || '';
    else if (['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com'].includes(host)) {
      id = (rest.match(/[?&]v=([A-Za-z0-9_-]{6,20})(?![A-Za-z0-9_-])/) || rest.match(/\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{6,20})(?![A-Za-z0-9_-])/) || [])[1] || '';
    }
    return id ? { kind: 'iframe', src: `https://www.youtube-nocookie.com/embed/${id}` } : null;
  }
  let id = '';
  if (!host && /^\d{6,12}$/.test(raw)) id = raw;
  else if (host === 'vimeo.com' || host === 'www.vimeo.com') id = (rest.match(/\/(\d{6,12})(?!\d)/) || [])[1] || '';
  else if (host === 'player.vimeo.com') id = (rest.match(/\/video\/(\d{6,12})(?!\d)/) || [])[1] || '';
  return id ? { kind: 'iframe', src: `https://player.vimeo.com/video/${id}` } : null;
}

// تنسيق إحداثية مضروبة في مليون كعدد صحيح: ست خانات عشرية ثابتة
// بحساب صحيح فقط حتى يتطابق الناتج بين JavaScript وPHP تماماً.
function formatMicro(micro) {
  const sign = micro < 0 ? '-' : '';
  const abs = Math.abs(micro);
  return `${sign}${Math.floor(abs / 1000000)}.${String(abs % 1000000).padStart(6, '0')}`;
}

// رابط تضمين خريطة OpenStreetMap من خطوط الطول والعرض والتكبير،
// أو فارغ عند إحداثيات غير سليمة. لا يحتاج أي مفتاح API.
export function mapEmbed(lat, lng, zoom) {
  const latNumber = Number(typeof lat === 'string' && lat.trim() === '' ? NaN : (lat ?? NaN));
  const lngNumber = Number(typeof lng === 'string' && lng.trim() === '' ? NaN : (lng ?? NaN));
  if (!Number.isFinite(latNumber) || !Number.isFinite(lngNumber)) return '';
  if (latNumber < -90 || latNumber > 90 || lngNumber < -180 || lngNumber > 180) return '';
  const latMicro = Math.round(latNumber * 1000000);
  const lngMicro = Math.round(lngNumber * 1000000);
  const level = safeInt(zoom, 12, 1, 19);
  const halfLng = Math.round(180000000 / 2 ** level);
  const halfLat = Math.round(90000000 / 2 ** level);
  const minLng = Math.max(-180000000, lngMicro - halfLng);
  const maxLng = Math.min(180000000, lngMicro + halfLng);
  const minLat = Math.max(-90000000, latMicro - halfLat);
  const maxLat = Math.min(90000000, latMicro + halfLat);
  const bbox = [minLng, minLat, maxLng, maxLat].map(formatMicro).join('%2C');
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${formatMicro(latMicro)}%2C${formatMicro(lngMicro)}`;
}

// روابط عمود في القائمة الضخمة: كل سطر «الاسم | الرابط»
// وبدون الفاصل يكون السطر اسماً بلا رابط. حد أقصى 12 رابطاً.
export function parseMegaLinks(text) {
  const links = [];
  for (const line of linesOf(text)) {
    const idx = line.indexOf('|');
    const label = idx >= 0 ? line.slice(0, idx).trim() : line;
    const url = idx >= 0 ? line.slice(idx + 1).trim() : '#';
    if (!label) continue;
    links.push({ label, url });
    if (links.length >= 12) break;
  }
  return links;
}

// منصات التواصل المعروفة: اسم عربي وأيقونة SVG بخطوط بسيطة
export const SOCIAL_PLATFORMS = {
  x: { label: 'منصة إكس', paths: '<path d="M4 4l16 16"/><path d="M20 4L4 20"/>' },
  facebook: { label: 'فيسبوك', paths: '<path d="M15 4h-2.5A3.5 3.5 0 0 0 9 7.5V10H6.5v3H9v7h3v-7h2.6l.4-3H12V7.8c0-.5.4-.8.9-.8H15z"/>' },
  instagram: { label: 'إنستغرام', paths: '<rect x="4" y="4" width="16" height="16" rx="4.5"/><circle cx="12" cy="12" r="3.6"/><circle cx="17" cy="7" r="0.8" fill="currentColor"/>' },
  youtube: { label: 'يوتيوب', paths: '<rect x="3" y="6" width="18" height="12" rx="3.5"/><path d="M10.5 9.5l4.5 2.5-4.5 2.5z"/>' },
  tiktok: { label: 'تيك توك', paths: '<path d="M9 12.5a3.5 3.5 0 1 0 3.5 3.5V5"/><path d="M12.5 5c.4 2.2 1.9 3.7 4.5 4"/>' },
  linkedin: { label: 'لينكدإن', paths: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 11v5"/><circle cx="8" cy="8" r="0.9" fill="currentColor"/><path d="M12 16v-3a2 2 0 0 1 4 0v3"/>' },
  whatsapp: { label: 'واتساب', paths: '<path d="M21 11.5a8.5 8.5 0 0 1-12.4 7.5L3 21l2-5.4A8.5 8.5 0 1 1 21 11.5z"/><path d="M9 9.5c.5 2.5 3 5 5.5 5.5l1-1.5 2.5 1c-.3 1.2-1.2 2-2.5 2C11 16 8 13 7.5 8.5c0-1.3.8-2.2 2-2.5l1 2.5z"/>' },
  telegram: { label: 'تيليغرام', paths: '<path d="M21 4L3 11.5l5.5 2L10 19l3-3.5 4.5 3.5z"/><path d="M8.5 13.5L21 4"/>' },
  snapchat: { label: 'سناب شات', paths: '<path d="M12 4a5 5 0 0 1 5 5c0 2 .8 3 1.8 3.6.6.4.4 1.3-.3 1.6-.9.4-1.5.5-2 .9-.4.3-.5.9-.9 1.1-.5.3-1.1-.2-2.6-.2s-2.1.5-2.6.2c-.4-.2-.5-.8-.9-1.1-.5-.4-1.1-.5-2-.9-.7-.3-.9-1.2-.3-1.6C6.2 12 7 11 7 9a5 5 0 0 1 5-5z"/>' },
  website: { label: 'الموقع الإلكتروني', paths: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.5 2.6 3.8 5.7 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3z"/>' },
};

export function socialPlatform(key) {
  return SOCIAL_PLATFORMS[key] || null;
}

function socialIconSvg(paths) {
  return `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

// رقم نسخة المكون داخل الصفحة: يجعل معرفات العناصر التفاعلية فريدة
function instanceIndex(context) {
  const index = Number(context?.index);
  return Number.isFinite(index) && index >= 0 ? Math.floor(index) : 0;
}

// سكربت السلايدر: تمرير انسيابي باللمس، أسهم ونقاط، تشغيل تلقائي
// يتوقف عند المرور أو التركيز أو تقليل الحركة.
function sliderScript(id) {
  return `<script>(function(){var root=document.getElementById('${id}');if(!root)return;var track=root.querySelector('[data-rb-track]');var slides=root.querySelectorAll('[data-rb-slide]');var dots=root.querySelectorAll('[data-rb-dot]');var prev=root.querySelector('[data-rb-prev]');var next=root.querySelector('[data-rb-next]');var index=0;var timer=null;var reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;function mark(){dots.forEach(function(d,j){d.style.backgroundColor=j===index?root.getAttribute('data-accent'):'';d.setAttribute('aria-current',j===index?'true':'false');});}function go(i){if(!slides.length)return;index=(i+slides.length)%slides.length;slides[index].scrollIntoView({behavior:reduced?'auto':'smooth',inline:'start',block:'nearest'});mark();}function play(){if(timer||reduced||root.getAttribute('data-autoplay')!=='1')return;var s=parseInt(root.getAttribute('data-interval'),10)||5;timer=setInterval(function(){go(index+1);},s*1000);}function stop(){if(timer){clearInterval(timer);timer=null;}}if(prev)prev.addEventListener('click',function(){go(index-1);});if(next)next.addEventListener('click',function(){go(index+1);});dots.forEach(function(d,j){d.addEventListener('click',function(){go(j);});});if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){index=Array.prototype.indexOf.call(slides,e.target);mark();}});},{root:track,threshold:0.6});slides.forEach(function(s){io.observe(s);});}root.addEventListener('mouseenter',stop);root.addEventListener('mouseleave',play);root.addEventListener('focusin',stop);root.addEventListener('focusout',play);document.addEventListener('visibilitychange',function(){if(document.hidden)stop();else play();});mark();play();})();</script>`;
}

// ---------- أيقونات SVG بسيطة ----------

function icon(paths) {
  return `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

const ICONS = {
  header: icon('<rect x="3" y="3" width="18" height="6" rx="1.5"/><line x1="3" y1="14" x2="14" y2="14"/><line x1="3" y1="19" x2="10" y2="19"/>'),
  hero: icon('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M4 18l5-4 4 3 3-2 4 3"/>'),
  services: icon('<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>'),
  features: icon('<path d="M4 6l2 2 4-4"/><path d="M4 12l2 2 4-4"/><path d="M4 18l2 2 4-4"/><line x1="13" y1="6" x2="20" y2="6"/><line x1="13" y1="12" x2="20" y2="12"/><line x1="13" y1="18" x2="20" y2="18"/>'),
  pricing: icon('<path d="M3 3h8l10 10-8 8L3 11z"/><circle cx="8" cy="8" r="1.6"/>'),
  products: icon('<path d="M5 8h14l-1.2 11a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z"/><path d="M8.5 10V6a3.5 3.5 0 0 1 7 0v4"/>'),
  articles: icon('<path d="M5 4h11l3 3v13H5z"/><path d="M16 4v3h3"/><line x1="8.5" y1="11" x2="15.5" y2="11"/><line x1="8.5" y1="15" x2="15.5" y2="15"/>'),
  courses: icon('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 18V5.5"/><path d="m10.5 8.5 4.5 2.5-4.5 2.5z"/>'),
  gallery: icon('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.8"/><path d="M3 17l5-5 4 4 3-3 6 6"/>'),
  team: icon('<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.8-3 2.8-4.5 5.5-4.5s4.7 1.5 5.5 4.5"/><circle cx="17" cy="9" r="2.6"/><path d="M16.2 14.6c2.2.3 3.7 1.7 4.3 4.4"/>'),
  stats: icon('<line x1="4" y1="20" x2="20" y2="20"/><rect x="6" y="12" width="3" height="8"/><rect x="11" y="8" width="3" height="12"/><rect x="16" y="4" width="3" height="16"/>'),
  'price-list': icon('<line x1="4" y1="6" x2="13" y2="6"/><line x1="4" y1="12" x2="13" y2="12"/><line x1="4" y1="18" x2="13" y2="18"/><circle cx="18.5" cy="6" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/><circle cx="18.5" cy="18" r="1.3"/>'),
  steps: icon('<path d="M4 20h4v-4h4v-4h4V8h4"/>'),
  booking: icon('<rect x="3" y="5" width="18" height="16" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="8" y1="3" x2="8" y2="7"/><line x1="16" y1="3" x2="16" y2="7"/><path d="M9 15.5l2 2 4-4"/>'),
  testimonials: icon('<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>'),
  faq: icon('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.2a2.6 2.6 0 1 1 3.9 2.3c-.9.4-1.4 1-1.4 2"/><circle cx="12" cy="17.2" r="0.6" fill="currentColor"/>'),
  contact: icon('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/>'),
  footer: icon('<rect x="3" y="15" width="18" height="6" rx="1.5"/><line x1="3" y1="5" x2="14" y2="5"/><line x1="3" y1="10" x2="10" y2="10"/>'),
  'custom-form': icon('<rect x="4" y="3" width="16" height="18" rx="2"/><line x1="8" y1="8" x2="16" y2="8"/><line x1="8" y1="12" x2="16" y2="12"/><path d="M8 16.5l2 2 4-4"/>'),
  'language-switcher': icon('<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3z"/>'),
  slider: icon('<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 10l-2 2 2 2"/><path d="M16 10l2 2-2 2"/><circle cx="9" cy="20" r="0.8" fill="currentColor"/><circle cx="12" cy="20" r="0.8" fill="currentColor"/><circle cx="15" cy="20" r="0.8" fill="currentColor"/>'),
  video: icon('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10.5 9.5l4.5 2.5-4.5 2.5z"/>'),
  countdown: icon('<circle cx="12" cy="13" r="7.5"/><path d="M12 9.5V13l2.5 1.5"/><path d="M9.5 3h5"/>'),
  popup: icon('<rect x="4" y="6" width="16" height="13" rx="2"/><path d="M4 10h16"/><path d="M17.5 3.5l3 3"/><path d="M20.5 3.5l-3 3"/>'),
  'mega-menu': icon('<rect x="3" y="3" width="18" height="5" rx="1.5"/><line x1="7" y1="12" x2="7" y2="20"/><line x1="12" y1="12" x2="12" y2="20"/><line x1="17" y1="12" x2="17" y2="20"/>'),
  tabs: icon('<path d="M4 6a2 2 0 0 1 2-2h4l2 3h6a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><line x1="4" y1="11" x2="20" y2="11"/>'),
  accordion: icon('<rect x="4" y="4" width="16" height="5" rx="1.5"/><rect x="4" y="11" width="16" height="5" rx="1.5"/><path d="M8 18.5h8"/>'),
  'logo-strip': icon('<rect x="3" y="9" width="5" height="6" rx="1.5"/><rect x="10" y="9" width="5" height="6" rx="1.5"/><path d="M18 9.5l2.5 2.5L18 14.5"/>'),
  'testimonial-slider': icon('<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/><path d="M4 20h16"/>'),
  map: icon('<path d="M12 21s-6.5-5.3-6.5-10A6.5 6.5 0 0 1 12 4.5 6.5 6.5 0 0 1 18.5 11C18.5 15.7 12 21 12 21z"/><circle cx="12" cy="11" r="2.3"/>'),
  'social-bar': icon('<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.2 10.8l7.6-3.6"/><path d="M8.2 13.2l7.6 3.6"/>'),
  newsletter: icon('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/><path d="M16.5 16.5l2 2 3.5-3.5"/>'),
};

// ---------- المكونات ----------

const header = {
  id: 'header',
  name: 'هيدر',
  category: 'هيكل الصفحة',
  icon: ICONS.header,
  fields: [
    { key: 'logoText', label: 'اسم الشركة', type: 'text', default: 'شركتنا' },
    { key: 'ctaText', label: 'نص الزر', type: 'text', default: 'اطلب عرض سعر' },
    { key: 'ctaUrl', label: 'رابط الزر', type: 'url', default: '#contact' },
    {
      key: 'links', label: 'روابط القائمة', type: 'list',
      itemFields: [
        { key: 'label', label: 'اسم الرابط', type: 'text' },
        { key: 'url', label: 'الرابط', type: 'url' },
      ],
      default: [
        { label: 'الرئيسية', url: '#' },
        { label: 'خدماتنا', url: '#services' },
        { label: 'الأسعار', url: '#pricing' },
        { label: 'تواصل معنا', url: '#contact' },
      ],
    },
  ],
  defaults: { paddingY: 16, align: 'start' },
  render(props) {
    const links = (props.links || [])
      .map((link) => `<a class="rb-c-nav-link" href="${escapeAttr(safeUrl(link.url))}">${escapeHtml(link.label)}</a>`)
      .join('');
    return `<header class="rb-c-section rb-c-header rb-align-${alignOf(props)}${textColorClass(props)}" style="${escapeAttr(sectionStyle(props))}">
  <div class="rb-c-container rb-c-header-inner">
    <span class="rb-c-logo">${escapeHtml(props.logoText)}</span>
    <nav class="rb-c-nav">${links}</nav>
    <a class="rb-c-btn rb-c-btn-primary rb-c-btn-small" href="${escapeAttr(safeUrl(props.ctaUrl))}">${escapeHtml(props.ctaText)}</a>
  </div>
</header>`;
  },
  blade(props) {
    const links = (props.links || [])
      .map((link) => `            <a href="${escapeAttr(safeUrl(link.url))}" class="text-sm font-medium${bladeMutedColor(props)} hover:text-[#B4003A]">${bladeText(link.label)}</a>`)
      .join('\n');
    return `<header class="${bladeAlignClass(props)}" style="${escapeAttr(sectionStyle(props))}">
    <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4">
        <span class="text-xl font-bold${bladeHeadingColor(props)}">${bladeText(props.logoText)}</span>
        <nav class="flex flex-wrap items-center gap-5">
${links}
        </nav>
        <a href="${escapeAttr(safeUrl(props.ctaUrl))}" class="inline-block rounded-xl bg-[#B4003A] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90">${bladeText(props.ctaText)}</a>
    </div>
</header>`;
  },
};

const hero = {
  id: 'hero',
  name: 'القسم الرئيسي',
  category: 'أقسام رئيسية',
  icon: ICONS.hero,
  fields: [
    { key: 'title', label: 'العنوان الرئيسي', type: 'text', default: 'نبني حضورك الرقمي بثقة' },
    { key: 'subtitle', label: 'نص توضيحي', type: 'textarea', default: 'نساعد الشركات على النمو من خلال مواقع وتطبيقات سريعة وآمنة، وتجربة استخدام مدروسة من أول خطوة حتى الإطلاق.' },
    { key: 'primaryBtnText', label: 'نص الزر الأساسي', type: 'text', default: 'ابدأ مشروعك' },
    { key: 'primaryBtnUrl', label: 'رابط الزر الأساسي', type: 'url', default: '#contact' },
    { key: 'secondaryBtnText', label: 'نص الزر الثاني', type: 'text', default: 'شاهد أعمالنا' },
    { key: 'secondaryBtnUrl', label: 'رابط الزر الثاني', type: 'url', default: '#services' },
    { key: 'image', label: 'الصورة', type: 'image', default: placeholderImage(0) },
  ],
  defaults: { paddingY: 80, align: 'start' },
  render(props) {
    const secondary = props.secondaryBtnText
      ? `<a class="rb-c-btn rb-c-btn-ghost" href="${escapeAttr(safeUrl(props.secondaryBtnUrl))}">${escapeHtml(props.secondaryBtnText)}</a>`
      : '';
    const image = props.image
      ? `<div class="rb-c-hero-media"><img src="${escapeAttr(safeImageUrl(props.image))}" alt="${escapeAttr(props.title)}" loading="lazy"></div>`
      : '';
    return `<section class="rb-c-section rb-c-hero rb-align-${alignOf(props)}${textColorClass(props)}" style="${escapeAttr(sectionStyle(props))}">
  <div class="rb-c-container rb-c-hero-inner">
    <div class="rb-c-hero-text">
      <h1 class="rb-c-hero-title">${escapeHtml(props.title)}</h1>
      <p class="rb-c-subtitle">${multilineHtml(props.subtitle)}</p>
      <div class="rb-c-btn-row">
        <a class="rb-c-btn rb-c-btn-primary" href="${escapeAttr(safeUrl(props.primaryBtnUrl))}">${escapeHtml(props.primaryBtnText)}</a>
        ${secondary}
      </div>
    </div>
    ${image}
  </div>
</section>`;
  },
  blade(props) {
    const secondary = props.secondaryBtnText
      ? `\n                <a href="${escapeAttr(safeUrl(props.secondaryBtnUrl))}" class="inline-block rounded-xl border border-slate-300 px-6 py-3 font-semibold${bladeHeadingColor(props)} hover:border-[#B4003A] hover:text-[#B4003A]">${bladeText(props.secondaryBtnText)}</a>`
      : '';
    const image = props.image
      ? `\n        <div>\n            <img src="${escapeAttr(safeImageUrl(props.image))}" alt="${escapeAttr(props.title)}" class="w-full rounded-2xl object-cover shadow-lg" loading="lazy">\n        </div>`
      : '';
    return `<section class="${bladeAlignClass(props)}" style="${escapeAttr(sectionStyle(props))}">
    <div class="mx-auto grid max-w-6xl items-center gap-10 px-4 md:grid-cols-2">
        <div>
            <h1 class="text-3xl font-bold leading-snug md:text-4xl${bladeHeadingColor(props)}">${bladeText(props.title)}</h1>
            <p class="mt-4 text-base leading-relaxed${bladeMutedColor(props)}">${bladeText(props.subtitle)}</p>
            <div class="mt-6 flex flex-wrap gap-3 ${bladeJustifyClass(props)}">
                <a href="${escapeAttr(safeUrl(props.primaryBtnUrl))}" class="inline-block rounded-xl bg-[#B4003A] px-6 py-3 font-semibold text-white hover:opacity-90">${bladeText(props.primaryBtnText)}</a>${secondary}
            </div>
        </div>${image}
    </div>
</section>`;
  },
};

const services = {
  id: 'services',
  name: 'خدمات',
  category: 'أقسام رئيسية',
  icon: ICONS.services,
  fields: [
    { key: 'title', label: 'العنوان الرئيسي', type: 'text', default: 'خدماتنا' },
    { key: 'subtitle', label: 'نص توضيحي', type: 'textarea', default: 'حلول متكاملة تناسب احتياج عملك مهما كان حجمه' },
    {
      key: 'items', label: 'قائمة الخدمات', type: 'list',
      itemFields: [
        { key: 'title', label: 'اسم الخدمة', type: 'text' },
        { key: 'text', label: 'وصف الخدمة', type: 'textarea' },
      ],
      default: [
        { title: 'تصميم وتطوير المواقع', text: 'مواقع سريعة وآمنة بتصميم عصري يعكس هوية شركتك ويحوّل الزوار إلى عملاء.' },
        { title: 'تطوير تطبيقات الجوال', text: 'تطبيقات أندرويد وآيفون بأداء عالٍ وتجربة استخدام سلسة من أول شاشة.' },
        { title: 'المتاجر الإلكترونية', text: 'متاجر متكاملة مع الدفع والشحن وإدارة المنتجات والطلبات بسهولة.' },
      ],
    },
  ],
  defaults: { paddingY: 64, align: 'center' },
  render(props) {
    const cards = (props.items || [])
      .map((item, index) => `<article class="rb-c-card">
        <span class="rb-c-card-badge">${index + 1}</span>
        <h3 class="rb-c-card-title">${escapeHtml(item.title)}</h3>
        <p class="rb-c-card-text">${multilineHtml(item.text)}</p>
      </article>`)
      .join('\n      ');
    return `<section class="rb-c-section rb-c-services rb-align-${alignOf(props, 'center')}${textColorClass(props)}" style="${escapeAttr(sectionStyle(props))}">
  <div class="rb-c-container">
    <h2 class="rb-c-title">${escapeHtml(props.title)}</h2>
    <p class="rb-c-subtitle rb-c-subtitle-center">${multilineHtml(props.subtitle)}</p>
    <div class="rb-c-grid rb-c-grid-3">
      ${cards}
    </div>
  </div>
</section>`;
  },
  blade(props) {
    const cards = (props.items || [])
      .map((item, index) => `        <article class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <span class="flex h-10 w-10 items-center justify-center rounded-full bg-[#0B1F4A] font-bold text-white">${index + 1}</span>
            <h3 class="mt-4 text-lg font-bold${bladeHeadingColor(props)}">${bladeText(item.title)}</h3>
            <p class="mt-2 text-sm leading-relaxed${bladeMutedColor(props)}">${bladeText(item.text)}</p>
        </article>`)
      .join('\n');
    return `<section class="${bladeAlignClass(props, 'center')}" style="${escapeAttr(sectionStyle(props))}">
    <div class="mx-auto max-w-6xl px-4">
        <h2 class="text-3xl font-bold${bladeHeadingColor(props)}">${bladeText(props.title)}</h2>
        <p class="mx-auto mt-3 max-w-2xl leading-relaxed${bladeMutedColor(props)}">${bladeText(props.subtitle)}</p>
        <div class="mt-10 grid gap-6 text-right md:grid-cols-3">
${cards}
        </div>
    </div>
</section>`;
  },
};

const features = {
  id: 'features',
  name: 'مميزات',
  category: 'أقسام رئيسية',
  icon: ICONS.features,
  fields: [
    { key: 'title', label: 'العنوان الرئيسي', type: 'text', default: 'لماذا يختارنا العملاء؟' },
    { key: 'subtitle', label: 'نص توضيحي', type: 'textarea', default: 'نهتم بالتفاصيل التي تصنع فرقاً حقيقياً في تجربة عملائك' },
    {
      key: 'items', label: 'قائمة المميزات', type: 'list',
      itemFields: [
        { key: 'title', label: 'اسم الميزة', type: 'text' },
        { key: 'text', label: 'شرح الميزة', type: 'textarea' },
      ],
      default: [
        { title: 'سرعة في التنفيذ', text: 'نلتزم بمواعيد تسليم واضحة ونتابع معك تقدم العمل خطوة بخطوة.' },
        { title: 'دعم فني متواصل', text: 'فريق دعم يرد عليك بسرعة ويساعدك بعد الإطلاق وليس قبله فقط.' },
        { title: 'أسعار واضحة', text: 'عرض سعر مفصّل من البداية بدون تكاليف مفاجئة أثناء العمل.' },
        { title: 'جودة مضمونة', text: 'نختبر كل جزء قبل التسليم ونضمن إصلاح أي ملاحظة خلال فترة الضمان.' },
      ],
    },
  ],
  defaults: { paddingY: 64, align: 'center' },
  render(props) {
    const items = (props.items || [])
      .map((item) => `<li class="rb-c-feature">
        <span class="rb-c-feature-check" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5L20 6.5"/></svg></span>
        <div>
          <h3 class="rb-c-card-title">${escapeHtml(item.title)}</h3>
          <p class="rb-c-card-text">${multilineHtml(item.text)}</p>
        </div>
      </li>`)
      .join('\n      ');
    return `<section class="rb-c-section rb-c-features rb-align-${alignOf(props, 'center')}${textColorClass(props)}" style="${escapeAttr(sectionStyle(props))}">
  <div class="rb-c-container">
    <h2 class="rb-c-title">${escapeHtml(props.title)}</h2>
    <p class="rb-c-subtitle rb-c-subtitle-center">${multilineHtml(props.subtitle)}</p>
    <ul class="rb-c-grid rb-c-grid-2 rb-c-feature-list">
      ${items}
    </ul>
  </div>
</section>`;
  },
  blade(props) {
    const items = (props.items || [])
      .map((item) => `        <li class="flex gap-3 text-right">
            <span class="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#B4003A] text-white">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5L20 6.5"/></svg>
            </span>
            <div>
                <h3 class="font-bold${bladeHeadingColor(props)}">${bladeText(item.title)}</h3>
                <p class="mt-1 text-sm leading-relaxed${bladeMutedColor(props)}">${bladeText(item.text)}</p>
            </div>
        </li>`)
      .join('\n');
    return `<section class="${bladeAlignClass(props, 'center')}" style="${escapeAttr(sectionStyle(props))}">
    <div class="mx-auto max-w-6xl px-4">
        <h2 class="text-3xl font-bold${bladeHeadingColor(props)}">${bladeText(props.title)}</h2>
        <p class="mx-auto mt-3 max-w-2xl leading-relaxed${bladeMutedColor(props)}">${bladeText(props.subtitle)}</p>
        <ul class="mt-10 grid gap-6 md:grid-cols-2">
${items}
        </ul>
    </div>
</section>`;
  },
};

// زر باقة الأسعار: عند ربط الباقة باشتراك يذهب الزر إلى رابط الباقة
// (افتراضياً /plans) ويصبح نصه «اشترك الآن»، وإلا يبقى الزر العادي.
function planButton(plan) {
  if (plan?.subscribeBind === 'yes') {
    return { href: safeUrl(plan.subscribeUrl || '/plans'), text: 'اشترك الآن' };
  }
  return { href: safeUrl(plan?.btnUrl), text: String(plan?.btnText ?? '') };
}

const pricing = {
  id: 'pricing',
  name: 'أسعار',
  category: 'تجارة وأسعار',
  icon: ICONS.pricing,
  fields: [
    { key: 'title', label: 'العنوان الرئيسي', type: 'text', default: 'باقات الأسعار' },
    { key: 'subtitle', label: 'نص توضيحي', type: 'textarea', default: 'اختر الباقة المناسبة وابدأ فوراً، ويمكنك الترقية في أي وقت' },
    {
      key: 'plans', label: 'الباقات', type: 'list',
      itemFields: [
        { key: 'name', label: 'اسم الباقة', type: 'text' },
        { key: 'price', label: 'السعر', type: 'text' },
        { key: 'period', label: 'نص بجانب السعر', type: 'text' },
        { key: 'features', label: 'المزايا (كل ميزة في سطر)', type: 'textarea' },
        { key: 'btnText', label: 'نص الزر', type: 'text' },
        { key: 'btnUrl', label: 'رابط الزر', type: 'url' },
        {
          key: 'subscribeBind', label: 'اربط بباقة اشتراك', type: 'select',
          options: [
            { value: 'no', label: 'لا — زر عادي' },
            { value: 'yes', label: 'نعم — زر اشتراك' },
          ],
        },
        { key: 'subscribeUrl', label: 'رابط الباقة', type: 'url' },
        {
          key: 'featured', label: 'باقة مميزة؟', type: 'select',
          options: [
            { value: 'no', label: 'عادية' },
            { value: 'yes', label: 'مميزة' },
          ],
        },
      ],
      default: [
        { name: 'الأساسية', price: '990', period: 'ر.س / للمشروع', features: 'موقع من 5 صفحات\nتصميم متجاوب مع الجوال\nنموذج تواصل\nدعم لمدة شهر', btnText: 'اختر الباقة', btnUrl: '#contact', subscribeBind: 'no', subscribeUrl: '/plans', featured: 'no' },
        { name: 'الاحترافية', price: '2,490', period: 'ر.س / للمشروع', features: 'موقع من 15 صفحة\nتصميم متجاوب مع الجوال\nلوحة تحكم سهلة\nتحسين سرعة الموقع\nدعم لمدة 3 أشهر', btnText: 'اختر الباقة', btnUrl: '#contact', subscribeBind: 'no', subscribeUrl: '/plans', featured: 'yes' },
        { name: 'المتقدمة', price: '4,990', period: 'ر.س / للمشروع', features: 'صفحات غير محدودة\nمتجر إلكتروني متكامل\nربط الدفع والشحن\nدعم لمدة 6 أشهر', btnText: 'اختر الباقة', btnUrl: '#contact', subscribeBind: 'no', subscribeUrl: '/plans', featured: 'no' },
      ],
    },
  ],
  defaults: { paddingY: 64, align: 'center' },
  render(props) {
    const plans = (props.plans || [])
      .map((plan) => {
        const featured = plan.featured === 'yes';
        const features = linesOf(plan.features)
          .map((line) => `<li>${escapeHtml(line)}</li>`)
          .join('');
        const button = planButton(plan);
        return `<article class="rb-c-plan${featured ? ' rb-c-plan-featured' : ''}">
        ${featured ? '<span class="rb-c-plan-tag">الأكثر طلباً</span>' : ''}
        <h3 class="rb-c-plan-name">${escapeHtml(plan.name)}</h3>
        <p class="rb-c-plan-price"><strong>${escapeHtml(plan.price)}</strong> <span>${escapeHtml(plan.period)}</span></p>
        <ul class="rb-c-plan-features">${features}</ul>
        <a class="rb-c-btn ${featured ? 'rb-c-btn-primary' : 'rb-c-btn-ghost'} rb-c-btn-block" href="${escapeAttr(button.href)}">${escapeHtml(button.text)}</a>
      </article>`;
      })
      .join('\n      ');
    return `<section class="rb-c-section rb-c-pricing rb-align-${alignOf(props, 'center')}${textColorClass(props)}" style="${escapeAttr(sectionStyle(props))}">
  <div class="rb-c-container">
    <h2 class="rb-c-title">${escapeHtml(props.title)}</h2>
    <p class="rb-c-subtitle rb-c-subtitle-center">${multilineHtml(props.subtitle)}</p>
    <div class="rb-c-grid rb-c-grid-3">
      ${plans}
    </div>
  </div>
</section>`;
  },
  blade(props) {
    const plans = (props.plans || [])
      .map((plan) => {
        const featured = plan.featured === 'yes';
        const features = linesOf(plan.features)
          .map((line) => `                <li>${bladeText(line)}</li>`)
          .join('\n');
        const cardClass = featured
          ? 'relative rounded-2xl border-2 border-[#B4003A] bg-white p-6 shadow-lg'
          : 'rounded-2xl border border-slate-200 bg-white p-6 shadow-sm';
        const btnClass = featured
          ? 'mt-6 block rounded-xl bg-[#B4003A] px-6 py-3 text-center font-semibold text-white hover:opacity-90'
          : 'mt-6 block rounded-xl border border-slate-300 px-6 py-3 text-center font-semibold text-[#0B1F4A] hover:border-[#B4003A] hover:text-[#B4003A]';
        const tag = featured
          ? '\n            <span class="absolute -top-3 right-6 rounded-full bg-[#B4003A] px-3 py-1 text-xs font-bold text-white">الأكثر طلباً</span>'
          : '';
        const button = planButton(plan);
        return `        <article class="${cardClass}">${tag}
            <h3 class="text-lg font-bold${bladeHeadingColor(props)}">${bladeText(plan.name)}</h3>
            <p class="mt-3"><strong class="text-3xl font-bold${bladeHeadingColor(props)}">${bladeText(plan.price)}</strong> <span class="text-sm${bladeMutedColor(props)}">${bladeText(plan.period)}</span></p>
            <ul class="mt-5 space-y-2 text-right text-sm${bladeMutedColor(props)}">
${features}
            </ul>
            <a href="${escapeAttr(button.href)}" class="${btnClass}">${bladeText(button.text)}</a>
        </article>`;
      })
      .join('\n');
    return `<section class="${bladeAlignClass(props, 'center')}" style="${escapeAttr(sectionStyle(props))}">
    <div class="mx-auto max-w-6xl px-4">
        <h2 class="text-3xl font-bold${bladeHeadingColor(props)}">${bladeText(props.title)}</h2>
        <p class="mx-auto mt-3 max-w-2xl leading-relaxed${bladeMutedColor(props)}">${bladeText(props.subtitle)}</p>
        <div class="mt-10 grid gap-6 md:grid-cols-3">
${plans}
        </div>
    </div>
</section>`;
  },
};

const products = {
  id: 'products',
  name: 'منتجات',
  category: 'تجارة وأسعار',
  icon: ICONS.products,
  fields: [
    { key: 'title', label: 'العنوان الرئيسي', type: 'text', default: 'منتجات مميزة' },
    { key: 'subtitle', label: 'نص توضيحي', type: 'textarea', default: 'تشكيلة مختارة بعناية من أفضل منتجاتنا' },
    DATA_SOURCE_FIELD,
    {
      key: 'model', label: 'البيانات من', type: 'select', default: 'products', optionsFrom: 'models',
      visibleWhen: { key: 'dataSource', value: 'database' },
    },
    {
      key: 'limit', label: 'عدد المنتجات المعروضة', type: 'number', default: 8, min: 1, max: 24,
      visibleWhen: { key: 'dataSource', value: 'database' },
    },
    DATA_ORDER_FIELD,
    {
      key: 'buttonText', label: 'نص زر المنتج', type: 'text', default: 'عرض التفاصيل',
      visibleWhen: { key: 'dataSource', value: 'database' },
    },
    {
      key: 'items', label: 'المنتجات', type: 'list', visibleWhen: { key: 'dataSource', value: 'manual' },
      itemFields: [
        { key: 'name', label: 'اسم المنتج', type: 'text' },
        { key: 'price', label: 'السعر', type: 'text' },
        { key: 'oldPrice', label: 'السعر قبل الخصم (اختياري)', type: 'text' },
        { key: 'image', label: 'الصورة', type: 'image' },
        { key: 'btnText', label: 'نص الزر', type: 'text' },
        { key: 'btnUrl', label: 'رابط الزر', type: 'url' },
      ],
      default: [
        { name: 'منتج مميز أول', price: '249 ر.س', oldPrice: '349 ر.س', image: placeholderImage(1), btnText: 'أضف إلى السلة', btnUrl: '#' },
        { name: 'منتج مميز ثانٍ', price: '399 ر.س', oldPrice: '', image: placeholderImage(2), btnText: 'أضف إلى السلة', btnUrl: '#' },
        { name: 'منتج مميز ثالث', price: '179 ر.س', oldPrice: '229 ر.س', image: placeholderImage(3), btnText: 'أضف إلى السلة', btnUrl: '#' },
      ],
    },
  ],
  defaults: { paddingY: 64, align: 'center' },
  render(props, context = {}) {
    if (isDatabaseMode(props)) {
      const sample = [
        { name: 'منتج تجريبي أول', price: '249 ر.س', image: placeholderImage(1) },
        { name: 'منتج تجريبي ثانٍ', price: '399 ر.س', image: placeholderImage(2) },
        { name: 'منتج تجريبي ثالث', price: '179 ر.س', image: placeholderImage(3) },
      ];
      const cards = sample
        .map((item) => `<article class="rb-c-product">
        <img class="rb-c-product-img" src="${escapeAttr(safeImageUrl(item.image))}" alt="${escapeAttr(item.name)}" loading="lazy">
        <div class="rb-c-product-body">
          <h3 class="rb-c-card-title">${escapeHtml(item.name)}</h3>
          <p class="rb-c-product-price"><strong>${escapeHtml(item.price)}</strong></p>
          <a class="rb-c-btn rb-c-btn-primary rb-c-btn-block" href="#">${escapeHtml(props.buttonText || 'عرض التفاصيل')}</a>
        </div>
      </article>`)
        .join('\n      ');
      return `<section class="rb-c-section rb-c-products rb-align-${alignOf(props, 'center')}${textColorClass(props)}" style="${escapeAttr(sectionStyle(props))}">
  <div class="rb-c-container">
    <h2 class="rb-c-title">${escapeHtml(props.title)}</h2>
    <p class="rb-c-subtitle rb-c-subtitle-center">${multilineHtml(props.subtitle)}</p>
    ${dataBadgeHtml({ ...props, model: effectiveProductModel(props, context?.modules) }, context, 'products')}
    <div class="rb-c-grid rb-c-grid-3">
      ${cards}
    </div>
  </div>
</section>`;
    }
    const cards = (props.items || [])
      .map((item) => {
        const old = item.oldPrice ? `<del class="rb-c-product-old">${escapeHtml(item.oldPrice)}</del>` : '';
        const image = item.image ? `<img class="rb-c-product-img" src="${escapeAttr(safeImageUrl(item.image))}" alt="${escapeAttr(item.name)}" loading="lazy">` : '';
        return `<article class="rb-c-product">
        ${image}
        <div class="rb-c-product-body">
          <h3 class="rb-c-card-title">${escapeHtml(item.name)}</h3>
          <p class="rb-c-product-price"><strong>${escapeHtml(item.price)}</strong> ${old}</p>
          <a class="rb-c-btn rb-c-btn-primary rb-c-btn-block" href="${escapeAttr(safeUrl(item.btnUrl))}">${escapeHtml(item.btnText)}</a>
        </div>
      </article>`;
      })
      .join('\n      ');
    return `<section class="rb-c-section rb-c-products rb-align-${alignOf(props, 'center')}${textColorClass(props)}" style="${escapeAttr(sectionStyle(props))}">
  <div class="rb-c-container">
    <h2 class="rb-c-title">${escapeHtml(props.title)}</h2>
    <p class="rb-c-subtitle rb-c-subtitle-center">${multilineHtml(props.subtitle)}</p>
    <div class="rb-c-grid rb-c-grid-3">
      ${cards}
    </div>
  </div>
</section>`;
  },
  blade(props, context = {}) {
    if (isDatabaseMode(props)) {
      return `<section class="${bladeAlignClass(props, 'center')}" style="${escapeAttr(sectionStyle(props))}">
    <div class="mx-auto max-w-6xl px-4">
        <h2 class="text-3xl font-bold${bladeHeadingColor(props)}">${bladeText(props.title)}</h2>
        <p class="mx-auto mt-3 max-w-2xl leading-relaxed${bladeMutedColor(props)}">${bladeText(props.subtitle)}</p>
        <div class="mt-10">
            ${dynamicBladeTag('products', props, 'products', 'عرض التفاصيل', effectiveProductModel(props, context?.modules))}
        </div>
    </div>
</section>`;
    }
    const cards = (props.items || [])
      .map((item) => {
        const old = item.oldPrice ? ` <del class="text-sm text-slate-400">${bladeText(item.oldPrice)}</del>` : '';
        const image = item.image ? `\n            <img src="${escapeAttr(safeImageUrl(item.image))}" alt="${escapeAttr(item.name)}" class="h-48 w-full object-cover" loading="lazy">` : '';
        return `        <article class="overflow-hidden rounded-2xl border border-slate-200 bg-white text-right shadow-sm">${image}
            <div class="p-5">
                <h3 class="font-bold${bladeHeadingColor(props)}">${bladeText(item.name)}</h3>
                <p class="mt-2"><strong class="text-lg text-[#B4003A]">${bladeText(item.price)}</strong>${old}</p>
                <a href="${escapeAttr(safeUrl(item.btnUrl))}" class="mt-4 block rounded-xl bg-[#0B1F4A] px-5 py-2.5 text-center font-semibold text-white hover:opacity-90">${bladeText(item.btnText)}</a>
            </div>
        </article>`;
      })
      .join('\n');
    return `<section class="${bladeAlignClass(props, 'center')}" style="${escapeAttr(sectionStyle(props))}">
    <div class="mx-auto max-w-6xl px-4">
        <h2 class="text-3xl font-bold${bladeHeadingColor(props)}">${bladeText(props.title)}</h2>
        <p class="mx-auto mt-3 max-w-2xl leading-relaxed${bladeMutedColor(props)}">${bladeText(props.subtitle)}</p>
        <div class="mt-10 grid gap-6 md:grid-cols-3">
${cards}
        </div>
    </div>
</section>`;
  },
};

const articles = {
  id: 'articles',
  name: 'مقالات',
  category: 'محتوى',
  icon: ICONS.articles,
  fields: [
    { key: 'title', label: 'العنوان الرئيسي', type: 'text', default: 'أحدث المقالات' },
    { key: 'subtitle', label: 'نص توضيحي', type: 'textarea', default: 'مقالات مفيدة من مدونتنا تساعدك على اتخاذ قرارات أفضل' },
    DATA_SOURCE_FIELD,
    {
      key: 'model', label: 'البيانات من', type: 'select', default: 'articles', optionsFrom: 'models',
      visibleWhen: { key: 'dataSource', value: 'database' },
    },
    {
      key: 'limit', label: 'عدد المقالات المعروضة', type: 'number', default: 6, min: 1, max: 24,
      visibleWhen: { key: 'dataSource', value: 'database' },
    },
    DATA_ORDER_FIELD,
    {
      key: 'buttonText', label: 'نص زر المقال', type: 'text', default: 'اقرأ المقال',
      visibleWhen: { key: 'dataSource', value: 'database' },
    },
    {
      key: 'items', label: 'المقالات', type: 'list', visibleWhen: { key: 'dataSource', value: 'manual' },
      itemFields: [
        { key: 'title', label: 'عنوان المقال', type: 'text' },
        { key: 'excerpt', label: 'ملخص المقال', type: 'textarea' },
        { key: 'image', label: 'الصورة', type: 'image' },
        { key: 'date', label: 'تاريخ النشر', type: 'text' },
        { key: 'btnText', label: 'نص الزر', type: 'text' },
        { key: 'btnUrl', label: 'رابط المقال', type: 'url' },
      ],
      default: [
        { title: 'كيف تختار منصة متجرك الإلكتروني؟', excerpt: 'دليل عملي يقارن بين أهم الخيارات ويساعدك على اختيار المنصة المناسبة لحجم عملك وميزانيتك.', image: placeholderImage(0), date: '5 ديسمبر 2026', btnText: 'اقرأ المقال', btnUrl: '#' },
        { title: '5 طرق لزيادة مبيعات متجرك', excerpt: 'خطوات بسيطة ومجربة لتحسين تجربة الشراء ورفع معدل التحويل بدون زيادة كبيرة في الميزانية.', image: placeholderImage(2), date: '28 نوفمبر 2026', btnText: 'اقرأ المقال', btnUrl: '#' },
        { title: 'أخطاء شائعة في صفحات الهبوط', excerpt: 'تعرف على الأخطاء التي تجعل الزائر يغادر بسرعة، وكيف تصلحها بعناوين أوضح وأزرار أقوى.', image: placeholderImage(3), date: '20 نوفمبر 2026', btnText: 'اقرأ المقال', btnUrl: '#' },
      ],
    },
  ],
  defaults: { paddingY: 64, align: 'center' },
  render(props, context = {}) {
    const renderCards = (items, buttonText) => items
      .map((item) => {
        const image = item.image ? `<img class="rb-c-product-img" src="${escapeAttr(safeImageUrl(item.image))}" alt="${escapeAttr(item.title)}" loading="lazy">` : '';
        const date = item.date ? `<p class="rb-c-article-date">${escapeHtml(item.date)}</p>` : '';
        return `<article class="rb-c-product rb-c-article">
        ${image}
        <div class="rb-c-product-body">
          ${date}
          <h3 class="rb-c-card-title">${escapeHtml(item.title)}</h3>
          <p class="rb-c-card-text">${multilineHtml(item.excerpt)}</p>
          <a class="rb-c-btn rb-c-btn-ghost rb-c-btn-block" href="${escapeAttr(safeUrl(item.btnUrl || '#'))}">${escapeHtml(buttonText || item.btnText || 'اقرأ المقال')}</a>
        </div>
      </article>`;
      })
      .join('\n      ');
    if (isDatabaseMode(props)) {
      const sample = [
        { title: 'مقال تجريبي أول', excerpt: 'هذا ملخص تجريبي يوضح شكل المقال عند ربطه ببيانات حقيقية من موقعك.', image: placeholderImage(0), date: 'اليوم' },
        { title: 'مقال تجريبي ثانٍ', excerpt: 'عند النشر ستظهر المقالات الحقيقية هنا تلقائياً من قاعدة البيانات.', image: placeholderImage(2), date: 'أمس' },
        { title: 'مقال تجريبي ثالث', excerpt: 'يمكنك تغيير عدد المقالات وترتيبها من إعدادات المكون.', image: placeholderImage(3), date: 'هذا الأسبوع' },
      ];
      return `<section class="rb-c-section rb-c-articles rb-align-${alignOf(props, 'center')}${textColorClass(props)}" style="${escapeAttr(sectionStyle(props))}">
  <div class="rb-c-container">
    <h2 class="rb-c-title">${escapeHtml(props.title)}</h2>
    <p class="rb-c-subtitle rb-c-subtitle-center">${multilineHtml(props.subtitle)}</p>
    ${dataBadgeHtml(props, context, 'articles')}
    <div class="rb-c-grid rb-c-grid-3">
      ${renderCards(sample, props.buttonText || 'اقرأ المقال')}
    </div>
  </div>
</section>`;
    }
    return `<section class="rb-c-section rb-c-articles rb-align-${alignOf(props, 'center')}${textColorClass(props)}" style="${escapeAttr(sectionStyle(props))}">
  <div class="rb-c-container">
    <h2 class="rb-c-title">${escapeHtml(props.title)}</h2>
    <p class="rb-c-subtitle rb-c-subtitle-center">${multilineHtml(props.subtitle)}</p>
    <div class="rb-c-grid rb-c-grid-3">
      ${renderCards(props.items || [], '')}
    </div>
  </div>
</section>`;
  },
  blade(props) {
    if (isDatabaseMode(props)) {
      return `<section class="${bladeAlignClass(props, 'center')}" style="${escapeAttr(sectionStyle(props))}">
    <div class="mx-auto max-w-6xl px-4">
        <h2 class="text-3xl font-bold${bladeHeadingColor(props)}">${bladeText(props.title)}</h2>
        <p class="mx-auto mt-3 max-w-2xl leading-relaxed${bladeMutedColor(props)}">${bladeText(props.subtitle)}</p>
        <div class="mt-10">
            ${dynamicBladeTag('articles', props, 'articles', 'اقرأ المقال')}
        </div>
    </div>
</section>`;
    }
    const cards = (props.items || [])
      .map((item) => {
        const image = item.image ? `\n            <img src="${escapeAttr(safeImageUrl(item.image))}" alt="${escapeAttr(item.title)}" class="h-48 w-full object-cover" loading="lazy">` : '';
        const date = item.date ? `\n                <p class="text-xs font-semibold text-[#B4003A]">${bladeText(item.date)}</p>` : '';
        return `        <article class="overflow-hidden rounded-2xl border border-slate-200 bg-white text-right shadow-sm">${image}
            <div class="p-5">${date}
                <h3 class="mt-2 font-bold${bladeHeadingColor(props)}">${bladeText(item.title)}</h3>
                <p class="mt-2 text-sm leading-relaxed${bladeMutedColor(props)}">${bladeText(item.excerpt)}</p>
                <a href="${escapeAttr(safeUrl(item.btnUrl))}" class="mt-4 block rounded-xl border border-slate-300 px-5 py-2.5 text-center font-semibold text-[#0B1F4A] hover:border-[#B4003A] hover:text-[#B4003A]">${bladeText(item.btnText || 'اقرأ المقال')}</a>
            </div>
        </article>`;
      })
      .join('\n');
    return `<section class="${bladeAlignClass(props, 'center')}" style="${escapeAttr(sectionStyle(props))}">
    <div class="mx-auto max-w-6xl px-4">
        <h2 class="text-3xl font-bold${bladeHeadingColor(props)}">${bladeText(props.title)}</h2>
        <p class="mx-auto mt-3 max-w-2xl leading-relaxed${bladeMutedColor(props)}">${bladeText(props.subtitle)}</p>
        <div class="mt-10 grid gap-6 md:grid-cols-3">
${cards}
        </div>
    </div>
</section>`;
  },
};

const courses = {
  id: 'courses',
  name: 'دورات',
  category: 'محتوى',
  icon: ICONS.courses,
  fields: [
    { key: 'title', label: 'العنوان الرئيسي', type: 'text', default: 'دوراتنا التعليمية' },
    { key: 'subtitle', label: 'نص توضيحي', type: 'textarea', default: 'دروس مرتبة خطوة بخطوة، ابدأ بالدورات المجانية وافتح المدفوعة باشتراكك' },
    {
      key: 'limit', label: 'عدد الدورات المعروضة', type: 'number', default: 6, min: 1, max: 24,
    },
    {
      key: 'columns', label: 'عدد الأعمدة', type: 'select', default: '3',
      options: [
        { value: '2', label: 'عمودان' },
        { value: '3', label: 'ثلاثة أعمدة' },
        { value: '4', label: 'أربعة أعمدة' },
      ],
    },
    { key: 'buttonText', label: 'نص زر الدورة', type: 'text', default: 'عرض الدورة' },
  ],
  defaults: { paddingY: 64, align: 'center' },
  render(props) {
    const cols = ['2', '3', '4'].includes(String(props.columns)) ? String(props.columns) : '3';
    const sample = [
      { title: 'دورة تجريبية مجانية', lessons: '3 دروس', image: placeholderImage(1), badge: 'دورة مجانية', locked: false },
      { title: 'دورة تجريبية للمشتركين', lessons: '4 دروس', image: placeholderImage(2), badge: 'يتطلب اشتراك', locked: true },
      { title: 'دورة تجريبية متقدمة', lessons: '3 دروس', image: placeholderImage(3), badge: 'يتطلب اشتراك', locked: true },
    ];
    const cards = sample
      .map((item) => `<article class="rb-c-product rb-c-course">
        <img class="rb-c-product-img" src="${escapeAttr(safeImageUrl(item.image))}" alt="${escapeAttr(item.title)}" loading="lazy">
        <div class="rb-c-product-body">
          <p class="rb-c-course-meta"><span class="rb-c-course-badge ${item.locked ? 'rb-c-course-badge-locked' : 'rb-c-course-badge-free'}">${item.locked ? '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>' : ''}${escapeHtml(item.badge)}</span> <span>${escapeHtml(item.lessons)}</span></p>
          <h3 class="rb-c-card-title">${escapeHtml(item.title)}</h3>
          <a class="rb-c-btn rb-c-btn-primary rb-c-btn-block" href="#">${escapeHtml(props.buttonText || 'عرض الدورة')}</a>
        </div>
      </article>`)
      .join('\n      ');
    return `<section class="rb-c-section rb-c-courses rb-align-${alignOf(props, 'center')}${textColorClass(props)}" style="${escapeAttr(sectionStyle(props))}">
  <div class="rb-c-container">
    <h2 class="rb-c-title">${escapeHtml(props.title)}</h2>
    <p class="rb-c-subtitle rb-c-subtitle-center">${multilineHtml(props.subtitle)}</p>
    <p class="rb-c-data-badge">دورات حقيقية من: وحدة الاشتراكات والدورات</p>
    <div class="rb-c-grid rb-c-grid-${cols}">
      ${cards}
    </div>
  </div>
</section>`;
  },
  blade(props) {
    const cols = ['2', '3', '4'].includes(String(props.columns)) ? String(props.columns) : '3';
    const limit = safeLimit(props.limit, 6);
    const buttonText = String(props.buttonText || 'عرض الدورة');
    return `<section class="${bladeAlignClass(props, 'center')}" style="${escapeAttr(sectionStyle(props))}">
    <div class="mx-auto max-w-6xl px-4">
        <h2 class="text-3xl font-bold${bladeHeadingColor(props)}">${bladeText(props.title)}</h2>
        <p class="mx-auto mt-3 max-w-2xl leading-relaxed${bladeMutedColor(props)}">${bladeText(props.subtitle)}</p>
        <div class="mt-10">
            <x-builder::courses limit="${limit}" columns="${cols}" :button-text="${bladeStringExpr(buttonText)}" />
        </div>
    </div>
</section>`;
  },
};

const gallery = {
  id: 'gallery',
  name: 'معرض صور',
  category: 'محتوى',
  icon: ICONS.gallery,
  fields: [
    { key: 'title', label: 'العنوان الرئيسي', type: 'text', default: 'معرض الصور' },
    { key: 'subtitle', label: 'نص توضيحي', type: 'textarea', default: 'صور مختارة من أعمالنا وأجواء العمل لدينا' },
    {
      key: 'columns', label: 'عدد الأعمدة', type: 'select', default: '3',
      options: [
        { value: '2', label: 'عمودان' },
        { value: '3', label: 'ثلاثة أعمدة' },
        { value: '4', label: 'أربعة أعمدة' },
      ],
    },
    { key: 'accent', label: 'لون التمييز', type: 'color', default: '#B4003A' },
    {
      key: 'items', label: 'صور المعرض', type: 'list',
      itemFields: [
        { key: 'image', label: 'الصورة', type: 'image' },
        { key: 'caption', label: 'التعليق على الصورة', type: 'text' },
        { key: 'link', label: 'الرابط عند الضغط (اختياري)', type: 'url' },
      ],
      default: [
        { image: placeholderImage(0), caption: 'من أعمالنا الأخيرة', link: '' },
        { image: placeholderImage(1), caption: 'أجواء العمل في المكتب', link: '' },
        { image: placeholderImage(2), caption: 'اجتماع فريق المشروع', link: '' },
        { image: placeholderImage(3), caption: 'إطلاق مشروع جديد', link: '' },
        { image: placeholderImage(1), caption: 'تفاصيل من التصميم', link: '' },
        { image: placeholderImage(2), caption: 'لحظات من ورش العمل', link: '' },
      ],
    },
  ],
  defaults: { paddingY: 64, align: 'center' },
  render(props) {
    const cols = ['2', '3', '4'].includes(String(props.columns)) ? String(props.columns) : '3';
    const accent = accentOf(props);
    const items = (props.items || [])
      .map((item, index) => {
        const safe = safeImageUrl(item.image);
        const src = safe === '#' ? placeholderImage(index) : safe;
        const caption = String(item.caption ?? '').trim()
          ? `<figcaption class="rb-c-gallery-caption">${escapeHtml(item.caption)}</figcaption>`
          : '';
        const figure = `<figure class="rb-c-gallery-item"><img src="${escapeAttr(src)}" alt="${escapeAttr(item.caption || props.title)}" loading="lazy">${caption}</figure>`;
        const url = safeUrl(item.link);
        return url === '#' ? figure : `<a class="rb-c-gallery-link" href="${escapeAttr(url)}">${figure}</a>`;
      })
      .join('\n      ');
    return `<section class="rb-c-section rb-c-gallery rb-align-${alignOf(props, 'center')}${textColorClass(props)}" style="${escapeAttr(sectionStyle(props))}">
  <div class="rb-c-container">
    <h2 class="rb-c-title">${escapeHtml(props.title)}</h2>
    <p class="rb-c-subtitle rb-c-subtitle-center">${multilineHtml(props.subtitle)}</p>
    <div class="rb-c-gallery-grid rb-c-gallery-cols-${cols}" style="--rb-gallery-accent:${accent}">
      ${items}
    </div>
  </div>
</section>`;
  },
  blade(props) {
    const cols = ['2', '3', '4'].includes(String(props.columns)) ? String(props.columns) : '3';
    const accent = accentOf(props);
    const items = (props.items || [])
      .map((item, index) => {
        const safe = safeImageUrl(item.image);
        const src = safe === '#' ? placeholderImage(index) : safe;
        const caption = String(item.caption ?? '').trim()
          ? `\n                <figcaption class="p-3 text-sm${bladeMutedColor(props)}">${bladeText(item.caption)}</figcaption>`
          : '';
        const figure = `        <figure class="overflow-hidden rounded-2xl border-2 bg-white shadow-sm" style="border-color:${accent}">
            <img src="${escapeAttr(src)}" alt="${escapeAttr(item.caption || props.title)}" class="h-56 w-full object-cover" loading="lazy">${caption}
        </figure>`;
        const url = safeUrl(item.link);
        return url === '#' ? figure : `        <a href="${escapeAttr(url)}" class="block transition hover:opacity-90">\n${figure}\n        </a>`;
      })
      .join('\n');
    return `<section class="${bladeAlignClass(props, 'center')}" style="${escapeAttr(sectionStyle(props))}">
    <div class="mx-auto max-w-6xl px-4">
        <h2 class="text-3xl font-bold${bladeHeadingColor(props)}">${bladeText(props.title)}</h2>
        <p class="mx-auto mt-3 max-w-2xl leading-relaxed${bladeMutedColor(props)}">${bladeText(props.subtitle)}</p>
        <div class="mt-10 grid gap-5 text-right sm:grid-cols-2 md:grid-cols-${cols}">
${items}
        </div>
    </div>
</section>`;
  },
};

const team = {
  id: 'team',
  name: 'فريق العمل',
  category: 'تواصل وثقة',
  icon: ICONS.team,
  fields: [
    { key: 'title', label: 'العنوان الرئيسي', type: 'text', default: 'تعرف على فريقنا' },
    { key: 'subtitle', label: 'نص توضيحي', type: 'textarea', default: 'فريق يعمل معك مباشرة ويهتم بكل تفاصيل مشروعك' },
    { key: 'accent', label: 'لون التمييز', type: 'color', default: '#B4003A' },
    {
      key: 'items', label: 'أعضاء الفريق', type: 'list',
      itemFields: [
        { key: 'photo', label: 'الصورة الشخصية', type: 'image' },
        { key: 'name', label: 'الاسم', type: 'text' },
        { key: 'role', label: 'المسمى الوظيفي', type: 'text' },
        { key: 'bio', label: 'نبذة قصيرة', type: 'textarea' },
      ],
      default: [
        { photo: placeholderImage(0), name: 'أحمد السالم', role: 'مدير المشاريع', bio: 'يقود مشاريع العملاء من أول اجتماع حتى الإطلاق، ويحرص على وضوح الخطة والمواعيد.' },
        { photo: placeholderImage(1), name: 'سارة العتيبي', role: 'مصممة تجربة المستخدم', bio: 'تصمم واجهات سهلة وواضحة، وتهتم بأن تكون تجربة الزائر سلسة من أول شاشة.' },
        { photo: placeholderImage(2), name: 'محمد الشريف', role: 'مطور برمجيات', bio: 'يبني المواقع والتطبيقات بأداء عالٍ، ويهتم بالأمان وسهولة الصيانة بعد الإطلاق.' },
      ],
    },
  ],
  defaults: { paddingY: 64, align: 'center' },
  render(props) {
    const accent = accentOf(props);
    const cards = (props.items || [])
      .map((item) => {
        const safe = safeImageUrl(item.photo);
        const initial = escapeHtml(String(item.name ?? '').trim().charAt(0) || '؟');
        const media = safe === '#'
          ? `<span class="rb-c-avatar rb-c-team-avatar" aria-hidden="true">${initial}</span>`
          : `<img class="rb-c-team-photo" src="${escapeAttr(safe)}" alt="${escapeAttr(item.name)}" loading="lazy">`;
        const role = String(item.role ?? '').trim()
          ? `<p class="rb-c-team-role" style="color:${accent}">${escapeHtml(item.role)}</p>`
          : '';
        const bio = String(item.bio ?? '').trim()
          ? `<p class="rb-c-card-text">${multilineHtml(item.bio)}</p>`
          : '';
        return `<article class="rb-c-card rb-c-team-card">
        ${media}
        <h3 class="rb-c-card-title">${escapeHtml(item.name)}</h3>
        ${role}
        ${bio}
      </article>`;
      })
      .join('\n      ');
    return `<section class="rb-c-section rb-c-team rb-align-${alignOf(props, 'center')}${textColorClass(props)}" style="${escapeAttr(sectionStyle(props))}">
  <div class="rb-c-container">
    <h2 class="rb-c-title">${escapeHtml(props.title)}</h2>
    <p class="rb-c-subtitle rb-c-subtitle-center">${multilineHtml(props.subtitle)}</p>
    <div class="rb-c-grid rb-c-grid-3">
      ${cards}
    </div>
  </div>
</section>`;
  },
  blade(props) {
    const accent = accentOf(props);
    const cards = (props.items || [])
      .map((item) => {
        const safe = safeImageUrl(item.photo);
        const initial = escapeHtml(String(item.name ?? '').trim().charAt(0) || '؟');
        const media = safe === '#'
          ? `<span class="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-[#0B1F4A] text-3xl font-bold text-white" aria-hidden="true">${initial}</span>`
          : `<img src="${escapeAttr(safe)}" alt="${escapeAttr(item.name)}" class="mx-auto h-24 w-24 rounded-full object-cover" loading="lazy">`;
        const role = String(item.role ?? '').trim()
          ? `\n            <p class="mt-1 text-sm font-semibold" style="color:${accent}">${bladeText(item.role)}</p>`
          : '';
        const bio = String(item.bio ?? '').trim()
          ? `\n            <p class="mt-2 text-sm leading-relaxed${bladeMutedColor(props)}">${bladeText(item.bio)}</p>`
          : '';
        return `        <article class="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
            ${media}
            <h3 class="mt-4 text-lg font-bold${bladeHeadingColor(props)}">${bladeText(item.name)}</h3>${role}${bio}
        </article>`;
      })
      .join('\n');
    return `<section class="${bladeAlignClass(props, 'center')}" style="${escapeAttr(sectionStyle(props))}">
    <div class="mx-auto max-w-6xl px-4">
        <h2 class="text-3xl font-bold${bladeHeadingColor(props)}">${bladeText(props.title)}</h2>
        <p class="mx-auto mt-3 max-w-2xl leading-relaxed${bladeMutedColor(props)}">${bladeText(props.subtitle)}</p>
        <div class="mt-10 grid gap-6 md:grid-cols-3">
${cards}
        </div>
    </div>
</section>`;
  },
};

const stats = {
  id: 'stats',
  name: 'أرقام وإنجازات',
  category: 'أقسام رئيسية',
  icon: ICONS.stats,
  fields: [
    { key: 'title', label: 'العنوان الرئيسي', type: 'text', default: 'أرقام تتحدث عنا' },
    { key: 'subtitle', label: 'نص توضيحي', type: 'textarea', default: 'نتائج حققناها مع عملائنا على مدار السنوات الماضية' },
    { key: 'accent', label: 'لون التمييز', type: 'color', default: '#B4003A' },
    {
      key: 'items', label: 'الأرقام', type: 'list',
      itemFields: [
        { key: 'value', label: 'الرقم', type: 'text' },
        { key: 'label', label: 'العنوان', type: 'text' },
        { key: 'note', label: 'ملاحظة (اختيارية)', type: 'text' },
      ],
      default: [
        { value: '+1,200', label: 'عميل سعيد', note: 'يثقون بخدماتنا' },
        { value: '+850', label: 'مشروع منجز', note: 'مواقع وتطبيقات ومتاجر' },
        { value: '98%', label: 'نسبة رضا العملاء', note: 'حسب تقييمات ما بعد التسليم' },
        { value: '+12', label: 'سنة خبرة', note: 'في التصميم والتطوير' },
      ],
    },
  ],
  defaults: { paddingY: 64, align: 'center' },
  render(props) {
    const accent = accentOf(props);
    const items = (props.items || [])
      .map((item) => {
        const note = String(item.note ?? '').trim()
          ? `<p class="rb-c-stat-note">${escapeHtml(item.note)}</p>`
          : '';
        return `<div class="rb-c-stat">
        <p class="rb-c-stat-value" dir="ltr" style="color:${accent}">${escapeHtml(item.value)}</p>
        <p class="rb-c-stat-label">${escapeHtml(item.label)}</p>
        ${note}
      </div>`;
      })
      .join('\n      ');
    return `<section class="rb-c-section rb-c-stats rb-align-${alignOf(props, 'center')}${textColorClass(props)}" style="${escapeAttr(sectionStyle(props))}">
  <div class="rb-c-container">
    <h2 class="rb-c-title">${escapeHtml(props.title)}</h2>
    <p class="rb-c-subtitle rb-c-subtitle-center">${multilineHtml(props.subtitle)}</p>
    <div class="rb-c-stats-grid">
      ${items}
    </div>
  </div>
</section>`;
  },
  blade(props) {
    const accent = accentOf(props);
    const items = (props.items || [])
      .map((item) => {
        const note = String(item.note ?? '').trim()
          ? `\n            <p class="mt-1 text-sm${bladeMutedColor(props)}">${bladeText(item.note)}</p>`
          : '';
        return `        <div class="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
            <p dir="ltr" class="text-3xl font-bold" style="color:${accent}">${bladeText(item.value)}</p>
            <p class="mt-2 font-bold${bladeHeadingColor(props)}">${bladeText(item.label)}</p>${note}
        </div>`;
      })
      .join('\n');
    return `<section class="${bladeAlignClass(props, 'center')}" style="${escapeAttr(sectionStyle(props))}">
    <div class="mx-auto max-w-6xl px-4">
        <h2 class="text-3xl font-bold${bladeHeadingColor(props)}">${bladeText(props.title)}</h2>
        <p class="mx-auto mt-3 max-w-2xl leading-relaxed${bladeMutedColor(props)}">${bladeText(props.subtitle)}</p>
        <div class="mt-10 grid grid-cols-2 gap-6 md:grid-cols-4">
${items}
        </div>
    </div>
</section>`;
  },
};

const priceList = {
  id: 'price-list',
  name: 'قائمة أسعار',
  category: 'تجارة وأسعار',
  icon: ICONS['price-list'],
  fields: [
    { key: 'title', label: 'العنوان الرئيسي', type: 'text', default: 'قائمة الأسعار' },
    { key: 'subtitle', label: 'نص توضيحي', type: 'textarea', default: 'أسعار واضحة لأشهر خدماتنا، بدون تكاليف مفاجئة' },
    { key: 'note', label: 'ملاحظة أسفل القائمة', type: 'text', default: 'الأسعار شاملة الضريبة' },
    { key: 'accent', label: 'لون التمييز', type: 'color', default: '#B4003A' },
    {
      key: 'items', label: 'عناصر القائمة', type: 'list',
      itemFields: [
        { key: 'name', label: 'اسم الخدمة', type: 'text' },
        { key: 'description', label: 'الوصف', type: 'textarea' },
        { key: 'price', label: 'السعر', type: 'text' },
        { key: 'badge', label: 'شارة (اختيارية)', type: 'text' },
      ],
      default: [
        { name: 'تصميم موقع تعريفي', description: 'موقع من 5 صفحات بتصميم متجاوب مع الجوال', price: '990 ر.س', badge: '' },
        { name: 'تصميم متجر إلكتروني', description: 'متجر متكامل مع الدفع والشحن وإدارة المنتجات', price: '2,490 ر.س', badge: 'الأكثر طلباً' },
        { name: 'تطبيق جوال', description: 'تطبيق أندرويد وآيفون بواجهة سهلة وأداء عالٍ', price: '4,990 ر.س', badge: '' },
        { name: 'صيانة شهرية', description: 'تحديثات ونسخ احتياطي ودعم فني متواصل', price: '149 ر.س', badge: '' },
        { name: 'تحسين محركات البحث', description: 'تهيئة الموقع لنتائج بحث أفضل وزيارات أكثر', price: '790 ر.س', badge: '' },
      ],
    },
  ],
  defaults: { paddingY: 64, align: 'center' },
  render(props) {
    const accent = accentOf(props);
    const rows = (props.items || [])
      .map((item) => {
        const badge = String(item.badge ?? '').trim()
          ? `<span class="rb-c-price-badge" style="background-color:${accent}">${escapeHtml(item.badge)}</span>`
          : '';
        const desc = String(item.description ?? '').trim()
          ? `<p class="rb-c-price-desc">${multilineHtml(item.description)}</p>`
          : '';
        return `<div class="rb-c-price-row">
        <div class="rb-c-price-main">
          <span class="rb-c-price-name">${escapeHtml(item.name)}</span>${badge}
          ${desc}
        </div>
        <span class="rb-c-price-leader" aria-hidden="true"></span>
        <span class="rb-c-price-value" style="color:${accent}">${escapeHtml(item.price)}</span>
      </div>`;
      })
      .join('\n      ');
    const note = String(props.note ?? '').trim()
      ? `<p class="rb-c-price-note">${escapeHtml(props.note)}</p>`
      : '';
    return `<section class="rb-c-section rb-c-price-list rb-align-${alignOf(props, 'center')}${textColorClass(props)}" style="${escapeAttr(sectionStyle(props))}">
  <div class="rb-c-container rb-c-container-narrow">
    <h2 class="rb-c-title">${escapeHtml(props.title)}</h2>
    <p class="rb-c-subtitle rb-c-subtitle-center">${multilineHtml(props.subtitle)}</p>
    <div class="rb-c-price-rows">
      ${rows}
    </div>
    ${note}
  </div>
</section>`;
  },
  blade(props) {
    const accent = accentOf(props);
    const rows = (props.items || [])
      .map((item) => {
        const badge = String(item.badge ?? '').trim()
          ? ` <span class="ms-2 inline-block rounded-full px-2.5 py-0.5 align-middle text-xs font-bold text-white" style="background-color:${accent}">${bladeText(item.badge)}</span>`
          : '';
        const desc = String(item.description ?? '').trim()
          ? `\n                <p class="mt-1 max-w-xl text-sm leading-relaxed${bladeMutedColor(props)}">${bladeText(item.description)}</p>`
          : '';
        return `        <div class="flex items-start gap-3 py-4">
            <div>
                <span class="font-bold${bladeHeadingColor(props)}">${bladeText(item.name)}</span>${badge}${desc}
            </div>
            <span class="mt-3 min-w-6 flex-1 border-b-2 border-dotted border-slate-300" aria-hidden="true"></span>
            <span class="whitespace-nowrap font-bold" style="color:${accent}">${bladeText(item.price)}</span>
        </div>`;
      })
      .join('\n');
    const note = String(props.note ?? '').trim()
      ? `\n        <p class="mt-5 text-center text-sm${bladeMutedColor(props)}">${bladeText(props.note)}</p>`
      : '';
    return `<section class="${bladeAlignClass(props, 'center')}" style="${escapeAttr(sectionStyle(props))}">
    <div class="mx-auto max-w-3xl px-4">
        <h2 class="text-3xl font-bold${bladeHeadingColor(props)}">${bladeText(props.title)}</h2>
        <p class="mx-auto mt-3 max-w-2xl leading-relaxed${bladeMutedColor(props)}">${bladeText(props.subtitle)}</p>
        <div class="mt-10 divide-y divide-slate-200 text-right">
${rows}
        </div>${note}
    </div>
</section>`;
  },
};

const steps = {
  id: 'steps',
  name: 'خطوات العمل',
  category: 'أقسام رئيسية',
  icon: ICONS.steps,
  fields: [
    { key: 'title', label: 'العنوان الرئيسي', type: 'text', default: 'كيف نعمل؟' },
    { key: 'subtitle', label: 'نص توضيحي', type: 'textarea', default: 'خطوات بسيطة وواضحة من أول اجتماع حتى تسليم المشروع' },
    { key: 'accent', label: 'لون التمييز', type: 'color', default: '#B4003A' },
    {
      key: 'items', label: 'الخطوات', type: 'list',
      itemFields: [
        { key: 'title', label: 'عنوان الخطوة', type: 'text' },
        { key: 'text', label: 'شرح الخطوة', type: 'textarea' },
      ],
      default: [
        { title: 'الاستماع والفهم', text: 'نبدأ باجتماع قصير نفهم فيه أهدافك واحتياج عملك بدقة.' },
        { title: 'التصميم والاعتماد', text: 'نصمم نموذجاً أولياً ونراجعه معك حتى نصل للشكل المناسب.' },
        { title: 'التطوير والاختبار', text: 'نبني المشروع ونختبر كل جزء قبل التسليم لضمان الجودة.' },
        { title: 'الإطلاق والدعم', text: 'نطلق المشروع ونتابع معك بعد الإطلاق بالدعم والصيانة.' },
      ],
    },
  ],
  defaults: { paddingY: 64, align: 'center' },
  render(props) {
    const accent = accentOf(props);
    const items = (props.items || [])
      .map((item, index) => `<li class="rb-c-step">
        <span class="rb-c-step-num" style="background-color:${accent}">${index + 1}</span>
        <h3 class="rb-c-card-title">${escapeHtml(item.title)}</h3>
        <p class="rb-c-card-text">${multilineHtml(item.text)}</p>
      </li>`)
      .join('\n      ');
    return `<section class="rb-c-section rb-c-steps rb-align-${alignOf(props, 'center')}${textColorClass(props)}" style="${escapeAttr(sectionStyle(props))}">
  <div class="rb-c-container">
    <h2 class="rb-c-title">${escapeHtml(props.title)}</h2>
    <p class="rb-c-subtitle rb-c-subtitle-center">${multilineHtml(props.subtitle)}</p>
    <ol class="rb-c-steps-list">
      ${items}
    </ol>
  </div>
</section>`;
  },
  blade(props) {
    const accent = accentOf(props);
    const items = (props.items || [])
      .map((item, index) => `        <li class="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
            <span class="mx-auto flex h-12 w-12 items-center justify-center rounded-full text-lg font-bold text-white" style="background-color:${accent}">${index + 1}</span>
            <h3 class="mt-4 text-lg font-bold${bladeHeadingColor(props)}">${bladeText(item.title)}</h3>
            <p class="mt-2 text-sm leading-relaxed${bladeMutedColor(props)}">${bladeText(item.text)}</p>
        </li>`)
      .join('\n');
    return `<section class="${bladeAlignClass(props, 'center')}" style="${escapeAttr(sectionStyle(props))}">
    <div class="mx-auto max-w-6xl px-4">
        <h2 class="text-3xl font-bold${bladeHeadingColor(props)}">${bladeText(props.title)}</h2>
        <p class="mx-auto mt-3 max-w-2xl leading-relaxed${bladeMutedColor(props)}">${bladeText(props.subtitle)}</p>
        <ol class="mt-10 grid gap-6 sm:grid-cols-2 md:grid-cols-4">
${items}
        </ol>
    </div>
</section>`;
  },
};

const testimonials = {
  id: 'testimonials',
  name: 'آراء العملاء',
  category: 'تواصل وثقة',
  icon: ICONS.testimonials,
  fields: [
    { key: 'title', label: 'العنوان الرئيسي', type: 'text', default: 'ماذا قال عملاؤنا؟' },
    { key: 'subtitle', label: 'نص توضيحي', type: 'textarea', default: 'آراء حقيقية من عملاء تعاملوا معنا' },
    {
      key: 'items', label: 'آراء العملاء', type: 'list',
      itemFields: [
        { key: 'text', label: 'نص الرأي', type: 'textarea' },
        { key: 'name', label: 'اسم العميل', type: 'text' },
        { key: 'role', label: 'وظيفة العميل أو شركته', type: 'text' },
      ],
      default: [
        { text: 'تعامل راقٍ والتزام كامل بالمواعيد، والموقع الجديد رفع مبيعاتنا بشكل واضح من أول شهر.', name: 'أحمد السالم', role: 'مدير متجر إلكتروني' },
        { text: 'فهموا احتياجنا من أول اجتماع، والنتيجة كانت أفضل مما توقعنا في التصميم والسرعة.', name: 'سارة العتيبي', role: 'صاحبة مشروع تجميل' },
        { text: 'الدعم الفني سريع ومتعاون، وأي ملاحظة يتم التعامل معها في نفس اليوم.', name: 'محمد الشريف', role: 'مدير شركة عقارية' },
      ],
    },
  ],
  defaults: { paddingY: 64, align: 'center' },
  render(props) {
    const cards = (props.items || [])
      .map((item) => {
        const initial = escapeHtml(String(item.name ?? '').trim().charAt(0) || '؟');
        return `<figure class="rb-c-quote">
        <span class="rb-c-stars" aria-label="تقييم خمس نجوم">★★★★★</span>
        <blockquote class="rb-c-quote-text">«${multilineHtml(item.text)}»</blockquote>
        <figcaption class="rb-c-quote-person">
          <span class="rb-c-avatar" aria-hidden="true">${initial}</span>
          <span><strong>${escapeHtml(item.name)}</strong><small>${escapeHtml(item.role)}</small></span>
        </figcaption>
      </figure>`;
      })
      .join('\n      ');
    return `<section class="rb-c-section rb-c-testimonials rb-align-${alignOf(props, 'center')}${textColorClass(props)}" style="${escapeAttr(sectionStyle(props))}">
  <div class="rb-c-container">
    <h2 class="rb-c-title">${escapeHtml(props.title)}</h2>
    <p class="rb-c-subtitle rb-c-subtitle-center">${multilineHtml(props.subtitle)}</p>
    <div class="rb-c-grid rb-c-grid-3">
      ${cards}
    </div>
  </div>
</section>`;
  },
  blade(props) {
    const cards = (props.items || [])
      .map((item) => {
        const initial = escapeHtml(String(item.name ?? '').trim().charAt(0) || '؟');
        return `        <figure class="rounded-2xl border border-slate-200 bg-white p-6 text-right shadow-sm">
            <span class="text-amber-500" aria-label="تقييم خمس نجوم">★★★★★</span>
            <blockquote class="mt-3 leading-relaxed${bladeMutedColor(props)}">«${bladeText(item.text)}»</blockquote>
            <figcaption class="mt-5 flex items-center gap-3">
                <span class="flex h-11 w-11 items-center justify-center rounded-full bg-[#0B1F4A] font-bold text-white" aria-hidden="true">${initial}</span>
                <span>
                    <strong class="block${bladeHeadingColor(props)}">${bladeText(item.name)}</strong>
                    <small class="${bladeMutedColor(props).trim()}">${bladeText(item.role)}</small>
                </span>
            </figcaption>
        </figure>`;
      })
      .join('\n');
    return `<section class="${bladeAlignClass(props, 'center')}" style="${escapeAttr(sectionStyle(props))}">
    <div class="mx-auto max-w-6xl px-4">
        <h2 class="text-3xl font-bold${bladeHeadingColor(props)}">${bladeText(props.title)}</h2>
        <p class="mx-auto mt-3 max-w-2xl leading-relaxed${bladeMutedColor(props)}">${bladeText(props.subtitle)}</p>
        <div class="mt-10 grid gap-6 md:grid-cols-3">
${cards}
        </div>
    </div>
</section>`;
  },
};

const faq = {
  id: 'faq',
  name: 'أسئلة شائعة',
  category: 'تواصل وثقة',
  icon: ICONS.faq,
  fields: [
    { key: 'title', label: 'العنوان الرئيسي', type: 'text', default: 'الأسئلة الشائعة' },
    { key: 'subtitle', label: 'نص توضيحي', type: 'textarea', default: 'إجابات سريعة عن أكثر الأسئلة تكراراً' },
    {
      key: 'items', label: 'الأسئلة', type: 'list',
      itemFields: [
        { key: 'question', label: 'السؤال', type: 'text' },
        { key: 'answer', label: 'الإجابة', type: 'textarea' },
      ],
      default: [
        { question: 'كم يستغرق تنفيذ المشروع؟', answer: 'يختلف حسب حجم المشروع، لكن أغلب المواقع تُسلّم خلال أسبوعين إلى أربعة أسابيع من اعتماد التصميم.' },
        { question: 'هل يمكنني تعديل المحتوى بنفسي؟', answer: 'نعم، نوفر لوحة تحكم سهلة باللغة العربية لتعديل النصوص والصور والمنتجات بدون أي خبرة تقنية.' },
        { question: 'هل تقدمون دعماً بعد الإطلاق؟', answer: 'نعم، جميع الباقات تشمل فترة دعم فني، ويمكن تمديدها باشتراك شهري بسيط.' },
        { question: 'كيف أبدأ؟', answer: 'تواصل معنا من نموذج التواصل وسنرد عليك بعرض سعر مفصّل وخطة عمل واضحة.' },
      ],
    },
  ],
  defaults: { paddingY: 64, align: 'center' },
  render(props) {
    const items = (props.items || [])
      .map((item) => `<details class="rb-c-faq-item">
        <summary class="rb-c-faq-question">${escapeHtml(item.question)}</summary>
        <p class="rb-c-faq-answer">${multilineHtml(item.answer)}</p>
      </details>`)
      .join('\n      ');
    return `<section class="rb-c-section rb-c-faq rb-align-${alignOf(props, 'center')}${textColorClass(props)}" style="${escapeAttr(sectionStyle(props))}">
  <div class="rb-c-container rb-c-container-narrow">
    <h2 class="rb-c-title">${escapeHtml(props.title)}</h2>
    <p class="rb-c-subtitle rb-c-subtitle-center">${multilineHtml(props.subtitle)}</p>
    <div class="rb-c-faq-list">
      ${items}
    </div>
  </div>
</section>`;
  },
  blade(props) {
    const items = (props.items || [])
      .map((item) => `        <details class="group rounded-xl border border-slate-200 bg-white text-right">
            <summary class="cursor-pointer list-none px-5 py-4 font-bold${bladeHeadingColor(props)}">${bladeText(item.question)}</summary>
            <p class="px-5 pb-5 text-sm leading-relaxed${bladeMutedColor(props)}">${bladeText(item.answer)}</p>
        </details>`)
      .join('\n');
    return `<section class="${bladeAlignClass(props, 'center')}" style="${escapeAttr(sectionStyle(props))}">
    <div class="mx-auto max-w-3xl px-4">
        <h2 class="text-3xl font-bold${bladeHeadingColor(props)}">${bladeText(props.title)}</h2>
        <p class="mx-auto mt-3 max-w-2xl leading-relaxed${bladeMutedColor(props)}">${bladeText(props.subtitle)}</p>
        <div class="mt-10 space-y-3">
${items}
        </div>
    </div>
</section>`;
  },
};

// مواعيد تجريبية يعرضها النموذج اليدوي والمعاينة؛ وحدة الحجوزات تستبدلها بالمواعيد المتاحة فعلياً
const BOOKING_TIME_SLOTS = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00'];

const booking = {
  id: 'booking',
  name: 'نموذج حجز',
  category: 'تواصل وثقة',
  icon: ICONS.booking,
  fields: [
    { key: 'title', label: 'العنوان الرئيسي', type: 'text', default: 'احجز موعدك' },
    { key: 'subtitle', label: 'نص توضيحي', type: 'textarea', default: 'املأ البيانات التالية وسنؤكد حجزك خلال ساعات العمل' },
    { key: 'action', label: 'رابط إرسال الحجز', type: 'url', default: '/bookings' },
    { key: 'btnText', label: 'نص زر التأكيد', type: 'text', default: 'تأكيد الحجز' },
    { key: 'accent', label: 'لون التمييز', type: 'color', default: '#B4003A' },
    {
      key: 'services', label: 'الخدمات المتاحة', type: 'list',
      itemFields: [
        { key: 'name', label: 'اسم الخدمة', type: 'text' },
      ],
      default: [
        { name: 'استشارة أولى' },
        { name: 'جلسة متابعة' },
        { name: 'خدمة صيانة' },
      ],
    },
  ],
  defaults: { paddingY: 64, align: 'center' },
  render(props, context = {}) {
    const accent = accentOf(props);
    const options = (props.services || [])
      .map((service) => `<option>${escapeHtml(service.name)}</option>`)
      .join('');
    const slots = BOOKING_TIME_SLOTS
      .map((slot) => `<option>${slot}</option>`)
      .join('');
    const badge = bookingBinding(context?.modules) === 'module'
      ? '\n    <p class="rb-c-data-badge">مربوط بوحدة الحجوزات — تصل الحجوزات إلى لوحة التحكم</p>'
      : '';
    return `<section class="rb-c-section rb-c-booking rb-align-${alignOf(props, 'center')}${textColorClass(props)}" style="${escapeAttr(sectionStyle(props))}">
  <div class="rb-c-container rb-c-container-narrow">
    <h2 class="rb-c-title">${escapeHtml(props.title)}</h2>
    <p class="rb-c-subtitle rb-c-subtitle-center">${multilineHtml(props.subtitle)}</p>${badge}
    <form class="rb-c-form" onsubmit="return false">
      <label class="rb-c-field"><span>الاسم الكامل</span><input type="text" placeholder="اكتب اسمك الكامل" disabled></label>
      <label class="rb-c-field"><span>رقم الجوال</span><input type="tel" placeholder="05xxxxxxxx" disabled></label>
      <label class="rb-c-field"><span>البريد الإلكتروني</span><input type="email" placeholder="name@example.com" disabled></label>
      <label class="rb-c-field"><span>الخدمة</span><select disabled><option>اختر الخدمة</option>${options}</select></label>
      <label class="rb-c-field"><span>التاريخ المفضل</span><input type="date" disabled></label>
      <label class="rb-c-field"><span>الوقت المفضل</span><select disabled><option>اختر الوقت</option>${slots}</select></label>
      <label class="rb-c-field"><span>ملاحظات</span><textarea rows="3" placeholder="أي تفاصيل تريد إخبارنا بها؟" disabled></textarea></label>
      <button class="rb-c-btn rb-c-btn-primary rb-c-btn-block" type="submit" disabled style="background-color:${accent}">${escapeHtml(props.btnText)}</button>
    </form>
  </div>
</section>`;
  },
  blade(props, context = {}) {
    const accent = accentOf(props);
    if (bookingBinding(context?.modules) === 'module') {
      // نموذج وحدة الحجوزات على الخادم: يرسم العنوان والحقول والمواعيد المتاحة بنفسه
      return `<section class="${bladeAlignClass(props, 'center')}" style="${escapeAttr(sectionStyle(props))}">
    <div class="mx-auto max-w-3xl px-4">
        <x-builder::booking-form :title="${bladeStringExpr(props.title)}" :subtitle="${bladeStringExpr(props.subtitle)}" :button-text="${bladeStringExpr(props.btnText)}" accent="${escapeAttr(accent)}" />
    </div>
</section>`;
    }
    const options = (props.services || [])
      .map((service) => `                <option value="${escapeAttr(service.name)}">${bladeText(service.name)}</option>`)
      .join('\n');
    const slots = BOOKING_TIME_SLOTS
      .map((slot) => `                <option value="${slot}">${slot}</option>`)
      .join('\n');
    return `<section class="${bladeAlignClass(props, 'center')}" style="${escapeAttr(sectionStyle(props))}">
    <div class="mx-auto max-w-3xl px-4">
        <h2 class="text-3xl font-bold${bladeHeadingColor(props)}">${bladeText(props.title)}</h2>
        <p class="mx-auto mt-3 max-w-2xl leading-relaxed${bladeMutedColor(props)}">${bladeText(props.subtitle)}</p>
        <form method="POST" action="${escapeAttr(safeUrl(props.action))}" class="mt-8 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-right shadow-sm">
            @csrf
            <div>
                <label for="rb-booking-name" class="mb-1.5 block text-sm font-semibold${bladeHeadingColor(props)}">الاسم الكامل</label>
                <input id="rb-booking-name" name="name" type="text" required class="w-full rounded-xl border border-slate-300 px-4 py-2.5 outline-none focus:border-[#B4003A]" placeholder="اكتب اسمك الكامل">
            </div>
            <div>
                <label for="rb-booking-phone" class="mb-1.5 block text-sm font-semibold${bladeHeadingColor(props)}">رقم الجوال</label>
                <input id="rb-booking-phone" name="phone" type="tel" required class="w-full rounded-xl border border-slate-300 px-4 py-2.5 outline-none focus:border-[#B4003A]" placeholder="05xxxxxxxx">
            </div>
            <div>
                <label for="rb-booking-email" class="mb-1.5 block text-sm font-semibold${bladeHeadingColor(props)}">البريد الإلكتروني</label>
                <input id="rb-booking-email" name="email" type="email" class="w-full rounded-xl border border-slate-300 px-4 py-2.5 outline-none focus:border-[#B4003A]" placeholder="name@example.com">
            </div>
            <div>
                <label for="rb-booking-service" class="mb-1.5 block text-sm font-semibold${bladeHeadingColor(props)}">الخدمة</label>
                <select id="rb-booking-service" name="service" required class="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 outline-none focus:border-[#B4003A]">
                    <option value="">اختر الخدمة</option>
${options}
                </select>
            </div>
            <div>
                <label for="rb-booking-date" class="mb-1.5 block text-sm font-semibold${bladeHeadingColor(props)}">التاريخ المفضل</label>
                <input id="rb-booking-date" name="booking_date" type="date" required class="w-full rounded-xl border border-slate-300 px-4 py-2.5 outline-none focus:border-[#B4003A]">
            </div>
            <div>
                <label for="rb-booking-time" class="mb-1.5 block text-sm font-semibold${bladeHeadingColor(props)}">الوقت المفضل</label>
                <select id="rb-booking-time" name="time_slot" required class="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 outline-none focus:border-[#B4003A]">
                    <option value="">اختر الوقت</option>
${slots}
                </select>
            </div>
            <div>
                <label for="rb-booking-note" class="mb-1.5 block text-sm font-semibold${bladeHeadingColor(props)}">ملاحظات</label>
                <textarea id="rb-booking-note" name="note" rows="3" class="w-full rounded-xl border border-slate-300 px-4 py-2.5 outline-none focus:border-[#B4003A]" placeholder="أي تفاصيل تريد إخبارنا بها؟"></textarea>
            </div>
            <button type="submit" class="block w-full rounded-xl px-6 py-3 font-semibold text-white hover:opacity-90" style="background-color:${accent}">${bladeText(props.btnText)}</button>
        </form>
    </div>
</section>`;
  },
};

const contact = {
  id: 'contact',
  name: 'نموذج تواصل',
  category: 'تواصل وثقة',
  icon: ICONS.contact,
  fields: [
    { key: 'title', label: 'العنوان الرئيسي', type: 'text', default: 'تواصل معنا' },
    { key: 'subtitle', label: 'نص توضيحي', type: 'textarea', default: 'يسعدنا الرد على استفساراتك في أسرع وقت' },
    { key: 'phone', label: 'رقم الهاتف', type: 'text', default: '+966 50 000 0000' },
    { key: 'email', label: 'البريد الإلكتروني', type: 'text', default: 'info@example.com' },
    { key: 'address', label: 'العنوان', type: 'text', default: 'الرياض، المملكة العربية السعودية' },
    { key: 'btnText', label: 'نص زر الإرسال', type: 'text', default: 'إرسال الرسالة' },
  ],
  defaults: { paddingY: 64, align: 'center' },
  render(props) {
    return `<section class="rb-c-section rb-c-contact rb-align-${alignOf(props, 'center')}${textColorClass(props)}" style="${escapeAttr(sectionStyle(props))}">
  <div class="rb-c-container rb-c-container-narrow">
    <h2 class="rb-c-title">${escapeHtml(props.title)}</h2>
    <p class="rb-c-subtitle rb-c-subtitle-center">${multilineHtml(props.subtitle)}</p>
    <div class="rb-c-contact-info">
      <span>${escapeHtml(props.phone)}</span>
      <span dir="ltr">${escapeHtml(props.email)}</span>
      <span>${escapeHtml(props.address)}</span>
    </div>
    <form class="rb-c-form" onsubmit="return false">
      <label class="rb-c-field"><span>الاسم</span><input type="text" placeholder="اكتب اسمك" disabled></label>
      <label class="rb-c-field"><span>البريد الإلكتروني</span><input type="email" placeholder="name@example.com" disabled></label>
      <label class="rb-c-field"><span>رسالتك</span><textarea rows="4" placeholder="كيف يمكننا مساعدتك؟" disabled></textarea></label>
      <button class="rb-c-btn rb-c-btn-primary rb-c-btn-block" type="submit" disabled>${escapeHtml(props.btnText)}</button>
    </form>
  </div>
</section>`;
  },
  blade(props, context = {}) {
    const slug = safePageSlug(context?.slug);
    return `<section class="${bladeAlignClass(props, 'center')}" style="${escapeAttr(sectionStyle(props))}">
    <div class="mx-auto max-w-3xl px-4">
        <h2 class="text-3xl font-bold${bladeHeadingColor(props)}">${bladeText(props.title)}</h2>
        <p class="mx-auto mt-3 max-w-2xl leading-relaxed${bladeMutedColor(props)}">${bladeText(props.subtitle)}</p>
        <div class="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm${bladeMutedColor(props)}">
            <span dir="ltr">${bladeText(props.phone)}</span>
            <span dir="ltr">${bladeText(props.email)}</span>
            <span>${bladeText(props.address)}</span>
        </div>
        <form method="POST" action="{{ route('builder.contact.submit') }}" class="mt-8 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-right shadow-sm">
            @csrf
            <input type="hidden" name="page_slug" value="{{ ${bladeStringExpr(slug)} }}">
            <input type="text" name="website" value="" tabindex="-1" autocomplete="off" style="display:none" aria-hidden="true">
            @if(session('success'))
                <p class="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">{{ session('success') }}</p>
            @endif
            @if(isset($errors) && $errors->any())
                <ul class="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                    @foreach($errors->all() as $error)
                        <li>{{ $error }}</li>
                    @endforeach
                </ul>
            @endif
            <div>
                <label for="rb-name" class="mb-1.5 block text-sm font-semibold${bladeHeadingColor(props)}">الاسم</label>
                <input id="rb-name" name="name" type="text" required value="{{ old('name') }}" class="w-full rounded-xl border border-slate-300 px-4 py-2.5 outline-none focus:border-[#B4003A]" placeholder="اكتب اسمك">
            </div>
            <div>
                <label for="rb-phone" class="mb-1.5 block text-sm font-semibold${bladeHeadingColor(props)}">رقم الجوال (اختياري)</label>
                <input id="rb-phone" name="phone" type="tel" value="{{ old('phone') }}" class="w-full rounded-xl border border-slate-300 px-4 py-2.5 outline-none focus:border-[#B4003A]" placeholder="05xxxxxxxx">
            </div>
            <div>
                <label for="rb-email" class="mb-1.5 block text-sm font-semibold${bladeHeadingColor(props)}">البريد الإلكتروني</label>
                <input id="rb-email" name="email" type="email" required value="{{ old('email') }}" class="w-full rounded-xl border border-slate-300 px-4 py-2.5 outline-none focus:border-[#B4003A]" placeholder="name@example.com">
            </div>
            <div>
                <label for="rb-message" class="mb-1.5 block text-sm font-semibold${bladeHeadingColor(props)}">رسالتك</label>
                <textarea id="rb-message" name="message" rows="4" required class="w-full rounded-xl border border-slate-300 px-4 py-2.5 outline-none focus:border-[#B4003A]" placeholder="كيف يمكننا مساعدتك؟">{{ old('message') }}</textarea>
            </div>
            <button type="submit" class="block w-full rounded-xl bg-[#B4003A] px-6 py-3 font-semibold text-white hover:opacity-90">${bladeText(props.btnText)}</button>
        </form>
    </div>
</section>`;
  },
};

const footer = {
  id: 'footer',
  name: 'فوتر',
  category: 'هيكل الصفحة',
  icon: ICONS.footer,
  fields: [
    { key: 'logoText', label: 'اسم الشركة', type: 'text', default: 'شركتنا' },
    { key: 'about', label: 'نبذة عن الشركة', type: 'textarea', default: 'شركة متخصصة في تصميم وتطوير المواقع والتطبيقات والمتاجر الإلكترونية، بخبرة طويلة وفريق محترف يهتم بالتفاصيل.' },
    { key: 'copyright', label: 'نص الحقوق', type: 'text', default: '© 2026 شركتنا. جميع الحقوق محفوظة.' },
    {
      key: 'links', label: 'روابط سريعة', type: 'list',
      itemFields: [
        { key: 'label', label: 'اسم الرابط', type: 'text' },
        { key: 'url', label: 'الرابط', type: 'url' },
      ],
      default: [
        { label: 'خدماتنا', url: '#services' },
        { label: 'الأسعار', url: '#pricing' },
        { label: 'تواصل معنا', url: '#contact' },
      ],
    },
  ],
  defaults: { bg: '#0B1F4A', textColor: '#FFFFFF', paddingY: 56, align: 'start' },
  render(props) {
    const links = (props.links || [])
      .map((link) => `<a class="rb-c-footer-link" href="${escapeAttr(safeUrl(link.url))}">${escapeHtml(link.label)}</a>`)
      .join('');
    return `<footer class="rb-c-section rb-c-footer rb-align-${alignOf(props)}${textColorClass(props)}" style="${escapeAttr(sectionStyle(props))}">
  <div class="rb-c-container">
    <div class="rb-c-footer-inner">
      <div class="rb-c-footer-about">
        <span class="rb-c-logo">${escapeHtml(props.logoText)}</span>
        <p>${multilineHtml(props.about)}</p>
      </div>
      <nav class="rb-c-footer-links">
        <strong>روابط سريعة</strong>
        ${links}
      </nav>
    </div>
    <p class="rb-c-copyright">${escapeHtml(props.copyright)}</p>
  </div>
</footer>`;
  },
  blade(props) {
    const links = (props.links || [])
      .map((link) => `                    <a href="${escapeAttr(safeUrl(link.url))}" class="block text-sm opacity-80 hover:opacity-100">${bladeText(link.label)}</a>`)
      .join('\n');
    return `<footer class="${bladeAlignClass(props)}" style="${escapeAttr(sectionStyle(props))}">
    <div class="mx-auto max-w-6xl px-4">
        <div class="flex flex-wrap justify-between gap-8">
            <div class="max-w-md">
                <span class="text-xl font-bold">${bladeText(props.logoText)}</span>
                <p class="mt-3 text-sm leading-relaxed opacity-80">${bladeText(props.about)}</p>
            </div>
            <nav>
                <strong class="mb-3 block">روابط سريعة</strong>
                <div class="space-y-2">
${links}
                </div>
            </nav>
        </div>
        <p class="mt-10 border-t border-white/20 pt-5 text-center text-sm opacity-80">${bladeText(props.copyright)}</p>
    </div>
</footer>`;
  },
};

const customForm = {
  id: 'custom-form',
  name: 'نموذج مخصص',
  category: 'تواصل وثقة',
  icon: ICONS['custom-form'],
  fields: [
    { key: 'title', label: 'العنوان الرئيسي', type: 'text', default: 'اطلب خدمتك الآن' },
    { key: 'subtitle', label: 'نص توضيحي', type: 'textarea', default: 'املأ البيانات التالية وسنتواصل معك في أقرب وقت' },
    { key: 'formKey', label: 'اسم النموذج الداخلي', type: 'text', default: 'request-form' },
    { key: 'submitText', label: 'نص زر الإرسال', type: 'text', default: 'إرسال الطلب' },
    { key: 'successMessage', label: 'رسالة الشكر بعد الإرسال', type: 'text', default: 'شكراً لك، وصلنا طلبك وسنرد عليك قريباً.' },
    {
      key: 'notifyEmail', label: 'تنبيه بالبريد عند كل إرسال؟', type: 'select', default: 'no',
      options: [
        { value: 'no', label: 'لا' },
        { value: 'yes', label: 'نعم — بريد إلى إدارة الموقع' },
      ],
    },
    {
      key: 'notifyWhatsapp', label: 'تنبيه واتساب عند كل إرسال؟', type: 'select', default: 'no',
      options: [
        { value: 'no', label: 'لا' },
        { value: 'yes', label: 'نعم — واتساب إلى المدير' },
      ],
    },
    { key: 'fields', label: 'حقول النموذج', type: 'form-fields', default: defaultFormFields() },
  ],
  defaults: { paddingY: 64, align: 'center' },
  render(props) {
    const fields = normalizeFormFields(props.fields);
    const controls = fields.map((field) => {
      const requiredMark = field.required ? ' *' : '';
      if (field.type === 'textarea') {
        return `<label class="rb-c-field"><span>${escapeHtml(field.label)}${requiredMark}</span><textarea rows="4" placeholder="${escapeAttr(field.placeholder)}" disabled></textarea></label>`;
      }
      if (field.type === 'select') {
        const options = field.options.map((option) => `<option>${escapeHtml(option)}</option>`).join('');
        return `<label class="rb-c-field"><span>${escapeHtml(field.label)}${requiredMark}</span><select disabled><option>اختر...</option>${options}</select></label>`;
      }
      if (field.type === 'checkbox') {
        return `<label class="rb-c-field rb-c-check"><input type="checkbox" disabled><span>${escapeHtml(field.label)}${requiredMark}</span></label>`;
      }
      const inputType = field.type === 'phone' ? 'tel' : field.type;
      return `<label class="rb-c-field"><span>${escapeHtml(field.label)}${requiredMark}</span><input type="${inputType}" placeholder="${escapeAttr(field.placeholder)}" disabled></label>`;
    }).join('');
    return `<section class="rb-c-section rb-c-contact rb-align-${alignOf(props, 'center')}${textColorClass(props)}" style="${escapeAttr(sectionStyle(props))}">
  <div class="rb-c-container rb-c-container-narrow">
    <h2 class="rb-c-title">${escapeHtml(props.title)}</h2>
    <p class="rb-c-subtitle rb-c-subtitle-center">${multilineHtml(props.subtitle)}</p>
    <form class="rb-c-form" onsubmit="return false">
      ${controls}
      <button class="rb-c-btn rb-c-btn-primary rb-c-btn-block" type="submit" disabled>${escapeHtml(props.submitText || 'إرسال')}</button>
    </form>
  </div>
</section>`;
  },
  blade(props, context = {}) {
    const formKey = normalizeFormKey(props.formKey);
    const slug = safePageSlug(context?.slug);
    const heading = bladeHeadingColor(props);
    const fields = normalizeFormFields(props.fields);
    const inputClass = 'w-full rounded-xl border border-slate-300 px-4 py-2.5 outline-none focus:border-[#B4003A]';
    const controls = fields.map((field) => {
      const id = `rb-${formKey}-${field.key}`;
      const requiredAttr = field.required ? ' required' : '';
      const requiredMark = field.required ? ' *' : '';
      const label = `<label for="${id}" class="mb-1.5 block text-sm font-semibold${heading}">${bladeText(field.label)}${requiredMark}</label>`;
      const placeholder = field.placeholder ? ` placeholder="${escapeAttr(field.placeholder)}"` : '';
      if (field.type === 'textarea') {
        return `            <div>\n                ${label}\n                <textarea id="${id}" name="fields[${field.key}]" rows="4"${requiredAttr} class="${inputClass}"${placeholder}>{{ old('fields.${field.key}') }}</textarea>\n            </div>`;
      }
      if (field.type === 'select') {
        const options = field.options.map((option) => `                    <option value="${escapeAttr(option)}" @selected(old('fields.${field.key}') === ${bladeStringExpr(option)})>${bladeText(option)}</option>`).join('\n');
        return `            <div>\n                ${label}\n                <select id="${id}" name="fields[${field.key}]"${requiredAttr} class="${inputClass}">\n                    <option value="">اختر...</option>\n${options}\n                </select>\n            </div>`;
      }
      if (field.type === 'checkbox') {
        return `            <div class="flex items-center gap-2">\n                <input id="${id}" name="fields[${field.key}]" type="checkbox" value="1" @checked(old('fields.${field.key}')) class="h-5 w-5 accent-[#B4003A]">\n                <label for="${id}" class="text-sm font-semibold${heading}">${bladeText(field.label)}${requiredMark}</label>\n            </div>`;
      }
      const inputType = field.type === 'phone' ? 'tel' : field.type;
      return `            <div>\n                ${label}\n                <input id="${id}" name="fields[${field.key}]" type="${inputType}"${requiredAttr} value="{{ old('fields.${field.key}') }}" class="${inputClass}"${placeholder}>\n            </div>`;
    }).join('\n');
    return `<section class="${bladeAlignClass(props, 'center')}" style="${escapeAttr(sectionStyle(props))}">
    <div class="mx-auto max-w-3xl px-4">
        <h2 class="text-3xl font-bold${heading}">${bladeText(props.title)}</h2>
        <p class="mx-auto mt-3 max-w-2xl leading-relaxed${bladeMutedColor(props)}">${bladeText(props.subtitle)}</p>
        <form method="POST" action="{{ route('builder.forms.submit', ${bladeStringExpr(formKey)}) }}" class="mt-8 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-right shadow-sm">
            @csrf
            <input type="hidden" name="page_slug" value="{{ ${bladeStringExpr(slug)} }}">
            <input type="text" name="website" value="" tabindex="-1" autocomplete="off" style="display:none" aria-hidden="true">
            @if(session('success'))
                <p class="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">{{ session('success') }}</p>
            @endif
            @if(isset($errors) && $errors->any())
                <ul class="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                    @foreach($errors->all() as $error)
                        <li>{{ $error }}</li>
                    @endforeach
                </ul>
            @endif
${controls}
            <button type="submit" class="block w-full rounded-xl bg-[#B4003A] px-6 py-3 font-semibold text-white hover:opacity-90">${bladeText(props.submitText || 'إرسال')}</button>
        </form>
    </div>
</section>`;
  },
};

const languageSwitcher = {
  id: 'language-switcher',
  name: 'مبدّل اللغة',
  category: 'هيكل الصفحة',
  icon: ICONS['language-switcher'],
  fields: [
    { key: 'arText', label: 'نص العربية', type: 'text', default: 'العربية' },
    { key: 'enText', label: 'نص الإنجليزية', type: 'text', default: 'English' },
  ],
  defaults: { paddingY: 16, align: 'center' },
  render(props, context = {}) {
    const locale = context?.locale === 'en' ? 'en' : 'ar';
    return `<section class="rb-c-section rb-align-${alignOf(props, 'center')}${textColorClass(props)}" style="${escapeAttr(sectionStyle(props))}">
  <div class="rb-c-container">
    <nav class="rb-c-lang-switch" aria-label="Language">
      <a href="#" onclick="return false" class="${locale === 'ar' ? 'active' : ''}">${escapeHtml(props.arText || 'العربية')}</a>
      <span aria-hidden="true">|</span>
      <a href="#" onclick="return false" class="${locale === 'en' ? 'active' : ''}">${escapeHtml(props.enText || 'English')}</a>
    </nav>
  </div>
</section>`;
  },
  blade(props, context = {}) {
    const slug = safePageSlug(context?.slug);
    const locale = context?.locale === 'en' ? 'en' : 'ar';
    const arHref = slug ? `{{ url('/${slug}') }}` : '#';
    const enHref = slug ? `{{ url('/en/${slug}') }}` : '#';
    const arClass = locale === 'ar' ? 'font-bold text-[#B4003A]' : 'text-slate-600 hover:text-[#B4003A]';
    const enClass = locale === 'en' ? 'font-bold text-[#B4003A]' : 'text-slate-600 hover:text-[#B4003A]';
    return `<section class="${bladeAlignClass(props, 'center')}" style="${escapeAttr(sectionStyle(props))}">
    <div class="mx-auto max-w-6xl px-4">
        <nav class="flex items-center gap-3 text-sm" aria-label="Language">
            <a href="${arHref}" hreflang="ar" lang="ar" class="${arClass}">${bladeText(props.arText || 'العربية')}</a>
            <span aria-hidden="true" class="text-slate-300">|</span>
            <a href="${enHref}" hreflang="en" lang="en" class="${enClass}">${bladeText(props.enText || 'English')}</a>
        </nav>
    </div>
</section>`;
  },
};

// ---------- مكونات المرحلة السابعة ----------

const YES_NO_OPTIONS = [
  { value: 'yes', label: 'نعم' },
  { value: 'no', label: 'لا' },
];

const slider = {
  id: 'slider',
  name: 'سلايدر صور',
  category: 'أقسام رئيسية',
  icon: ICONS.slider,
  fields: [
    { key: 'title', label: 'العنوان الرئيسي', type: 'text', default: 'عروضنا المميزة' },
    { key: 'subtitle', label: 'نص توضيحي', type: 'textarea', default: 'تشكيلة مختارة من أفضل منتجاتنا وخدماتنا' },
    {
      key: 'slides', label: 'الشرائح', type: 'list',
      itemFields: [
        { key: 'image', label: 'الصورة', type: 'image' },
        { key: 'title', label: 'عنوان الشريحة', type: 'text' },
        { key: 'text', label: 'نص الشريحة', type: 'textarea' },
        { key: 'url', label: 'رابط الزر (اختياري)', type: 'url' },
      ],
      default: [
        { image: placeholderImage(0), title: 'عرض الموسم الجديد', text: 'خصومات تصل إلى 30% على تشكيلة مختارة لفترة محدودة.', url: '#products' },
        { image: placeholderImage(1), title: 'وصل حديثاً', text: 'أحدث المنتجات التي وصلت متجرنا هذا الأسبوع.', url: '#products' },
        { image: placeholderImage(2), title: 'توصيل مجاني', text: 'توصيل مجاني للطلبات فوق 200 ر.س داخل المملكة.', url: '#contact' },
      ],
    },
    { key: 'autoplay', label: 'تشغيل تلقائي', type: 'select', default: 'yes', options: YES_NO_OPTIONS },
    { key: 'interval', label: 'مدة كل شريحة (ثوانٍ)', type: 'number', default: 5, min: 2, max: 30 },
    { key: 'arrows', label: 'إظهار الأسهم', type: 'select', default: 'yes', options: YES_NO_OPTIONS },
    { key: 'dots', label: 'إظهار النقاط', type: 'select', default: 'yes', options: YES_NO_OPTIONS },
    { key: 'accent', label: 'لون التمييز', type: 'color', default: '#B4003A' },
  ],
  defaults: { paddingY: 56, align: 'center' },
  render(props) {
    const accent = accentOf(props);
    const slides = listOf(props, 'slides')
      .map((slide, index) => {
        const safe = safeImageUrl(itemProp(slide, 'image'));
        const src = safe === '#' ? placeholderImage(index) : safe;
        const caption = hasText(itemProp(slide, 'title')) || hasText(itemProp(slide, 'text'))
          ? `<div class="rb-c-slide-caption">
          <h3>${escapeHtml(itemProp(slide, 'title'))}</h3>
          <p>${multilineHtml(itemProp(slide, 'text'))}</p>
        </div>`
          : '';
        return `<article class="rb-c-slide">
        <img src="${escapeAttr(src)}" alt="${escapeAttr(itemProp(slide, 'title'))}" loading="lazy">
        ${caption}
      </article>`;
      })
      .join('\n      ');
    const arrows = isYes(props.arrows)
      ? '<span class="rb-c-slider-arrow rb-c-slider-arrow-prev" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg></span><span class="rb-c-slider-arrow rb-c-slider-arrow-next" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></span>'
      : '';
    const dots = isYes(props.dots)
      ? `<div class="rb-c-slider-dots" aria-hidden="true">${listOf(props, 'slides').map((slide, index) => `<span class="rb-c-slider-dot"${index === 0 ? ` style="background-color:${accent}"` : ''}></span>`).join('')}</div>`
      : '';
    return `<section class="rb-c-section rb-c-slider rb-align-${alignOf(props, 'center')}${textColorClass(props)}" style="${escapeAttr(sectionStyle(props))}">
  <div class="rb-c-container">
    <h2 class="rb-c-title">${escapeHtml(props.title)}</h2>
    <p class="rb-c-subtitle rb-c-subtitle-center">${multilineHtml(props.subtitle)}</p>
    <div class="rb-c-slider-box">
      <div class="rb-c-slider-track">
      ${slides}
      </div>
      ${arrows}
    </div>
    ${dots}
  </div>
</section>`;
  },
  blade(props, context = {}) {
    const accent = accentOf(props);
    const id = `rb-slider-${instanceIndex(context)}`;
    const slides = listOf(props, 'slides')
      .map((slide, index) => {
        const safe = safeImageUrl(itemProp(slide, 'image'));
        const src = safe === '#' ? placeholderImage(index) : safe;
        const url = safeUrl(itemProp(slide, 'url'));
        const button = url !== '#'
          ? `\n                        <a href="${escapeAttr(url)}" class="mt-3 inline-block rounded-xl px-5 py-2 text-sm font-semibold text-white hover:opacity-90" style="background-color:${accent}">المزيد</a>`
          : '';
        const caption = hasText(itemProp(slide, 'title')) || hasText(itemProp(slide, 'text'))
          ? `\n                    <div class="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-6 text-right">\n                        <h3 class="text-xl font-bold text-white">${bladeText(itemProp(slide, 'title'))}</h3>\n                        <p class="mt-1 text-sm text-white/85">${bladeText(itemProp(slide, 'text'))}</p>${button}\n                    </div>`
          : '';
        return `                <article class="relative min-w-full snap-center overflow-hidden rounded-2xl" data-rb-slide>
                    <img src="${escapeAttr(src)}" alt="${escapeAttr(itemProp(slide, 'title'))}" class="h-80 w-full object-cover" loading="lazy">${caption}
                </article>`;
      })
      .join('\n');
    const arrows = isYes(props.arrows)
      ? `\n            <button type="button" data-rb-prev aria-label="الشريحة السابقة" class="absolute right-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow hover:bg-white"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>\n            <button type="button" data-rb-next aria-label="الشريحة التالية" class="absolute left-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow hover:bg-white"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>`
      : '';
    const dots = isYes(props.dots)
      ? `\n            <div class="mt-4 flex justify-center gap-2">\n${listOf(props, 'slides').map((slide, index) => `                <button type="button" data-rb-dot aria-label="الانتقال إلى الشريحة ${index + 1}" class="h-2.5 w-2.5 rounded-full bg-slate-300"${index === 0 ? ` style="background-color:${accent}"` : ''}></button>`).join('\n')}\n            </div>`
      : '';
    return `<section class="${bladeAlignClass(props, 'center')}" style="${escapeAttr(sectionStyle(props))}">
    <div class="mx-auto max-w-6xl px-4">
        <h2 class="text-3xl font-bold${bladeHeadingColor(props)}">${bladeText(props.title)}</h2>
        <p class="mx-auto mt-3 max-w-2xl leading-relaxed${bladeMutedColor(props)}">${bladeText(props.subtitle)}</p>
        <div class="relative mt-10" id="${id}" data-autoplay="${isYes(props.autoplay) ? '1' : '0'}" data-interval="${safeInt(props.interval, 5, 2, 30)}" data-accent="${accent}">
            <div class="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-2 motion-reduce:scroll-auto" data-rb-track>
${slides}
            </div>${arrows}${dots}
        </div>
    </div>
    ${sliderScript(id)}
</section>`;
  },
};

const testimonialSlider = {
  id: 'testimonial-slider',
  name: 'سلايدر آراء العملاء',
  category: 'تواصل وثقة',
  icon: ICONS['testimonial-slider'],
  fields: [
    { key: 'title', label: 'العنوان الرئيسي', type: 'text', default: 'ماذا قال عملاؤنا؟' },
    { key: 'subtitle', label: 'نص توضيحي', type: 'textarea', default: 'آراء حقيقية من عملاء تعاملوا معنا' },
    {
      key: 'items', label: 'آراء العملاء', type: 'list',
      itemFields: [
        { key: 'text', label: 'نص الرأي', type: 'textarea' },
        { key: 'name', label: 'اسم العميل', type: 'text' },
        { key: 'role', label: 'وظيفة العميل أو شركته', type: 'text' },
      ],
      default: [
        { text: 'تعامل راقٍ والتزام كامل بالمواعيد، والموقع الجديد رفع مبيعاتنا بشكل واضح من أول شهر.', name: 'أحمد السالم', role: 'مدير متجر إلكتروني' },
        { text: 'فهموا احتياجنا من أول اجتماع، والنتيجة كانت أفضل مما توقعنا في التصميم والسرعة.', name: 'سارة العتيبي', role: 'صاحبة مشروع تجميل' },
        { text: 'الدعم الفني سريع ومتعاون، وأي ملاحظة يتم التعامل معها في نفس اليوم.', name: 'محمد الشريف', role: 'مدير شركة عقارية' },
        { text: 'أفضل استثمار قمنا به هذا العام، والفريق متعاون في كل التفاصيل الصغيرة.', name: 'هند الزهراني', role: 'مديرة تسويق' },
      ],
    },
    { key: 'autoplay', label: 'تشغيل تلقائي', type: 'select', default: 'yes', options: YES_NO_OPTIONS },
    { key: 'interval', label: 'مدة كل رأي (ثوانٍ)', type: 'number', default: 6, min: 2, max: 30 },
    { key: 'arrows', label: 'إظهار الأسهم', type: 'select', default: 'yes', options: YES_NO_OPTIONS },
    { key: 'dots', label: 'إظهار النقاط', type: 'select', default: 'yes', options: YES_NO_OPTIONS },
    { key: 'accent', label: 'لون التمييز', type: 'color', default: '#B4003A' },
  ],
  defaults: { paddingY: 64, align: 'center' },
  render(props) {
    const accent = accentOf(props);
    const slides = listOf(props, 'items')
      .map((item) => {
        const initial = escapeHtml(String(itemProp(item, 'name') ?? '').trim().charAt(0) || '؟');
        return `<figure class="rb-c-slide rb-c-quote-slide">
        <span class="rb-c-stars" aria-label="تقييم خمس نجوم">★★★★★</span>
        <blockquote class="rb-c-quote-text">«${multilineHtml(itemProp(item, 'text'))}»</blockquote>
        <figcaption class="rb-c-quote-person">
          <span class="rb-c-avatar" aria-hidden="true">${initial}</span>
          <span><strong>${escapeHtml(itemProp(item, 'name'))}</strong><small>${escapeHtml(itemProp(item, 'role'))}</small></span>
        </figcaption>
      </figure>`;
      })
      .join('\n      ');
    const arrows = isYes(props.arrows)
      ? '<span class="rb-c-slider-arrow rb-c-slider-arrow-prev" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg></span><span class="rb-c-slider-arrow rb-c-slider-arrow-next" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></span>'
      : '';
    const dots = isYes(props.dots)
      ? `<div class="rb-c-slider-dots" aria-hidden="true">${listOf(props, 'items').map((item, index) => `<span class="rb-c-slider-dot"${index === 0 ? ` style="background-color:${accent}"` : ''}></span>`).join('')}</div>`
      : '';
    return `<section class="rb-c-section rb-c-testimonials rb-align-${alignOf(props, 'center')}${textColorClass(props)}" style="${escapeAttr(sectionStyle(props))}">
  <div class="rb-c-container">
    <h2 class="rb-c-title">${escapeHtml(props.title)}</h2>
    <p class="rb-c-subtitle rb-c-subtitle-center">${multilineHtml(props.subtitle)}</p>
    <div class="rb-c-slider-box">
      <div class="rb-c-slider-track">
      ${slides}
      </div>
      ${arrows}
    </div>
    ${dots}
  </div>
</section>`;
  },
  blade(props, context = {}) {
    const accent = accentOf(props);
    const id = `rb-testimonials-${instanceIndex(context)}`;
    const slides = listOf(props, 'items')
      .map((item) => {
        const initial = escapeHtml(String(itemProp(item, 'name') ?? '').trim().charAt(0) || '؟');
        return `                <figure class="min-w-full snap-center px-1" data-rb-slide>
                    <div class="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                        <span class="text-amber-500" aria-label="تقييم خمس نجوم">★★★★★</span>
                        <blockquote class="mt-3 text-lg leading-relaxed${bladeMutedColor(props)}">«${bladeText(itemProp(item, 'text'))}»</blockquote>
                        <figcaption class="mt-5 flex items-center justify-center gap-3">
                            <span class="flex h-11 w-11 items-center justify-center rounded-full bg-[#0B1F4A] font-bold text-white" aria-hidden="true">${initial}</span>
                            <span class="text-right">
                                <strong class="block${bladeHeadingColor(props)}">${bladeText(itemProp(item, 'name'))}</strong>
                                <small class="${bladeMutedColor(props).trim()}">${bladeText(itemProp(item, 'role'))}</small>
                            </span>
                        </figcaption>
                    </div>
                </figure>`;
      })
      .join('\n');
    const arrows = isYes(props.arrows)
      ? `\n            <button type="button" data-rb-prev aria-label="الرأي السابق" class="absolute right-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow hover:bg-white"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>\n            <button type="button" data-rb-next aria-label="الرأي التالي" class="absolute left-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow hover:bg-white"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>`
      : '';
    const dots = isYes(props.dots)
      ? `\n            <div class="mt-4 flex justify-center gap-2">\n${listOf(props, 'items').map((item, index) => `                <button type="button" data-rb-dot aria-label="الانتقال إلى الرأي ${index + 1}" class="h-2.5 w-2.5 rounded-full bg-slate-300"${index === 0 ? ` style="background-color:${accent}"` : ''}></button>`).join('\n')}\n            </div>`
      : '';
    return `<section class="${bladeAlignClass(props, 'center')}" style="${escapeAttr(sectionStyle(props))}">
    <div class="mx-auto max-w-6xl px-4">
        <h2 class="text-3xl font-bold${bladeHeadingColor(props)}">${bladeText(props.title)}</h2>
        <p class="mx-auto mt-3 max-w-2xl leading-relaxed${bladeMutedColor(props)}">${bladeText(props.subtitle)}</p>
        <div class="relative mt-10" id="${id}" data-autoplay="${isYes(props.autoplay) ? '1' : '0'}" data-interval="${safeInt(props.interval, 6, 2, 30)}" data-accent="${accent}">
            <div class="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-2 motion-reduce:scroll-auto" data-rb-track>
${slides}
            </div>${arrows}${dots}
        </div>
    </div>
    ${sliderScript(id)}
</section>`;
  },
};

const video = {
  id: 'video',
  name: 'فيديو',
  category: 'محتوى',
  icon: ICONS.video,
  fields: [
    { key: 'title', label: 'العنوان الرئيسي', type: 'text', default: 'شاهد الفيديو التعريفي' },
    { key: 'subtitle', label: 'نص توضيحي', type: 'textarea', default: 'تعرف علينا أكثر في دقيقتين' },
    {
      key: 'provider', label: 'مصدر الفيديو', type: 'select', default: 'youtube',
      options: [
        { value: 'youtube', label: 'يوتيوب' },
        { value: 'vimeo', label: 'فيميو' },
        { value: 'mp4', label: 'ملف MP4' },
      ],
    },
    { key: 'url', label: 'رابط الفيديو', type: 'url', default: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ' },
    { key: 'poster', label: 'صورة الغلاف (اختيارية)', type: 'image', default: placeholderImage(1) },
    { key: 'videoTitle', label: 'عنوان الفيديو لقارئات الشاشة (اختياري)', type: 'text', default: '' },
    { key: 'accent', label: 'لون زر التشغيل', type: 'color', default: '#B4003A' },
  ],
  defaults: { paddingY: 64, align: 'center' },
  render(props) {
    const accent = accentOf(props);
    const embed = videoEmbed(props.provider, props.url);
    const title = hasText(props.videoTitle) ? props.videoTitle : (hasText(props.title) ? props.title : 'فيديو');
    const poster = safeImageUrl(props.poster);
    let media;
    if (!embed) {
      media = '<div class="rb-c-video-empty"><p>أضف رابط فيديو صحيحاً من يوتيوب أو فيميو أو ملف MP4</p></div>';
    } else if (embed.kind === 'video') {
      media = `<video class="rb-c-video-el" controls preload="metadata"${poster !== '#' ? ` poster="${escapeAttr(poster)}"` : ''} aria-label="${escapeAttr(title)}"><source src="${escapeAttr(embed.src)}" type="video/mp4">متصفحك لا يدعم تشغيل الفيديو</video>`;
    } else {
      media = `<div class="rb-c-video-facade">
        <img src="${escapeAttr(poster !== '#' ? poster : placeholderImage(1))}" alt="${escapeAttr(title)}" loading="lazy">
        <span class="rb-c-video-play" style="background-color:${accent}"><svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></span>
        <span class="rb-c-video-badge">${props.provider === 'vimeo' ? 'فيميو' : 'يوتيوب'}</span>
      </div>`;
    }
    return `<section class="rb-c-section rb-c-video rb-align-${alignOf(props, 'center')}${textColorClass(props)}" style="${escapeAttr(sectionStyle(props))}">
  <div class="rb-c-container rb-c-container-narrow">
    <h2 class="rb-c-title">${escapeHtml(props.title)}</h2>
    <p class="rb-c-subtitle rb-c-subtitle-center">${multilineHtml(props.subtitle)}</p>
    <div class="rb-c-video-box">
      ${media}
    </div>
  </div>
</section>`;
  },
  blade(props, context = {}) {
    const accent = accentOf(props);
    const id = `rb-video-${instanceIndex(context)}`;
    const embed = videoEmbed(props.provider, props.url);
    const title = hasText(props.videoTitle) ? props.videoTitle : (hasText(props.title) ? props.title : 'فيديو');
    const poster = safeImageUrl(props.poster);
    let media;
    let script = '';
    if (!embed) {
      media = `            <div class="flex aspect-video items-center justify-center p-6 text-center text-white/80">
                <p>أضف رابط فيديو صحيحاً من يوتيوب أو فيميو أو ملف MP4</p>
            </div>`;
    } else if (embed.kind === 'video') {
      media = `            <video class="aspect-video w-full" controls preload="metadata"${poster !== '#' ? ` poster="${escapeAttr(poster)}"` : ''} aria-label="${escapeAttr(title)}">
                <source src="${escapeAttr(embed.src)}" type="video/mp4">
                متصفحك لا يدعم تشغيل الفيديو
            </video>`;
    } else if (poster !== '#') {
      media = `            <button type="button" data-rb-video-facade="${id}" data-embed="${escapeAttr(embed.src)}" data-title="${escapeAttr(title)}" aria-label="${escapeAttr(`تشغيل الفيديو: ${title}`)}" class="group relative block aspect-video w-full">
                <img src="${escapeAttr(poster)}" alt="${escapeAttr(title)}" class="h-full w-full object-cover" loading="lazy">
                <span class="absolute inset-0 flex items-center justify-center">
                    <span class="flex h-16 w-16 items-center justify-center rounded-full text-white shadow-lg transition group-hover:scale-105" style="background-color:${accent}"><svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></span>
                </span>
            </button>`;
      script = `\n    <script>(function(){var btn=document.querySelector('[data-rb-video-facade="${id}"]');if(!btn)return;btn.addEventListener('click',function(){var f=document.createElement('iframe');f.src=btn.getAttribute('data-embed');f.title=btn.getAttribute('data-title')||'';f.className='h-full w-full';f.setAttribute('allow','accelerometer; autoplay; encrypted-media; picture-in-picture');f.setAttribute('allowfullscreen','');f.setAttribute('referrerpolicy','strict-origin-when-cross-origin');var wrap=document.createElement('div');wrap.className='aspect-video';wrap.appendChild(f);btn.replaceWith(wrap);});})();</script>`;
    } else {
      media = `            <div class="aspect-video">
                <iframe class="h-full w-full" src="${escapeAttr(embed.src)}" title="${escapeAttr(title)}" loading="lazy" allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>
            </div>`;
    }
    return `<section class="${bladeAlignClass(props, 'center')}" style="${escapeAttr(sectionStyle(props))}">
    <div class="mx-auto max-w-4xl px-4">
        <h2 class="text-3xl font-bold${bladeHeadingColor(props)}">${bladeText(props.title)}</h2>
        <p class="mx-auto mt-3 max-w-2xl leading-relaxed${bladeMutedColor(props)}">${bladeText(props.subtitle)}</p>
        <div class="mt-10 overflow-hidden rounded-2xl bg-slate-900 shadow-lg">
${media}
        </div>
    </div>${script}
</section>`;
  },
};

const countdown = {
  id: 'countdown',
  name: 'عد تنازلي',
  category: 'أقسام رئيسية',
  icon: ICONS.countdown,
  fields: [
    { key: 'title', label: 'العنوان الرئيسي', type: 'text', default: 'ينتهي العرض قريباً' },
    { key: 'subtitle', label: 'نص توضيحي', type: 'textarea', default: 'سارع بالطلب قبل انتهاء مدة العرض' },
    { key: 'target', label: 'تاريخ ووقت الانتهاء (مثال: 2027-01-01T00:00)', type: 'text', default: '2027-01-01T00:00' },
    { key: 'expiredText', label: 'نص يظهر عند انتهاء الوقت', type: 'text', default: 'انتهى العرض، تابعنا لعروض جديدة قريباً' },
    { key: 'accent', label: 'لون الأرقام', type: 'color', default: '#B4003A' },
  ],
  defaults: { paddingY: 64, align: 'center' },
  render(props, context = {}) {
    const accent = accentOf(props);
    const parts = countdownParts(props.target);
    const labels = context?.locale === 'en' ? ['Days', 'Hours', 'Minutes', 'Seconds'] : ['أيام', 'ساعات', 'دقائق', 'ثوانٍ'];
    const pad = (n) => String(n).padStart(2, '0');
    const values = [parts.days, pad(parts.hours), pad(parts.minutes), pad(parts.seconds)];
    const units = values
      .map((value, index) => `<div class="rb-c-count-unit">
        <span class="rb-c-count-value" style="color:${accent}">${value}</span>
        <span class="rb-c-count-label">${labels[index]}</span>
      </div>`)
      .join('\n      ');
    const expired = parts.expired ? `<p class="rb-c-count-expired">${escapeHtml(props.expiredText)}</p>` : '';
    return `<section class="rb-c-section rb-c-countdown rb-align-${alignOf(props, 'center')}${textColorClass(props)}" style="${escapeAttr(sectionStyle(props))}">
  <div class="rb-c-container rb-c-container-narrow">
    <h2 class="rb-c-title">${escapeHtml(props.title)}</h2>
    <p class="rb-c-subtitle rb-c-subtitle-center">${multilineHtml(props.subtitle)}</p>
    <div class="rb-c-count-grid">
      ${units}
    </div>
    ${expired}
  </div>
</section>`;
  },
  blade(props, context = {}) {
    const accent = accentOf(props);
    const index = instanceIndex(context);
    const id = `rb-countdown-${index}`;
    const target = parseCountdownTarget(props.target);
    const labels = context?.locale === 'en' ? ['Days', 'Hours', 'Minutes', 'Seconds'] : ['أيام', 'ساعات', 'دقائق', 'ثوانٍ'];
    const unit = (attr, value, label) => `                <div class="rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-sm">
                    <span class="block text-3xl font-bold" style="color:${accent}" ${attr}>${value}</span>
                    <span class="mt-1 block text-xs font-semibold${bladeMutedColor(props)}">${label}</span>
                </div>`;
    let phpBlock = '';
    let values;
    let expiredAttr;
    let script = '';
    if (target) {
      phpBlock = `\n        @php\n            $rbTarget${index} = \\Illuminate\\Support\\Carbon::parse('${target}');\n            $rbEpoch${index} = $rbTarget${index}->getTimestamp();\n            $rbDiff${index} = max(0, $rbEpoch${index} - now()->getTimestamp());\n            $rbDays${index} = intdiv($rbDiff${index}, 86400);\n            $rbHours${index} = intdiv($rbDiff${index} % 86400, 3600);\n            $rbMinutes${index} = intdiv($rbDiff${index} % 3600, 60);\n            $rbSeconds${index} = $rbDiff${index} % 60;\n        @endphp`;
      values = [`{{ $rbDays${index} }}`, `{{ str_pad((string) $rbHours${index}, 2, '0', STR_PAD_LEFT) }}`, `{{ str_pad((string) $rbMinutes${index}, 2, '0', STR_PAD_LEFT) }}`, `{{ str_pad((string) $rbSeconds${index}, 2, '0', STR_PAD_LEFT) }}`];
      expiredAttr = ` @if($rbDiff${index} > 0) hidden @endif`;
      script = `\n    <script>(function(){var root=document.getElementById('${id}');if(!root)return;var target=parseInt(root.getAttribute('data-target'),10);if(!target)return;var d=root.querySelector('[data-rb-days]');var h=root.querySelector('[data-rb-hours]');var m=root.querySelector('[data-rb-minutes]');var s=root.querySelector('[data-rb-seconds]');var ex=root.querySelector('[data-rb-expired]');function pad(n){return (n<10?'0':'')+n;}function tick(){var diff=Math.max(0,target-Math.floor(Date.now()/1000));d.textContent=Math.floor(diff/86400);h.textContent=pad(Math.floor(diff%86400/3600));m.textContent=pad(Math.floor(diff%3600/60));s.textContent=pad(diff%60);if(diff<=0){if(ex)ex.hidden=false;clearInterval(t);}}var t=setInterval(tick,1000);tick();})();</script>`;
    } else {
      values = ['0', '00', '00', '00'];
      expiredAttr = '';
    }
    const units = [
      unit('data-rb-days', values[0], labels[0]),
      unit('data-rb-hours', values[1], labels[1]),
      unit('data-rb-minutes', values[2], labels[2]),
      unit('data-rb-seconds', values[3], labels[3]),
    ].join('\n');
    return `<section class="${bladeAlignClass(props, 'center')}" style="${escapeAttr(sectionStyle(props))}">
    <div class="mx-auto max-w-3xl px-4">
        <h2 class="text-3xl font-bold${bladeHeadingColor(props)}">${bladeText(props.title)}</h2>
        <p class="mx-auto mt-3 max-w-2xl leading-relaxed${bladeMutedColor(props)}">${bladeText(props.subtitle)}</p>${phpBlock}
        <div class="mt-10" id="${id}" data-target="${target ? `{{ $rbEpoch${index} }}` : '0'}">
            <div class="grid grid-cols-4 gap-3">
${units}
            </div>
            <p class="mt-5 text-center font-semibold${bladeHeadingColor(props)}" data-rb-expired${expiredAttr}>${bladeText(props.expiredText)}</p>
        </div>
    </div>${script}
</section>`;
  },
};

const popup = {
  id: 'popup',
  name: 'نافذة منبثقة',
  category: 'أقسام رئيسية',
  icon: ICONS.popup,
  fields: [
    { key: 'title', label: 'عنوان النافذة', type: 'text', default: 'عرض خاص لفترة محدودة' },
    { key: 'body', label: 'نص النافذة', type: 'textarea', default: 'احصل على خصم 20% على طلبك الأول عند استخدام كود الخصم في صفحة الدفع.' },
    { key: 'image', label: 'الصورة (اختيارية)', type: 'image', default: placeholderImage(2) },
    { key: 'ctaText', label: 'نص الزر', type: 'text', default: 'تسوق الآن' },
    { key: 'ctaUrl', label: 'رابط الزر', type: 'url', default: '#products' },
    { key: 'delay', label: 'التأخير قبل الظهور (ثوانٍ)', type: 'number', default: 5, min: 0, max: 60 },
    { key: 'once', label: 'الظهور مرة واحدة في الجلسة', type: 'select', default: 'yes', options: YES_NO_OPTIONS },
    { key: 'accent', label: 'لون الزر', type: 'color', default: '#B4003A' },
  ],
  defaults: { paddingY: 32, align: 'center' },
  render(props) {
    const accent = accentOf(props);
    const delay = safeInt(props.delay, 5, 0, 60);
    const image = safeImageUrl(props.image);
    const imageHtml = image !== '#' ? `<img class="rb-c-popup-img" src="${escapeAttr(image)}" alt="${escapeAttr(props.title)}" loading="lazy">` : '';
    const cta = hasText(props.ctaText)
      ? `<span class="rb-c-btn rb-c-btn-primary" style="background-color:${accent}">${escapeHtml(props.ctaText)}</span>`
      : '';
    return `<section class="rb-c-section rb-c-popup-preview rb-align-${alignOf(props, 'center')}${textColorClass(props)}" style="${escapeAttr(sectionStyle(props))}">
  <div class="rb-c-container rb-c-container-narrow">
    <p class="rb-c-data-badge">نافذة منبثقة — تظهر للزوار بعد ${delay} ثانية${isYes(props.once) ? ' مرة واحدة في الجلسة' : ''}</p>
    <div class="rb-c-popup-card">
      ${imageHtml}
      <div class="rb-c-popup-body">
        <h3>${escapeHtml(props.title)}</h3>
        <p>${multilineHtml(props.body)}</p>
        ${cta}
      </div>
    </div>
  </div>
</section>`;
  },
  blade(props, context = {}) {
    const accent = accentOf(props);
    const index = instanceIndex(context);
    const id = `rb-popup-${index}`;
    const delay = safeInt(props.delay, 5, 0, 60);
    const image = safeImageUrl(props.image);
    const imageHtml = image !== '#'
      ? `\n            <img src="${escapeAttr(image)}" alt="${escapeAttr(props.title)}" class="h-48 w-full object-cover" loading="lazy">`
      : '';
    const cta = hasText(props.ctaText)
      ? `\n                <a href="${escapeAttr(safeUrl(props.ctaUrl))}" class="mt-4 inline-block rounded-xl px-6 py-2.5 font-semibold text-white hover:opacity-90" style="background-color:${accent}">${bladeText(props.ctaText)}</a>`
      : '';
    return `<div id="${id}" class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" data-delay="${delay}" data-once="${isYes(props.once) ? '1' : '0'}" hidden>
    <div role="dialog" aria-modal="true" aria-labelledby="${id}-title" class="relative w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-xl">
        <button type="button" data-rb-popup-close aria-label="إغلاق" class="absolute left-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 shadow hover:bg-white"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12"/><path d="M18 6L6 18"/></svg></button>${imageHtml}
        <div class="p-6 text-right">
            <h2 id="${id}-title" class="text-xl font-bold${bladeHeadingColor(props)}">${bladeText(props.title)}</h2>
            <p class="mt-2 text-sm leading-relaxed${bladeMutedColor(props)}">${bladeText(props.body)}</p>${cta}
        </div>
    </div>
</div>
<script>(function(){var root=document.getElementById('${id}');if(!root)return;var key='rb-popup-seen-${index}';var once=root.getAttribute('data-once')==='1';try{if(once&&window.sessionStorage.getItem(key))return;}catch(e){}var delay=parseInt(root.getAttribute('data-delay'),10);if(isNaN(delay))delay=5;var lastFocus=null;function close(){root.hidden=true;try{if(once)window.sessionStorage.setItem(key,'1');}catch(e){}if(lastFocus&&lastFocus.focus)lastFocus.focus();document.removeEventListener('keydown',onKey);}function onKey(e){if(e.key==='Escape')close();}var btn=root.querySelector('[data-rb-popup-close]');if(btn)btn.addEventListener('click',close);root.addEventListener('click',function(e){if(e.target===root)close();});setTimeout(function(){lastFocus=document.activeElement;root.hidden=false;document.addEventListener('keydown',onKey);if(btn)btn.focus();},delay*1000);})();</script>`;
  },
};

const megaMenu = {
  id: 'mega-menu',
  name: 'قائمة ضخمة',
  category: 'هيكل الصفحة',
  icon: ICONS['mega-menu'],
  fields: [
    { key: 'logoText', label: 'اسم الشركة', type: 'text', default: 'شركتنا' },
    { key: 'ctaText', label: 'نص الزر', type: 'text', default: 'اطلب عرض سعر' },
    { key: 'ctaUrl', label: 'رابط الزر', type: 'url', default: '#contact' },
    {
      key: 'columns', label: 'أعمدة القائمة', type: 'list',
      itemFields: [
        { key: 'title', label: 'عنوان العمود', type: 'text' },
        { key: 'links', label: 'الروابط (كل رابط في سطر: الاسم | الرابط)', type: 'textarea' },
      ],
      default: [
        { title: 'المنتجات', links: 'كل المنتجات | #products\nالأكثر مبيعاً | #products\nوصل حديثاً | #products' },
        { title: 'الخدمات', links: 'خدماتنا | #services\nالأسعار | #pricing\nالأسئلة الشائعة | #faq' },
        { title: 'الشركة', links: 'من نحن | #about\nفريقنا | #team\nتواصل معنا | #contact' },
      ],
    },
  ],
  defaults: { paddingY: 16, align: 'start' },
  render(props) {
    const columns = listOf(props, 'columns').slice(0, 6)
      .map((column) => {
        const links = parseMegaLinks(itemProp(column, 'links'));
        if (!links.length) return `<span class="rb-c-mega-title">${escapeHtml(itemProp(column, 'title'))}</span>`;
        const items = links
          .map((link) => `<a class="rb-c-mega-link" href="${escapeAttr(safeUrl(link.url))}">${escapeHtml(link.label)}</a>`)
          .join('');
        return `<details class="rb-c-mega-col">
        <summary>${escapeHtml(itemProp(column, 'title'))}</summary>
        <div class="rb-c-mega-panel">${items}</div>
      </details>`;
      })
      .join('\n      ');
    return `<header class="rb-c-section rb-c-header rb-c-mega rb-align-${alignOf(props)}${textColorClass(props)}" style="${escapeAttr(sectionStyle(props))}">
  <div class="rb-c-container rb-c-header-inner">
    <span class="rb-c-logo">${escapeHtml(props.logoText)}</span>
    <nav class="rb-c-mega-nav" aria-label="القائمة الرئيسية">
      ${columns}
    </nav>
    <a class="rb-c-btn rb-c-btn-primary rb-c-btn-small" href="${escapeAttr(safeUrl(props.ctaUrl))}">${escapeHtml(props.ctaText)}</a>
  </div>
</header>`;
  },
  blade(props) {
    const columns = listOf(props, 'columns').slice(0, 6)
      .map((column) => {
        const links = parseMegaLinks(itemProp(column, 'links'));
        if (!links.length) {
          return `            <span class="px-3 py-2 text-sm font-semibold${bladeHeadingColor(props)}">${bladeText(itemProp(column, 'title'))}</span>`;
        }
        const items = links
          .map((link) => `                    <a href="${escapeAttr(safeUrl(link.url))}" class="block rounded-lg px-3 py-2 text-sm${bladeMutedColor(props)} hover:bg-slate-50 hover:text-[#B4003A]">${bladeText(link.label)}</a>`)
          .join('\n');
        return `            <details class="relative">
                <summary class="cursor-pointer list-none rounded-lg px-3 py-2 text-sm font-semibold${bladeHeadingColor(props)} hover:text-[#B4003A]">${bladeText(itemProp(column, 'title'))} <svg class="inline-block align-middle" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary>
                <div class="mt-1 w-full rounded-xl border border-slate-200 bg-white p-2 sm:absolute sm:right-0 sm:z-30 sm:w-56 sm:shadow-lg">
${items}
                </div>
            </details>`;
      })
      .join('\n');
    return `<header class="${bladeAlignClass(props)}" style="${escapeAttr(sectionStyle(props))}">
    <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4">
        <span class="text-xl font-bold${bladeHeadingColor(props)}">${bladeText(props.logoText)}</span>
        <nav class="flex w-full flex-col gap-1 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center" aria-label="القائمة الرئيسية">
${columns}
        </nav>
        <a href="${escapeAttr(safeUrl(props.ctaUrl))}" class="inline-block rounded-xl bg-[#B4003A] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90">${bladeText(props.ctaText)}</a>
    </div>
</header>`;
  },
};

const tabs = {
  id: 'tabs',
  name: 'تبويبات',
  category: 'محتوى',
  icon: ICONS.tabs,
  fields: [
    { key: 'title', label: 'العنوان الرئيسي', type: 'text', default: 'تعرف على خدماتنا' },
    { key: 'subtitle', label: 'نص توضيحي', type: 'textarea', default: 'اختر القسم الذي يهمك لعرض تفاصيله' },
    {
      key: 'items', label: 'التبويبات', type: 'list',
      itemFields: [
        { key: 'label', label: 'اسم التبويب', type: 'text' },
        { key: 'body', label: 'محتوى التبويب', type: 'textarea' },
      ],
      default: [
        { label: 'نظرة عامة', body: 'نقدم حلولاً متكاملة تبدأ من فهم احتياجك وتنتهي بإطلاق منتجك ودعمه، بخطة عمل واضحة ومواعيد ملتزم بها.' },
        { label: 'طريقة العمل', body: 'نبدأ باجتماع لاكتشاف الاحتياج، ثم نصمم النموذج الأولي، وبعد اعتمادك نطوّر ونختبر ونطلق على مراحل.' },
        { label: 'الدعم', body: 'بعد الإطلاق يبقى فريقنا معك: صيانة دورية، وتحديثات، ورد سريع على أي استفسار خلال ساعات العمل.' },
      ],
    },
    { key: 'accent', label: 'لون التبويب النشط', type: 'color', default: '#B4003A' },
  ],
  defaults: { paddingY: 64, align: 'center' },
  render(props) {
    const accent = accentOf(props);
    const items = listOf(props, 'items');
    const buttons = items
      .map((item, index) => `<span class="rb-c-tab-btn${index === 0 ? ' rb-c-tab-active' : ''}"${index === 0 ? ` style="background-color:${accent};color:#fff;border-color:${accent}"` : ''}>${escapeHtml(itemProp(item, 'label'))}</span>`)
      .join('');
    const panels = items
      .map((item) => `<div class="rb-c-tab-panel">
        <strong>${escapeHtml(itemProp(item, 'label'))}</strong>
        <p>${multilineHtml(itemProp(item, 'body'))}</p>
      </div>`)
      .join('\n      ');
    return `<section class="rb-c-section rb-c-tabs rb-align-${alignOf(props, 'center')}${textColorClass(props)}" style="${escapeAttr(sectionStyle(props))}">
  <div class="rb-c-container rb-c-container-narrow">
    <h2 class="rb-c-title">${escapeHtml(props.title)}</h2>
    <p class="rb-c-subtitle rb-c-subtitle-center">${multilineHtml(props.subtitle)}</p>
    <div class="rb-c-tab-list">${buttons}</div>
    <div class="rb-c-tab-panels">
      ${panels}
    </div>
  </div>
</section>`;
  },
  blade(props, context = {}) {
    const accent = accentOf(props);
    const id = `rb-tabs-${instanceIndex(context)}`;
    const items = listOf(props, 'items');
    const buttons = items
      .map((item, index) => `                <button type="button" role="tab" id="${id}-tab-${index}" aria-controls="${id}-panel-${index}" aria-selected="${index === 0 ? 'true' : 'false'}"${index === 0 ? '' : ' tabindex="-1"'} class="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold${bladeHeadingColor(props)} hover:border-[#B4003A]"${index === 0 ? ` style="background-color:${accent};color:#fff;border-color:${accent}"` : ''}>${bladeText(itemProp(item, 'label'))}</button>`)
      .join('\n');
    const panels = items
      .map((item, index) => `            <div role="tabpanel" id="${id}-panel-${index}" aria-labelledby="${id}-tab-${index}" tabindex="0" class="mt-4 rounded-2xl border border-slate-200 bg-white p-6 text-right shadow-sm">
                <p class="leading-relaxed${bladeMutedColor(props)}">${bladeText(itemProp(item, 'body'))}</p>
            </div>`)
      .join('\n');
    const script = items.length
      ? `\n    <script>(function(){var root=document.getElementById('${id}');if(!root)return;var tabs=Array.prototype.slice.call(root.querySelectorAll('[role="tab"]'));var panels=Array.prototype.slice.call(root.querySelectorAll('[role="tabpanel"]'));var accent=root.getAttribute('data-accent')||'#B4003A';function activate(i,focus){tabs.forEach(function(t,j){var on=j===i;t.setAttribute('aria-selected',on?'true':'false');t.tabIndex=on?0:-1;t.style.backgroundColor=on?accent:'';t.style.color=on?'#fff':'';t.style.borderColor=on?accent:'';panels[j].hidden=!on;});if(focus)tabs[i].focus();}tabs.forEach(function(t,i){t.addEventListener('click',function(){activate(i,false);});t.addEventListener('keydown',function(e){var rtl=document.documentElement.dir==='rtl';var next=rtl?'ArrowLeft':'ArrowRight';var prev=rtl?'ArrowRight':'ArrowLeft';if(e.key===next){e.preventDefault();activate((i+1)%tabs.length,true);}else if(e.key===prev){e.preventDefault();activate((i-1+tabs.length)%tabs.length,true);}else if(e.key==='Home'){e.preventDefault();activate(0,true);}else if(e.key==='End'){e.preventDefault();activate(tabs.length-1,true);}});});activate(0,false);})();</script>`
      : '';
    return `<section class="${bladeAlignClass(props, 'center')}" style="${escapeAttr(sectionStyle(props))}">
    <div class="mx-auto max-w-4xl px-4">
        <h2 class="text-3xl font-bold${bladeHeadingColor(props)}">${bladeText(props.title)}</h2>
        <p class="mx-auto mt-3 max-w-2xl leading-relaxed${bladeMutedColor(props)}">${bladeText(props.subtitle)}</p>
        <div class="mt-10" id="${id}" data-accent="${accent}">
            <div role="tablist" aria-label="${escapeAttr(hasText(props.title) ? props.title : 'تبويبات')}" class="flex flex-wrap gap-2">
${buttons}
            </div>
${panels}
        </div>
    </div>${script}
</section>`;
  },
};

const accordion = {
  id: 'accordion',
  name: 'أكورديون',
  category: 'محتوى',
  icon: ICONS.accordion,
  fields: [
    { key: 'title', label: 'العنوان الرئيسي', type: 'text', default: 'كل ما تريد معرفته' },
    { key: 'subtitle', label: 'نص توضيحي', type: 'textarea', default: 'اضغط على أي عنوان لعرض تفاصيله' },
    {
      key: 'items', label: 'العناصر', type: 'list',
      itemFields: [
        { key: 'title', label: 'العنوان', type: 'text' },
        { key: 'body', label: 'المحتوى', type: 'textarea' },
      ],
      default: [
        { title: 'ما الذي تشمله الخدمة؟', body: 'تشمل الخدمة دراسة الاحتياج والتصميم والتطوير والاختبار والإطلاق، مع تدريب فريقك على إدارة المحتوى.' },
        { title: 'كم تستغرق مدة التنفيذ؟', body: 'تعتمد على حجم المشروع، وغالباً تُسلّم المشاريع المتوسطة خلال أسبوعين إلى أربعة أسابيع.' },
        { title: 'هل يمكن التعديل بعد الإطلاق؟', body: 'نعم، يمكنك تعديل النصوص والصور بنفسك من لوحة التحكم، ونوفر باقات صيانة للتعديلات الأكبر.' },
      ],
    },
    { key: 'openFirst', label: 'فتح العنصر الأول تلقائياً', type: 'select', default: 'yes', options: YES_NO_OPTIONS },
  ],
  defaults: { paddingY: 64, align: 'center' },
  render(props) {
    const items = listOf(props, 'items')
      .map((item, index) => `<details class="rb-c-faq-item"${index === 0 && isYes(props.openFirst) ? ' open' : ''}>
        <summary class="rb-c-faq-question">${escapeHtml(itemProp(item, 'title'))}</summary>
        <p class="rb-c-faq-answer">${multilineHtml(itemProp(item, 'body'))}</p>
      </details>`)
      .join('\n      ');
    return `<section class="rb-c-section rb-c-faq rb-align-${alignOf(props, 'center')}${textColorClass(props)}" style="${escapeAttr(sectionStyle(props))}">
  <div class="rb-c-container rb-c-container-narrow">
    <h2 class="rb-c-title">${escapeHtml(props.title)}</h2>
    <p class="rb-c-subtitle rb-c-subtitle-center">${multilineHtml(props.subtitle)}</p>
    <div class="rb-c-faq-list">
      ${items}
    </div>
  </div>
</section>`;
  },
  blade(props) {
    const items = listOf(props, 'items')
      .map((item, index) => `        <details class="group rounded-xl border border-slate-200 bg-white text-right"${index === 0 && isYes(props.openFirst) ? ' open' : ''}>
            <summary class="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 font-bold${bladeHeadingColor(props)}">${bladeText(itemProp(item, 'title'))}<svg class="shrink-0 transition group-open:rotate-180" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary>
            <p class="px-5 pb-5 text-sm leading-relaxed${bladeMutedColor(props)}">${bladeText(itemProp(item, 'body'))}</p>
        </details>`)
      .join('\n');
    return `<section class="${bladeAlignClass(props, 'center')}" style="${escapeAttr(sectionStyle(props))}">
    <div class="mx-auto max-w-3xl px-4">
        <h2 class="text-3xl font-bold${bladeHeadingColor(props)}">${bladeText(props.title)}</h2>
        <p class="mx-auto mt-3 max-w-2xl leading-relaxed${bladeMutedColor(props)}">${bladeText(props.subtitle)}</p>
        <div class="mt-10 space-y-3">
${items}
        </div>
    </div>
</section>`;
  },
};

const logoStrip = {
  id: 'logo-strip',
  name: 'شريط شعارات',
  category: 'تواصل وثقة',
  icon: ICONS['logo-strip'],
  fields: [
    { key: 'title', label: 'العنوان الرئيسي', type: 'text', default: 'يثق بنا شركاؤنا' },
    { key: 'subtitle', label: 'نص توضيحي', type: 'textarea', default: 'شركات ومؤسسات تعتمد على خدماتنا' },
    {
      key: 'logos', label: 'الشعارات', type: 'list',
      itemFields: [
        { key: 'image', label: 'صورة الشعار', type: 'image' },
        { key: 'name', label: 'اسم الشركة', type: 'text' },
        { key: 'url', label: 'رابط الشركة (اختياري)', type: 'url' },
      ],
      default: [
        { image: placeholderImage(0), name: 'شركة الأفق', url: '#' },
        { image: placeholderImage(1), name: 'مجموعة النخبة', url: '#' },
        { image: placeholderImage(2), name: 'متاجر الشرق', url: '#' },
        { image: placeholderImage(3), name: 'تقنية المستقبل', url: '#' },
      ],
    },
    { key: 'grayscale', label: 'عرض رمادي يتلون عند المرور', type: 'select', default: 'yes', options: YES_NO_OPTIONS },
  ],
  defaults: { paddingY: 48, align: 'center' },
  render(props) {
    const logos = listOf(props, 'logos')
      .map((logo) => {
        const image = safeImageUrl(itemProp(logo, 'image'));
        const inner = image !== '#'
          ? `<img src="${escapeAttr(image)}" alt="${escapeAttr(itemProp(logo, 'name'))}" loading="lazy">`
          : `<span class="rb-c-logo-name">${escapeHtml(itemProp(logo, 'name'))}</span>`;
        const url = safeUrl(itemProp(logo, 'url'));
        return url !== '#'
          ? `<a class="rb-c-logo-item${isYes(props.grayscale) ? ' rb-c-logo-gray' : ''}" href="${escapeAttr(url)}">${inner}</a>`
          : `<span class="rb-c-logo-item${isYes(props.grayscale) ? ' rb-c-logo-gray' : ''}">${inner}</span>`;
      })
      .join('\n      ');
    return `<section class="rb-c-section rb-c-logos rb-align-${alignOf(props, 'center')}${textColorClass(props)}" style="${escapeAttr(sectionStyle(props))}">
  <div class="rb-c-container">
    <h2 class="rb-c-title">${escapeHtml(props.title)}</h2>
    <p class="rb-c-subtitle rb-c-subtitle-center">${multilineHtml(props.subtitle)}</p>
    <div class="rb-c-logo-row">
      ${logos}
    </div>
  </div>
</section>`;
  },
  blade(props) {
    const gray = isYes(props.grayscale) ? ' opacity-70 grayscale transition hover:opacity-100 hover:grayscale-0' : '';
    const logos = listOf(props, 'logos')
      .map((logo) => {
        const image = safeImageUrl(itemProp(logo, 'image'));
        const inner = image !== '#'
          ? `<img src="${escapeAttr(image)}" alt="${escapeAttr(itemProp(logo, 'name'))}" class="h-12 w-auto object-contain${gray}" loading="lazy">`
          : `<span class="text-lg font-bold${bladeHeadingColor(props)}">${bladeText(itemProp(logo, 'name'))}</span>`;
        const url = safeUrl(itemProp(logo, 'url'));
        return url !== '#'
          ? `            <a href="${escapeAttr(url)}" class="block">${inner}</a>`
          : `            <span class="block">${inner}</span>`;
      })
      .join('\n');
    return `<section class="${bladeAlignClass(props, 'center')}" style="${escapeAttr(sectionStyle(props))}">
    <div class="mx-auto max-w-6xl px-4">
        <h2 class="text-3xl font-bold${bladeHeadingColor(props)}">${bladeText(props.title)}</h2>
        <p class="mx-auto mt-3 max-w-2xl leading-relaxed${bladeMutedColor(props)}">${bladeText(props.subtitle)}</p>
        <div class="mt-10 flex flex-wrap items-center justify-center gap-8">
${logos}
        </div>
    </div>
</section>`;
  },
};

const mapComponent = {
  id: 'map',
  name: 'خريطة',
  category: 'تواصل وثقة',
  icon: ICONS.map,
  fields: [
    { key: 'title', label: 'العنوان الرئيسي', type: 'text', default: 'موقعنا' },
    { key: 'subtitle', label: 'نص توضيحي', type: 'textarea', default: 'يسعدنا استقبالك في مقرنا الرئيسي' },
    { key: 'query', label: 'اسم المكان أو العنوان (بديل عن الإحداثيات)', type: 'text', default: '' },
    { key: 'lat', label: 'خط العرض (مثال: 24.7136)', type: 'text', default: '24.7136' },
    { key: 'lng', label: 'خط الطول (مثال: 46.6753)', type: 'text', default: '46.6753' },
    { key: 'zoom', label: 'مستوى التكبير', type: 'number', default: 12, min: 1, max: 19 },
  ],
  defaults: { paddingY: 64, align: 'center' },
  render(props) {
    const src = mapEmbed(props.lat, props.lng, props.zoom);
    const query = String(props.query ?? '').trim();
    const detail = src
      ? `خط العرض ${escapeHtml(props.lat)} · خط الطول ${escapeHtml(props.lng)}`
      : (query ? escapeHtml(query) : 'أضف إحداثيات الموقع أو اسم المكان لعرض الخريطة');
    return `<section class="rb-c-section rb-c-map rb-align-${alignOf(props, 'center')}${textColorClass(props)}" style="${escapeAttr(sectionStyle(props))}">
  <div class="rb-c-container">
    <h2 class="rb-c-title">${escapeHtml(props.title)}</h2>
    <p class="rb-c-subtitle rb-c-subtitle-center">${multilineHtml(props.subtitle)}</p>
    <div class="rb-c-map-box">
      <span class="rb-c-map-pin"><svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-6.5-5.3-6.5-10A6.5 6.5 0 0 1 12 4.5 6.5 6.5 0 0 1 18.5 11C18.5 15.7 12 21 12 21z"/><circle cx="12" cy="11" r="2.3"/></svg></span>
      <strong>خريطة OpenStreetMap</strong>
      <span dir="auto">${detail}</span>
    </div>
  </div>
</section>`;
  },
  blade(props) {
    const src = mapEmbed(props.lat, props.lng, props.zoom);
    const query = String(props.query ?? '').trim();
    let media;
    if (src) {
      media = `            <iframe title="${escapeAttr(hasText(props.title) ? props.title : 'خريطة الموقع')}" src="${escapeAttr(src)}" class="h-80 w-full" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>`;
    } else if (query) {
      media = `            <div class="flex h-80 flex-col items-center justify-center gap-3 bg-slate-50 p-6 text-center">
                <p class="font-semibold${bladeHeadingColor(props)}">${bladeText(query)}</p>
                <a href="https://www.openstreetmap.org/search?query=${escapeAttr(encodeURIComponent(query))}" target="_blank" rel="noopener" class="inline-block rounded-xl bg-[#0B1F4A] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90">افتح الخريطة في OpenStreetMap</a>
            </div>`;
    } else {
      media = `            <div class="flex h-80 items-center justify-center bg-slate-50 p-6 text-center">
                <p class="${bladeMutedColor(props).trim()}">أضف إحداثيات الموقع أو اسم المكان لعرض الخريطة هنا</p>
            </div>`;
    }
    return `<section class="${bladeAlignClass(props, 'center')}" style="${escapeAttr(sectionStyle(props))}">
    <div class="mx-auto max-w-5xl px-4">
        <h2 class="text-3xl font-bold${bladeHeadingColor(props)}">${bladeText(props.title)}</h2>
        <p class="mx-auto mt-3 max-w-2xl leading-relaxed${bladeMutedColor(props)}">${bladeText(props.subtitle)}</p>
        <div class="mt-10 overflow-hidden rounded-2xl border border-slate-200 shadow-sm">
${media}
        </div>
        <p class="mt-3 text-center text-xs${bladeMutedColor(props)}">بيانات الخريطة من OpenStreetMap</p>
    </div>
</section>`;
  },
};

const socialBar = {
  id: 'social-bar',
  name: 'روابط التواصل',
  category: 'تواصل وثقة',
  icon: ICONS['social-bar'],
  fields: [
    { key: 'title', label: 'العنوان الرئيسي', type: 'text', default: 'تابعنا على منصات التواصل' },
    { key: 'subtitle', label: 'نص توضيحي', type: 'textarea', default: 'كن أول من يعرف عروضنا وأخبارنا' },
    {
      key: 'items', label: 'المنصات', type: 'list',
      itemFields: [
        {
          key: 'platform', label: 'المنصة', type: 'select',
          options: Object.entries(SOCIAL_PLATFORMS).map(([value, platform]) => ({ value, label: platform.label })),
        },
        { key: 'url', label: 'رابط الحساب', type: 'url' },
      ],
      default: [
        { platform: 'x', url: 'https://x.com/' },
        { platform: 'instagram', url: 'https://instagram.com/' },
        { platform: 'youtube', url: 'https://youtube.com/' },
        { platform: 'whatsapp', url: 'https://wa.me/966500000000' },
      ],
    },
  ],
  defaults: { paddingY: 40, align: 'center' },
  render(props) {
    const items = listOf(props, 'items')
      .map((item) => {
        const platform = socialPlatform(itemProp(item, 'platform'));
        const url = safeUrl(itemProp(item, 'url'));
        if (!platform || url === '#') return '';
        return `<a class="rb-c-social-btn" href="#" onclick="return false" aria-label="${escapeAttr(platform.label)}">${socialIconSvg(platform.paths)}</a>`;
      })
      .join('');
    return `<section class="rb-c-section rb-c-social rb-align-${alignOf(props, 'center')}${textColorClass(props)}" style="${escapeAttr(sectionStyle(props))}">
  <div class="rb-c-container">
    <h2 class="rb-c-title">${escapeHtml(props.title)}</h2>
    <p class="rb-c-subtitle rb-c-subtitle-center">${multilineHtml(props.subtitle)}</p>
    <div class="rb-c-social-row">${items}</div>
  </div>
</section>`;
  },
  blade(props) {
    const items = listOf(props, 'items')
      .map((item) => {
        const platform = socialPlatform(itemProp(item, 'platform'));
        const url = safeUrl(itemProp(item, 'url'));
        if (!platform || url === '#') return '';
        return `            <a href="${escapeAttr(url)}" aria-label="${escapeAttr(platform.label)}" class="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white${bladeHeadingColor(props)} hover:border-[#B4003A] hover:text-[#B4003A]">${socialIconSvg(platform.paths)}</a>`;
      })
      .filter(Boolean)
      .join('\n');
    return `<section class="${bladeAlignClass(props, 'center')}" style="${escapeAttr(sectionStyle(props))}">
    <div class="mx-auto max-w-6xl px-4">
        <h2 class="text-3xl font-bold${bladeHeadingColor(props)}">${bladeText(props.title)}</h2>
        <p class="mx-auto mt-3 max-w-2xl leading-relaxed${bladeMutedColor(props)}">${bladeText(props.subtitle)}</p>
        <div class="mt-8 flex flex-wrap items-center justify-center gap-3">
${items}
        </div>
    </div>
</section>`;
  },
};

const newsletter = {
  id: 'newsletter',
  name: 'نشرة بريدية',
  category: 'تواصل وثقة',
  icon: ICONS.newsletter,
  fields: [
    { key: 'title', label: 'العنوان الرئيسي', type: 'text', default: 'اشترك في نشرتنا البريدية' },
    { key: 'text', label: 'نص توضيحي', type: 'textarea', default: 'رسالة قصيرة كل أسبوع بأحدث العروض والمقالات، بدون إزعاج.' },
    { key: 'buttonText', label: 'نص زر الاشتراك', type: 'text', default: 'اشترك الآن' },
    { key: 'placeholder', label: 'نص إرشادي داخل حقل البريد', type: 'text', default: 'بريدك الإلكتروني' },
    { key: 'action', label: 'رابط إرسال بديل (عند إيقاف وحدة النشرة)', type: 'url', default: '#' },
  ],
  defaults: { paddingY: 64, align: 'center' },
  render(props, context = {}) {
    const badge = moduleEnabled(context?.modules, 'newsletter')
      ? '\n    <p class="rb-c-data-badge">مربوط بوحدة النشرة البريدية — الاشتراكات تصلك في لوحة التحكم</p>'
      : '';
    return `<section class="rb-c-section rb-c-newsletter rb-align-${alignOf(props, 'center')}${textColorClass(props)}" style="${escapeAttr(sectionStyle(props))}">
  <div class="rb-c-container rb-c-container-narrow">
    <h2 class="rb-c-title">${escapeHtml(props.title)}</h2>
    <p class="rb-c-subtitle rb-c-subtitle-center">${multilineHtml(props.text)}</p>${badge}
    <form class="rb-c-newsletter-form" onsubmit="return false">
      <input type="email" placeholder="${escapeAttr(props.placeholder || 'بريدك الإلكتروني')}" aria-label="البريد الإلكتروني" disabled>
      <button class="rb-c-btn rb-c-btn-primary" type="submit" disabled>${escapeHtml(props.buttonText || 'اشترك الآن')}</button>
    </form>
  </div>
</section>`;
  },
  blade(props, context = {}) {
    const index = instanceIndex(context);
    const bound = moduleEnabled(context?.modules, 'newsletter');
    const action = bound ? "{{ url('/newsletter/subscribe') }}" : escapeAttr(safeUrl(props.action));
    const messages = bound
      ? `\n            @if(session('success'))\n                <p class="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">{{ session('success') }}</p>\n            @endif\n            @if(isset($errors) && $errors->any())\n                <ul class="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">\n                    @foreach($errors->all() as $error)\n                        <li>{{ $error }}</li>\n                    @endforeach\n                </ul>\n            @endif`
      : '';
    return `<section class="${bladeAlignClass(props, 'center')}" style="${escapeAttr(sectionStyle(props))}">
    <div class="mx-auto max-w-3xl px-4">
        <h2 class="text-3xl font-bold${bladeHeadingColor(props)}">${bladeText(props.title)}</h2>
        <p class="mx-auto mt-3 max-w-2xl leading-relaxed${bladeMutedColor(props)}">${bladeText(props.text)}</p>
        <form method="POST" action="${action}" class="mt-8 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-right shadow-sm">
            @csrf
            <input type="text" name="website" value="" tabindex="-1" autocomplete="off" style="display:none" aria-hidden="true">${messages}
            <div class="flex flex-col gap-3 sm:flex-row">
                <label for="rb-newsletter-email-${index}" class="sr-only">البريد الإلكتروني</label>
                <input id="rb-newsletter-email-${index}" name="email" type="email" required value="{{ old('email') }}" class="w-full flex-1 rounded-xl border border-slate-300 px-4 py-2.5 outline-none focus:border-[#B4003A]" placeholder="${escapeAttr(props.placeholder || 'بريدك الإلكتروني')}">
                <button type="submit" class="shrink-0 rounded-xl bg-[#B4003A] px-6 py-2.5 font-semibold text-white hover:opacity-90">${bladeText(props.buttonText || 'اشترك الآن')}</button>
            </div>
        </form>
    </div>
</section>`;
  },
};

// ---------- التصدير ----------

export const COMPONENTS = [header, megaMenu, hero, slider, services, features, pricing, products, articles, courses, gallery, team, stats, priceList, steps, testimonials, testimonialSlider, faq, accordion, tabs, booking, video, countdown, popup, logoStrip, mapComponent, socialBar, newsletter, contact, customForm, languageSwitcher, footer];

export function getComponent(id) {
  return COMPONENTS.find((component) => component.id === id);
}

let uidCounter = 0;

function deepCopy(value) {
  return JSON.parse(JSON.stringify(value ?? null));
}

// إنشاء نسخة جديدة من مكون بقيمه الافتراضية (نسخ عميق حتى لا تتأثر النسخ ببعضها)
export function createInstance(id) {
  const component = getComponent(id);
  if (!component) throw new Error(`مكون غير معروف: ${id}`);
  uidCounter += 1;
  const uid = `c${Date.now().toString(36)}${uidCounter.toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
  const props = {};
  for (const field of component.fields) {
    props[field.key] = deepCopy(field.default ?? '');
  }
  Object.assign(props, deepCopy(component.defaults));
  if (props.bg === undefined) props.bg = '';
  if (props.textColor === undefined) props.textColor = '';
  if (props.paddingY === undefined) props.paddingY = 64;
  if (props.align === undefined) props.align = 'start';
  return { uid, type: id, props };
}
