// Roeia Builder — وحدات الأنظمة الكاملة (حسابات، حجوزات، متجر، مدفوعات)
// دوال نقية بدون أي تعامل مع DOM. التفعيل الفعلي وتشغيل الأنظمة يحدث في Laravel،
// وهذه الدوال تدير حالة التفعيل فقط وتربط مكونات المحرر بالوحدات عند النشر.

export const MODULE_DEFINITIONS = [
  {
    key: 'accounts',
    label: 'حسابات وصلاحيات',
    description: 'تسجيل دخول وإنشاء حسابات للزوار والعملاء، مع صلاحيات تحدد من يدخل لوحة التحكم ومن يدير المحتوى والطلبات.',
    serverBound: true,
    iconPaths: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20c1.2-3.4 3.7-5 7-5s5.8 1.6 7 5"/>',
  },
  {
    key: 'bookings',
    label: 'حجوزات كاملة',
    description: 'نموذج حجز حقيقي بخدمات ومواعيد متاحة، وتصل كل الحجوزات إلى لوحة التحكم لتأكيدها أو إلغائها ومتابعتها.',
    serverBound: true,
    iconPaths: '<rect x="3" y="5" width="18" height="16" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="8" y1="3" x2="8" y2="7"/><line x1="16" y1="3" x2="16" y2="7"/><path d="M9 15.5l2 2 4-4"/>',
  },
  {
    key: 'store',
    label: 'متجر كامل',
    description: 'منتجات حقيقية وسلة شراء وطلبات وكوبونات خصم، وتظهر منتجات متجرك في الصفحات التي تصممها هنا مباشرة.',
    serverBound: true,
    iconPaths: '<path d="M5 8h14l-1.2 11a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z"/><path d="M8.5 10V6a3.5 3.5 0 0 1 7 0v4"/>',
  },
  {
    key: 'payments',
    label: 'مدفوعات عربية',
    description: 'قبول الدفع بالبطاقات ومدى وApple Pay عبر بوابات دفع عربية، مع روابط دفع وصفحة إتمام شراء جاهزة.',
    serverBound: true,
    iconPaths: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="7" y1="15" x2="11" y2="15"/>',
  },
  {
    key: 'subscriptions',
    label: 'اشتراكات ودورات',
    description: 'باقات اشتراك شهرية وسنوية ودورات بدروس مقفلة للمشتركين، مع دفع وتفعيل تلقائي وإدارة كاملة من لوحة التحكم.',
    serverBound: true,
    iconPaths: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
  },
  {
    key: 'whatsapp',
    label: 'إشعارات واتساب',
    description: 'رسائل واتساب عربية تلقائية للعميل والمدير عند كل حجز أو طلب أو اشتراك، مع سجل رسائل في لوحة التحكم.',
    serverBound: true,
    iconPaths: '<path d="M21 11.5a8.5 8.5 0 0 1-12.4 7.5L3 21l2-5.4A8.5 8.5 0 1 1 21 11.5z"/><path d="M9 9.5c.5 2.5 3 5 5.5 5.5l1-1.5 2.5 1c-.3 1.2-1.2 2-2.5 2C11 16 8 13 7.5 8.5c0-1.3.8-2.2 2-2.5l1 2.5z"/>',
  },
  {
    key: 'delivery',
    label: 'التوصيل والشحن',
    description: 'مناطق توصيل برسوم وتوصيل مجاني فوق مبلغ معين، وتتبع للطلبات برقم الطلب ورقم الجوال، وإشعارات عند الشحن والتسليم.',
    serverBound: true,
    iconPaths: '<path d="M3 7h11v10H3z"/><path d="M14 10h4l3 3v4h-7z"/><circle cx="7" cy="19" r="1.8"/><circle cx="17" cy="19" r="1.8"/>',
  },
  {
    key: 'blog',
    label: 'المدونة',
    description: 'مقالات بتصنيفات ووسوم وصفحات بحث وتصفح للزوار، تظهر تلقائياً في مكون المقالات بصفحاتك.',
    serverBound: true,
    iconPaths: '<path d="M5 4h11l3 3v13H5z"/><path d="M16 4v3h3"/><line x1="8.5" y1="11" x2="15.5" y2="11"/><line x1="8.5" y1="15" x2="15.5" y2="15"/>',
  },
  {
    key: 'forms',
    label: 'نماذج مخصصة',
    description: 'ابنِ نموذجك الخاص بحقول من اختيارك، وتصلك الإرسالات في لوحة التحكم مع تنبيه اختياري بالبريد وواتساب.',
    serverBound: true,
    iconPaths: '<rect x="4" y="3" width="16" height="18" rx="2"/><line x1="8" y1="8" x2="16" y2="8"/><line x1="8" y1="12" x2="16" y2="12"/><path d="M8 16.5l2 2 4-4"/>',
  },
  {
    key: 'leads',
    label: 'العملاء المحتملون',
    description: 'كل رسائل نماذج موقعك تتحول إلى عملاء محتملين تتابعهم بلوحة حالات، وترد عليهم بواتساب بضغطة واحدة.',
    serverBound: true,
    iconPaths: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.8-3 2.8-4.5 5.5-4.5s4.7 1.5 5.5 4.5"/><path d="M16 4.5l1.2 2.3 2.5.4-1.8 1.8.4 2.5-2.3-1.2-2.3 1.2.4-2.5-1.8-1.8 2.5-.4z"/>',
  },
  {
    key: 'invoices',
    label: 'فواتير إلكترونية',
    description: 'فاتورة ضريبية مبسطة برقم متسلسل ورمز QR عند دفع كل طلب، جاهزة للطباعة والحفظ PDF، بإعدادات سعودية أو مصرية.',
    serverBound: true,
    iconPaths: '<path d="M6 2h12v20l-2-1.5L14 22l-2-1.5L10 22l-2-1.5L6 22z"/><line x1="9" y1="7" x2="15" y2="7"/><line x1="9" y1="11" x2="15" y2="11"/><line x1="9" y1="15" x2="13" y2="15"/>',
  },
  {
    key: 'marketplace',
    label: 'سوق متعدد البائعين',
    description: 'بائعون بمتاجرهم ومنتجاتهم، اعتماد للمنتجات، عمولات وأرصدة وطلبات سحب، مع بقاء متجرك الأحادي كما هو حتى تفعّل وضع السوق.',
    serverBound: true,
    iconPaths: '<path d="M4 10l1.5-5h13L20 10"/><path d="M4 10a2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0"/><path d="M5 13v7h14v-7"/><path d="M9.5 20v-4h5v4"/>',
  },
  {
    key: 'loyalty',
    label: 'نقاط ومحفظة وعروض',
    description: 'نقاط ولاء تُكتسب وتُستبدل، محفظة عميل بسجل حركات، وعروض اشترِ واحصل على هدية وخصومات وشحن مجاني بقواعد واضحة.',
    serverBound: true,
    iconPaths: '<path d="M12 3l2.4 5.1 5.6.7-4.1 3.8 1.1 5.5L12 15.4 7 18.1l1.1-5.5L4 8.8l5.6-.7z"/>',
  },
  {
    key: 'chat',
    label: 'دعم مباشر',
    description: 'زر محادثة للزوار وصندوق رد في لوحة التحكم، مع تعيين وإغلاق وردود جاهزة وتنبيه عند كل محادثة جديدة.',
    serverBound: true,
    iconPaths: '<path d="M21 12a8 8 0 0 1-8 8H4l-1 1V12a8 8 0 0 1 8-8h2a8 8 0 0 1 8 8z"/><path d="M8 12h.01M12 12h.01M16 12h.01"/>',
  },
  {
    key: 'newsletter',
    label: 'نشرة بريدية',
    description: 'اشتراك بتأكيد مزدوج وحملات بريدية لشرائح من عملائك، مع إلغاء اشتراك آمن وقياس فتح ونقر.',
    serverBound: true,
    iconPaths: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  },
  {
    key: 'pos',
    label: 'نقطة بيع',
    description: 'شاشة كاشير سريعة بالبحث والباركود، دفع نقدي أو بطاقة أو محفظة، ورديات وإيصال ومبيعات تدخل تقاريرك.',
    serverBound: true,
    iconPaths: '<rect x="4" y="3" width="16" height="13" rx="2"/><path d="M8 20h8M12 16v4"/><path d="M8 8h8M8 12h4"/>',
  },
];

