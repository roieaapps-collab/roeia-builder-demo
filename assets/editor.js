// Roeia Builder — واجهة المحرر المرئي
// تُبنى الواجهة بالكامل داخل عنصر #rb-app إن وُجد، وإلا داخل body.

import { COMPONENTS, getComponent, createInstance } from './components.js';
import { generateBlade } from './generator.js';
import { TEMPLATES, TEMPLATE_SECTORS, filterTemplates, serializeTemplate, parseTemplate } from './templates.js';
import { AI_ACTIONS, AI_KINDS, AI_TONES, kindForFieldKey, validateAiInput, buildAiRequest, applyAiResult, localAiGenerate, placeholderSvgDataUri } from './ai.js';
import { cleanSlug, uniqueSlug, normalizePage, createBlankPage, duplicatePageData, pageMeta, sortPagesByUpdated, versionsEndpoint, versionDiffSummary } from './pages.js';
import { MEDIA_ACCEPT, validateMediaFile, formatBytes, mediaItemFromUpload } from './media.js';
import { MODULE_DEFINITIONS, normalizeModules, moduleEnabled, modulesPayload } from './modules.js';
import { getLocalizedText, setLocalizedText, resolveLocalizedProps, localizedTitle, isBilingual, pageLocales, normalizeSeo } from './locales.js';
import { FORM_FIELD_TYPES, addFormField, removeFormField, moveFormField, updateFormField, createFormField, normalizeFormFields, optionsToText, parseOptions } from './forms.js';

const config = (typeof window !== 'undefined' && window.ROEIA_BUILDER) || {};
const STORAGE_KEY = 'roeia-builder-page';
const PAGES_STORAGE_KEY = 'roeia-builder-pages';
const MODULES_STORAGE_KEY = 'roeia-builder-modules';
const HISTORY_LIMIT = 50;
const DEFAULT_MODELS = [
  { key: 'products', label: 'المنتجات' },
  { key: 'store-products', label: 'منتجات المتجر' },
  { key: 'articles', label: 'المقالات' },
];

// وضع الخادم يعني أن التفعيل يُحفظ في Laravel عبر modulesUrl،
// أما المعاينة المستقلة فتحفظ حالة الوحدات في متصفح المستخدم فقط.
function isServerModulesMode() {
  return Boolean(config.modulesUrl);
}

