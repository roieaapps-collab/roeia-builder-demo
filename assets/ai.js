// Roeia Builder — مساعد الكتابة
// دوال نقية: بناء طلب المساعد، التحقق منه، تطبيق النتيجة على الحقل،
// ومسودة محلية حتمية تعمل في المعاينة المستقلة دون خادم.
// المسودة المحلية تطابق محرك «mock» على الخادم (AiAssistantService)
// في القوالب وطريقة الاختيار، فتخرج النتيجة نفسها لنفس المدخلات.

export const AI_ACTIONS = [
  { value: 'generate', label: 'توليد' },
  { value: 'improve', label: 'تحسين' },
  { value: 'shorten', label: 'اختصار' },
  { value: 'expand', label: 'توسيع' },
];

export const AI_KINDS = [
  { value: 'headline', label: 'عنوان' },
  { value: 'paragraph', label: 'فقرة' },
  { value: 'product-description', label: 'وصف منتج' },
  { value: 'faq-answer', label: 'إجابة سؤال شائع' },
];

export const AI_TONES = [
  { value: 'friendly', label: 'ودود' },
  { value: 'formal', label: 'رسمي' },
  { value: 'marketing', label: 'تسويقي' },
];

const ACTION_VALUES = AI_ACTIONS.map((action) => action.value);
const KIND_VALUES = AI_KINDS.map((kind) => kind.value);
const TONE_VALUES = AI_TONES.map((tone) => tone.value);

// نوع النص المقترح حسب اسم الحقل والمكون، ليبدأ المساعد من نقطة صحيحة
export function kindForFieldKey(key, componentType = '') {
  const name = String(key ?? '');
  if (/answer/i.test(name)) return 'faq-answer';
  if (/description|excerpt/i.test(name)) return 'product-description';
  if (componentType === 'products' && /name/i.test(name)) return 'headline';
  if (/^(title|headline|name)$/i.test(name) || /Title$/.test(name)) return 'headline';
  return 'paragraph';
}

export function validateAiInput(input = {}) {
  const action = ACTION_VALUES.includes(input.action) ? input.action : 'generate';
  const prompt = String(input.prompt ?? '').trim();
  const currentText = String(input.currentText ?? '').trim();
  if (action === 'generate' && !prompt) {
    return { ok: false, error: 'اكتب وصفاً قصيراً لما تريد توليده أولاً' };
  }
  if (action !== 'generate' && !currentText) {
    return { ok: false, error: 'هذا الإجراء يحتاج نصاً حالياً. اكتب النص أو اختر حقلاً فيه نص' };
  }
  if (prompt.length > 1000) return { ok: false, error: 'الوصف طويل جداً، اختصره قليلاً' };
  if (currentText.length > 4000) return { ok: false, error: 'النص الحالي طويل جداً للمعالجة دفعة واحدة' };
  return { ok: true, error: '' };
}

export function buildAiRequest(input = {}) {
  return {
    action: ACTION_VALUES.includes(input.action) ? input.action : 'generate',
    kind: KIND_VALUES.includes(input.kind) ? input.kind : 'paragraph',
    tone: TONE_VALUES.includes(input.tone) ? input.tone : 'friendly',
    prompt: String(input.prompt ?? '').trim(),
    current_text: String(input.currentText ?? '').trim(),
  };
}

// تطبيق نتيجة المساعد على نص الحقل: استبدال كامل أو إضافة في النهاية
export function applyAiResult(currentText, result, mode = 'replace') {
  const next = String(result ?? '');
  if (mode !== 'append') return next;
  const current = String(currentText ?? '');
  if (!current.trim()) return next;
  if (!next) return current;
  const separator = current.endsWith('\n') ? '' : (current.includes('\n') ? '\n' : ' ');
  return current + separator + next;
}

// ---------- المسودة المحلية الحتمية ----------