export const MODULE_KEYS = MODULE_DEFINITIONS.map((definition) => definition.key);

// تطبيع حالة الوحدات: القيم المنطقية فقط تُقبل، وأي قيمة مفقودة أو غير صالحة
// تأخذ القيمة الافتراضية (مفعّلة في واجهة المحرر). المولّد يمرر defaultValue: false
// عند غياب الوحدات صراحةً حتى يبقى السلوك القديم كما هو.
export function normalizeModules(input, options = {}) {
  const defaultValue = options?.defaultValue === false ? false : true;
  const source = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  const modules = {};
  for (const key of MODULE_KEYS) {
    modules[key] = typeof source[key] === 'boolean' ? source[key] : defaultValue;
  }
  return modules;
}

// فحص صارم: الوحدة مفعّلة فقط إذا كانت قيمتها true صراحةً.
// مرّر حالة مطبّعة من normalizeModules للحصول على الافتراضيات.
export function moduleEnabled(modules, key) {
  return modules?.[key] === true;
}

// ربط نموذج الحجز: بوحدة الحجوزات عند تفعيلها، وإلا النموذج اليدوي القديم.
export function bookingBinding(modules) {
  return moduleEnabled(modules, 'bookings') ? 'module' : 'manual';
}

function safeModelKey(value, fallback = 'products') {
  const key = String(value ?? '').trim().toLowerCase();
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(key) ? key : fallback;
}

// مصدر بيانات المنتجات الفعلي عند النشر: مع تفعيل وحدة المتجر تتحول المنتجات
// إلى منتجات المتجر الحقيقية، وعند إيقافها يعود مصدر المتجر إلى المنتجات العادية
// حتى تبقى الصفحة المنشورة عاملة. أي مصدر آخر يبقى كما هو بعد التنظيف.
export function effectiveProductModel(props, modules) {
  const model = safeModelKey(props?.model, 'products');
  if (model === 'products' || model === 'store-products') {
    return moduleEnabled(modules, 'store') ? 'store-products' : 'products';
  }
  return model;
}

// جسم طلب تحديث الوحدات الذي ينتظره الخادم: { modules: { ... } }
export function modulesPayload(modules) {
  return { modules: normalizeModules(modules) };
}