function initialModules() {
  if (!isServerModulesMode()) {
    try {
      const raw = localStorage.getItem(MODULES_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return normalizeModules(parsed);
    } catch { /* نكمل بإعدادات المعاينة */ }
  }
  return normalizeModules(config.modules);
}

// روابط خدمات المرحلة السابعة: تُقرأ من إعدادات الخادم إن وُجدت،
// وإلا تُشتق من روابط النشر والصفحات المعروفة حتى يعمل المحرر دائماً.
function builderBaseUrl() {
  return config.publishUrl ? String(config.publishUrl).replace(/\/publish\/?$/, '') : '';
}

function aiGenerateUrl() {
  return config.aiGenerateUrl || (builderBaseUrl() ? `${builderBaseUrl()}/ai/generate` : '');
}

function aiImageUrl() {
  return config.aiImageSuggestUrl || (builderBaseUrl() ? `${builderBaseUrl()}/ai/image-suggest` : '');
}

function scheduleEndpoint(slug, action = null) {
  const base = `${String(config.pagesUrl || '').replace(/\/+$/, '')}/${encodeURIComponent(cleanSlug(slug))}`;
  if (action === 'list') return `${base}/scheduled`;
  if (action === 'staging') return `${base}/staging-link`;
  return `${base}/schedule`;
}

function scheduledCancelEndpoint(id) {
  return `${builderBaseUrl()}/scheduled/${Number(id)}`;
}

function editorModels() {
  const models = Array.isArray(config.models) && config.models.length ? config.models : DEFAULT_MODELS;
  return models
    .filter((model) => model && typeof model.key === 'string')
    .map((model) => ({ key: model.key, label: String(model.label || model.key) }));
}

const COMMON_FIELDS = [
  { key: 'bg', label: 'لون الخلفية', type: 'color' },
  { key: 'textColor', label: 'لون النص', type: 'color' },
  { key: 'paddingY', label: 'المسافة من الأعلى والأسفل', type: 'range', min: 0, max: 120, step: 4 },
  {
    key: 'align', label: 'محاذاة النص', type: 'select',
    options: [
      { value: 'start', label: 'من البداية' },
      { value: 'center', label: 'في المنتصف' },
      { value: 'end', label: 'من النهاية' },
    ],
  },
];

// ---------- الحالة ----------

let page = { title: 'صفحة جديدة', title_en: '', slug: 'home', locales: ['ar'], seo: normalizeSeo(null), components: [] };
let activeLocale = 'ar';
let selectedUid = null;
let device = 'desktop';
const history = { past: [], future: [] };
let lastHistoryKey = '';
let lastHistoryAt = 0;
let dragState = null; // { kind: 'new', type } أو { kind: 'move', uid }
let dropIndex = null;
let pagesList = [];
let demoMediaItems = [];
let mediaSelectCallback = null;
let activeTemplateSector = 'الكل';
let pendingTemplate = null;
let modules = initialModules();
let modulesSaving = false;

// سياق يمرر للمكونات عند العرض: مصادر البيانات وحالة الوحدات معاً
function renderContext() {
  return { models: editorModels(), modules, slug: cleanSlug(page.slug), locale: activeLocale };
}

// نصوص الحقول النصية فقط تُترجم؛ الروابط والصور والتنسيقات مشتركة بين اللغتين.
function isLocalizableField(field) {
  return field.type === 'text' || field.type === 'textarea';
}

function setLocale(locale) {
  const next = locale === 'en' ? 'en' : 'ar';
  if (next === 'en' && !isBilingual(page)) {
    beforeChange();
    page.locales = ['ar', 'en'];
    toast('فُعّلت النسخة الإنجليزية: اكتب النصوص الإنجليزية الآن، وستُنشر على رابط /en/' + cleanSlug(page.slug));
  }
  activeLocale = next;
  for (const [key, btn] of Object.entries(localeButtons)) {
    btn.classList.toggle('rb-locale-active', key === activeLocale);
    btn.setAttribute('aria-pressed', key === activeLocale ? 'true' : 'false');
  }
  if (pageEl) {
    pageEl.setAttribute('dir', activeLocale === 'en' ? 'ltr' : 'rtl');
    pageEl.setAttribute('lang', activeLocale);
  }
  titleInput.value = localizedTitle(page, activeLocale);
  renderCanvas();
  renderSettings();
}

// ---------- أدوات DOM ----------

function h(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function iconSvg(paths, size = 18) {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

const UI_ICONS = {
  desktop: iconSvg('<rect x="3" y="4" width="18" height="12" rx="2"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="16" x2="12" y2="20"/>'),
  tablet: iconSvg('<rect x="5" y="3" width="14" height="18" rx="2"/><line x1="11" y1="18" x2="13" y2="18"/>'),
  mobile: iconSvg('<rect x="7" y="2.5" width="10" height="19" rx="2"/><line x1="11" y1="18.5" x2="13" y2="18.5"/>'),
  undo: iconSvg('<path d="M8 5L4 9l4 4"/><path d="M4 9h9a7 7 0 0 1 0 14h-3"/>'),
  redo: iconSvg('<path d="M16 5l4 4-4 4"/><path d="M20 9h-9a7 7 0 0 0 0 14h3"/>'),
  up: iconSvg('<path d="M12 19V5"/><path d="M5 12l7-7 7 7"/>', 15),
  down: iconSvg('<path d="M12 5v14"/><path d="M19 12l-7 7-7-7"/>', 15),
  copy: iconSvg('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>', 15),
  trash: iconSvg('<path d="M4 7h16"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/><path d="M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13"/>', 15),
  grip: iconSvg('<circle cx="9" cy="6" r="1.1" fill="currentColor"/><circle cx="15" cy="6" r="1.1" fill="currentColor"/><circle cx="9" cy="12" r="1.1" fill="currentColor"/><circle cx="15" cy="12" r="1.1" fill="currentColor"/><circle cx="9" cy="18" r="1.1" fill="currentColor"/><circle cx="15" cy="18" r="1.1" fill="currentColor"/>', 15),
  close: iconSvg('<path d="M6 6l12 12"/><path d="M18 6L6 18"/>', 16),
};

// ---------- مراجع العناصر ----------

let root, titleInput, slugInput, canvasEl, pageEl, settingsEl, paletteEl;
let undoBtn, redoBtn, modalOverlay, modalCode, modalFilename, publishBtn, toastsEl;
let pagesOverlay, pagesListEl, mediaOverlay, mediaGridEl, mediaHintEl, mediaUploadInput;
let versionsOverlay, versionsListEl, versionsPreviewEl;
let versionsState = { list: [], preview: null };
let templatesOverlay, templatesFilterEl, templatesGridEl, templatesConfirmEl, templatesConfirmTextEl;
let modulesOverlay, modulesGridEl;
let aiOverlay, aiTargetEl, aiActionEl, aiKindEl, aiToneEl, aiPromptEl, aiCurrentEl, aiResultEl, aiResultBoxEl, aiGenerateBtn, aiApplyBtn, aiAppendBtn;
let aiState = { target: null, result: '' };
let imageSuggestOverlay, imageKeywordEl, imageResultsEl;
let imageSuggestCallback = null;
let pendingImportedTemplate = null;
let scheduleListEl, scheduleInputEl, stagingResultEl;
const deviceButtons = {};
const localeButtons = {};

// ---------- التاريخ (تراجع / إعادة) ----------

function snapshot() {
  return JSON.stringify(page);
}

function beforeChange(key = '') {
  const now = Date.now();
  if (key && key === lastHistoryKey && now - lastHistoryAt < 900) {
    lastHistoryAt = now;
    return;
  }
  history.past.push(snapshot());
  if (history.past.length > HISTORY_LIMIT) history.past.shift();
  history.future.length = 0;
  lastHistoryKey = key;
  lastHistoryAt = now;
  updateHistoryButtons();
}

function undo() {
  if (!history.past.length) return;
  history.future.push(snapshot());
  page = JSON.parse(history.past.pop());
  afterRestore();
}

function redo() {
  if (!history.future.length) return;
  history.past.push(snapshot());
  page = JSON.parse(history.future.pop());
  afterRestore();
}

function afterRestore() {
  if (selectedUid && !page.components.some((c) => c.uid === selectedUid)) selectedUid = null;
  lastHistoryKey = '';
  renderAll();
}

function updateHistoryButtons() {
  if (!undoBtn) return;
  undoBtn.disabled = history.past.length === 0;
  redoBtn.disabled = history.future.length === 0;
}

// ---------- تنبيهات صغيرة ----------

function toast(message, type = 'success') {
  const el = h('div', `rb-toast rb-toast-${type}`, message);
  toastsEl.appendChild(el);
  requestAnimationFrame(() => el.classList.add('rb-toast-show'));
  setTimeout(() => {
    el.classList.remove('rb-toast-show');
    setTimeout(() => el.remove(), 300);
  }, 3000);
}

// ---------- عمليات على الصفحة ----------

function selectedInstance() {
  return page.components.find((c) => c.uid === selectedUid) || null;
}

function addComponent(type, atIndex = null) {
  beforeChange();
  const instance = createInstance(type);
  let index = atIndex;
  if (index === null) {
    const selectedIndex = page.components.findIndex((c) => c.uid === selectedUid);
    index = selectedIndex >= 0 ? selectedIndex + 1 : page.components.length;
  }
  page.components.splice(index, 0, instance);
  selectedUid = instance.uid;
  renderAll();
  scrollToItem(instance.uid);
  toast(`تمت إضافة مكون «${getComponent(type).name}»`);
}

function removeComponent(uid) {
  const index = page.components.findIndex((c) => c.uid === uid);
  if (index < 0) return;
  beforeChange();
  page.components.splice(index, 1);
  if (selectedUid === uid) selectedUid = null;
  renderAll();
  toast('تم حذف المكون');
}

function duplicateComponent(uid) {
  const index = page.components.findIndex((c) => c.uid === uid);
  if (index < 0) return;
  beforeChange();
  const copy = JSON.parse(JSON.stringify(page.components[index]));
  copy.uid = createInstance(copy.type).uid;
  page.components.splice(index + 1, 0, copy);
  selectedUid = copy.uid;
  renderAll();
  scrollToItem(copy.uid);
  toast('تم تكرار المكون');
}

function moveComponent(uid, direction) {
  const index = page.components.findIndex((c) => c.uid === uid);
  const target = index + direction;
  if (index < 0 || target < 0 || target >= page.components.length) return;
  beforeChange();
  const [item] = page.components.splice(index, 1);
  page.components.splice(target, 0, item);
  renderAll();
  scrollToItem(uid);
}

function selectComponent(uid) {
  selectedUid = uid;
  pageEl.querySelectorAll('.rb-item').forEach((el) => {
    el.classList.toggle('rb-item-selected', el.dataset.uid === uid);
  });
  renderSettings();
}

function scrollToItem(uid) {
  const el = pageEl.querySelector(`[data-uid="${uid}"]`);
  if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

// ---------- بناء الواجهة ----------

function buildTopbar() {
  const bar = h('header', 'rb-topbar');

  const brand = h('div', 'rb-brand');
  const mark = h('span', 'rb-brand-mark');
  mark.innerHTML = iconSvg('<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/>', 20);
  const brandText = h('span', 'rb-brand-text');
  brandText.append(h('strong', '', 'منشئ رؤية'), h('small', '', 'Roeia Builder'));
  brand.append(mark, brandText);
  bar.appendChild(brand);

  const pageFields = h('div', 'rb-topbar-fields');
  const titleWrap = h('label', 'rb-topbar-field');
  titleWrap.appendChild(h('span', '', 'عنوان الصفحة'));
  titleInput = h('input', 'rb-input');
  titleInput.type = 'text';
  titleInput.placeholder = 'صفحة جديدة';
  titleInput.addEventListener('input', () => {
    beforeChange('page-title');
    if (activeLocale === 'en') page.title_en = titleInput.value;
    else page.title = titleInput.value;
    syncSettingsPageFields();
  });
  titleWrap.appendChild(titleInput);

  const slugWrap = h('label', 'rb-topbar-field');
  slugWrap.appendChild(h('span', '', 'رابط الصفحة'));
  const slugBox = h('span', 'rb-slug-box');
  slugBox.appendChild(h('span', 'rb-slug-prefix', '/'));
  slugInput = h('input', 'rb-input rb-input-slug');
  slugInput.type = 'text';
  slugInput.dir = 'ltr';
  slugInput.placeholder = 'home';
  slugInput.addEventListener('input', () => {
    beforeChange('page-slug');
    page.slug = slugInput.value;
    syncSettingsPageFields();
  });
  slugInput.addEventListener('blur', () => {
    page.slug = cleanSlug(slugInput.value);
    slugInput.value = page.slug;
    syncSettingsPageFields();
  });
  slugBox.appendChild(slugInput);
  slugWrap.appendChild(slugBox);
  pageFields.append(titleWrap, slugWrap);
  bar.appendChild(pageFields);

  const devices = h('div', 'rb-device-toggle');
  devices.setAttribute('role', 'group');
  devices.setAttribute('aria-label', 'حجم المعاينة');
  for (const [key, label] of [['desktop', 'كمبيوتر'], ['tablet', 'لوحي'], ['mobile', 'جوال']]) {
    const btn = h('button', 'rb-icon-btn');
    btn.type = 'button';
    btn.title = `معاينة ${label}`;
    btn.setAttribute('aria-label', `معاينة ${label}`);
    btn.innerHTML = UI_ICONS[key];
    btn.addEventListener('click', () => setDevice(key));
    deviceButtons[key] = btn;
    devices.appendChild(btn);
  }
  bar.appendChild(devices);

  const localeTabs = h('div', 'rb-locale-tabs');
  localeTabs.setAttribute('role', 'group');
  localeTabs.setAttribute('aria-label', 'لغة تحرير الصفحة');
  for (const [key, label] of [['ar', 'عربي'], ['en', 'English']]) {
    const btn = h('button', 'rb-locale-btn' + (key === 'ar' ? ' rb-locale-active' : ''), label);
    btn.type = 'button';
    btn.setAttribute('aria-pressed', key === 'ar' ? 'true' : 'false');
    btn.addEventListener('click', () => setLocale(key));
    localeButtons[key] = btn;
    localeTabs.appendChild(btn);
  }
  bar.appendChild(localeTabs);

  const historyBox = h('div', 'rb-topbar-group');
  undoBtn = h('button', 'rb-icon-btn');
  undoBtn.type = 'button';
  undoBtn.title = 'تراجع';
  undoBtn.setAttribute('aria-label', 'تراجع');
  undoBtn.innerHTML = UI_ICONS.undo;
  undoBtn.addEventListener('click', undo);
  redoBtn = h('button', 'rb-icon-btn');
  redoBtn.type = 'button';
  redoBtn.title = 'إعادة';
  redoBtn.setAttribute('aria-label', 'إعادة');
  redoBtn.innerHTML = UI_ICONS.redo;
  redoBtn.addEventListener('click', redo);
  historyBox.append(undoBtn, redoBtn);
  bar.appendChild(historyBox);

  const pagesBtn = h('button', 'rb-btn rb-btn-ghost', 'صفحاتي');
  pagesBtn.type = 'button';
  pagesBtn.addEventListener('click', openPagesPanel);
  bar.appendChild(pagesBtn);

  // سجل النسخ يعمل مع خادم Laravel فقط (المعاينة المستقلة بلا خادم)
  if (config.pagesUrl) {
    const versionsBtn = h('button', 'rb-btn rb-btn-ghost', 'سجل النسخ');
    versionsBtn.type = 'button';
    versionsBtn.addEventListener('click', openVersionsPanel);
    bar.appendChild(versionsBtn);
  }

  const templatesBtn = h('button', 'rb-btn rb-btn-ghost', 'قوالب');
  templatesBtn.type = 'button';
  templatesBtn.addEventListener('click', openTemplateGallery);
  bar.appendChild(templatesBtn);

  const modulesBtn = h('button', 'rb-btn rb-btn-ghost', 'الوحدات');
  modulesBtn.type = 'button';
  modulesBtn.addEventListener('click', openModulesPanel);
  bar.appendChild(modulesBtn);

  const aiBtn = h('button', 'rb-btn rb-btn-ghost', 'مساعد الكتابة');
  aiBtn.type = 'button';
  aiBtn.addEventListener('click', () => openAiPanel(null));
  bar.appendChild(aiBtn);

  const saveBtn = h('button', 'rb-btn rb-btn-ghost', 'حفظ');
  saveBtn.type = 'button';
  saveBtn.addEventListener('click', savePage);
  bar.appendChild(saveBtn);

  const publishTopBtn = h('button', 'rb-btn rb-btn-primary', 'نشر');
  publishTopBtn.type = 'button';
  publishTopBtn.addEventListener('click', openPublishModal);
  bar.appendChild(publishTopBtn);

  return bar;
}

function setDevice(key) {
  device = key;
  canvasEl.className = `rb-canvas rb-device-${key}`;
  for (const [name, btn] of Object.entries(deviceButtons)) {
    btn.classList.toggle('rb-icon-btn-active', name === key);
    btn.setAttribute('aria-pressed', name === key ? 'true' : 'false');
  }
}

function buildPalette() {
  paletteEl = h('aside', 'rb-palette');
  paletteEl.appendChild(h('h2', 'rb-panel-title', 'المكونات'));
  paletteEl.appendChild(h('p', 'rb-panel-hint', 'اضغط على مكون لإضافته إلى الصفحة، أو اسحبه إلى المكان الذي تريده.'));

  const categories = [];
  for (const component of COMPONENTS) {
    if (!categories.includes(component.category)) categories.push(component.category);
  }
  for (const category of categories) {
    paletteEl.appendChild(h('h3', 'rb-palette-category', category));
    const grid = h('div', 'rb-palette-grid');
    for (const component of COMPONENTS.filter((c) => c.category === category)) {
      const card = h('button', 'rb-palette-card');
      card.type = 'button';
      card.draggable = true;
      card.title = `إضافة مكون ${component.name}`;
      const icon = h('span', 'rb-palette-icon');
      icon.innerHTML = component.icon;
      card.append(icon, h('span', 'rb-palette-name', component.name));
      card.addEventListener('click', () => addComponent(component.id));
      card.addEventListener('dragstart', (event) => {
        dragState = { kind: 'new', type: component.id };
        event.dataTransfer.setData('text/plain', component.id);
        event.dataTransfer.effectAllowed = 'copy';
      });
      card.addEventListener('dragend', clearDrag);
      grid.appendChild(card);
    }
    paletteEl.appendChild(grid);
  }
  return paletteEl;
}

function buildCanvas() {
  const wrap = h('main', 'rb-canvas-wrap');
  canvasEl = h('div', 'rb-canvas rb-device-desktop');
  pageEl = h('div', 'rb-page');
  canvasEl.appendChild(pageEl);
  wrap.appendChild(canvasEl);

  pageEl.addEventListener('click', (event) => {
    if (event.target.closest('a')) event.preventDefault();
    if (event.target === pageEl) selectComponent(null);
  });

  pageEl.addEventListener('dragover', (event) => {
    if (!dragState) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = dragState.kind === 'new' ? 'copy' : 'move';
    dropIndex = insertionIndex(event.clientY);
    showDropLine(dropIndex);
  });
  pageEl.addEventListener('dragleave', (event) => {
    if (!pageEl.contains(event.relatedTarget)) hideDropLine();
  });
  pageEl.addEventListener('drop', (event) => {
    event.preventDefault();
    if (!dragState) return;
    const index = dropIndex ?? page.components.length;
    if (dragState.kind === 'new') {
      addComponent(dragState.type, index);
    } else {
      reorderByDrag(dragState.uid, index);
    }
    clearDrag();
  });

  return wrap;
}

function insertionIndex(clientY) {
  const items = [...pageEl.querySelectorAll('.rb-item')];
  for (let i = 0; i < items.length; i += 1) {
    const rect = items[i].getBoundingClientRect();
    if (clientY < rect.top + rect.height / 2) return i;
  }
  return items.length;
}

function showDropLine(index) {
  hideDropLine();
  const line = h('div', 'rb-drop-line');
  line.id = 'rb-drop-line';
  const items = pageEl.querySelectorAll('.rb-item');
  if (index >= items.length) pageEl.appendChild(line);
  else pageEl.insertBefore(line, items[index]);
}

function hideDropLine() {
  const line = pageEl.querySelector('#rb-drop-line');
  if (line) line.remove();
}

function clearDrag() {
  dragState = null;
  dropIndex = null;
  hideDropLine();
}

function reorderByDrag(uid, targetIndex) {
  const from = page.components.findIndex((c) => c.uid === uid);
  if (from < 0) return;
  beforeChange();
  const [item] = page.components.splice(from, 1);
  let to = targetIndex;
  if (from < targetIndex) to -= 1;
  page.components.splice(Math.max(0, Math.min(to, page.components.length)), 0, item);
  selectedUid = uid;
  renderAll();
}

function renderCanvas() {
  pageEl.innerHTML = '';
  if (!page.components.length) {
    const empty = h('div', 'rb-empty');
    empty.append(
      h('p', 'rb-empty-title', 'صفحتك فارغة حتى الآن'),
      h('p', 'rb-empty-hint', 'اسحب مكوناً من القائمة أو اضغط عليه لإضافته'),
    );
    pageEl.appendChild(empty);
    return;
  }
  for (const instance of page.components) {
    pageEl.appendChild(buildItem(instance));
  }
}

function buildItem(instance) {
  const component = getComponent(instance.type);
  const item = h('div', 'rb-item');
  item.dataset.uid = instance.uid;
  if (instance.uid === selectedUid) item.classList.add('rb-item-selected');

  const toolbar = h('div', 'rb-item-toolbar');
  const name = h('span', 'rb-item-name', component ? component.name : instance.type);
  toolbar.appendChild(name);

  const grip = h('button', 'rb-tool-btn rb-tool-grip');
  grip.type = 'button';
  grip.title = 'اسحب لتحريك المكون';
  grip.setAttribute('aria-label', 'اسحب لتحريك المكون');
  grip.innerHTML = UI_ICONS.grip;
  grip.draggable = true;
  grip.addEventListener('dragstart', (event) => {
    dragState = { kind: 'move', uid: instance.uid };
    event.dataTransfer.setData('text/plain', instance.uid);
    event.dataTransfer.effectAllowed = 'move';
    if (event.dataTransfer.setDragImage) event.dataTransfer.setDragImage(item, 40, 20);
  });
  grip.addEventListener('dragend', clearDrag);
  toolbar.appendChild(grip);

  const actions = [
    ['up', 'تحريك لأعلى', () => moveComponent(instance.uid, -1)],
    ['down', 'تحريك لأسفل', () => moveComponent(instance.uid, 1)],
    ['copy', 'تكرار', () => duplicateComponent(instance.uid)],
    ['trash', 'حذف', () => removeComponent(instance.uid)],
  ];
  for (const [icon, label, action] of actions) {
    const btn = h('button', 'rb-tool-btn');
    btn.type = 'button';
    btn.title = label;
    btn.setAttribute('aria-label', label);
    btn.innerHTML = UI_ICONS[icon];
    btn.addEventListener('click', (event) => {
      event.stopPropagation();
      action();
    });
    toolbar.appendChild(btn);
  }
  item.appendChild(toolbar);

  const content = h('div', 'rb-item-content');
  content.innerHTML = component ? component.render(resolveLocalizedProps(instance.props, activeLocale), renderContext()) : '';
  item.appendChild(content);

  item.addEventListener('click', (event) => {
    event.stopPropagation();
    if (selectedUid !== instance.uid) selectComponent(instance.uid);
  });

  return item;
}

function refreshItemContent(uid) {
  const instance = page.components.find((c) => c.uid === uid);
  const item = pageEl.querySelector(`[data-uid="${uid}"] .rb-item-content`);
  if (!instance || !item) return;
  const component = getComponent(instance.type);
  item.innerHTML = component ? component.render(resolveLocalizedProps(instance.props, activeLocale), renderContext()) : '';
}

// ---------- لوحة الإعدادات ----------

function buildSettings() {
  settingsEl = h('aside', 'rb-settings');
  return settingsEl;
}

let settingsTitleInput = null;
let settingsSlugInput = null;

function syncSettingsPageFields() {
  if (settingsTitleInput) settingsTitleInput.value = localizedTitle(page, activeLocale);
  if (settingsSlugInput) settingsSlugInput.value = page.slug;
}

function renderSettings() {
  settingsEl.innerHTML = '';
  settingsTitleInput = null;
  settingsSlugInput = null;
  const instance = selectedInstance();
  if (!instance) {
    renderPageSettings();
    return;
  }
  const component = getComponent(instance.type);
  const header = h('div', 'rb-settings-header');
  header.appendChild(h('h2', 'rb-panel-title', `تعديل: ${component ? component.name : instance.type}`));
  const deleteBtn = h('button', 'rb-btn rb-btn-danger-ghost', 'حذف المكون');
  deleteBtn.type = 'button';
  deleteBtn.addEventListener('click', () => removeComponent(instance.uid));
  header.appendChild(deleteBtn);
  settingsEl.appendChild(header);

  const moduleNote = moduleNoteFor(instance);
  if (moduleNote) settingsEl.appendChild(h('p', 'rb-settings-note', moduleNote));

  settingsEl.appendChild(h('h3', 'rb-settings-section', 'المحتوى'));
  for (const field of component.fields) {
    if (!fieldVisible(instance, field)) continue;
    settingsEl.appendChild(buildFieldControl(instance, field));
  }

  settingsEl.appendChild(h('h3', 'rb-settings-section', 'التنسيق'));
  for (const field of COMMON_FIELDS) {
    settingsEl.appendChild(buildFieldControl(instance, field));
  }
}

function renderPageSettings() {
  settingsEl.appendChild(h('h2', 'rb-panel-title', 'إعدادات الصفحة'));
  settingsEl.appendChild(h('p', 'rb-panel-hint', 'اختر مكوناً من الصفحة لتعديل محتواه وتنسيقه، أو أضف مكوناً جديداً من قائمة المكونات.'));

  const titleField = h('label', 'rb-field');
  titleField.appendChild(h('span', 'rb-field-label', 'عنوان الصفحة'));
  settingsTitleInput = h('input', 'rb-input');
  settingsTitleInput.type = 'text';
  settingsTitleInput.value = localizedTitle(page, activeLocale);
  settingsTitleInput.addEventListener('input', () => {
    beforeChange('page-title');
    if (activeLocale === 'en') page.title_en = settingsTitleInput.value;
    else page.title = settingsTitleInput.value;
    titleInput.value = settingsTitleInput.value;
  });
  titleField.appendChild(settingsTitleInput);
  settingsEl.appendChild(titleField);

  const slugField = h('label', 'rb-field');
  slugField.appendChild(h('span', 'rb-field-label', 'رابط الصفحة'));
  settingsSlugInput = h('input', 'rb-input');
  settingsSlugInput.type = 'text';
  settingsSlugInput.dir = 'ltr';
  settingsSlugInput.value = page.slug;
  settingsSlugInput.addEventListener('input', () => {
    beforeChange('page-slug');
    page.slug = settingsSlugInput.value;
    slugInput.value = page.slug;
  });
  settingsSlugInput.addEventListener('blur', () => {
    page.slug = cleanSlug(settingsSlugInput.value);
    settingsSlugInput.value = page.slug;
    slugInput.value = page.slug;
  });
  slugField.appendChild(settingsSlugInput);
  settingsEl.appendChild(slugField);

  settingsEl.appendChild(h('h3', 'rb-settings-section', 'اللغات والظهور في البحث'));

  const bilingualWrap = h('label', 'rb-field rb-check-field');
  const bilingualInput = h('input', 'rb-check-input');
  bilingualInput.type = 'checkbox';
  bilingualInput.checked = isBilingual(page);
  bilingualInput.addEventListener('change', () => {
    beforeChange();
    page.locales = bilingualInput.checked ? ['ar', 'en'] : ['ar'];
    if (!bilingualInput.checked && activeLocale === 'en') setLocale('ar');
    else renderSettings();
  });
  bilingualWrap.append(bilingualInput, h('span', 'rb-field-label', 'نسخة إنجليزية لهذه الصفحة (تُنشر على /en/' + cleanSlug(page.slug) + ')'));
  settingsEl.appendChild(bilingualWrap);
  settingsEl.appendChild(h('p', 'rb-panel-hint', 'بدّل لغة التحرير من تبويبات «عربي / English» أعلى المحرر. النصوص فقط تُترجم، والصور والروابط والتنسيق مشتركة.'));

  page.seo = normalizeSeo(page.seo);
  const seoFields = [
    ['title', 'title_en', 'عنوان البحث (SEO)', 'text'],
    ['description', 'description_en', 'وصف البحث (SEO)', 'textarea'],
  ];
  for (const [arKey, enKey, label, type] of seoFields) {
    const wrap = h('label', 'rb-field');
    wrap.appendChild(h('span', 'rb-field-label', label));
    const input = h(type === 'textarea' ? 'textarea' : 'input', 'rb-input' + (type === 'textarea' ? ' rb-textarea' : ''));
    if (type === 'textarea') input.rows = 2;
    else input.type = 'text';
    const key = activeLocale === 'en' ? enKey : arKey;
    input.value = page.seo[key] || '';
    input.addEventListener('input', () => {
      beforeChange('page-seo-' + key);
      page.seo[key] = input.value;
    });
    wrap.appendChild(input);
    settingsEl.appendChild(wrap);
  }
  const ogWrap = h('label', 'rb-field');
  ogWrap.appendChild(h('span', 'rb-field-label', 'صورة المشاركة (رابط)'));
  const ogInput = h('input', 'rb-input');
  ogInput.type = 'url';
  ogInput.dir = 'ltr';
  ogInput.placeholder = 'https://example.com/og.jpg';
  ogInput.value = page.seo.og_image || '';
  ogInput.addEventListener('input', () => {
    beforeChange('page-seo-og');
    page.seo.og_image = ogInput.value;
  });
  ogWrap.appendChild(ogInput);
  settingsEl.appendChild(ogWrap);

  const count = h('p', 'rb-panel-hint', `عدد المكونات في الصفحة: ${page.components.length}`);
  settingsEl.appendChild(count);

  if (moduleEnabled(modules, 'chat')) {
    settingsEl.appendChild(h('p', 'rb-panel-hint', 'وحدة الدعم المباشر مفعّلة: سيظهر زر المحادثة في صفحاتك المنشورة تلقائياً'));
  }
}

// تنبيه يوضح ربط المكون المحدد بوحدة مفعّلة، حتى يعرف المستخدم أين تذهب بياناته
function moduleNoteFor(instance) {
  if (instance.type === 'booking') {
    return moduleEnabled(modules, 'bookings')
      ? 'هذا النموذج مربوط بوحدة الحجوزات: الحجوزات تصل إلى لوحة التحكم مباشرة'
      : 'وحدة الحجوزات متوقفة: سيعمل هذا النموذج بالطريقة العادية. فعّلها من زر «الوحدات» لتصل الحجوزات إلى لوحة التحكم';
  }
  if (instance.type === 'products' && instance.props.dataSource === 'database' && moduleEnabled(modules, 'store')) {
    return 'يعرض منتجات المتجر الحقيقية';
  }
  if (instance.type === 'articles' && instance.props.dataSource === 'database' && moduleEnabled(modules, 'blog')) {
    return 'يعرض مقالات المدونة المنشورة الحقيقية';
  }
  if (instance.type === 'custom-form') {
    return moduleEnabled(modules, 'forms')
      ? 'الإرسالات تصلك في لوحة التحكم (النماذج المخصصة) وتتحول إلى عملاء محتملين'
      : 'وحدة النماذج المخصصة متوقفة: فعّلها من زر «الوحدات» حتى يعمل هذا النموذج بعد النشر';
  }
  if (instance.type === 'contact') {
    return moduleEnabled(modules, 'leads')
      ? 'رسائل هذا النموذج تصلك في لوحة «العملاء المحتملون»'
      : 'وحدة العملاء المحتملين متوقفة: فعّلها من زر «الوحدات» حتى تصلك رسائل هذا النموذج';
  }
  if (instance.type === 'language-switcher') {
    return 'يربط النسختين العربية والإنجليزية من هذه الصفحة. فعّل النسخة الإنجليزية من إعدادات الصفحة';
  }
  if (instance.type === 'newsletter') {
    return moduleEnabled(modules, 'newsletter')
      ? 'الاشتراكات في هذه النشرة تُحفظ من موقعك مباشرة وتصلك في لوحة التحكم'
      : 'وحدة النشرة البريدية متوقفة: سيُرسل النموذج إلى الرابط البديل الذي تكتبه. فعّلها من زر «الوحدات» لحفظ الاشتراكات في موقعك';
  }
  return '';
}

function fieldVisible(instance, field) {
  if (!field.visibleWhen) return true;
  return instance.props[field.visibleWhen.key] === field.visibleWhen.value;
}

function setProp(instance, key, value, historyKey) {
  beforeChange(historyKey || `${instance.uid}:${key}`);
  instance.props[key] = value;
  refreshItemContent(instance.uid);
  if (key === 'dataSource') renderSettings();
}

function buildFieldControl(instance, field) {
  if (field.type === 'list') return buildListControl(instance, field);
  if (field.type === 'form-fields') return buildFormFieldsControl(instance, field);
  const wrap = h('label', 'rb-field');
  wrap.appendChild(h('span', 'rb-field-label', field.label + (isLocalizableField(field) && isBilingual(page) ? (activeLocale === 'en' ? ' (English)' : ' (عربي)') : '')));
  const rawValue = instance.props[field.key];
  const value = isLocalizableField(field) ? getLocalizedText(rawValue, activeLocale) : rawValue;
  wrap.appendChild(buildSimpleControl(value, field, (nextValue) => {
    setProp(instance, field.key, isLocalizableField(field)
      ? setLocalizedText(instance.props[field.key], activeLocale, nextValue)
      : nextValue);
  }));
  if (field.type === 'text' || field.type === 'textarea') {
    wrap.appendChild(aiFieldButton(() => ({ instance, field, itemIndex: null, subField: null })));
  }
  return wrap;
}

// عنصر تحكم بسيط لحقل واحد، يُستخدم للحقول العادية وحقول عناصر القوائم
function buildSimpleControl(value, field, onChange) {
  if (field.type === 'textarea') {
    const input = h('textarea', 'rb-input rb-textarea');
    input.rows = 3;
    input.value = value ?? '';
    input.addEventListener('input', () => onChange(input.value));
    return input;
  }
  if (field.type === 'select') {
    const select = h('select', 'rb-input rb-select');
    const options = field.optionsFrom === 'models'
      ? editorModels().map((model) => ({ value: model.key, label: model.label }))
      : (field.options || []);
    for (const option of options) {
      const opt = h('option', '', option.label);
      opt.value = option.value;
      select.appendChild(opt);
    }
    select.value = value ?? (options[0]?.value ?? '');
    if (!options.some((option) => option.value === select.value) && options.length) {
      select.value = options[0].value;
    }
    select.addEventListener('change', () => onChange(select.value));
    return select;
  }
  if (field.type === 'number') {
    const input = h('input', 'rb-input');
    input.type = 'number';
    input.min = field.min ?? 1;
    input.max = field.max ?? 24;
    input.step = 1;
    input.value = value ?? field.default ?? 8;
    input.addEventListener('input', () => onChange(Number(input.value)));
    return input;
  }
  if (field.type === 'color') {
    const box = h('span', 'rb-color-box');
    const colorInput = h('input', 'rb-color-input');
    colorInput.type = 'color';
    colorInput.value = /^#[0-9a-f]{6}$/i.test(value ?? '') ? value : '#0B1F4A';
    const textInput = h('input', 'rb-input rb-color-text');
    textInput.type = 'text';
    textInput.dir = 'ltr';
    textInput.placeholder = 'بدون لون';
    textInput.value = value ?? '';
    const clearBtn = h('button', 'rb-btn rb-btn-ghost rb-btn-small', 'بدون لون');
    clearBtn.type = 'button';
    colorInput.addEventListener('input', () => {
      textInput.value = colorInput.value;
      onChange(colorInput.value);
    });
    textInput.addEventListener('input', () => {
      if (/^#[0-9a-f]{6}$/i.test(textInput.value)) colorInput.value = textInput.value;
      onChange(textInput.value);
    });
    clearBtn.addEventListener('click', () => {
      textInput.value = '';
      onChange('');
    });
    box.append(colorInput, textInput, clearBtn);
    return box;
  }
  if (field.type === 'range') {
    const box = h('span', 'rb-range-box');
    const input = h('input', 'rb-range');
    input.type = 'range';
    input.min = field.min ?? 0;
    input.max = field.max ?? 120;
    input.step = field.step ?? 1;
    input.value = value ?? field.default ?? 64;
    const bubble = h('span', 'rb-range-value', `${input.value} بكسل`);
    input.addEventListener('input', () => {
      bubble.textContent = `${input.value} بكسل`;
      onChange(Number(input.value));
    });
    box.append(input, bubble);
    return box;
  }
  if (field.type === 'image') {
    return buildImageControl(value, onChange);
  }
  const input = h('input', 'rb-input');
  input.type = field.type === 'url' ? 'url' : 'text';
  if (field.type === 'url') input.dir = 'ltr';
  input.value = value ?? '';
  input.addEventListener('input', () => onChange(input.value));
  return input;
}

function buildImageControl(value, onChange) {
  const box = h('span', 'rb-image-box');
  const input = h('input', 'rb-input');
  input.type = 'url';
  input.dir = 'ltr';
  input.placeholder = 'https://example.com/image.jpg';
  input.value = value ?? '';
  const preview = h('img', 'rb-image-preview');
  preview.alt = 'معاينة الصورة';
  preview.src = value ?? '';
  preview.hidden = !value;
  preview.addEventListener('error', () => { preview.hidden = true; });
  preview.addEventListener('load', () => { preview.hidden = false; });

  const setValue = (nextValue) => {
    input.value = nextValue;
    preview.src = nextValue;
    preview.hidden = !nextValue;
    onChange(nextValue);
  };

  input.addEventListener('input', () => {
    preview.src = input.value;
    preview.hidden = !input.value;
    onChange(input.value);
  });

  const actions = h('span', 'rb-image-actions');
  const uploadBtn = h('button', 'rb-btn rb-btn-ghost rb-btn-small', 'رفع صورة');
  uploadBtn.type = 'button';
  const fileInput = h('input', 'rb-file-input');
  fileInput.type = 'file';
  fileInput.accept = MEDIA_ACCEPT;
  fileInput.hidden = true;
  uploadBtn.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    fileInput.value = '';
    if (!file) return;
    await uploadMediaFile(file, setValue);
  });

  const galleryBtn = h('button', 'rb-btn rb-btn-ghost rb-btn-small', 'اختيار من المكتبة');
  galleryBtn.type = 'button';
  galleryBtn.addEventListener('click', () => openMediaModal(setValue));

  const suggestBtn = h('button', 'rb-btn rb-btn-ghost rb-btn-small', 'اقترح صورة');
  suggestBtn.type = 'button';
  suggestBtn.addEventListener('click', () => openImageSuggest(setValue));

  actions.append(uploadBtn, galleryBtn, suggestBtn, fileInput);
  box.append(input, actions, preview);
  return box;
}

async function uploadMediaFile(file, onSelect) {
  const validation = validateMediaFile(file);
  if (!validation.ok) {
    toast(validation.message, 'error');
    return null;
  }
  if (config.mediaUploadUrl) {
    try {
      const form = new FormData();
      form.append('image', file);
      const headers = { Accept: 'application/json' };
      if (config.csrfToken) headers['X-CSRF-TOKEN'] = config.csrfToken;
      const response = await fetch(config.mediaUploadUrl, { method: 'POST', headers, body: form });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.message || 'upload failed');
      const item = mediaItemFromUpload(payload);
      if (!item) throw new Error('bad upload response');
      onSelect(item.url);
      toast('تم رفع الصورة');
      return item;
    } catch (error) {
      toast(error.message || 'تعذّر رفع الصورة، حاول مرة أخرى', 'error');
      return null;
    }
  }
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => resolve(String(reader.result || '')));
    reader.addEventListener('error', reject);
    reader.readAsDataURL(file);
  }).catch(() => '');
  if (!dataUrl) {
    toast('تعذّرت قراءة الصورة', 'error');
    return null;
  }
  const item = { name: file.name, url: dataUrl, size: file.size, updated_at: new Date().toISOString() };
  demoMediaItems = [item, ...demoMediaItems.filter((existing) => existing.url !== item.url)];
  onSelect(item.url);
  toast('ظهرت الصورة في المعاينة. الرفع الحقيقي للمكتبة يحتاج Laravel');
  return item;
}

