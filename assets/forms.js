// Roeia Builder — النماذج المخصصة: عمليات بناء الحقول وتطبيعها
// دوال نقية بدون أي تعامل مع DOM، تعمل في المحرر والاختبارات.
// التطبيع هنا يطابق تطبيع الخادم (FormDefinition في PHP) حتى يظهر
// النموذج في المعاينة كما سيعمل بعد النشر تماماً.

export const FORM_FIELD_TYPES = [
  { value: 'text', label: 'نص قصير' },
  { value: 'email', label: 'بريد إلكتروني' },
  { value: 'phone', label: 'رقم جوال' },
  { value: 'textarea', label: 'نص طويل' },
  { value: 'select', label: 'قائمة اختيار' },
  { value: 'checkbox', label: 'خانة اختيار (نعم/لا)' },
  { value: 'date', label: 'تاريخ' },
];

export const FORM_FIELD_TYPE_VALUES = FORM_FIELD_TYPES.map((type) => type.value);

export const MAX_FORM_FIELDS = 30;
export const MAX_FORM_OPTIONS = 30;

function trimText(value, max) {
  const text = String(value ?? '').trim();
  const chars = [...text];
  return chars.length > max ? chars.slice(0, max).join('') : text;
}

function truthy(value) {
  return value === true || value === 1 || value === '1' || value === 'yes' || value === 'true';
}

// مفتاح حقل آمن وفريد: حروف صغيرة وأرقام وشرطة سفلية، يبدأ بحرف.
export function normalizeFieldKey(value, usedKeys = new Set()) {
  let key = String(value ?? '').trim().toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '');
  if (!key || !/^[a-z]/.test(key)) key = `field${key ? `_${key}` : ''}`;
  key = key.slice(0, 40);
  const base = key;
  let counter = 2;
  while (usedKeys.has(key)) {
    key = `${base}_${counter}`;
    counter += 1;
  }
  return key;
}

export function parseOptions(value) {
  const lines = Array.isArray(value) ? value : String(value ?? '').split(/\r?\n/);
  const options = [];
  for (const line of lines) {
    const option = trimText(line, 120);
    if (!option || options.includes(option)) continue;
    options.push(option);
    if (options.length >= MAX_FORM_OPTIONS) break;
  }
  return options;
}

export function optionsToText(options) {
  return parseOptions(options).join('\n');
}

export function normalizeFormFields(fields) {
  if (!Array.isArray(fields)) return [];
  const normalized = [];
  const usedKeys = new Set();
  for (const field of fields) {
    if (!field || typeof field !== 'object' || normalized.length >= MAX_FORM_FIELDS) continue;
    const type = FORM_FIELD_TYPE_VALUES.includes(field.type) ? field.type : 'text';
    // العنوان المترجم {ar,en} يبقى كما هو في المحرر؛ المولّد يحلّه
    // للغة الناتج قبل التطبيع فلا يتأثر الناتج المنشور.
    const label = field.label && typeof field.label === 'object' ? field.label : (trimText(field.label, 120) || 'حقل');
    const key = normalizeFieldKey(field.key, usedKeys);
    usedKeys.add(key);
    normalized.push({
      key,
      label,
      type,
      required: truthy(field.required),
      options: type === 'select' ? parseOptions(field.options) : [],
      placeholder: field.placeholder && typeof field.placeholder === 'object' ? field.placeholder : trimText(field.placeholder, 120),
    });
  }
  return normalized;
}

// مفتاح النموذج نفسه (يظهر في رابط الإرسال): slug بسيط.
export function normalizeFormKey(value, fallback = 'form') {
  const key = String(value ?? '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return key ? key.slice(0, 80) : fallback;
}

export function createFormField(overrides = {}) {
  return {
    key: 'field',
    label: 'حقل جديد',
    type: 'text',
    required: false,
    options: [],
    placeholder: '',
    ...overrides,
  };
}

// ---------- عمليات حالة منشئ الحقول (ترجع قائمة جديدة دائماً) ----------

export function addFormField(fields, field = createFormField()) {
  const current = Array.isArray(fields) ? fields : [];
  if (current.length >= MAX_FORM_FIELDS) return [...current];
  return [...current, { ...field }];
}

export function removeFormField(fields, index) {
  const current = Array.isArray(fields) ? fields : [];
  return current.filter((_, i) => i !== index);
}

export function moveFormField(fields, index, direction) {
  const current = Array.isArray(fields) ? [...fields] : [];
  const target = index + direction;
  if (index < 0 || index >= current.length || target < 0 || target >= current.length) return current;
  const [item] = current.splice(index, 1);
  current.splice(target, 0, item);
  return current;
}

export function updateFormField(fields, index, patch) {
  const current = Array.isArray(fields) ? fields : [];
  return current.map((field, i) => (i === index ? { ...field, ...patch } : field));
}

export function defaultFormFields() {
  return [
    { key: 'name', label: 'الاسم', type: 'text', required: true, options: [], placeholder: 'اكتب اسمك' },
    { key: 'phone', label: 'رقم الجوال', type: 'phone', required: true, options: [], placeholder: '05xxxxxxxx' },
    { key: 'message', label: 'رسالتك', type: 'textarea', required: false, options: [], placeholder: 'كيف يمكننا مساعدتك؟' },
  ];
}