// بصمة FNV-1a على بايتات UTF-8: نفس الخوارزمية في PHP تماماً
export function aiHash(text) {
  const bytes = new TextEncoder().encode(String(text ?? ''));
  let hash = 0x811c9dc5;
  for (const byte of bytes) {
    hash ^= byte;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash;
}

function cleanTopic(prompt) {
  const words = String(prompt ?? '')
    .split(/\s+/)
    .map((word) => word.replace(/^\p{P}+|\p{P}+$/gu, ''))
    .filter(Boolean)
    .slice(0, 5);
  return words.join(' ');
}

const GENERATE_TEMPLATES = {
  headline: {
    friendly: ['{topic} بجودة تليق بك', 'تعرّف على {topic} واستمتع بالفرق', '{topic}… تجربة تستحقها فعلاً'],
    formal: ['{topic} بمعايير احترافية معتمدة', '{topic}: حلول موثوقة لعملك', 'اكتشف مزايا {topic} بالتفصيل'],
    marketing: ['{topic} الآن بخصم لا يُفوّت', 'أفضل {topic} في السوق… جرّبه اليوم', '{topic} الذي ينتظره الجميع وصل'],
  },
  paragraph: {
    friendly: [
      'يسعدنا أن نقدّم لك {topic} المصمم بعناية ليناسب احتياجك اليومي، مع تجربة سهلة ودعم يرافقك في كل خطوة.',
      'مع {topic} ستشعر بالفرق من أول استخدام: جودة واضحة، وسعر منصف، وفريق يهتم براحتك فعلاً.',
      '{topic} خيار عملي يجمع بين الجودة والبساطة، جرّبه اليوم وشاركنا رأيك.',
    ],
    formal: [
      'يقدّم {topic} حلاً متكاملاً يجمع بين الكفاءة والاعتمادية، مع التزام كامل بمعايير الجودة وخدمة ما بعد البيع.',
      'صُمم {topic} ليلبي متطلبات العملاء بدقة، مع ضمان رسمي ودعم فني متخصص على مدار الأسبوع.',
      'يوفر {topic} أداءً ثابتاً وقيمة حقيقية مقابل السعر، وهو خيار موثوق للأفراد والشركات على حد سواء.',
    ],
    marketing: [
      '{topic} يغيّر قواعد اللعبة: أداء أقوى، وسعر أذكى، وعرض إطلاق لفترة محدودة. اطلب الآن قبل نفاد الكمية!',
      'لا تفوّت {topic} الأكثر طلباً هذا الموسم، مع توصيل سريع وإمكانية الاستبدال خلال 14 يوماً.',
      'ارتقِ بتجربتك مع {topic} واحصل على خصم خاص عند طلبك اليوم، الكمية محدودة!',
    ],
  },
  'product-description': {
    friendly: [
      '{topic} مصنوع ليمنحك راحة يومية حقيقية: خامات ممتازة، وتفاصيل مدروسة، واستخدام سهل من أول مرة.',
      'ستحب {topic} من أول تجربة، فهو عملي وأنيق ويناسب استخدامك اليومي دون تعقيد.',
      '{topic} اختيار ذكي لمن يبحث عن الجودة بسعر منصف، مع ضمان واستبدال سهل.',
    ],
    formal: [
      '{topic} منتج بمواصفات معتمدة وخامات عالية الجودة، يشمل ضماناً رسمياً ودليل استخدام بالعربية.',
      'يتميز {topic} بتصميم عملي وأداء موثوق، وهو مناسب للاستخدام اليومي المكثف مع صيانة دورية متاحة.',
      'يوفر {topic} قيمة ممتازة مقابل السعر، مع تغليف آمن وتوصيل موثق إلى باب منزلك.',
    ],
    marketing: [
      '{topic} الأكثر مبيعاً هذا الشهر! جودة تفوق التوقعات وسعر لا ينافس، اطلبه الآن مع توصيل مجاني.',
      'جرّب {topic} واكتشف لماذا يختاره آلاف العملاء، مع خصم خاص لفترة محدودة.',
      '{topic} بخصم اليوم فقط: أداء قوي وتصميم يلفت النظر، لا تنتظر حتى ينفد المخزون!',
    ],
  },
  'faq-answer': {
    friendly: [
      'بكل سرور! {topic} متاح الآن ويمكنك طلبه مباشرة، وإذا احتجت أي مساعدة إضافية فريقنا جاهز لخدمتك.',
      'نعم بالتأكيد، {topic} يشمل ضماناً واستبدالاً سهلاً خلال 14 يوماً من الاستلام.',
      'الأمر بسيط: اختر {topic} وأكد الطلب، وسنوصله إليك خلال أيام عمل قليلة مع متابعة حتى الاستلام.',
    ],
    formal: [
      'نعم، {topic} متاح حالياً وفق الشروط المعلنة، ويشمل الضمان الرسمي وخدمة ما بعد البيع.',
      'يمكنك الحصول على {topic} عبر إتمام الطلب من الموقع، وسيصلك تأكيد فوري برقم الطلب وموعد التسليم.',
      'يتوفر {topic} بكميات كافية حالياً، ويُشحن خلال يومي عمل مع إمكانية التتبع المباشر.',
    ],
    marketing: [
      'نعم! {topic} متوفر الآن بعرض خاص لفترة محدودة، اطلب اليوم واستفد من الخصم قبل انتهائه.',
      'بالتأكيد، {topic} من أكثر منتجاتنا طلباً، احجز نسختك الآن مع توصيل مجاني للطلبات الكبيرة.',
      'متاح وبقوة! {topic} بخصم اليوم فقط، والكمية محدودة فلا تؤجل قرارك.',
    ],
  },
};

const EXPAND_SENTENCES = {
  headline: {
    friendly: 'جرّبه اليوم وشاركنا تجربتك',
    formal: 'بمعايير جودة معتمدة وضمان رسمي',
    marketing: 'اطلبه الآن قبل انتهاء العرض',
  },
  paragraph: {
    friendly: 'ويسعدنا دائماً أن نسمع رأيك ونساعدك في أي استفسار.',
    formal: 'كما نوفر دعماً فنياً متخصصاً وضماناً رسمياً على جميع منتجاتنا.',
    marketing: 'اطلب الآن واستفد من عروضنا الحالية قبل نفاد الكمية!',
  },
  'product-description': {
    friendly: 'وإذا لم يعجبك لأي سبب، الاستبدال والاسترجاع متاحان بكل سهولة.',
    formal: 'يشمل المنتج ضماناً رسمياً وتغليفاً آمناً وتوصيلاً موثقاً.',
    marketing: 'اطلبه اليوم مع توصيل مجاني وخصم إضافي لفترة محدودة!',
  },
  'faq-answer': {
    friendly: 'ولا تتردد في مراسلتنا لأي سؤال آخر، نرد عليك بسرعة.',
    formal: 'للمزيد من التفاصيل يمكنك التواصل مع خدمة العملاء خلال ساعات العمل.',
    marketing: 'سارع بالطلب الآن فالعرض الحالي ينتهي قريباً!',
  },
};

function pickVariant(list, seedText) {
  return list[aiHash(seedText) % list.length];
}

function cleanText(text) {
  return String(text ?? '').replace(/\s+/g, ' ').trim();
}

function ensureSentenceEnd(text) {
  const clean = cleanText(text);
  if (!clean) return clean;
  return /[.!؟…]$/.test(clean) ? clean : `${clean}.`;
}

function shortenText(text) {
  const clean = cleanText(text);
  const sentences = clean.split(/(?<=[.!؟])\s+/).filter(Boolean);
  const first = sentences[0] || clean;
  const words = first.split(/\s+/).filter(Boolean);
  if (words.length <= 12) {
    return sentences.length > 1 ? first : clean;
  }
  return `${words.slice(0, 12).join(' ')}…`;
}

export function localAiGenerate(request = {}) {
  const req = buildAiRequest({ ...request, currentText: request.currentText ?? request.current_text });
  const seed = `${req.action}|${req.kind}|${req.tone}|${req.prompt}|${req.current_text}`;
  if (req.action === 'generate') {
    const topic = cleanTopic(req.prompt) || 'منتجنا';
    return pickVariant(GENERATE_TEMPLATES[req.kind][req.tone], seed).replace('{topic}', topic);
  }
  if (req.action === 'shorten') return shortenText(req.current_text);
  if (req.action === 'expand') {
    const base = ensureSentenceEnd(req.current_text);
    const extra = pickVariant([EXPAND_SENTENCES[req.kind][req.tone]], seed);
    return req.kind === 'headline' ? `${cleanText(req.current_text)}… ${extra}` : `${base} ${extra}`;
  }
  // improve: تنظيف النص وإنهاؤه بشكل سليم مع لمسة من الأسلوب المختار
  const improved = req.kind === 'headline'
    ? cleanText(req.current_text).replace(/[.!؟…]+$/, '')
    : ensureSentenceEnd(req.current_text);
  if (req.tone === 'marketing' && req.kind !== 'headline') return `${improved} اطلب الآن واستفد من عروضنا الحالية!`;
  if (req.tone === 'friendly' && req.kind === 'faq-answer') return `${improved} يسعدنا خدمتك دائماً.`;
  return improved;
}

// ---------- صورة مقترحة بديلة ----------

const PLACEHOLDER_PALETTES = [
  ['#0B1F4A', '#12306E', '#B4003A'],
  ['#12306E', '#0E5E52', '#FF6DB5'],
  ['#B4003A', '#7A0027', '#0B1F4A'],
  ['#0E5E52', '#0B1F4A', '#F5B544'],
];

export function placeholderLetter(keyword) {
  const match = String(keyword ?? '').match(/[\u0600-\u06FFA-Za-z0-9]/);
  return match ? match[0] : 'ر';
}

// صورة SVG متدرجة تحمل الحرف الأول من الكلمة، بألوان حتمية من الكلمة نفسها
export function placeholderSvgDataUri(keyword) {
  const [a, b, c] = PLACEHOLDER_PALETTES[aiHash(String(keyword ?? '')) % PLACEHOLDER_PALETTES.length];
  const letter = placeholderLetter(keyword);
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='800' height='600' viewBox='0 0 800 600'>`
    + `<defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='${a}'/><stop offset='1' stop-color='${b}'/></linearGradient></defs>`
    + `<rect width='800' height='600' fill='url(#g)'/>`
    + `<circle cx='640' cy='120' r='180' fill='${c}' opacity='0.35'/>`
    + `<circle cx='120' cy='500' r='140' fill='#FFFFFF' opacity='0.12'/>`
    + `<text x='400' y='385' font-family='sans-serif' font-size='240' font-weight='700' fill='#FFFFFF' opacity='0.92' text-anchor='middle'>${letter}</text></svg>`;
  const bytes = new TextEncoder().encode(svg);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return `data:image/svg+xml;base64,${btoa(binary)}`;
}