function buildMediaModal() {
  mediaOverlay = h('div', 'rb-modal-overlay');
  mediaOverlay.hidden = true;
  const dialog = h('div', 'rb-modal rb-media-modal');
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-label', 'مكتبة الصور');

  const header = h('div', 'rb-modal-header');
  header.appendChild(h('h2', 'rb-panel-title', 'مكتبة الصور'));
  const closeBtn = h('button', 'rb-icon-btn');
  closeBtn.type = 'button';
  closeBtn.title = 'إغلاق';
  closeBtn.setAttribute('aria-label', 'إغلاق');
  closeBtn.innerHTML = UI_ICONS.close;
  closeBtn.addEventListener('click', closeMediaModal);
  header.appendChild(closeBtn);
  dialog.appendChild(header);

  mediaHintEl = h('p', 'rb-panel-hint', 'اختر صورة من المكتبة أو ارفع صورة جديدة.');
  dialog.appendChild(mediaHintEl);

  const uploadRow = h('div', 'rb-media-upload-row');
  const uploadBtn = h('button', 'rb-btn rb-btn-primary', 'رفع صورة جديدة');
  uploadBtn.type = 'button';
  mediaUploadInput = h('input', 'rb-file-input');
  mediaUploadInput.type = 'file';
  mediaUploadInput.accept = MEDIA_ACCEPT;
  mediaUploadInput.hidden = true;
  uploadBtn.addEventListener('click', () => mediaUploadInput.click());
  mediaUploadInput.addEventListener('change', async () => {
    const file = mediaUploadInput.files?.[0];
    mediaUploadInput.value = '';
    if (!file || !mediaSelectCallback) return;
    const item = await uploadMediaFile(file, mediaSelectCallback);
    if (item) {
      await renderMediaGrid();
      closeMediaModal();
    }
  });
  uploadRow.append(uploadBtn, mediaUploadInput);
  dialog.appendChild(uploadRow);

  mediaGridEl = h('div', 'rb-media-grid');
  dialog.appendChild(mediaGridEl);

  mediaOverlay.appendChild(dialog);
  mediaOverlay.addEventListener('click', (event) => {
    if (event.target === mediaOverlay) closeMediaModal();
  });
  return mediaOverlay;
}

async function openMediaModal(onSelect) {
  mediaSelectCallback = onSelect;
  mediaOverlay.hidden = false;
  await renderMediaGrid();
}

function closeMediaModal() {
  mediaOverlay.hidden = true;
  mediaSelectCallback = null;
}

async function renderMediaGrid() {
  mediaGridEl.innerHTML = '';
  let items = demoMediaItems;
  if (config.mediaListUrl) {
    mediaHintEl.textContent = 'اختر صورة من مكتبة موقعك أو ارفع صورة جديدة.';
    try {
      const response = await fetch(config.mediaListUrl, { headers: { Accept: 'application/json' } });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error('list failed');
      items = Array.isArray(payload.images) ? payload.images : [];
    } catch {
      mediaHintEl.textContent = 'تعذّر تحميل مكتبة الصور. يمكنك رفع صورة جديدة.';
      items = [];
    }
  } else {
    mediaHintEl.textContent = 'هذه معاينة مستقلة: الصور التي ترفعها تظهر هنا فوراً، والرفع الحقيقي للمكتبة يحتاج Laravel.';
  }
  if (!items.length) {
    const empty = h('div', 'rb-media-empty');
    empty.append(
      h('p', 'rb-empty-title', 'لا توجد صور بعد'),
      h('p', 'rb-empty-hint', 'ارفع أول صورة وستظهر هنا للاختيار'),
    );
    mediaGridEl.appendChild(empty);
    return;
  }
  for (const item of items) {
    const card = h('button', 'rb-media-card');
    card.type = 'button';
    card.title = `اختيار ${item.name || 'صورة'}`;
    const img = h('img', 'rb-media-thumb');
    img.src = item.url;
    img.alt = item.name || 'صورة من المكتبة';
    img.loading = 'lazy';
    const meta = h('span', 'rb-media-meta');
    meta.append(h('strong', '', item.name || 'صورة'), h('small', '', formatBytes(item.size)));
    card.append(img, meta);
    card.addEventListener('click', () => {
      if (mediaSelectCallback) mediaSelectCallback(item.url);
      closeMediaModal();
    });
    mediaGridEl.appendChild(card);
  }
}

// ---------- معرض القوالب ----------

function templateSectors() {
  if (Array.isArray(TEMPLATE_SECTORS) && TEMPLATE_SECTORS.length) return TEMPLATE_SECTORS;
  const sectors = ['الكل'];
  for (const template of TEMPLATES) {
    if (template.sector && !sectors.includes(template.sector)) sectors.push(template.sector);
  }
  return sectors;
}

function filteredTemplates(sector) {
  if (typeof filterTemplates === 'function') {
    const result = filterTemplates(sector);
    if (Array.isArray(result)) return result;
  }
  if (!sector || sector === 'الكل') return TEMPLATES;
  return TEMPLATES.filter((template) => template.sector === sector);
}

function buildTemplateGallery() {
  templatesOverlay = h('div', 'rb-modal-overlay');
  templatesOverlay.hidden = true;
  const dialog = h('div', 'rb-modal rb-template-gallery-modal');
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-label', 'اختر قالباً جاهزاً');

  const header = h('div', 'rb-template-gallery-header');
  const headerText = h('div', '');
  headerText.append(
    h('h2', 'rb-panel-title', 'اختر قالباً جاهزاً'),
    h('p', 'rb-panel-hint', 'ابدأ من قالب كامل ثم عدّل النصوص والصور والألوان كما تريد.'),
  );
  const closeBtn = h('button', 'rb-icon-btn');
  closeBtn.type = 'button';
  closeBtn.title = 'إغلاق';
  closeBtn.setAttribute('aria-label', 'إغلاق');
  closeBtn.innerHTML = UI_ICONS.close;
  closeBtn.addEventListener('click', closeTemplateGallery);
  header.append(headerText, closeBtn);
  dialog.appendChild(header);

  templatesFilterEl = h('div', 'rb-template-filter');
  templatesFilterEl.setAttribute('role', 'group');
  templatesFilterEl.setAttribute('aria-label', 'تصفية القوالب حسب القطاع');
  dialog.appendChild(templatesFilterEl);

  const ioRow = h('div', 'rb-template-io');
  const exportBtn = h('button', 'rb-btn rb-btn-ghost rb-btn-small', 'تصدير قالب الصفحة الحالية');
  exportBtn.type = 'button';
  exportBtn.addEventListener('click', exportCurrentTemplate);
  const importBtn = h('button', 'rb-btn rb-btn-ghost rb-btn-small', 'استيراد قالب');
  importBtn.type = 'button';
  const importInput = h('input', 'rb-file-input');
  importInput.type = 'file';
  importInput.accept = '.json,application/json';
  importInput.hidden = true;
  importBtn.addEventListener('click', () => importInput.click());
  importInput.addEventListener('change', async () => {
    const file = importInput.files?.[0];
    importInput.value = '';
    if (file) await importTemplateFile(file);
  });
  ioRow.append(exportBtn, importBtn, importInput);
  dialog.appendChild(ioRow);

  templatesConfirmEl = h('div', 'rb-template-confirm');
  templatesConfirmEl.hidden = true;
  templatesConfirmTextEl = h('p', '');
  const confirmBtn = h('button', 'rb-btn rb-btn-primary', 'تأكيد الاستبدال');
  confirmBtn.type = 'button';
  confirmBtn.addEventListener('click', () => {
    if (pendingImportedTemplate) applyImportedTemplate();
    else if (pendingTemplate) applyTemplate(pendingTemplate);
  });
  const cancelBtn = h('button', 'rb-btn rb-btn-ghost', 'إلغاء');
  cancelBtn.type = 'button';
  cancelBtn.addEventListener('click', hideTemplateConfirm);
  templatesConfirmEl.append(templatesConfirmTextEl, confirmBtn, cancelBtn);
  dialog.appendChild(templatesConfirmEl);

  templatesGridEl = h('div', 'rb-template-gallery-grid');
  dialog.appendChild(templatesGridEl);

  templatesOverlay.appendChild(dialog);
  templatesOverlay.addEventListener('click', (event) => {
    if (event.target === templatesOverlay) closeTemplateGallery();
  });
  return templatesOverlay;
}

function openTemplateGallery() {
  pendingTemplate = null;
  pendingImportedTemplate = null;
  templatesConfirmEl.hidden = true;
  renderTemplateFilter();
  renderTemplateGrid();
  templatesOverlay.hidden = false;
}

function closeTemplateGallery() {
  templatesOverlay.hidden = true;
  pendingTemplate = null;
  pendingImportedTemplate = null;
  templatesConfirmEl.hidden = true;
}

function hideTemplateConfirm() {
  pendingTemplate = null;
  pendingImportedTemplate = null;
  templatesConfirmEl.hidden = true;
}

function renderTemplateFilter() {
  const sectors = templateSectors();
  if (!sectors.includes(activeTemplateSector)) activeTemplateSector = sectors[0];
  templatesFilterEl.innerHTML = '';
  for (const sector of sectors) {
    const chip = h('button', 'rb-template-filter-chip', sector);
    chip.type = 'button';
    const isActive = sector === activeTemplateSector;
    chip.classList.toggle('is-active', isActive);
    chip.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    chip.addEventListener('click', () => {
      activeTemplateSector = sector;
      renderTemplateFilter();
      renderTemplateGrid();
    });
    templatesFilterEl.appendChild(chip);
  }
}

function renderTemplateGrid() {
  templatesGridEl.innerHTML = '';
  const templates = filteredTemplates(activeTemplateSector);
  if (!templates.length) {
    templatesGridEl.appendChild(h('p', 'rb-panel-hint', 'لا توجد قوالب في هذا القطاع بعد. جرّب قطاعاً آخر.'));
    return;
  }
  for (const template of templates) {
    templatesGridEl.appendChild(buildTemplateCard(template));
  }
}

function buildTemplateCard(template) {
  const card = h('div', 'rb-template-card');

  const preview = h('div', 'rb-template-preview');
  preview.setAttribute('aria-hidden', 'true');
  preview.setAttribute('inert', '');
  const scale = h('div', 'rb-template-preview-scale');
  const built = template.build();
  const previewComponents = (built && Array.isArray(built.components) ? built.components : []).slice(0, 3);
  scale.innerHTML = previewComponents.map((instance) => {
    const component = getComponent(instance.type);
    return component ? component.render(instance.props, renderContext()) : '';
  }).join('');
  preview.appendChild(scale);
  card.appendChild(preview);

  const body = h('div', 'rb-template-card-body');
  body.appendChild(h('strong', '', template.name));
  if (template.sector) body.appendChild(h('span', 'rb-template-sector', template.sector));
  if (template.description) body.appendChild(h('small', '', template.description));
  if (template.mood && template.mood.label) body.appendChild(h('small', '', `الألوان: ${template.mood.label}`));
  const useBtn = h('button', 'rb-btn rb-btn-primary', 'استخدام القالب');
  useBtn.type = 'button';
  useBtn.addEventListener('click', () => requestApplyTemplate(template));
  body.appendChild(useBtn);
  card.appendChild(body);

  return card;
}

function requestApplyTemplate(template) {
  if (!page.components.length) {
    applyTemplate(template);
    return;
  }
  pendingTemplate = template;
  templatesConfirmTextEl.textContent = `سيستبدل قالب «${template.name}» محتوى الصفحة الحالية. يمكنك التراجع بعد الاستخدام من زر التراجع.`;
  templatesConfirmEl.hidden = false;
  templatesConfirmEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function applyTemplate(template) {
  beforeChange();
  page = template.build();
  selectedUid = null;
  closeTemplateGallery();
  renderAll();
  toast(`تم تحميل قالب «${template.name}»`);
}

// تصدير الصفحة الحالية كملف قالب JSON يمكن استيراده في أي مشروع
function exportCurrentTemplate() {
  const data = serializeTemplate(page);
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = h('a', '');
  link.href = url;
  link.download = `${cleanSlug(page.slug)}-template.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  toast('تم تصدير قالب الصفحة الحالية');
}

async function importTemplateFile(file) {
  let text = '';
  try {
    text = await file.text();
  } catch {
    toast('تعذّرت قراءة ملف القالب', 'error');
    return;
  }
  const parsed = parseTemplate(text);
  if (!parsed.ok) {
    toast(parsed.error, 'error');
    return;
  }
  pendingImportedTemplate = parsed;
  pendingTemplate = null;
  templatesConfirmTextEl.textContent = `سيستبدل القالب المستورد «${parsed.name}» محتوى الصفحة الحالية. يمكنك التراجع بعد التطبيق من زر التراجع.`;
  templatesConfirmEl.hidden = false;
}

function applyImportedTemplate() {
  beforeChange();
  page = pendingImportedTemplate.page;
  const name = pendingImportedTemplate.name;
  pendingImportedTemplate = null;
  selectedUid = null;
  activeLocale = 'ar';
  closeTemplateGallery();
  renderAll();
  toast(`تم استيراد قالب «${name}». يمكنك التراجع من زر التراجع`);
}

// منشئ حقول النموذج المخصص: إضافة وحذف وترتيب وتعديل كل حقل.
function buildFormFieldsControl(instance, field) {
  const wrap = h('div', 'rb-field rb-form-fields');
  wrap.appendChild(h('span', 'rb-field-label', field.label));
  wrap.appendChild(h('p', 'rb-panel-hint', 'رتب الحقول كما تريدها أن تظهر للزائر. الحقل المطلوب لا يُرسل النموذج بدونه.'));

  const fields = normalizeFormFields(instance.props[field.key]);
  const commit = (nextFields) => {
    beforeChange();
    instance.props[field.key] = nextFields;
    refreshItemContent(instance.uid);
    renderSettings();
  };

  fields.forEach((formField, index) => {
    const card = h('div', 'rb-form-field-card');
    const header = h('div', 'rb-list-item-header');
    header.appendChild(h('strong', '', `حقل ${index + 1}: ${getLocalizedText(formField.label, activeLocale)}`));
    const actions = h('span', 'rb-form-field-actions');
    const upBtn = h('button', 'rb-btn rb-btn-ghost rb-btn-small', 'لأعلى');
    upBtn.type = 'button';
    upBtn.disabled = index === 0;
    upBtn.addEventListener('click', () => commit(moveFormField(fields, index, -1)));
    const downBtn = h('button', 'rb-btn rb-btn-ghost rb-btn-small', 'لأسفل');
    downBtn.type = 'button';
    downBtn.disabled = index === fields.length - 1;
    downBtn.addEventListener('click', () => commit(moveFormField(fields, index, 1)));
    const removeBtn = h('button', 'rb-btn rb-btn-danger-ghost rb-btn-small', 'حذف');
    removeBtn.type = 'button';
    removeBtn.addEventListener('click', () => commit(removeFormField(fields, index)));
    actions.append(upBtn, downBtn, removeBtn);
    header.appendChild(actions);
    card.appendChild(header);

    const labelWrap = h('label', 'rb-field rb-field-sub');
    labelWrap.appendChild(h('span', 'rb-field-label', 'عنوان الحقل' + (isBilingual(page) ? (activeLocale === 'en' ? ' (English)' : ' (عربي)') : '')));
    const labelInput = h('input', 'rb-input');
    labelInput.type = 'text';
    labelInput.value = getLocalizedText(formField.label, activeLocale);
    labelInput.addEventListener('input', () => {
      beforeChange(`${instance.uid}:form-field:${index}:label`);
      instance.props[field.key] = updateFormField(normalizeFormFields(instance.props[field.key]), index, {
        label: setLocalizedText(formField.label, activeLocale, labelInput.value),
      });
      refreshItemContent(instance.uid);
    });
    labelWrap.appendChild(labelInput);
    card.appendChild(labelWrap);

    const typeWrap = h('label', 'rb-field rb-field-sub');
    typeWrap.appendChild(h('span', 'rb-field-label', 'نوع الحقل'));
    const typeSelect = h('select', 'rb-input rb-select');
    for (const type of FORM_FIELD_TYPES) {
      const opt = h('option', '', type.label);
      opt.value = type.value;
      typeSelect.appendChild(opt);
    }
    typeSelect.value = formField.type;
    typeSelect.addEventListener('change', () => commit(updateFormField(fields, index, { type: typeSelect.value })));
    typeWrap.appendChild(typeSelect);
    card.appendChild(typeWrap);

    const keyWrap = h('label', 'rb-field rb-field-sub');
    keyWrap.appendChild(h('span', 'rb-field-label', 'اسم الحقل الداخلي (إنجليزي)'));
    const keyInput = h('input', 'rb-input');
    keyInput.type = 'text';
    keyInput.dir = 'ltr';
    keyInput.value = formField.key;
    keyInput.addEventListener('change', () => commit(updateFormField(fields, index, { key: keyInput.value })));
    keyWrap.appendChild(keyInput);
    card.appendChild(keyWrap);

    if (formField.type === 'select') {
      const optionsWrap = h('label', 'rb-field rb-field-sub');
      optionsWrap.appendChild(h('span', 'rb-field-label', 'خيارات القائمة (خيار في كل سطر)'));
      const optionsInput = h('textarea', 'rb-input rb-textarea');
      optionsInput.rows = 3;
      optionsInput.value = optionsToText(formField.options);
      optionsInput.addEventListener('change', () => commit(updateFormField(fields, index, { options: parseOptions(optionsInput.value) })));
      optionsWrap.appendChild(optionsInput);
      card.appendChild(optionsWrap);
    } else if (formField.type !== 'checkbox') {
      const placeholderWrap = h('label', 'rb-field rb-field-sub');
      placeholderWrap.appendChild(h('span', 'rb-field-label', 'نص إرشادي داخل الحقل (اختياري)'));
      const placeholderInput = h('input', 'rb-input');
      placeholderInput.type = 'text';
      placeholderInput.value = getLocalizedText(formField.placeholder, activeLocale);
      placeholderInput.addEventListener('input', () => {
        beforeChange(`${instance.uid}:form-field:${index}:placeholder`);
        instance.props[field.key] = updateFormField(normalizeFormFields(instance.props[field.key]), index, {
          placeholder: setLocalizedText(formField.placeholder, activeLocale, placeholderInput.value),
        });
        refreshItemContent(instance.uid);
      });
      placeholderWrap.appendChild(placeholderInput);
      card.appendChild(placeholderWrap);
    }

    const requiredWrap = h('label', 'rb-field rb-check-field');
    const requiredInput = h('input', 'rb-check-input');
    requiredInput.type = 'checkbox';
    requiredInput.checked = formField.required;
    requiredInput.addEventListener('change', () => commit(updateFormField(fields, index, { required: requiredInput.checked })));
    requiredWrap.append(requiredInput, h('span', 'rb-field-label', 'حقل مطلوب'));
    card.appendChild(requiredWrap);

    wrap.appendChild(card);
  });

  const addBtn = h('button', 'rb-btn rb-btn-ghost rb-btn-block', 'إضافة حقل');
  addBtn.type = 'button';
  addBtn.addEventListener('click', () => commit(addFormField(fields, createFormField())));
  wrap.appendChild(addBtn);
  return wrap;
}

function buildListControl(instance, field) {
  const wrap = h('div', 'rb-field rb-list-field');
  wrap.appendChild(h('span', 'rb-field-label', field.label));
  const items = Array.isArray(instance.props[field.key]) ? instance.props[field.key] : [];

  items.forEach((item, itemIndex) => {
    const card = h('div', 'rb-list-item');
    const cardHeader = h('div', 'rb-list-item-header');
    cardHeader.appendChild(h('strong', '', `عنصر ${itemIndex + 1}`));
    const removeBtn = h('button', 'rb-btn rb-btn-danger-ghost rb-btn-small', 'حذف العنصر');
    removeBtn.type = 'button';
    removeBtn.addEventListener('click', () => {
      beforeChange();
      instance.props[field.key].splice(itemIndex, 1);
      refreshItemContent(instance.uid);
      renderSettings();
    });
    cardHeader.appendChild(removeBtn);
    card.appendChild(cardHeader);

    for (const subField of field.itemFields || []) {
      const subWrap = h('label', 'rb-field rb-field-sub');
      subWrap.appendChild(h('span', 'rb-field-label', subField.label));
      const subValue = isLocalizableField(subField) ? getLocalizedText(item[subField.key], activeLocale) : item[subField.key];
      subWrap.appendChild(buildSimpleControl(subValue, subField, (value) => {
        beforeChange(`${instance.uid}:${field.key}:${itemIndex}:${subField.key}`);
        instance.props[field.key][itemIndex][subField.key] = isLocalizableField(subField)
          ? setLocalizedText(instance.props[field.key][itemIndex][subField.key], activeLocale, value)
          : value;
        refreshItemContent(instance.uid);
      }));
      if (subField.type === 'text' || subField.type === 'textarea') {
        subWrap.appendChild(aiFieldButton(() => ({ instance, field, itemIndex, subField })));
      }
      card.appendChild(subWrap);
    }
    wrap.appendChild(card);
  });

  const addBtn = h('button', 'rb-btn rb-btn-ghost rb-btn-block', 'إضافة عنصر');
  addBtn.type = 'button';
  addBtn.addEventListener('click', () => {
    beforeChange();
    const blank = {};
    for (const subField of field.itemFields || []) {
      blank[subField.key] = subField.type === 'select' ? (subField.options?.[0]?.value ?? '') : '';
    }
    if (!Array.isArray(instance.props[field.key])) instance.props[field.key] = [];
    instance.props[field.key].push(blank);
    refreshItemContent(instance.uid);
    renderSettings();
  });
  wrap.appendChild(addBtn);
  return wrap;
}

// ---------- لوحة الوحدات ----------

function buildModulesPanel() {
  modulesOverlay = h('div', 'rb-modal-overlay');
  modulesOverlay.hidden = true;
  const dialog = h('div', 'rb-modal rb-modules-modal');
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-label', 'الوحدات');

  const header = h('div', 'rb-modal-header');
  header.appendChild(h('h2', 'rb-panel-title', 'الوحدات'));
  const closeBtn = h('button', 'rb-icon-btn');
  closeBtn.type = 'button';
  closeBtn.title = 'إغلاق';
  closeBtn.setAttribute('aria-label', 'إغلاق');
  closeBtn.innerHTML = UI_ICONS.close;
  closeBtn.addEventListener('click', closeModulesPanel);
  header.appendChild(closeBtn);
  dialog.appendChild(header);

  dialog.appendChild(h('p', 'rb-panel-hint', 'فعّل الأنظمة الكاملة التي يحتاجها موقعك، وستعمل المكونات المرتبطة بها تلقائياً عند النشر.'));
  if (!isServerModulesMode()) {
    dialog.appendChild(h('p', 'rb-modules-demo-note', 'في المعاينة المستقلة: التفعيل الفعلي وتشغيل الأنظمة يحتاج Laravel'));
  }

  modulesGridEl = h('div', 'rb-modules-grid');
  dialog.appendChild(modulesGridEl);

  modulesOverlay.appendChild(dialog);
  modulesOverlay.addEventListener('click', (event) => {
    if (event.target === modulesOverlay) closeModulesPanel();
  });
  return modulesOverlay;
}

function openModulesPanel() {
  renderModulesPanel();
  modulesOverlay.hidden = false;
}

function closeModulesPanel() {
  modulesOverlay.hidden = true;
}

function moduleLinkFor(key) {
  if (!isServerModulesMode()) return null;
  if (key === 'store' && config.storeUrl) return { href: config.storeUrl, label: 'فتح المتجر' };
  if (config.adminUrl) return { href: config.adminUrl, label: 'فتح لوحة التحكم' };
  return null;
}

function renderModulesPanel() {
  modulesGridEl.innerHTML = '';
  for (const definition of MODULE_DEFINITIONS) {
    modulesGridEl.appendChild(buildModuleCard(definition));
  }
}

function buildModuleCard(definition) {
  const enabled = moduleEnabled(modules, definition.key);
  const card = h('div', `rb-modules-card${enabled ? ' is-on' : ''}`);

  const cardHeader = h('div', 'rb-modules-card-header');
  const icon = h('span', 'rb-modules-icon');
  icon.innerHTML = iconSvg(definition.iconPaths, 22);
  const titles = h('div', 'rb-modules-titles');
  titles.appendChild(h('strong', '', definition.label));
  titles.appendChild(h('span', `rb-modules-status${enabled ? ' is-on' : ''}`, enabled ? 'مفعّلة' : 'متوقفة'));
  cardHeader.append(icon, titles);
  card.appendChild(cardHeader);

  card.appendChild(h('p', 'rb-modules-desc', definition.description));

  const footer = h('div', 'rb-modules-card-footer');
  const toggle = h('button', `rb-modules-toggle${enabled ? ' is-on' : ''}`);
  toggle.type = 'button';
  toggle.setAttribute('role', 'switch');
  toggle.setAttribute('aria-checked', enabled ? 'true' : 'false');
  toggle.setAttribute('aria-label', `${enabled ? 'إيقاف' : 'تفعيل'} وحدة ${definition.label}`);
  toggle.disabled = modulesSaving;
  toggle.appendChild(h('span', 'rb-modules-knob'));
  toggle.addEventListener('click', () => toggleModule(definition.key));
  footer.appendChild(toggle);
  footer.appendChild(h('span', 'rb-modules-toggle-label', enabled ? 'مفعّلة' : 'متوقفة'));

  const link = moduleLinkFor(definition.key);
  if (link) {
    const anchor = h('a', 'rb-modules-link', link.label);
    anchor.href = link.href;
    anchor.target = '_blank';
    anchor.rel = 'noopener';
    footer.appendChild(anchor);
  }
  card.appendChild(footer);
  return card;
}

async function toggleModule(key) {
  if (modulesSaving) return;
  const definition = MODULE_DEFINITIONS.find((item) => item.key === key);
  const next = { ...modules, [key]: !moduleEnabled(modules, key) };
  const doneMessage = `تم ${next[key] ? 'تفعيل' : 'إيقاف'} وحدة «${definition.label}»`;

  if (!isServerModulesMode()) {
    modules = normalizeModules(next);
    try { localStorage.setItem(MODULES_STORAGE_KEY, JSON.stringify(modules)); } catch { /* تبقى الحالة في الذاكرة */ }
    afterModulesChange();
    toast(doneMessage);
    return;
  }

  modulesSaving = true;
  renderModulesPanel();
  try {
    const response = await fetch(config.modulesUrl, {
      method: 'POST',
      headers: requestHeaders(),
      body: JSON.stringify(modulesPayload(next)),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || payload.ok === false) throw new Error(payload.message || 'modules failed');
    modules = normalizeModules(payload.modules ?? next);
    afterModulesChange();
    toast(doneMessage);
  } catch (error) {
    toast(error.message && error.message !== 'modules failed' ? error.message : 'تعذّر تحديث الوحدات، حاول مرة أخرى', 'error');
  } finally {
    modulesSaving = false;
    renderModulesPanel();
  }
}

// بعد أي تغيير في الوحدات: تحديث اللوحة والمعاينة والإعدادات حتى تعكس الربط الجديد
function afterModulesChange() {
  renderModulesPanel();
  renderCanvas();
  renderSettings();
}

// ---------- الحفظ ----------

function requestHeaders() {
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
  if (config.csrfToken) headers['X-CSRF-TOKEN'] = config.csrfToken;
  return headers;
}

function readDemoPages() {
  try {
    const raw = localStorage.getItem(PAGES_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    if (!parsed || typeof parsed !== 'object') return {};
    const pages = {};
    for (const [slug, saved] of Object.entries(parsed)) {
      const normalized = normalizePage(saved?.page || saved);
      if (normalized) pages[cleanSlug(slug)] = { page: normalized, updated_at: saved?.updated_at || null };
    }
    return pages;
  } catch {
    return {};
  }
}

function writeDemoPages(pages) {
  localStorage.setItem(PAGES_STORAGE_KEY, JSON.stringify(pages));
}

function saveDemoPage(pageToSave) {
  const normalized = normalizePage(pageToSave);
  if (!normalized) throw new Error('invalid page');
  const pages = readDemoPages();
  const updatedAt = new Date().toISOString();
  pages[normalized.slug] = { page: normalized, updated_at: updatedAt };
  writeDemoPages(pages);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
  return pageMeta(normalized, updatedAt);
}

async function savePageData(pageToSave) {
  const normalized = normalizePage(pageToSave);
  if (!normalized) throw new Error('invalid page');
  if (config.saveUrl) {
    const response = await fetch(config.saveUrl, {
      method: 'POST',
      headers: requestHeaders(),
      body: JSON.stringify({ slug: normalized.slug, title: normalized.title, page: normalized }),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.message || 'save failed');
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized)); } catch { /* الحفظ في المشروع هو الأساس */ }
    return payload.page_meta || pageMeta(normalized, payload.updated_at || new Date().toISOString());
  }
  return saveDemoPage(normalized);
}

async function persistCurrentPage({ silent = false } = {}) {
  page.slug = cleanSlug(page.slug);
  slugInput.value = page.slug;
  syncSettingsPageFields();
  try {
    const meta = await savePageData(page);
    upsertPagesList(meta);
    return true;
  } catch {
    if (!silent) toast('تعذّر حفظ الصفحة، حاول مرة أخرى', 'error');
    return false;
  }
}

async function savePage() {
  const ok = await persistCurrentPage();
  if (ok) toast(config.saveUrl ? 'تم الحفظ في المشروع' : 'تم الحفظ');
}

function upsertPagesList(meta) {
  if (!meta?.slug) return;
  pagesList = sortPagesByUpdated([meta, ...pagesList.filter((item) => item.slug !== meta.slug)]);
  if (pagesOverlay && !pagesOverlay.hidden) renderPagesPanel();
}

async function refreshPagesList() {
  if (config.pagesUrl) {
    try {
      const response = await fetch(config.pagesUrl, { headers: { Accept: 'application/json' } });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error('pages failed');
      pagesList = sortPagesByUpdated(Array.isArray(payload.pages) ? payload.pages : []);
      return pagesList;
    } catch {
      pagesList = [pageMeta(page, null)];
      return pagesList;
    }
  }
  const pages = readDemoPages();
  pagesList = sortPagesByUpdated(Object.values(pages).map((entry) => pageMeta(entry.page, entry.updated_at)));
  if (!pagesList.some((item) => item.slug === page.slug)) {
    pagesList = sortPagesByUpdated([pageMeta(page, null), ...pagesList]);
  }
  return pagesList;
}

async function loadPageData(slug) {
  const clean = cleanSlug(slug);
  if (config.loadUrl) {
    const url = `${config.loadUrl}?slug=${encodeURIComponent(clean)}`;
    const response = await fetch(url, { headers: { Accept: 'application/json' } });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.message || 'load failed');
    return normalizePage(payload.page);
  }
  const entry = readDemoPages()[clean];
  return entry ? normalizePage(entry.page) : null;
}

function resetHistory() {
  history.past.length = 0;
  history.future.length = 0;
  lastHistoryKey = '';
  selectedUid = null;
}

async function openPage(slug) {
  const clean = cleanSlug(slug);
  if (clean === page.slug) {
    closePagesPanel();
    return;
  }
  await persistCurrentPage({ silent: true });
  try {
    const loaded = await loadPageData(clean);
    if (!loaded) throw new Error('missing page');
    page = loaded;
    resetHistory();
    renderAll();
    closePagesPanel();
    toast(`تم فتح صفحة «${page.title}»`);
  } catch {
    toast('تعذّر فتح الصفحة، حاول مرة أخرى', 'error');
  }
}

async function createNewPage() {
  await persistCurrentPage({ silent: true });
  await refreshPagesList();
  page = createBlankPage(pagesList.map((item) => item.slug));
  resetHistory();
  renderAll();
  await persistCurrentPage({ silent: true });
  renderPagesPanel();
  toast('تم إنشاء صفحة جديدة');
}

async function duplicateListedPage(slug) {
  await persistCurrentPage({ silent: true });
  await refreshPagesList();
  try {
    const source = cleanSlug(slug) === page.slug ? page : await loadPageData(slug);
    if (!source) throw new Error('missing page');
    const copy = duplicatePageData(source, pagesList.map((item) => item.slug));
    const meta = await savePageData(copy);
    upsertPagesList(meta);
    renderPagesPanel();
    toast(`تم تكرار الصفحة باسم «${copy.title}»`);
  } catch {
    toast('تعذّر تكرار الصفحة، حاول مرة أخرى', 'error');
  }
}

async function deleteListedPage(slug) {
  const clean = cleanSlug(slug);
  const target = pagesList.find((item) => item.slug === clean);
  const confirmed = window.confirm(`حذف صفحة «${target?.title || clean}»؟ لن تتمكن من التراجع بعد الحذف.`);
  if (!confirmed) return;
  try {
    if (config.pagesUrl) {
      const response = await fetch(`${config.pagesUrl}/${encodeURIComponent(clean)}`, {
        method: 'DELETE',
        headers: requestHeaders(),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.message || 'delete failed');
    } else {
      const pages = readDemoPages();
      delete pages[clean];
      writeDemoPages(pages);
    }
    pagesList = pagesList.filter((item) => item.slug !== clean);
    if (clean === page.slug) {
      const next = pagesList[0];
      if (next) {
        const loaded = await loadPageData(next.slug);
        page = loaded || createBlankPage([]);
      } else {
        page = { title: 'صفحة جديدة', slug: 'home', components: [] };
      }
      resetHistory();
      renderAll();
    }
    renderPagesPanel();
    toast('تم حذف الصفحة');
  } catch {
    toast('تعذّر حذف الصفحة، حاول مرة أخرى', 'error');
  }
}

function buildPagesPanel() {
  pagesOverlay = h('div', 'rb-modal-overlay');
  pagesOverlay.hidden = true;
  const dialog = h('div', 'rb-modal rb-pages-modal');
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-label', 'صفحاتي');

  const header = h('div', 'rb-modal-header');
  header.appendChild(h('h2', 'rb-panel-title', 'صفحاتي'));
  const closeBtn = h('button', 'rb-icon-btn');
  closeBtn.type = 'button';
  closeBtn.title = 'إغلاق';
  closeBtn.setAttribute('aria-label', 'إغلاق');
  closeBtn.innerHTML = UI_ICONS.close;
  closeBtn.addEventListener('click', closePagesPanel);
  header.appendChild(closeBtn);
  dialog.appendChild(header);

  dialog.appendChild(h('p', 'rb-panel-hint', 'افتح أي صفحة محفوظة، أو كرّرها، أو احذفها. الصفحة الحالية تُحفظ تلقائياً قبل الانتقال.'));
  const newBtn = h('button', 'rb-btn rb-btn-primary', 'صفحة جديدة');
  newBtn.type = 'button';
  newBtn.addEventListener('click', createNewPage);
  dialog.appendChild(newBtn);

  pagesListEl = h('div', 'rb-pages-list');
  dialog.appendChild(pagesListEl);

  pagesOverlay.appendChild(dialog);
  pagesOverlay.addEventListener('click', (event) => {
    if (event.target === pagesOverlay) closePagesPanel();
  });
  return pagesOverlay;
}

async function openPagesPanel() {
  pagesOverlay.hidden = false;
  pagesListEl.innerHTML = '';
  pagesListEl.appendChild(h('p', 'rb-panel-hint', 'جارٍ تحميل صفحاتك...'));
  await refreshPagesList();
  renderPagesPanel();
}

function closePagesPanel() {
  pagesOverlay.hidden = true;
}

function formatUpdatedAt(value) {
  if (!value) return 'لم تُحفظ بعد';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'محفوظة';
  return `آخر حفظ: ${date.toLocaleString('ar-EG-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' })}`;
}

function renderPagesPanel() {
  if (!pagesListEl) return;
  pagesListEl.innerHTML = '';
  if (!pagesList.length) {
    pagesListEl.appendChild(h('p', 'rb-panel-hint', 'لا توجد صفحات محفوظة بعد.'));
    return;
  }
  for (const item of pagesList) {
    const row = h('div', 'rb-page-row');
    const info = h('div', 'rb-page-info');
    const titleLine = h('div', 'rb-page-title-line');
    titleLine.appendChild(h('strong', '', item.title || 'صفحة جديدة'));
    if (item.slug === page.slug) titleLine.appendChild(h('span', 'rb-current-badge', 'الحالية'));
    const meta = h('small', '');
    const slugText = h('span', '', `/${item.slug}`);
    slugText.dir = 'ltr';
    meta.append('الرابط: ', slugText, ` · ${item.components_count ?? 0} مكون · ${formatUpdatedAt(item.updated_at)}`);
    info.append(titleLine, meta);
    const actions = h('div', 'rb-page-actions');
    const openBtn = h('button', 'rb-btn rb-btn-ghost rb-btn-small', 'فتح');
    openBtn.type = 'button';
    openBtn.disabled = item.slug === page.slug;
    openBtn.addEventListener('click', () => openPage(item.slug));
    const duplicateBtn = h('button', 'rb-btn rb-btn-ghost rb-btn-small', 'تكرار');
    duplicateBtn.type = 'button';
    duplicateBtn.addEventListener('click', () => duplicateListedPage(item.slug));
    const deleteBtn = h('button', 'rb-btn rb-btn-danger-ghost rb-btn-small', 'حذف');
    deleteBtn.type = 'button';
    deleteBtn.addEventListener('click', () => deleteListedPage(item.slug));
    actions.append(openBtn, duplicateBtn, deleteBtn);
    row.append(info, actions);
    pagesListEl.appendChild(row);
  }
}

// ---------- سجل النسخ ----------

function buildVersionsPanel() {
  versionsOverlay = h('div', 'rb-modal-overlay');
  versionsOverlay.hidden = true;
  const dialog = h('div', 'rb-modal rb-pages-modal');
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-label', 'سجل النسخ');

  const header = h('div', 'rb-modal-header');
  header.appendChild(h('h2', 'rb-panel-title', 'سجل النسخ'));
  const closeBtn = h('button', 'rb-icon-btn');
  closeBtn.type = 'button';
  closeBtn.title = 'إغلاق';
  closeBtn.setAttribute('aria-label', 'إغلاق');
  closeBtn.innerHTML = UI_ICONS.close;
  closeBtn.addEventListener('click', closeVersionsPanel);
  header.appendChild(closeBtn);
  dialog.appendChild(header);

  dialog.appendChild(h('p', 'rb-panel-hint', 'كل مرة تنشر فيها الصفحة تُحفظ نسخة هنا. عاين أي نسخة سابقة، أو افتحها في المحرر، أو استعدها فتُنشر من جديد كنسخة جديدة دون أن تضيع النسخ الحالية.'));

  versionsListEl = h('div', 'rb-pages-list');
  dialog.appendChild(versionsListEl);

  versionsPreviewEl = h('div', 'rb-versions-preview');
  versionsPreviewEl.hidden = true;
  dialog.appendChild(versionsPreviewEl);

  versionsOverlay.appendChild(dialog);
  versionsOverlay.addEventListener('click', (event) => {
    if (event.target === versionsOverlay) closeVersionsPanel();
  });
  return versionsOverlay;
}

async function openVersionsPanel() {
  page.slug = cleanSlug(page.slug);
  versionsOverlay.hidden = false;
  versionsPreviewEl.hidden = true;
  versionsState.preview = null;
  versionsListEl.innerHTML = '';
  versionsListEl.appendChild(h('p', 'rb-panel-hint', 'جارٍ تحميل نسخ الصفحة...'));
  await refreshVersionsList();
  renderVersionsPanel();
}

function closeVersionsPanel() {
  versionsOverlay.hidden = true;
}

async function refreshVersionsList() {
  try {
    const response = await fetch(versionsEndpoint(config.pagesUrl, page.slug), { headers: { Accept: 'application/json' } });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.message || 'versions failed');
    versionsState.list = Array.isArray(payload.versions) ? payload.versions : [];
  } catch {
    versionsState.list = [];
  }
  return versionsState.list;
}

function formatVersionDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('ar-EG-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' });
}

function renderVersionsPanel() {
  if (!versionsListEl) return;
  versionsListEl.innerHTML = '';
  if (!versionsState.list.length) {
    versionsListEl.appendChild(h('p', 'rb-panel-hint', 'لا توجد نسخ منشورة لهذه الصفحة بعد. انشر الصفحة أول مرة وستظهر نسختها هنا.'));
    return;
  }
  for (const item of versionsState.list) {
    const row = h('div', 'rb-page-row');
    const info = h('div', 'rb-page-info');
    const titleLine = h('div', 'rb-page-title-line');
    titleLine.appendChild(h('strong', '', `نسخة ${item.version_no}`));
    if (item.is_current) titleLine.appendChild(h('span', 'rb-current-badge', 'المنشورة حالياً'));
    const meta = h('small', '');
    meta.textContent = `${item.title || 'صفحة جديدة'} · ${item.components_count ?? 0} مكون · ${formatVersionDate(item.created_at)}`;
    info.append(titleLine, meta);
    const actions = h('div', 'rb-page-actions');
    const previewBtn = h('button', 'rb-btn rb-btn-ghost rb-btn-small', 'معاينة');
    previewBtn.type = 'button';
    previewBtn.addEventListener('click', () => previewVersion(item.version_no));
    const restoreBtn = h('button', 'rb-btn rb-btn-ghost rb-btn-small', 'استعادة');
    restoreBtn.type = 'button';
    restoreBtn.disabled = Boolean(item.is_current);
    restoreBtn.addEventListener('click', () => restoreVersion(item.version_no));
    actions.append(previewBtn, restoreBtn);
    row.append(info, actions);
    versionsListEl.appendChild(row);
  }
}

async function previewVersion(versionNo) {
  versionsPreviewEl.hidden = false;
  versionsPreviewEl.innerHTML = '';
  versionsPreviewEl.appendChild(h('p', 'rb-panel-hint', 'جارٍ تحميل النسخة...'));
  try {
    const [showResponse, diffResponse] = await Promise.all([
      fetch(versionsEndpoint(config.pagesUrl, page.slug, versionNo), { headers: { Accept: 'application/json' } }),
      fetch(versionsEndpoint(config.pagesUrl, page.slug, versionNo, 'diff'), { headers: { Accept: 'application/json' } }),
    ]);
    const showPayload = await showResponse.json().catch(() => ({}));
    const diffPayload = await diffResponse.json().catch(() => ({}));
    if (!showResponse.ok) throw new Error(showPayload.message || 'preview failed');
    versionsState.preview = { versionNo, page: showPayload.page, blade: showPayload.blade || '' };
    renderVersionPreview(showPayload.version, diffPayload.diff);
  } catch {
    versionsPreviewEl.innerHTML = '';
    versionsPreviewEl.appendChild(h('p', 'rb-panel-hint', 'تعذّر تحميل النسخة، حاول مرة أخرى.'));
  }
}

function renderVersionPreview(version, diff) {
  versionsPreviewEl.innerHTML = '';
  const titleLine = h('div', 'rb-page-title-line');
  titleLine.appendChild(h('strong', '', `معاينة نسخة ${version?.version_no ?? ''}`));
  if (version?.is_current) titleLine.appendChild(h('span', 'rb-current-badge', 'المنشورة حالياً'));
  versionsPreviewEl.appendChild(titleLine);
  versionsPreviewEl.appendChild(h('p', 'rb-versions-diff', versionDiffSummary(diff)));

  const code = h('pre', 'rb-code rb-versions-code');
  code.dir = 'ltr';
  code.textContent = versionsState.preview?.blade || '';
  versionsPreviewEl.appendChild(code);

  const actions = h('div', 'rb-modal-actions');
  const openBtn = h('button', 'rb-btn rb-btn-ghost', 'فتح في المحرر');
  openBtn.type = 'button';
  openBtn.addEventListener('click', openPreviewInEditor);
  const restoreBtn = h('button', 'rb-btn rb-btn-primary', 'استعادة ونشر هذه النسخة');
  restoreBtn.type = 'button';
  restoreBtn.disabled = Boolean(version?.is_current);
  restoreBtn.addEventListener('click', () => restoreVersion(version?.version_no));
  actions.append(openBtn, restoreBtn);
  versionsPreviewEl.appendChild(actions);
}

function openPreviewInEditor() {
  const loaded = normalizePage(versionsState.preview?.page);
  if (!loaded) {
    toast('تعذّر فتح النسخة في المحرر', 'error');
    return;
  }
  page = loaded;
  resetHistory();
  renderAll();
  closeVersionsPanel();
  toast('فُتحت النسخة في المحرر. عدّل عليها أو انشرها لتفعيلها.');
}

async function restoreVersion(versionNo) {
  if (!versionNo) return;
  const confirmed = window.confirm(`استعادة نسخة ${versionNo} ونشرها من جديد؟ ستُحفظ كنسخة جديدة ولن تضيع النسخ الحالية.`);
  if (!confirmed) return;
  try {
    const response = await fetch(versionsEndpoint(config.pagesUrl, page.slug, versionNo, 'restore'), {
      method: 'POST',
      headers: requestHeaders(),
      body: JSON.stringify({}),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.message || 'restore failed');
    const loaded = normalizePage(payload.page);
    if (loaded) {
      page = loaded;
      resetHistory();
      renderAll();
    }
    await refreshVersionsList();
    renderVersionsPanel();
    versionsPreviewEl.hidden = true;
    toast(`تمت الاستعادة ونُشرت كنسخة ${payload.version?.version_no ?? ''}`);
  } catch (error) {
    toast(error.message && error.message !== 'restore failed' ? error.message : 'تعذّرت الاستعادة، حاول مرة أخرى', 'error');
  }
}

function loadSavedPage() {
  try {
    const pages = readDemoPages();
    const legacyRaw = localStorage.getItem(STORAGE_KEY);
    const legacy = legacyRaw ? normalizePage(JSON.parse(legacyRaw)) : null;
    if (legacy && pages[legacy.slug]) {
      page = pages[legacy.slug].page;
      return true;
    }
    if (legacy) {
      page = legacy;
      saveDemoPage(legacy);
      return true;
    }
    const first = Object.values(pages)[0]?.page;
    if (first) {
      page = first;
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

// ---------- نافذة النشر ----------

function buildPublishModal() {
  modalOverlay = h('div', 'rb-modal-overlay');
  modalOverlay.hidden = true;
  const dialog = h('div', 'rb-modal');
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-label', 'نشر الصفحة');

  const header = h('div', 'rb-modal-header');
  header.appendChild(h('h2', 'rb-panel-title', 'نشر الصفحة'));
  const closeBtn = h('button', 'rb-icon-btn');
  closeBtn.type = 'button';
  closeBtn.title = 'إغلاق';
  closeBtn.setAttribute('aria-label', 'إغلاق');
  closeBtn.innerHTML = UI_ICONS.close;
  closeBtn.addEventListener('click', closePublishModal);
  header.appendChild(closeBtn);
  dialog.appendChild(header);

  dialog.appendChild(h('p', 'rb-panel-hint', 'هذا هو كود Blade الناتج عن صفحتك، ويمكنك نسخه أو تنزيله كملف جاهز. عند النشر في المشروع يولّد الخادم الكود نفسه من بيانات الصفحة ويحفظ نسخة في سجل النسخ.'));
  modalFilename = h('p', 'rb-modal-filename');
  dialog.appendChild(modalFilename);

  modalCode = h('pre', 'rb-code');
  modalCode.dir = 'ltr';
  dialog.appendChild(modalCode);

  const actions = h('div', 'rb-modal-actions');
  const copyBtn = h('button', 'rb-btn rb-btn-ghost', 'نسخ الكود');
  copyBtn.type = 'button';
  copyBtn.addEventListener('click', copyBladeCode);
  const downloadBtn = h('button', 'rb-btn rb-btn-ghost', 'تنزيل الملف');
  downloadBtn.type = 'button';
  downloadBtn.addEventListener('click', downloadBladeFile);
  actions.append(copyBtn, downloadBtn);

  if (config.publishUrl) {
    publishBtn = h('button', 'rb-btn rb-btn-primary', 'نشر في المشروع');
    publishBtn.type = 'button';
    publishBtn.addEventListener('click', publishToProject);
    actions.appendChild(publishBtn);
  }
  const closeBtn2 = h('button', 'rb-btn rb-btn-ghost', 'إغلاق');
  closeBtn2.type = 'button';
  closeBtn2.addEventListener('click', closePublishModal);
  actions.appendChild(closeBtn2);
  dialog.appendChild(actions);

  dialog.appendChild(buildPublishExtras());

  modalOverlay.appendChild(dialog);
  modalOverlay.addEventListener('click', (event) => {
    if (event.target === modalOverlay) closePublishModal();
  });
  return modalOverlay;
}

function currentBlade() {
  page.slug = cleanSlug(page.slug);
  return generateBlade(page, { layout: config.layout || 'layouts.app', modules, models: editorModels(), locale: activeLocale });
}

function openPublishModal() {
  const blade = currentBlade();
  slugInput.value = page.slug;
  syncSettingsPageFields();
  modalFilename.textContent = isBilingual(page)
    ? `اسم الملف: ${page.slug}.blade.php + النسخة الإنجليزية en/${page.slug}.blade.php (المعروض الآن: ${activeLocale === 'en' ? 'English' : 'العربية'})`
    : `اسم الملف: ${page.slug}.blade.php`;
  modalCode.textContent = blade;
  modalOverlay.hidden = false;
  if (stagingResultEl) stagingResultEl.hidden = true;
  refreshScheduleList();
}

function closePublishModal() {
  modalOverlay.hidden = true;
}

async function copyBladeCode() {
  const blade = modalCode.textContent;
  try {
    await navigator.clipboard.writeText(blade);
    toast('تم نسخ الكود');
  } catch {
    const textarea = h('textarea', 'rb-copy-helper');
    textarea.value = blade;
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
      toast('تم نسخ الكود');
    } catch {
      toast('تعذّر النسخ التلقائي، انسخ الكود يدوياً', 'error');
    }
    textarea.remove();
  }
}

function downloadBladeFile() {
  const blob = new Blob([modalCode.textContent], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = h('a', '');
  link.href = url;
  link.download = `${page.slug}.blade.php`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  toast('تم تنزيل الملف');
}

async function publishToProject() {
  publishBtn.disabled = true;
  publishBtn.textContent = 'جارٍ النشر...';
  try {
    // النشر يرسل بيانات الصفحة فقط؛ الخادم يولّد كود Blade ويحفظ النسخة.
    const response = await fetch(config.publishUrl, {
      method: 'POST',
      headers: requestHeaders(),
      body: JSON.stringify({
        slug: page.slug,
        title: page.title,
        page: pagePayload(),
      }),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.message || 'publish failed');
    const versionNo = payload.version?.version_no;
    toast(versionNo ? `تم نشر الصفحة في المشروع بنجاح (نسخة ${versionNo})` : 'تم نشر الصفحة في المشروع بنجاح');
    closePublishModal();
  } catch (error) {
    toast(error.message && error.message !== 'publish failed' ? error.message : 'حدث خطأ أثناء النشر، حاول مرة أخرى', 'error');
  } finally {
    publishBtn.disabled = false;
    publishBtn.textContent = 'نشر في المشروع';
  }
}

// بيانات الصفحة كما تُرسل للخادم عند النشر والجدولة والمعاينة المؤقتة
function pagePayload() {
  return {
    title: page.title,
    title_en: page.title_en || '',
    slug: page.slug,
    locales: pageLocales(page),
    seo: normalizeSeo(page.seo),
    components: page.components,
  };
}

async function copyTextToClipboard(text, successMessage) {
  try {
    await navigator.clipboard.writeText(text);
    toast(successMessage);
  } catch {
    const textarea = h('textarea', 'rb-copy-helper');
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
      toast(successMessage);
    } catch {
      toast('تعذّر النسخ التلقائي، انسخ النص يدوياً', 'error');
    }
    textarea.remove();
  }
}

// ---------- مساعد الكتابة ----------

function aiFieldButton(targetFactory) {
  const button = h('button', 'rb-btn rb-btn-ghost rb-btn-small rb-ai-field-btn', 'مساعد الكتابة');
  button.type = 'button';
  button.addEventListener('click', (event) => {
    event.preventDefault();
    openAiPanel(targetFactory());
  });
  return button;
}

function getAiTargetText(target) {
  if (!target) return '';
  const { instance, field, itemIndex, subField } = target;
  if (subField) {
    const item = Array.isArray(instance.props[field.key]) ? instance.props[field.key][itemIndex] : null;
    if (!item) return '';
    return isLocalizableField(subField) ? getLocalizedText(item[subField.key], activeLocale) : String(item[subField.key] ?? '');
  }
  return isLocalizableField(field) ? getLocalizedText(instance.props[field.key], activeLocale) : String(instance.props[field.key] ?? '');
}

function setAiTargetText(target, nextText) {
  const { instance, field, itemIndex, subField } = target;
  if (subField) {
    const items = instance.props[field.key];
    if (!Array.isArray(items) || !items[itemIndex]) return;
    beforeChange();
    items[itemIndex][subField.key] = isLocalizableField(subField)
      ? setLocalizedText(items[itemIndex][subField.key], activeLocale, nextText)
      : nextText;
    refreshItemContent(instance.uid);
    renderSettings();
    return;
  }
  setProp(instance, field.key, isLocalizableField(field)
    ? setLocalizedText(instance.props[field.key], activeLocale, nextText)
    : nextText);
  renderSettings();
}

function buildAiSelect(options) {
  const select = h('select', 'rb-input rb-select');
  for (const option of options) {
    const opt = h('option', '', option.label);
    opt.value = option.value;
    select.appendChild(opt);
  }
  return select;
}

function buildAiPanel() {
  aiOverlay = h('div', 'rb-modal-overlay');
  aiOverlay.hidden = true;
  const dialog = h('div', 'rb-modal rb-ai-modal');
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-label', 'مساعد الكتابة');

  const header = h('div', 'rb-modal-header');
  header.appendChild(h('h2', 'rb-panel-title', 'مساعد الكتابة'));
  const closeBtn = h('button', 'rb-icon-btn');
  closeBtn.type = 'button';
  closeBtn.title = 'إغلاق';
  closeBtn.setAttribute('aria-label', 'إغلاق');
  closeBtn.innerHTML = UI_ICONS.close;
  closeBtn.addEventListener('click', closeAiPanel);
  header.appendChild(closeBtn);
  dialog.appendChild(header);

  aiTargetEl = h('p', 'rb-panel-hint rb-ai-target');
  dialog.appendChild(aiTargetEl);

  const optionsRow = h('div', 'rb-ai-options');
  const actionWrap = h('label', 'rb-field');
  actionWrap.appendChild(h('span', 'rb-field-label', 'الإجراء'));
  aiActionEl = buildAiSelect(AI_ACTIONS);
  actionWrap.appendChild(aiActionEl);
  const kindWrap = h('label', 'rb-field');
  kindWrap.appendChild(h('span', 'rb-field-label', 'نوع النص'));
  aiKindEl = buildAiSelect(AI_KINDS);
  kindWrap.appendChild(aiKindEl);
  const toneWrap = h('label', 'rb-field');
  toneWrap.appendChild(h('span', 'rb-field-label', 'الأسلوب'));
  aiToneEl = buildAiSelect(AI_TONES);
  toneWrap.appendChild(aiToneEl);
  optionsRow.append(actionWrap, kindWrap, toneWrap);
  dialog.appendChild(optionsRow);

  const promptWrap = h('label', 'rb-field');
  promptWrap.appendChild(h('span', 'rb-field-label', 'صف ما تريد كتابته'));
  aiPromptEl = h('textarea', 'rb-input rb-textarea');
  aiPromptEl.rows = 2;
  aiPromptEl.placeholder = 'مثال: عروض الصيف على الهواتف الذكية';
  promptWrap.appendChild(aiPromptEl);
  dialog.appendChild(promptWrap);

  const currentWrap = h('label', 'rb-field');
  currentWrap.appendChild(h('span', 'rb-field-label', 'النص الحالي (للتحسين والاختصار والتوسيع)'));
  aiCurrentEl = h('textarea', 'rb-input rb-textarea');
  aiCurrentEl.rows = 3;
  currentWrap.appendChild(aiCurrentEl);
  dialog.appendChild(currentWrap);

  aiGenerateBtn = h('button', 'rb-btn rb-btn-primary rb-btn-block', 'توليد النص');
  aiGenerateBtn.type = 'button';
  aiGenerateBtn.addEventListener('click', runAiGenerate);
  dialog.appendChild(aiGenerateBtn);

  aiResultBoxEl = h('div', 'rb-ai-result');
  aiResultBoxEl.hidden = true;
  const resultWrap = h('label', 'rb-field');
  resultWrap.appendChild(h('span', 'rb-field-label', 'النتيجة المقترحة (يمكنك تعديلها قبل التطبيق)'));
  aiResultEl = h('textarea', 'rb-input rb-textarea');
  aiResultEl.rows = 4;
  resultWrap.appendChild(aiResultEl);
  aiResultBoxEl.appendChild(resultWrap);
  const resultActions = h('div', 'rb-modal-actions');
  aiApplyBtn = h('button', 'rb-btn rb-btn-primary', 'استبدال النص');
  aiApplyBtn.type = 'button';
  aiApplyBtn.addEventListener('click', () => applyAiToTarget('replace'));
  aiAppendBtn = h('button', 'rb-btn rb-btn-ghost', 'إضافة للنص');
  aiAppendBtn.type = 'button';
  aiAppendBtn.addEventListener('click', () => applyAiToTarget('append'));
  const copyBtn = h('button', 'rb-btn rb-btn-ghost', 'نسخ النتيجة');
  copyBtn.type = 'button';
  copyBtn.addEventListener('click', () => copyTextToClipboard(aiResultEl.value, 'تم نسخ النص'));
  resultActions.append(aiApplyBtn, aiAppendBtn, copyBtn);
  aiResultBoxEl.appendChild(resultActions);
  dialog.appendChild(aiResultBoxEl);

  aiOverlay.appendChild(dialog);
  aiOverlay.addEventListener('click', (event) => {
    if (event.target === aiOverlay) closeAiPanel();
  });
  return aiOverlay;
}

function openAiPanel(target) {
  aiState = { target, result: '' };
  if (target) {
    const field = target.subField || target.field;
    aiTargetEl.textContent = `سيُطبق على حقل «${field.label}» في مكون «${getComponent(target.instance.type)?.name || ''}»`;
    aiKindEl.value = kindForFieldKey(field.key, target.instance.type);
    aiCurrentEl.value = getAiTargetText(target);
    aiActionEl.value = aiCurrentEl.value.trim() ? 'improve' : 'generate';
  } else {
    aiTargetEl.textContent = 'لوحة مستقلة: ولّد نصاً ثم انسخه، أو افتح المساعد من زر «مساعد الكتابة» داخل أي حقل نصي لتطبيقه مباشرة';
    aiKindEl.value = 'paragraph';
    aiCurrentEl.value = '';
    aiActionEl.value = 'generate';
  }
  aiPromptEl.value = '';
  aiResultEl.value = '';
  aiResultBoxEl.hidden = true;
  aiApplyBtn.hidden = !target;
  aiAppendBtn.hidden = !target;
  aiOverlay.hidden = false;
  aiPromptEl.focus();
}

function closeAiPanel() {
  aiOverlay.hidden = true;
}

async function runAiGenerate() {
  const input = {
    action: aiActionEl.value,
    kind: aiKindEl.value,
    tone: aiToneEl.value,
    prompt: aiPromptEl.value,
    currentText: aiCurrentEl.value,
  };
  const validation = validateAiInput(input);
  if (!validation.ok) {
    toast(validation.error, 'error');
    return;
  }
  const request = buildAiRequest(input);
  aiGenerateBtn.disabled = true;
  aiGenerateBtn.textContent = 'جارٍ التوليد...';
  try {
    let result = '';
    const url = aiGenerateUrl();
    if (url) {
      const response = await fetch(url, {
        method: 'POST',
        headers: requestHeaders(),
        body: JSON.stringify(request),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload.ok) throw new Error(payload.message || 'ai failed');
      result = String(payload.text || '');
    } else {
      result = localAiGenerate(request);
    }
    if (!result.trim()) throw new Error('empty result');
    aiState.result = result;
    aiResultEl.value = result;
    aiResultBoxEl.hidden = false;
    toast(url ? 'تم توليد النص' : 'هذه مسودة محلية للمعاينة. داخل Laravel يعمل المساعد من خادمك');
  } catch (error) {
    toast(error.message && !['ai failed', 'empty result'].includes(error.message) ? error.message : 'تعذّر توليد النص، حاول مرة أخرى', 'error');
  } finally {
    aiGenerateBtn.disabled = false;
    aiGenerateBtn.textContent = 'توليد النص';
  }
}

function applyAiToTarget(mode) {
  const result = aiResultEl.value.trim();
  if (!result) {
    toast('ولّد نصاً أولاً ثم طبّقه', 'error');
    return;
  }
  if (!aiState.target) return;
  setAiTargetText(aiState.target, applyAiResult(getAiTargetText(aiState.target), result, mode));
  toast(mode === 'append' ? 'تمت إضافة النص إلى الحقل' : 'تم استبدال نص الحقل');
  closeAiPanel();
}

// ---------- اقتراح الصور ----------

function buildImageSuggestPanel() {
  imageSuggestOverlay = h('div', 'rb-modal-overlay');
  imageSuggestOverlay.hidden = true;
  const dialog = h('div', 'rb-modal rb-image-suggest-modal');
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-label', 'اقتراح صورة');

  const header = h('div', 'rb-modal-header');
  header.appendChild(h('h2', 'rb-panel-title', 'اقتراح صورة'));
  const closeBtn = h('button', 'rb-icon-btn');
  closeBtn.type = 'button';
  closeBtn.title = 'إغلاق';
  closeBtn.setAttribute('aria-label', 'إغلاق');
  closeBtn.innerHTML = UI_ICONS.close;
  closeBtn.addEventListener('click', closeImageSuggest);
  header.appendChild(closeBtn);
  dialog.appendChild(header);

  dialog.appendChild(h('p', 'rb-panel-hint', 'اكتب كلمة تصف الصورة، وسنبحث في مكتبة صورك وصور الصفحة الحالية، أو نقترح صورة مؤقتة تحمل الحرف الأول.'));

  const keywordWrap = h('label', 'rb-field');
  keywordWrap.appendChild(h('span', 'rb-field-label', 'كلمة البحث'));
  imageKeywordEl = h('input', 'rb-input');
  imageKeywordEl.type = 'text';
  imageKeywordEl.placeholder = 'مثال: قهوة، مكتب، سيارة';
  keywordWrap.appendChild(imageKeywordEl);
  dialog.appendChild(keywordWrap);

  const searchBtn = h('button', 'rb-btn rb-btn-primary rb-btn-block', 'ابحث عن صورة');
  searchBtn.type = 'button';
  searchBtn.addEventListener('click', runImageSuggest);
  dialog.appendChild(searchBtn);

  imageResultsEl = h('div', 'rb-image-suggest-grid');
  dialog.appendChild(imageResultsEl);

  imageSuggestOverlay.appendChild(dialog);
  imageSuggestOverlay.addEventListener('click', (event) => {
    if (event.target === imageSuggestOverlay) closeImageSuggest();
  });
  return imageSuggestOverlay;
}

function guessImageKeyword() {
  const instance = selectedInstance();
  if (!instance) return '';
  for (const key of ['title', 'name', 'headline', 'subtitle']) {
    const value = getLocalizedText(instance.props[key], 'ar');
    if (value && value.trim()) return value.trim().slice(0, 60);
  }
  return '';
}

function openImageSuggest(onSelect) {
  imageSuggestCallback = onSelect;
  imageKeywordEl.value = guessImageKeyword();
  imageResultsEl.innerHTML = '';
  imageSuggestOverlay.hidden = false;
  imageKeywordEl.focus();
}

function closeImageSuggest() {
  imageSuggestOverlay.hidden = true;
}

const IMAGE_SOURCE_LABELS = { media: 'من مكتبتك', page: 'من صفحتك الحالية', placeholder: 'صورة مقترحة' };

async function runImageSuggest() {
  const keyword = imageKeywordEl.value.trim();
  if (!keyword) {
    toast('اكتب كلمة تصف الصورة المطلوبة', 'error');
    return;
  }
  imageResultsEl.innerHTML = '';
  imageResultsEl.appendChild(h('p', 'rb-panel-hint', 'جارٍ البحث...'));
  let suggestions = [];
  try {
    const url = aiImageUrl();
    if (url) {
      const response = await fetch(url, {
        method: 'POST',
        headers: requestHeaders(),
        body: JSON.stringify({ keyword, page: pagePayload() }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload.ok) throw new Error(payload.message || 'suggest failed');
      suggestions = Array.isArray(payload.suggestions) ? payload.suggestions : [];
    } else {
      suggestions = [{ url: placeholderSvgDataUri(keyword), name: 'صورة مقترحة', source: 'placeholder' }];
    }
  } catch (error) {
    toast(error.message && error.message !== 'suggest failed' ? error.message : 'تعذّر البحث عن صور، حاول مرة أخرى', 'error');
    suggestions = [{ url: placeholderSvgDataUri(keyword), name: 'صورة مقترحة', source: 'placeholder' }];
  }
  imageResultsEl.innerHTML = '';
  if (!suggestions.length) {
    imageResultsEl.appendChild(h('p', 'rb-panel-hint', 'لا توجد صور مطابقة في مكتبتك، جرّب كلمة أخرى'));
    return;
  }
  for (const suggestion of suggestions) {
    const card = h('button', 'rb-image-suggest-card');
    card.type = 'button';
    const img = h('img', 'rb-image-suggest-img');
    img.src = suggestion.url;
    img.alt = suggestion.name || 'صورة مقترحة';
    img.loading = 'lazy';
    card.append(img, h('span', 'rb-image-suggest-name', suggestion.name || 'صورة'), h('span', 'rb-image-suggest-source', IMAGE_SOURCE_LABELS[suggestion.source] || ''));
    card.addEventListener('click', () => {
      if (imageSuggestCallback) imageSuggestCallback(suggestion.url);
      closeImageSuggest();
      toast('تم اختيار الصورة');
    });
    imageResultsEl.appendChild(card);
  }
}

// ---------- المعاينة المؤقتة وجدولة النشر ----------

function buildPublishExtras() {
  const box = h('div', 'rb-publish-extras');
  const serverMode = Boolean(config.publishUrl);

  const stagingSection = h('div', 'rb-publish-section');
  stagingSection.appendChild(h('h3', 'rb-settings-section', 'معاينة مؤقتة'));
  stagingSection.appendChild(h('p', 'rb-panel-hint', 'رابط خاص يعرض مسودة الصفحة الحالية دون تسجيل دخول، لترسله لعميلك قبل النشر.'));
  const stagingBtn = h('button', 'rb-btn rb-btn-ghost', 'إنشاء رابط معاينة');
  stagingBtn.type = 'button';
  stagingBtn.disabled = !serverMode;
  stagingBtn.addEventListener('click', () => createStagingLink(stagingBtn));
  stagingSection.appendChild(stagingBtn);
  stagingResultEl = h('div', 'rb-staging-result');
  stagingResultEl.hidden = true;
  stagingSection.appendChild(stagingResultEl);
  box.appendChild(stagingSection);

  const scheduleSection = h('div', 'rb-publish-section');
  scheduleSection.appendChild(h('h3', 'rb-settings-section', 'جدولة النشر'));
  scheduleSection.appendChild(h('p', 'rb-panel-hint', 'اختر موعداً مستقبلياً وستُنشر الصفحة تلقائياً عند حلوله.'));
  const scheduleRow = h('div', 'rb-schedule-row');
  scheduleInputEl = h('input', 'rb-input rb-schedule-input');
  scheduleInputEl.type = 'datetime-local';
  scheduleInputEl.setAttribute('aria-label', 'موعد النشر');
  const scheduleBtn = h('button', 'rb-btn rb-btn-ghost', 'جدولة النشر');
  scheduleBtn.type = 'button';
  scheduleBtn.disabled = !serverMode;
  scheduleBtn.addEventListener('click', () => schedulePublishNow(scheduleBtn));
  scheduleRow.append(scheduleInputEl, scheduleBtn);
  scheduleSection.appendChild(scheduleRow);
  scheduleListEl = h('div', 'rb-schedule-list');
  scheduleSection.appendChild(scheduleListEl);
  box.appendChild(scheduleSection);

  if (!serverMode) {
    box.appendChild(h('p', 'rb-panel-hint', 'المعاينة المؤقتة وجدولة النشر تعملان داخل Laravel بعد تثبيت الحزمة'));
  }
  return box;
}

function formatScheduleDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value ?? '');
  try {
    return new Intl.DateTimeFormat('ar-EG', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
  } catch {
    return date.toLocaleString();
  }
}

async function createStagingLink(button) {
  button.disabled = true;
  button.textContent = 'جارٍ إنشاء الرابط...';
  try {
    const response = await fetch(scheduleEndpoint(page.slug, 'staging'), {
      method: 'POST',
      headers: requestHeaders(),
      body: JSON.stringify({ page: pagePayload() }),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || !payload.ok) throw new Error(payload.message || 'staging failed');
    stagingResultEl.innerHTML = '';
    const urlInput = h('input', 'rb-input rb-staging-url');
    urlInput.type = 'text';
    urlInput.dir = 'ltr';
    urlInput.readOnly = true;
    urlInput.value = payload.url;
    const actions = h('div', 'rb-modal-actions');
    const copyBtn = h('button', 'rb-btn rb-btn-ghost rb-btn-small', 'نسخ الرابط');
    copyBtn.type = 'button';
    copyBtn.addEventListener('click', () => copyTextToClipboard(payload.url, 'تم نسخ رابط المعاينة'));
    const openLink = h('a', 'rb-btn rb-btn-ghost rb-btn-small', 'فتح المعاينة');
    openLink.href = payload.url;
    openLink.target = '_blank';
    openLink.rel = 'noopener';
    actions.append(copyBtn, openLink);
    stagingResultEl.append(urlInput, actions);
    if (payload.expires_at) {
      stagingResultEl.appendChild(h('p', 'rb-panel-hint', `ينتهي الرابط في: ${formatScheduleDate(payload.expires_at)}`));
    }
    stagingResultEl.hidden = false;
    toast('تم إنشاء رابط المعاينة المؤقتة');
  } catch (error) {
    toast(error.message && error.message !== 'staging failed' ? error.message : 'تعذّر إنشاء رابط المعاينة، حاول مرة أخرى', 'error');
  } finally {
    button.disabled = false;
    button.textContent = 'إنشاء رابط معاينة';
  }
}

async function schedulePublishNow(button) {
  const value = scheduleInputEl.value;
  if (!value) {
    toast('اختر موعد النشر أولاً', 'error');
    return;
  }
  if (new Date(value) <= new Date()) {
    toast('اختر موعداً في المستقبل', 'error');
    return;
  }
  button.disabled = true;
  button.textContent = 'جارٍ الجدولة...';
  try {
    const response = await fetch(scheduleEndpoint(page.slug), {
      method: 'POST',
      headers: requestHeaders(),
      body: JSON.stringify({ page: pagePayload(), publish_at: value }),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || !payload.ok) throw new Error(payload.message || 'schedule failed');
    scheduleInputEl.value = '';
    toast('تمت جدولة نشر الصفحة');
    await refreshScheduleList();
  } catch (error) {
    toast(error.message && error.message !== 'schedule failed' ? error.message : 'تعذّرت جدولة النشر، حاول مرة أخرى', 'error');
  } finally {
    button.disabled = false;
    button.textContent = 'جدولة النشر';
  }
}

const SCHEDULE_STATUS_LABELS = { pending: 'قيد الانتظار', done: 'تم النشر', failed: 'فشل', cancelled: 'ملغاة' };

async function refreshScheduleList() {
  if (!scheduleListEl || !config.publishUrl) return;
  try {
    const response = await fetch(scheduleEndpoint(page.slug, 'list'), {
      method: 'GET',
      headers: requestHeaders(),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || !payload.ok) throw new Error('list failed');
    const items = Array.isArray(payload.scheduled) ? payload.scheduled : [];
    scheduleListEl.innerHTML = '';
    if (!items.length) {
      scheduleListEl.appendChild(h('p', 'rb-panel-hint', 'لا توجد عمليات نشر مجدولة لهذه الصفحة'));
      return;
    }
    for (const item of items) {
      const row = h('div', 'rb-schedule-item');
      const info = h('span', 'rb-schedule-info', `${formatScheduleDate(item.publish_at)} — ${SCHEDULE_STATUS_LABELS[item.status] || item.status}`);
      row.appendChild(info);
      if (item.status === 'pending') {
        const cancelBtn = h('button', 'rb-btn rb-btn-danger-ghost rb-btn-small', 'إلغاء الجدولة');
        cancelBtn.type = 'button';
        cancelBtn.addEventListener('click', () => cancelScheduledPublish(item.id));
        row.appendChild(cancelBtn);
      }
      if (item.status === 'failed' && item.error) {
        row.appendChild(h('span', 'rb-schedule-error', item.error));
      }
      scheduleListEl.appendChild(row);
    }
  } catch {
    scheduleListEl.innerHTML = '';
    scheduleListEl.appendChild(h('p', 'rb-panel-hint', 'تعذّر تحميل قائمة الجدولة'));
  }
}

async function cancelScheduledPublish(id) {
  try {
    const response = await fetch(scheduledCancelEndpoint(id), {
      method: 'DELETE',
      headers: requestHeaders(),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || !payload.ok) throw new Error(payload.message || 'cancel failed');
    toast('أُلغيت جدولة النشر');
    await refreshScheduleList();
  } catch (error) {
    toast(error.message && error.message !== 'cancel failed' ? error.message : 'تعذّر إلغاء الجدولة', 'error');
  }
}

// ---------- اختصارات لوحة المفاتيح ----------

function isTypingTarget(target) {
  return target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);
}

function onKeydown(event) {
  const mod = event.ctrlKey || event.metaKey;
  if (mod && event.key.toLowerCase() === 'z') {
    event.preventDefault();
    if (event.shiftKey) redo();
    else undo();
    return;
  }
  if (mod && event.key.toLowerCase() === 'y') {
    event.preventDefault();
    redo();
    return;
  }
  if (event.key === 'Delete' && selectedUid && !isTypingTarget(event.target)) {
    event.preventDefault();
    removeComponent(selectedUid);
  }
  if (event.key === 'Escape') {
    if (!aiOverlay.hidden) closeAiPanel();
    else if (!imageSuggestOverlay.hidden) closeImageSuggest();
    else if (!modulesOverlay.hidden) closeModulesPanel();
    else if (!templatesOverlay.hidden) closeTemplateGallery();
    else if (!mediaOverlay.hidden) closeMediaModal();
    else if (!pagesOverlay.hidden) closePagesPanel();
    else if (!versionsOverlay.hidden) closeVersionsPanel();
    else if (!modalOverlay.hidden) closePublishModal();
  }
}

// ---------- التشغيل ----------

function renderAll() {
  titleInput.value = localizedTitle(page, activeLocale);
  slugInput.value = page.slug;
  renderCanvas();
  renderSettings();
  updateHistoryButtons();
}

function init() {
  root = document.getElementById('rb-app') || document.body;
  root.classList.add('rb-app');
  root.setAttribute('dir', 'rtl');
  root.setAttribute('lang', 'ar');

  const layout = h('div', 'rb-layout');
  layout.append(buildPalette(), buildCanvas(), buildSettings());
  root.append(buildTopbar(), layout, buildPublishModal(), buildPagesPanel(), buildVersionsPanel(), buildMediaModal(), buildTemplateGallery(), buildModulesPanel(), buildAiPanel(), buildImageSuggestPanel());

  toastsEl = h('div', 'rb-toasts');
  root.appendChild(toastsEl);

  setDevice('desktop');
  loadSavedPage();
  renderAll();
  refreshPagesList();
  document.addEventListener('keydown', onKeydown);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
