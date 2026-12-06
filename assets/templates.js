// Roeia Builder — قوالب صفحات جاهزة كنقطة بداية
// كل قالب له قطاع ومزاج ألوان، ودالة build تعيد صفحة كاملة بمكونات جديدة في كل مرة.

import { createInstance, getComponent, placeholderImage } from './components.js';
import { normalizeSeo } from './locales.js';

function make(type, overrides = {}) {
  const instance = createInstance(type);
  Object.assign(instance.props, overrides);
  return instance;
}

// خصائص المزاج لقسم: خلفية القسم ولون نصه ولونه المميز، مع بقية الخصائص
function moodProps(mood, bg, overrides = {}) {
  return { bg, textColor: mood.text, accent: mood.accent, ...overrides };
}

function footerProps(mood, overrides = {}) {
  return { bg: mood.text, textColor: '#FFFFFF', accent: mood.accent, ...overrides };
}

const MOODS = {
  servicesCompany: { label: 'كحلي رؤية', bg: '#F5F7FB', text: '#0B1F4A', accent: '#B4003A' },
  store: { label: 'أخضر المتجر', bg: '#F2FAF8', text: '#0E5E52', accent: '#0E7C6F' },
  clinic: { label: 'أخضر طبي هادئ', bg: '#F2FAF8', text: '#0E5E52', accent: '#0E7C6F' },
  restaurant: { label: 'دافئ شهي', bg: '#FFF7ED', text: '#5B3427', accent: '#C05621' },
  realEstate: { label: 'كحلي وذهبي', bg: '#F5F7FB', text: '#12306E', accent: '#B7791F' },
  courses: { label: 'بنفسجي تعليمي', bg: '#F5F3FF', text: '#3B2E7A', accent: '#6D4AC8' },
  salon: { label: 'وردي أنيق', bg: '#FFF5F7', text: '#7A244A', accent: '#C2185B' },
  lawFirm: { label: 'وقور كلاسيكي', bg: '#F7F5EF', text: '#2F2A24', accent: '#8A6D3B' },
  hotel: { label: 'أزرق بحري', bg: '#EFF8FB', text: '#164E63', accent: '#0E7490' },
  delivery: { label: 'برتقالي نشيط', bg: '#FFF8E6', text: '#5C3D00', accent: '#D97706' },
  electronics: { label: 'كحلي تقني', bg: '#EFF4FF', text: '#0A2540', accent: '#2563EB' },
  deliveryRestaurant: { label: 'أحمر شهي', bg: '#FFF5F5', text: '#5B2118', accent: '#C53030' },
  languageAcademy: { label: 'فيروزي تعليمي', bg: '#EFFAF8', text: '#134E4A', accent: '#0D9488' },
  luxuryRealEstate: { label: 'فحمي وذهبي', bg: '#F7F5F0', text: '#1F2937', accent: '#B7791F' },
  gym: { label: 'طاقة رياضية', bg: '#F4FBF0', text: '#1A2E12', accent: '#65A30D' },
  transport: { label: 'أزرق الطريق', bg: '#EFF6FF', text: '#12306E', accent: '#EA580C' },
};

export const TEMPLATES = [
  {
    id: 'services-company',
    name: 'شركة خدمات',
    sector: 'شركات وخدمات',
    description: 'صفحة كاملة لشركة تقدم خدمات: قسم رئيسي وخدمات وأسعار وآراء عملاء ونموذج تواصل.',
    mood: MOODS.servicesCompany,
    build() {
      const mood = MOODS.servicesCompany;
      return {
        title: 'شركة رؤية لتصميم وتطوير التطبيقات',
        slug: 'home',
        components: [
          make('header', moodProps(mood, '#FFFFFF', { logoText: 'رؤية' })),
          make('hero', moodProps(mood, mood.bg, {
            title: 'نصمم ونطوّر تطبيقك من الفكرة حتى الإطلاق',
            subtitle: 'شركة رؤية متخصصة في تصميم وتطوير تطبيقات الجوال والمواقع والمتاجر الإلكترونية، بفريق محترف وأسعار واضحة ومواعيد تسليم ملتزم بها.',
            primaryBtnText: 'اطلب عرض سعر مجاني',
          })),
          make('services', moodProps(mood, '#FFFFFF', {
            items: [
              { title: 'تطوير تطبيقات الجوال', text: 'تطبيقات أندرويد وآيفون بأداء عالٍ وتجربة استخدام سلسة، من التصميم حتى النشر على المتاجر.' },
              { title: 'تصميم وتطوير المواقع', text: 'مواقع شركات سريعة وآمنة بتصميم عصري يعكس هوية علامتك ويحوّل الزوار إلى عملاء.' },
              { title: 'المتاجر الإلكترونية', text: 'متاجر متكاملة مع بوابات الدفع والشحن وإدارة المنتجات والطلبات من لوحة تحكم واحدة.' },
            ],
          })),
          make('features', moodProps(mood, mood.bg)),
          make('pricing', moodProps(mood, '#FFFFFF', {
            title: 'باقات تبدأ منها',
            subtitle: 'أسعار بداية واضحة، والسعر النهائي يتحدد حسب تفاصيل مشروعك',
          })),
          make('testimonials', moodProps(mood, mood.bg)),
          make('faq', moodProps(mood, '#FFFFFF')),
          make('contact', moodProps(mood, mood.bg)),
          make('footer', footerProps(mood, { logoText: 'رؤية', copyright: '© 2026 شركة رؤية. جميع الحقوق محفوظة.' })),
        ],
      };
    },
  },
  {
    id: 'store',
    name: 'متجر',
    sector: 'تجارة ومتاجر',
    description: 'صفحة متجر إلكتروني: قسم رئيسي ومنتجات ومميزات وآراء عملاء وأسئلة شائعة.',
    mood: MOODS.store,
    build() {
      const mood = MOODS.store;
      return {
        title: 'متجرنا الإلكتروني',
        slug: 'store',
        components: [
          make('header', moodProps(mood, '#FFFFFF', {
            logoText: 'متجرنا',
            ctaText: 'تصفح المنتجات',
            ctaUrl: '#products',
            links: [
              { label: 'الرئيسية', url: '#' },
              { label: 'المنتجات', url: '#products' },
              { label: 'لماذا نحن؟', url: '#features' },
              { label: 'تواصل معنا', url: '#contact' },
            ],
          })),
          make('hero', moodProps(mood, mood.bg, {
            title: 'منتجات مختارة بعناية، وتوصيل سريع لباب بيتك',
            subtitle: 'تسوق من تشكيلة واسعة بأسعار منافسة، مع دفع آمن وإمكانية الاستبدال والاسترجاع خلال 14 يوماً.',
            primaryBtnText: 'تسوق الآن',
            primaryBtnUrl: '#products',
            secondaryBtnText: 'اكتشف العروض',
            image: placeholderImage(2),
          })),
          make('products', moodProps(mood, '#FFFFFF', {
            items: [
              { name: 'سماعات لاسلكية', price: '249 ر.س', oldPrice: '349 ر.س', image: placeholderImage(1), btnText: 'أضف إلى السلة', btnUrl: '#' },
              { name: 'ساعة ذكية', price: '399 ر.س', oldPrice: '', image: placeholderImage(3), btnText: 'أضف إلى السلة', btnUrl: '#' },
              { name: 'حقيبة ظهر عصرية', price: '179 ر.س', oldPrice: '229 ر.س', image: placeholderImage(0), btnText: 'أضف إلى السلة', btnUrl: '#' },
            ],
          })),
          make('features', moodProps(mood, mood.bg, {
            title: 'لماذا تتسوق من عندنا؟',
            items: [
              { title: 'شحن سريع', text: 'نوصل طلبك خلال يومين إلى أربعة أيام عمل داخل المملكة.' },
              { title: 'دفع آمن', text: 'ادفع بالبطاقة أو عند الاستلام بكل راحة وأمان.' },
              { title: 'استبدال واسترجاع', text: 'غيّرت رأيك؟ الاستبدال والاسترجاع متاحان خلال 14 يوماً.' },
              { title: 'دعم على مدار الساعة', text: 'فريقنا جاهز للرد على استفساراتك في أي وقت.' },
            ],
          })),
          make('testimonials', moodProps(mood, '#FFFFFF', {
            title: 'ماذا قال متسوقونا؟',
            items: [
              { text: 'وصلني الطلب أسرع مما توقعت، والتغليف كان ممتازاً. تجربة تستحق التكرار.', name: 'نورة القحطاني', role: 'عميلة دائمة' },
              { text: 'الأسعار منافسة والجودة عالية، وخدمة العملاء ردت عليّ خلال دقائق.', name: 'خالد المطيري', role: 'اشترى سماعات لاسلكية' },
              { text: 'طلبت هدية لوالدتي ووصلت في موعدها بالضبط. شكراً لكم.', name: 'ريم الحربي', role: 'عميلة جديدة' },
            ],
          })),
          make('faq', moodProps(mood, mood.bg, {
            items: [
              { question: 'كم تستغرق مدة التوصيل؟', answer: 'من يومين إلى أربعة أيام عمل داخل المملكة، وتظهر مدة التوصيل المتوقعة عند إتمام الطلب.' },
              { question: 'هل الدفع عند الاستلام متاح؟', answer: 'نعم، يمكنك الدفع عند الاستلام أو بالبطاقة البنكية أو عبر المحافظ الإلكترونية.' },
              { question: 'كيف أستبدل منتجاً؟', answer: 'تواصل معنا خلال 14 يوماً من الاستلام وسنرتب الاستبدال أو الاسترجاع بدون تعقيد.' },
            ],
          })),
          make('contact', moodProps(mood, '#FFFFFF', { title: 'عندك سؤال؟ تواصل معنا' })),
          make('footer', footerProps(mood, { logoText: 'متجرنا', copyright: '© 2026 متجرنا. جميع الحقوق محفوظة.' })),
        ],
      };
    },
  },
  {
    id: 'clinic',
    name: 'عيادة طبية',
    sector: 'صحة وعيادات',
    description: 'صفحة عيادة طبية كاملة: تخصصات وأسعار كشف وفريق طبي ومقالات صحية وحجز مواعيد.',
    mood: MOODS.clinic,
    build() {
      const mood = MOODS.clinic;
      return {
        title: 'عيادة النور الطبية',
        slug: 'clinic',
        components: [
          make('header', moodProps(mood, '#FFFFFF', {
            logoText: 'عيادة النور',
            ctaText: 'احجز موعدك',
            ctaUrl: '#booking',
            links: [
              { label: 'الرئيسية', url: '#' },
              { label: 'تخصصاتنا', url: '#services' },
              { label: 'الأسعار', url: '#prices' },
              { label: 'أطباؤنا', url: '#team' },
              { label: 'احجز موعدك', url: '#booking' },
            ],
          })),
          make('hero', moodProps(mood, mood.bg, {
            title: 'رعاية طبية قريبة منك، وحجز موعدك في دقائق',
            subtitle: 'عيادة النور الطبية تقدم خدمات الأسنان والجلدية والأطفال والباطنة، مع مواعيد منظمة وفريق طبي يشرح لك خطة العلاج بوضوح قبل أن تبدأ.',
            primaryBtnText: 'احجز موعدك الآن',
            primaryBtnUrl: '#booking',
            secondaryBtnText: 'تعرف على التخصصات',
            secondaryBtnUrl: '#services',
            image: placeholderImage(1),
          })),
          make('stats', moodProps(mood, '#FFFFFF', {
            title: 'أرقام تهمك عن العيادة',
            subtitle: 'نحرص على مواعيد دقيقة ومتابعة واضحة لحالتك من أول زيارة',
            items: [
              { value: '4', label: 'تخصصات طبية', note: 'أسنان وجلدية وأطفال وباطنة' },
              { value: '12', label: 'طبيباً وطبيبة', note: 'بخبرات متنوعة' },
              { value: '6', label: 'أيام عمل أسبوعياً', note: 'من السبت إلى الخميس' },
              { value: '30 دقيقة', label: 'متوسط مدة الكشف', note: 'حسب الحالة والتخصص' },
            ],
          })),
          make('services', moodProps(mood, mood.bg, {
            title: 'تخصصاتنا الطبية',
            subtitle: 'اختر التخصص المناسب واحجز موعدك مع الطبيب المختص',
            items: [
              { title: 'طب الأسنان', text: 'فحص وتنظيف وحشوات وعلاج عصب وتركيبات، مع شرح واضح لخطة العلاج والتكلفة قبل البدء.' },
              { title: 'الجلدية', text: 'تشخيص وعلاج مشكلات الجلد والشعر، وجلسات عناية طبية بإشراف مختص.' },
              { title: 'طب الأطفال', text: 'متابعة نمو طفلك والتطعيمات وعلاج الأمراض الشائعة في بيئة مريحة للأطفال.' },
              { title: 'الباطنة', text: 'تشخيص ومتابعة الأمراض الباطنية المزمنة مثل السكري وضغط الدم، مع فحوصات دورية.' },
            ],
          })),
          make('price-list', moodProps(mood, '#FFFFFF', {
            title: 'أسعار الكشف والخدمات',
            subtitle: 'أسعار واضحة قبل الحجز، وتتأكد التكلفة النهائية بعد الكشف حسب حالتك',
            note: 'الأسعار بالريال السعودي ولا تشمل ضريبة القيمة المضافة إن وجدت، ويمكنك تعديلها من إعدادات المكون.',
            items: [
              { name: 'كشف أسنان', description: 'فحص شامل للأسنان واللثة مع خطة علاج مكتوبة', price: '100 ر.س', badge: '' },
              { name: 'تنظيف وتلميع الأسنان', description: 'إزالة الجير والتلميع في جلسة واحدة', price: '150 ر.س', badge: 'جلسة واحدة' },
              { name: 'استشارة جلدية', description: 'تشخيص مشكلات الجلد والشعر ووصفة علاج', price: '150 ر.س', badge: '' },
              { name: 'كشف أطفال', description: 'فحص عام ومتابعة نمو وتطعيمات', price: '100 ر.س', badge: '' },
              { name: 'كشف باطنة', description: 'فحص ومتابعة للأمراض الباطنية مع طلب الفحوصات اللازمة', price: '120 ر.س', badge: '' },
              { name: 'تحليل سكر صائم', description: 'فحص مخبري سريع مع شرح النتيجة', price: '40 ر.س', badge: 'نتيجة سريعة' },
            ],
          })),
          make('team', moodProps(mood, mood.bg, {
            title: 'تعرف على أطبائنا',
            subtitle: 'فريق طبي يشرح لك حالتك بلغة بسيطة ويتابع معك خطوة بخطوة',
            items: [
              { photo: placeholderImage(0), name: 'د. سارة الأحمدي', role: 'طبيبة أسنان', bio: 'تهتم بعلاج الأسنان بدون ألم وبشرح خطة العلاج قبل البدء.' },
              { photo: placeholderImage(1), name: 'د. خالد العمري', role: 'أخصائي جلدية', bio: 'يعالج مشكلات الجلد والشعر ويتابع نتائج العلاج دورياً.' },
              { photo: placeholderImage(2), name: 'د. منى الحربي', role: 'طبيبة أطفال', bio: 'تتابع نمو الأطفال وتطعيماتهم وتجيب عن أسئلة الأمهات بصبر.' },
              { photo: placeholderImage(3), name: 'د. عمر الشريف', role: 'طبيب باطنة', bio: 'يتابع حالات السكري والضغط ويضع خطط متابعة دورية واضحة.' },
            ],
          })),
          make('articles', moodProps(mood, '#FFFFFF', {
            title: 'نصائح صحية من أطبائنا',
            subtitle: 'مقالات قصيرة تساعدك على العناية بصحتك وصحة أسرتك',
            dataSource: 'database',
            model: 'articles',
            limit: 3,
            order: 'latest',
            buttonText: 'اقرأ النصيحة',
          })),
          make('booking', moodProps(mood, mood.bg, {
            title: 'احجز موعدك',
            subtitle: 'اختر الخدمة والموعد المناسب، وسنؤكد حجزك برسالة أو اتصال',
            action: '/bookings',
            btnText: 'تأكيد الحجز',
            services: [
              { name: 'كشف أسنان' },
              { name: 'تنظيف وتلميع' },
              { name: 'استشارة جلدية' },
              { name: 'كشف أطفال' },
            ],
          })),
          make('testimonials', moodProps(mood, '#FFFFFF', {
            title: 'ماذا قال مراجعونا؟',
            subtitle: 'آراء من مرضى زاروا العيادة',
            items: [
              { text: 'حجزت موعد أسنان ووصلت في وقتي، والطبيبة شرحت لي كل خطوة قبل العلاج. تجربة منظمة ومريحة.', name: 'أبو فهد', role: 'مراجع أسنان' },
              { text: 'موعد طفلي كان دقيقاً، والطبيبة تعاملت معه بهدوء. شكراً على حسن الاستقبال.', name: 'أم ليلى', role: 'مراجعة أطفال' },
              { text: 'الأسعار واضحة من البداية، ولم تظهر أي تكلفة إضافية مفاجئة بعد الكشف.', name: 'محمد القحطاني', role: 'مراجع جلدية' },
            ],
          })),
          make('faq', moodProps(mood, mood.bg, {
            title: 'أسئلة شائعة عن الحجز والزيارة',
            subtitle: 'إجابات سريعة عن الحجز والتأمين وزيارتك الأولى',
            items: [
              { question: 'كيف أحجز موعداً؟', answer: 'اختر الخدمة من نموذج الحجز في هذه الصفحة وحدد اليوم والوقت المناسبين، وسنؤكد الموعد برسالة نصية أو اتصال.' },
              { question: 'هل يمكنني إلغاء الموعد أو تأجيله؟', answer: 'نعم، يمكنك الإلغاء أو التأجيل قبل الموعد بثلاث ساعات على الأقل بالتواصل مع الاستقبال.' },
              { question: 'هل تقبلون التأمين الطبي؟', answer: 'نتعامل مع عدد من شركات التأمين، يرجى التأكد من تغطية تأمينك عند الحجز أو عند الاستقبال.' },
              { question: 'ماذا أحضر معي في أول زيارة؟', answer: 'احضر بطاقة الهوية أو الإقامة، وأي تقارير أو تحاليل سابقة إن وجدت، وقائمة بالأدوية التي تستخدمها حالياً.' },
            ],
          })),
          make('footer', footerProps(mood, {
            logoText: 'عيادة النور الطبية',
            about: 'عيادة طبية تقدم خدمات الأسنان والجلدية والأطفال والباطنة، مع حجز مواعيد منظم ومتابعة واضحة لكل حالة.',
            copyright: '© 2026 عيادة النور الطبية. جميع الحقوق محفوظة.',
            links: [
              { label: 'تخصصاتنا', url: '#services' },
              { label: 'الأسعار', url: '#prices' },
              { label: 'حجز موعد', url: '#booking' },
              { label: 'الأسئلة الشائعة', url: '#faq' },
            ],
          })),
        ],
      };
    },
  },
  {
    id: 'restaurant',
    name: 'مطعم وكافيه',
    sector: 'مطاعم وكافيهات',
    description: 'صفحة مطعم وكافيه: قائمة طعام بالأسعار وصور أطباق وحجز طاولات وأسئلة شائعة.',
    mood: MOODS.restaurant,
    build() {
      const mood = MOODS.restaurant;
      return {
        title: 'مطعم دار الضيافة',
        slug: 'restaurant',
        components: [
          make('header', moodProps(mood, '#FFFFFF', {
            logoText: 'دار الضيافة',
            ctaText: 'احجز طاولة',
            ctaUrl: '#booking',
            links: [
              { label: 'الرئيسية', url: '#' },
              { label: 'قائمة الطعام', url: '#menu' },
              { label: 'الصور', url: '#gallery' },
              { label: 'احجز طاولة', url: '#booking' },
              { label: 'الأسئلة', url: '#faq' },
            ],
          })),
          make('hero', moodProps(mood, mood.bg, {
            title: 'أطباق شرقية وعالمية في أجواء عائلية دافئة',
            subtitle: 'في مطعم دار الضيافة نقدم أطباقاً محضرة يومياً بمكونات طازجة، مع جلسات عائلية مريحة وخدمة توصيل داخل الحي والأحياء المجاورة.',
            primaryBtnText: 'احجز طاولة',
            primaryBtnUrl: '#booking',
            secondaryBtnText: 'تصفح قائمة الطعام',
            secondaryBtnUrl: '#menu',
            image: placeholderImage(3),
          })),
          make('price-list', moodProps(mood, '#FFFFFF', {
            title: 'قائمة الطعام',
            subtitle: 'أطباق رئيسية ومشروبات وحلويات، وتتغير القائمة موسمياً حسب توفر المكونات',
            note: 'الأسعار بالريال السعودي. أخبرنا عند الطلب إن كان لديك حساسية من أي مكون.',
            items: [
              { name: 'كبسة دجاج', description: 'أرز بسمتي متبل يقدم مع دجاج محمر وصوص حار', price: '35 ر.س', badge: 'طبق اليوم' },
              { name: 'مندي لحم', description: 'لحم مطهو ببطء يقدم مع أرز مدخن ومكسرات', price: '65 ر.س', badge: '' },
              { name: 'برجر لحم', description: 'لحم بقري مشوي مع جبن وخضار طازجة وبطاطس مقلية', price: '28 ر.س', badge: '' },
              { name: 'سلطة فتوش', description: 'خضار موسمية مع خبز محمص وصوص الليمون والسماق', price: '18 ر.س', badge: 'خفيف' },
              { name: 'عصير برتقال طازج', description: 'يعصر عند الطلب بدون سكر مضاف', price: '12 ر.س', badge: '' },
              { name: 'كنافة نابلسية', description: 'كنافة بالجبن تقدم ساخنة مع قطر خفيف', price: '20 ر.س', badge: 'حلوى' },
            ],
          })),
          make('gallery', moodProps(mood, mood.bg, {
            title: 'من أجواء المطعم وأطباقنا',
            subtitle: 'صور من الصالة والمطبخ وبعض الأطباق',
            columns: '3',
            items: [
              { image: placeholderImage(0), caption: 'كبسة الدجاج', link: '#' },
              { image: placeholderImage(1), caption: 'جلسات عائلية', link: '#' },
              { image: placeholderImage(2), caption: 'مندي اللحم', link: '#' },
              { image: placeholderImage(3), caption: 'ركن الحلويات', link: '#' },
              { image: placeholderImage(0), caption: 'عصائر طازجة', link: '#' },
              { image: placeholderImage(1), caption: 'صالة الطعام', link: '#' },
            ],
          })),
          make('features', moodProps(mood, '#FFFFFF', {
            title: 'لماذا يزورنا ضيوفنا؟',
            subtitle: 'تفاصيل صغيرة نهتم بها في كل طلب',
            items: [
              { title: 'توصيل ساخن', text: 'نوصل طلبك داخل الحي والأحياء المجاورة في عبوات تحفظ الحرارة.' },
              { title: 'مكونات طازجة', text: 'نختار الخضار واللحوم يومياً ونحضر الأطباق عند الطلب.' },
              { title: 'جلسات عائلية', text: 'صالة واسعة وجلسات خاصة للعائلات والمناسبات الصغيرة.' },
              { title: 'طلبات مناسبات', text: 'نجهز طلبات العزائم والمناسبات بكميات تناسب عدد ضيوفك.' },
            ],
          })),
          make('stats', moodProps(mood, mood.bg, {
            title: 'دار الضيافة في أرقام',
            subtitle: 'معلومات سريعة عن المطعم وخدماته',
            items: [
              { value: '+40', label: 'طبقاً في القائمة', note: 'شرقي وعالمي' },
              { value: '12 ساعة', label: 'عمل يومياً', note: 'من 11 صباحاً حتى 11 مساءً' },
              { value: '45 دقيقة', label: 'متوسط وقت التوصيل', note: 'داخل نطاق التوصيل' },
              { value: '120', label: 'مقعداً في الصالة', note: 'جلسات عائلية وفردية' },
            ],
          })),
          make('testimonials', moodProps(mood, '#FFFFFF', {
            title: 'ماذا قال ضيوفنا؟',
            subtitle: 'آراء من ضيوف زارونا أو طلبوا توصيلاً',
            items: [
              { text: 'الكبسة طعمها قريب من طبخ البيت، والخدمة سريعة حتى في وقت الذروة.', name: 'عبدالله المطيري', role: 'ضيف دائم' },
              { text: 'حجزنا طاولة عائلية في نهاية الأسبوع وكانت الجلسة مريحة والطلب وصل ساخناً.', name: 'سارة الدوسري', role: 'ضيفة' },
              { text: 'طلبت توصيلاً ووصل في الوقت المتوقع، والتغليف مرتب.', name: 'فيصل الحربي', role: 'طلب توصيل' },
            ],
          })),
          make('booking', moodProps(mood, mood.bg, {
            title: 'احجز طاولة',
            subtitle: 'اختر نوع الحجز والموعد، وسنؤكد الحجز باتصال قصير',
            action: '/bookings',
            btnText: 'تأكيد حجز الطاولة',
            services: [
              { name: 'غداء' },
              { name: 'عشاء' },
              { name: 'مناسبة خاصة' },
            ],
          })),
          make('faq', moodProps(mood, '#FFFFFF', {
            title: 'أسئلة شائعة',
            subtitle: 'إجابات عن الحجز والجلسات والتوصيل',
            items: [
              { question: 'هل يلزم الحجز قبل الحضور؟', answer: 'الحجز اختياري في الأيام العادية، وننصح به في نهاية الأسبوع وأوقات الذروة لضمان طاولة.' },
              { question: 'هل توجد جلسات عائلية؟', answer: 'نعم، تتوفر جلسات عائلية وصالة عامة، ويمكنك اختيار نوع الجلسة عند الحجز.' },
              { question: 'ما نطاق التوصيل؟', answer: 'نوصل داخل الحي والأحياء المجاورة، وتظهر رسوم التوصيل والمدة المتوقعة عند الطلب.' },
              { question: 'هل يمكن تجهيز طلب لمناسبة؟', answer: 'نعم، تواصل معنا قبل المناسبة بيوم على الأقل وسنجهز قائمة تناسب عدد الضيوف وميزانيتك.' },
            ],
          })),
          make('footer', footerProps(mood, {
            logoText: 'مطعم دار الضيافة',
            about: 'مطعم وكافيه يقدم أطباقاً شرقية وعالمية بمكونات طازجة، مع جلسات عائلية وحجز طاولات وتوصيل.',
            copyright: '© 2026 مطعم دار الضيافة. جميع الحقوق محفوظة.',
            links: [
              { label: 'قائمة الطعام', url: '#menu' },
              { label: 'الصور', url: '#gallery' },
              { label: 'حجز طاولة', url: '#booking' },
              { label: 'الأسئلة الشائعة', url: '#faq' },
            ],
          })),
        ],
      };
    },
  },
  {
    id: 'real-estate',
    name: 'عقارات',
    sector: 'عقارات',
    description: 'صفحة شركة عقارية: عقارات مميزة وخدمات بيع وشراء وخطوات شراء وحجز معاينات.',
    mood: MOODS.realEstate,
    build() {
      const mood = MOODS.realEstate;
      return {
        title: 'شركة الأفق العقارية',
        slug: 'real-estate',
        components: [
          make('header', moodProps(mood, '#FFFFFF', {
            logoText: 'الأفق العقارية',
            ctaText: 'احجز معاينة',
            ctaUrl: '#booking',
            links: [
              { label: 'الرئيسية', url: '#' },
              { label: 'عقارات مميزة', url: '#products' },
              { label: 'خدماتنا', url: '#services' },
              { label: 'خطوات الشراء', url: '#steps' },
              { label: 'حجز معاينة', url: '#booking' },
            ],
          })),
          make('hero', moodProps(mood, mood.bg, {
            title: 'نجد لك عقاراً يناسب سكنك أو استثمارك',
            subtitle: 'شركة الأفق العقارية تساعدك في بيع وشراء وإدارة العقارات السكنية والتجارية، مع معاينات منظمة ومعلومات واضحة عن كل عقار قبل القرار.',
            primaryBtnText: 'احجز معاينة عقار',
            primaryBtnUrl: '#booking',
            secondaryBtnText: 'تصفح العقارات المميزة',
            secondaryBtnUrl: '#products',
            image: placeholderImage(0),
          })),
          make('stats', moodProps(mood, '#FFFFFF', {
            title: 'خبرتنا في السوق العقاري',
            subtitle: 'أرقام توضح حجم عملنا وتغطيتنا داخل المدينة',
            items: [
              { value: '+180', label: 'عقاراً تم بيعه أو تأجيره', note: 'سكني وتجاري' },
              { value: '9', label: 'أحياء نغطيها', note: 'داخل المدينة' },
              { value: '14 يوماً', label: 'متوسط مدة البيع', note: 'حسب نوع العقار والسعر' },
              { value: '6', label: 'مستشارين عقاريين', note: 'يتابعون معك حتى الإفراغ' },
            ],
          })),
          make('products', moodProps(mood, mood.bg, {
            title: 'عقارات مميزة للبيع',
            subtitle: 'نماذج من العقارات المتاحة حالياً، وتتحدث القائمة حسب التوفر',
            dataSource: 'manual',
            items: [
              { name: 'شقة ثلاث غرف في حي الياسمين', price: '650,000 ر.س', oldPrice: '', image: placeholderImage(1), btnText: 'عرض التفاصيل', btnUrl: '#booking' },
              { name: 'فيلا دوبلكس في حي النرجس', price: '1,850,000 ر.س', oldPrice: '', image: placeholderImage(2), btnText: 'عرض التفاصيل', btnUrl: '#booking' },
              { name: 'مكتب إداري في طريق الملك فهد', price: '1,200,000 ر.س', oldPrice: '', image: placeholderImage(3), btnText: 'عرض التفاصيل', btnUrl: '#booking' },
            ],
          })),
          make('services', moodProps(mood, '#FFFFFF', {
            title: 'خدماتنا العقارية',
            subtitle: 'خدمات للبائع والمشتري ومالك العقار المؤجر',
            items: [
              { title: 'بيع العقارات', text: 'نسوق عقارك للمشترين المهتمين ونرتب المعاينات ونتابع التفاوض حتى إتمام البيع.' },
              { title: 'شراء العقارات', text: 'نبحث لك عن عقار يناسب ميزانيتك واحتياجك ونرافقك في المعاينة والتفاوض.' },
              { title: 'إدارة الأملاك', text: 'ندير عقارك المؤجر من تحصيل الإيجار والصيانة الدورية إلى تقارير واضحة للمالك.' },
              { title: 'تقييم العقارات', text: 'نقدر قيمة عقارك السوقية بناءً على موقع العقار ومواصفاته وصفقات مشابهة قريبة.' },
            ],
          })),
          make('steps', moodProps(mood, mood.bg, {
            title: 'خطوات الشراء معنا',
            subtitle: 'من أول اتصال حتى استلام صك العقار',
            items: [
              { title: 'حدد احتياجك', text: 'أخبرنا بنوع العقار والحي والميزانية، وسنقترح عليك خيارات مناسبة.' },
              { title: 'عاين العقار', text: 'نرتب موعد معاينة في وقت يناسبك ونزودك بتفاصيل العقار كاملة.' },
              { title: 'تفاوض واتفق', text: 'نساعدك في التفاوض على السعر وشروط الدفع حتى الوصول لاتفاق واضح.' },
              { title: 'أفرغ واستلم', text: 'نتابع إجراءات الإفراغ ونقل الملكية حتى تستلم عقارك رسمياً.' },
            ],
          })),
          make('team', moodProps(mood, '#FFFFFF', {
            title: 'مستشارونا العقاريون',
            subtitle: 'فريق يعرف أحياء المدينة ويساعدك على قرار مدروس',
            items: [
              { photo: placeholderImage(0), name: 'ماجد السبيعي', role: 'مستشار مبيعات سكنية', bio: 'يتابع الشقق والفلل في الأحياء الشمالية ويرتب المعاينات.' },
              { photo: placeholderImage(1), name: 'ريم العتيبي', role: 'مستشارة استثمار عقاري', bio: 'تساعد المستثمرين على مقارنة العوائد والمخاطر قبل الشراء.' },
              { photo: placeholderImage(2), name: 'طارق الحمدان', role: 'مدير إدارة الأملاك', bio: 'يشرف على العقارات المؤجرة والصيانة وتقارير الملاك.' },
            ],
          })),
          make('testimonials', moodProps(mood, mood.bg, {
            title: 'ماذا قال عملاؤنا؟',
            subtitle: 'آراء من مشترين وبائعين وملاك عقارات',
            items: [
              { text: 'المستشار رتب لي ثلاث معاينات في يوم واحد، وساعدني على التفاوض حتى وصلنا لسعر مناسب.', name: 'خالد الشمري', role: 'اشترى شقة' },
              { text: 'بعت فيلتي عن طريقهم، وكانت المتابعة واضحة من التسويق حتى الإفراغ.', name: 'أبو ناصر', role: 'باع فيلا' },
              { text: 'يديرون عمارتي منذ سنة، والتقارير الشهرية تصلني في موعدها.', name: 'سعاد القاضي', role: 'مالكة عقار' },
            ],
          })),
          make('booking', moodProps(mood, '#FFFFFF', {
            title: 'احجز معاينة عقار',
            subtitle: 'اختر نوع المعاينة والموعد المناسب، وسيتواصل معك المستشار للتأكيد',
            action: '/bookings',
            btnText: 'تأكيد المعاينة',
            services: [
              { name: 'معاينة شقة' },
              { name: 'معاينة فيلا' },
              { name: 'معاينة مكتب' },
              { name: 'استشارة بيع عقار' },
            ],
          })),
          make('footer', footerProps(mood, {
            logoText: 'شركة الأفق العقارية',
            about: 'شركة عقارية تساعدك في بيع وشراء وإدارة العقارات السكنية والتجارية بمعلومات واضحة ومتابعة حتى إتمام الصفقة.',
            copyright: '© 2026 شركة الأفق العقارية. جميع الحقوق محفوظة.',
            links: [
              { label: 'عقارات مميزة', url: '#products' },
              { label: 'خدماتنا', url: '#services' },
              { label: 'خطوات الشراء', url: '#steps' },
              { label: 'حجز معاينة', url: '#booking' },
            ],
          })),
        ],
      };
    },
  },
  {
    id: 'courses',
    name: 'منصة دورات تعليمية',
    sector: 'تعليم ودورات',
    description: 'صفحة منصة دورات تعليمية: دورات بالأسعار ورحلة تعلم ومدربون وباقات اشتراك واستشارة مجانية.',
    mood: MOODS.courses,
    build() {
      const mood = MOODS.courses;
      return {
        title: 'منصة مهارات للتعليم',
        slug: 'courses',
        components: [
          make('header', moodProps(mood, '#FFFFFF', {
            logoText: 'منصة مهارات',
            ctaText: 'استشارة مجانية',
            ctaUrl: '#booking',
            links: [
              { label: 'الرئيسية', url: '#' },
              { label: 'الدورات', url: '#products' },
              { label: 'لماذا نحن', url: '#features' },
              { label: 'الباقات', url: '#pricing' },
              { label: 'استشارة مجانية', url: '#booking' },
            ],
          })),
          make('hero', moodProps(mood, mood.bg, {
            title: 'طوّر مهاراتك بدورات عملية من أي مكان',
            subtitle: 'منصة مهارات تقدم دورات في البرمجة والتسويق وإدارة الأعمال، بدروس مسجلة ومشاريع تطبيقية وشهادات إتمام، وتتعلم بالوتيرة التي تناسبك.',
            primaryBtnText: 'تصفح الدورات',
            primaryBtnUrl: '#products',
            secondaryBtnText: 'احجز استشارة مجانية',
            secondaryBtnUrl: '#booking',
            image: placeholderImage(2),
          })),
          make('stats', moodProps(mood, '#FFFFFF', {
            title: 'منصة مهارات في أرقام',
            subtitle: 'أرقام عن طلابنا ودوراتنا وشهاداتنا',
            items: [
              { value: '+4,500', label: 'طالب وطالبة', note: 'من دول عربية مختلفة' },
              { value: '60', label: 'دورة تدريبية', note: 'في مجالات متعددة' },
              { value: '+1,200', label: 'شهادة إتمام', note: 'صدرت للطلاب' },
              { value: '40', label: 'مدرباً ومدربة', note: 'بخبرات عملية' },
            ],
          })),
          make('products', moodProps(mood, mood.bg, {
            title: 'دورات مختارة لك',
            subtitle: 'دورات عملية بمشاريع تطبيقية، وتشمل شهادة إتمام عند إنهاء الدورة',
            dataSource: 'manual',
            items: [
              { name: 'دورة تطوير الويب للمبتدئين', price: '299 ر.س', oldPrice: '449 ر.س', image: placeholderImage(1), btnText: 'سجّل الآن', btnUrl: '#booking' },
              { name: 'دورة التسويق الرقمي العملي', price: '249 ر.س', oldPrice: '', image: placeholderImage(2), btnText: 'سجّل الآن', btnUrl: '#booking' },
              { name: 'دورة إدارة المشاريع', price: '349 ر.س', oldPrice: '499 ر.س', image: placeholderImage(3), btnText: 'سجّل الآن', btnUrl: '#booking' },
            ],
          })),
          make('features', moodProps(mood, '#FFFFFF', {
            title: 'لماذا تتعلم معنا؟',
            subtitle: 'طريقة تعلم عملية تناسب وقتك وهدفك',
            items: [
              { title: 'دروس عملية', text: 'كل دورة تتضمن مشاريع وتطبيقات عملية تثبت ما تعلمته.' },
              { title: 'تعلم بوقتك', text: 'الدروس مسجلة ويمكنك مشاهدتها في أي وقت ومن أي جهاز.' },
              { title: 'شهادة إتمام', text: 'تحصل على شهادة إتمام بعد إنهاء الدورة واجتياز تقييمها.' },
              { title: 'دعم المدرب', text: 'يمكنك طرح أسئلتك على المدرب داخل منصة الدورة.' },
            ],
          })),
          make('steps', moodProps(mood, mood.bg, {
            title: 'رحلة التعلم في المنصة',
            subtitle: 'أربع خطوات من اختيار الدورة حتى الشهادة',
            items: [
              { title: 'اختر الدورة', text: 'تصفح الدورات واقرأ محاور كل دورة ومتطلباتها قبل التسجيل.' },
              { title: 'سجل وابدأ', text: 'سجل في الدورة وابدأ الدروس مباشرة من حسابك.' },
              { title: 'طبق وتعلم', text: 'نفذ المشاريع العملية وشارك نتيجتك مع المدرب والطلاب.' },
              { title: 'احصل على الشهادة', text: 'أنهِ الدورة واجتز التقييم لتحصل على شهادة الإتمام.' },
            ],
          })),
          make('team', moodProps(mood, '#FFFFFF', {
            title: 'تعرف على مدربينا',
            subtitle: 'مدربون يشرحون بأمثلة عملية من سوق العمل',
            items: [
              { photo: placeholderImage(0), name: 'أ. ليلى حسن', role: 'مدربة تطوير الويب', bio: 'تشرح البرمجة بأمثلة عملية ومشاريع صغيرة متدرجة.' },
              { photo: placeholderImage(1), name: 'أ. يوسف ناصر', role: 'مدرب التسويق الرقمي', bio: 'يركز على الحملات العملية وقياس النتائج بالأرقام.' },
              { photo: placeholderImage(2), name: 'أ. هبة سامي', role: 'مدربة إدارة المشاريع', bio: 'تساعدك على تخطيط المشاريع ومتابعتها بأدوات بسيطة.' },
            ],
          })),
          make('pricing', moodProps(mood, mood.bg, {
            title: 'باقات الاشتراك',
            subtitle: 'اشترك في باقة وادخل كل الدورات، أو اشترِ دورة واحدة فقط',
            plans: [
              { name: 'دورة واحدة', price: '249', period: 'ر.س / للدورة', features: 'دخول كامل لدورة واحدة\nمشاريع تطبيقية\nشهادة إتمام\nدعم المدرب', btnText: 'ابدأ الآن', btnUrl: '#booking', featured: 'no' },
              { name: 'اشتراك شهري', price: '99', period: 'ر.س / شهرياً', features: 'دخول كل الدورات\nدورات جديدة كل شهر\nشهادات إتمام\nإلغاء في أي وقت', btnText: 'اشترك الآن', btnUrl: '#booking', featured: 'yes' },
              { name: 'اشتراك سنوي', price: '799', period: 'ر.س / سنوياً', features: 'دخول كل الدورات\nدورات جديدة كل شهر\nشهادات إتمام\nأولوية في دعم المدرب', btnText: 'اشترك الآن', btnUrl: '#booking', featured: 'no' },
            ],
          })),
          make('testimonials', moodProps(mood, '#FFFFFF', {
            title: 'ماذا قال طلابنا؟',
            subtitle: 'آراء من طلاب أكملوا دورات في المنصة',
            items: [
              { text: 'دورة الويب شرحها واضح والمشاريع ساعدتني على بناء أول موقع لي.', name: 'أحمد وليد', role: 'طالب تطوير ويب' },
              { text: 'أتعلم بعد العمل بساعة يومياً، والدروس القصيرة مناسبة لوقتي.', name: 'نور الهدى', role: 'طالبة تسويق رقمي' },
              { text: 'الاستشارة المجانية ساعدتني على اختيار الدورة المناسبة لهدفي.', name: 'سامر خليل', role: 'طالب إدارة مشاريع' },
            ],
          })),
          make('faq', moodProps(mood, mood.bg, {
            title: 'أسئلة شائعة عن الدورات',
            subtitle: 'إجابات عن الشهادات ومدة الوصول والاسترداد',
            items: [
              { question: 'هل الدورات مباشرة أم مسجلة؟', answer: 'الدورات مسجلة ويمكنك مشاهدتها في أي وقت، وتوجد جلسات أسئلة مباشرة في بعض الدورات.' },
              { question: 'هل أحصل على شهادة؟', answer: 'نعم، تحصل على شهادة إتمام بعد إنهاء دروس الدورة واجتياز تقييمها.' },
              { question: 'كم مدة الوصول للدورة؟', answer: 'عند شراء دورة واحدة يبقى وصولك لها دائماً، أما الاشتراك فيمنحك الدخول طوال مدة اشتراكك.' },
              { question: 'هل يمكنني استرداد مبلغي؟', answer: 'يمكنك طلب الاسترداد خلال 14 يوماً من الشراء إن لم تبدأ الدورة، حسب سياسة الاسترداد في المنصة.' },
            ],
          })),
          make('booking', moodProps(mood, '#FFFFFF', {
            title: 'احجز استشارة مجانية',
            subtitle: 'تحدث مع مستشار تعليمي يساعدك على اختيار الدورة المناسبة لهدفك ووقتك',
            action: '/bookings',
            btnText: 'احجز الاستشارة',
            services: [
              { name: 'استشارة اختيار دورة' },
              { name: 'استشارة مسار مهني' },
              { name: 'استشارة اشتراك شركات' },
            ],
          })),
          make('footer', footerProps(mood, {
            logoText: 'منصة مهارات',
            about: 'منصة تعليمية تقدم دورات عملية في البرمجة والتسويق وإدارة الأعمال، بدروس مسجلة ومشاريع تطبيقية وشهادات إتمام.',
            copyright: '© 2026 منصة مهارات. جميع الحقوق محفوظة.',
            links: [
              { label: 'الدورات', url: '#products' },
              { label: 'الباقات', url: '#pricing' },
              { label: 'استشارة مجانية', url: '#booking' },
              { label: 'الأسئلة الشائعة', url: '#faq' },
            ],
          })),
        ],
      };
    },
  },
  {
    id: 'salon',
    name: 'صالون تجميل',
    sector: 'جمال وعناية',
    description: 'صفحة صالون تجميل: خدمات وأسعار وصور أعمال وخبيرات تجميل وحجز مواعيد.',
    mood: MOODS.salon,
    build() {
      const mood = MOODS.salon;
      return {
        title: 'صالون لمسة جمال',
        slug: 'salon',
        components: [
          make('header', moodProps(mood, '#FFFFFF', {
            logoText: 'لمسة جمال',
            ctaText: 'احجزي موعدك',
            ctaUrl: '#booking',
            links: [
              { label: 'الرئيسية', url: '#' },
              { label: 'خدماتنا', url: '#prices' },
              { label: 'الصور', url: '#gallery' },
              { label: 'خبيراتنا', url: '#team' },
              { label: 'احجزي موعدك', url: '#booking' },
            ],
          })),
          make('hero', moodProps(mood, mood.bg, {
            title: 'عناية متكاملة بشعرك وبشرتك في مكان واحد',
            subtitle: 'صالون لمسة جمال يقدم خدمات قص الشعر والصبغة والعناية بالبشرة والمكياج، بمنتجات مناسبة لنوع شعرك وبشرتك وحجز منظم يوفر وقتك.',
            primaryBtnText: 'احجزي موعدك',
            primaryBtnUrl: '#booking',
            secondaryBtnText: 'تعرفي على الخدمات',
            secondaryBtnUrl: '#prices',
            image: placeholderImage(1),
          })),
          make('price-list', moodProps(mood, '#FFFFFF', {
            title: 'خدمات الصالون وأسعارها',
            subtitle: 'أسعار واضحة قبل الحجز، وتتأكد التكلفة حسب طول الشعر ونوع الخدمة',
            note: 'الأسعار بالريال السعودي. ننصح بالحجز المسبق في نهاية الأسبوع.',
            items: [
              { name: 'قص شعر', description: 'قص حسب رغبتك مع غسيل وتصفيف', price: '80 ر.س', badge: '' },
              { name: 'صبغة شعر', description: 'صبغة كاملة أو جذور بلون يناسب بشرتك', price: '250 ر.س', badge: 'حسب الطول' },
              { name: 'تنظيف بشرة', description: 'تنظيف عميق وترطيب يناسب نوع بشرتك', price: '180 ر.س', badge: '' },
              { name: 'مكياج مناسبات', description: 'مكياج سهرة ثابت يناسب إطلالتك', price: '300 ر.س', badge: 'بالحجز' },
              { name: 'بديكير ومنيكير', description: 'عناية كاملة بالأظافر واليدين والقدمين', price: '120 ر.س', badge: '' },
            ],
          })),
          make('gallery', moodProps(mood, mood.bg, {
            title: 'من أعمالنا وأجواء الصالون',
            subtitle: 'صور من الصالون ونماذج من تسريحات ومكياج عميلاتنا بعد موافقتهن',
            columns: '3',
            items: [
              { image: placeholderImage(0), caption: 'تسريحة سهرة', link: '#' },
              { image: placeholderImage(1), caption: 'صبغة شعر', link: '#' },
              { image: placeholderImage(2), caption: 'ركن العناية بالبشرة', link: '#' },
              { image: placeholderImage(3), caption: 'مكياج مناسبات', link: '#' },
              { image: placeholderImage(0), caption: 'قص وتجفيف', link: '#' },
              { image: placeholderImage(1), caption: 'أجواء الصالون', link: '#' },
            ],
          })),
          make('team', moodProps(mood, '#FFFFFF', {
            title: 'خبيرات التجميل',
            subtitle: 'فريق يهتم بذوقك وينصحك بما يناسب شعرك وبشرتك',
            items: [
              { photo: placeholderImage(0), name: 'ريم الشامسي', role: 'خبيرة قص وصبغة', bio: 'تتخصص في قصات الشعر الطويل والصبغات الطبيعية.' },
              { photo: placeholderImage(1), name: 'دانة الحربي', role: 'خبيرة عناية بالبشرة', bio: 'تختار جلسة التنظيف المناسبة لنوع بشرتك.' },
              { photo: placeholderImage(2), name: 'جود العتيبي', role: 'خبيرة مكياج', bio: 'تجهز إطلالات المناسبات والأعراس بهدوء ودقة.' },
            ],
          })),
          make('booking', moodProps(mood, mood.bg, {
            title: 'احجزي موعدك',
            subtitle: 'اختاري الخدمة والوقت المناسب، وسنؤكد حجزك برسالة قصيرة',
            action: '/bookings',
            btnText: 'تأكيد الحجز',
            services: [
              { name: 'قص شعر' },
              { name: 'صبغة شعر' },
              { name: 'تنظيف بشرة' },
              { name: 'مكياج مناسبات' },
            ],
          })),
          make('testimonials', moodProps(mood, '#FFFFFF', {
            title: 'ماذا قالت عميلاتنا؟',
            subtitle: 'آراء من عميلات جربن خدمات الصالون',
            items: [
              { text: 'قصيت شعري عند ريم وكانت النتيجة مثل ما طلبت بالضبط، والحجز كان سريعاً.', name: 'لينا محمد', role: 'عميلة قص شعر' },
              { text: 'جلسة تنظيف البشرة كانت مريحة، ونصحتني الخبيرة بروتين بسيط يناسب بشرتي.', name: 'هند السالم', role: 'عميلة عناية بالبشرة' },
              { text: 'مكياج زفافي ثبت طوال الحفل، وشكراً على الهدوء والدقة.', name: 'أميرة خالد', role: 'عميلة مكياج' },
            ],
          })),
          make('faq', moodProps(mood, mood.bg, {
            title: 'أسئلة شائعة',
            subtitle: 'إجابات عن الحجز والصبغة وباقات العرائس',
            items: [
              { question: 'هل يلزم الحجز المسبق؟', answer: 'الحجز المسبق يضمن وقتك، خاصة في نهاية الأسبوع ومواسم المناسبات، ويمكنك الحضور بدون حجز حسب التوفر.' },
              { question: 'كم تستغرق جلسة الصبغة؟', answer: 'تختلف حسب طول الشعر ولونه الحالي، وغالباً من ساعة ونصف إلى ثلاث ساعات.' },
              { question: 'هل توجد خدمة للعرائس؟', answer: 'نعم، تتوفر باقات عرائس تشمل الشعر والمكياج، وننصح بالحجز قبل المناسبة بأسبوعين على الأقل.' },
              { question: 'هل يمكنني إلغاء الحجز؟', answer: 'نعم، يمكنك الإلغاء أو التأجيل قبل الموعد بثلاث ساعات على الأقل.' },
            ],
          })),
          make('footer', footerProps(mood, {
            logoText: 'صالون لمسة جمال',
            about: 'صالون تجميل يقدم خدمات الشعر والبشرة والمكياج، مع حجز منظم ومنتجات تناسب نوع شعرك وبشرتك.',
            copyright: '© 2026 صالون لمسة جمال. جميع الحقوق محفوظة.',
            links: [
              { label: 'خدماتنا', url: '#prices' },
              { label: 'الصور', url: '#gallery' },
              { label: 'احجزي موعدك', url: '#booking' },
              { label: 'الأسئلة الشائعة', url: '#faq' },
            ],
          })),
        ],
      };
    },
  },
  {
    id: 'law-firm',
    name: 'مكتب محاماة واستشارات',
    sector: 'قانون واستشارات',
    description: 'صفحة مكتب محاماة واستشارات: مجالات ممارسة وخطوات عمل وفريق قانوني وحجز استشارات.',
    mood: MOODS.lawFirm,
    build() {
      const mood = MOODS.lawFirm;
      return {
        title: 'مكتب العدالة للمحاماة والاستشارات',
        slug: 'law',
        components: [
          make('header', moodProps(mood, '#FFFFFF', {
            logoText: 'مكتب العدالة',
            ctaText: 'احجز استشارة',
            ctaUrl: '#booking',
            links: [
              { label: 'الرئيسية', url: '#' },
              { label: 'مجالات الممارسة', url: '#services' },
              { label: 'كيف نعمل', url: '#steps' },
              { label: 'فريقنا', url: '#team' },
              { label: 'احجز استشارة', url: '#booking' },
            ],
          })),
          make('hero', moodProps(mood, mood.bg, {
            title: 'استشارات قانونية واضحة تحمي حقوقك',
            subtitle: 'مكتب العدالة للمحاماة والاستشارات يقدم خدمات قانونية للشركات والأفراد في قضايا الشركات والعقارات والأحوال الشخصية والعمل، بسرية تامة وشرح مبسط لخياراتك القانونية.',
            primaryBtnText: 'احجز استشارة',
            primaryBtnUrl: '#booking',
            secondaryBtnText: 'تعرف على مجالات الممارسة',
            secondaryBtnUrl: '#services',
            image: placeholderImage(0),
          })),
          make('stats', moodProps(mood, '#FFFFFF', {
            title: 'المكتب في أرقام',
            subtitle: 'معلومات سريعة عن خبرة المكتب وفريقه',
            items: [
              { value: '+15', label: 'عاماً من الممارسة', note: 'في المحاماة والاستشارات' },
              { value: '8', label: 'محامين ومستشارين', note: 'في تخصصات مختلفة' },
              { value: '4', label: 'مجالات ممارسة رئيسية', note: 'شركات وعقارات وأحوال وعمل' },
              { value: '48 ساعة', label: 'للرد على الاستشارات', note: 'في أيام العمل' },
            ],
          })),
          make('services', moodProps(mood, mood.bg, {
            title: 'مجالات الممارسة',
            subtitle: 'خدمات قانونية للشركات والأفراد في أربعة مجالات رئيسية',
            items: [
              { title: 'قانون الشركات', text: 'تأسيس الشركات وصياغة العقود والحوكمة والاندماج والاستحواذ.' },
              { title: 'القانون العقاري', text: 'نزاعات الملكية والإيجارات وعقود التطوير العقاري ونقل الملكية.' },
              { title: 'الأحوال الشخصية', text: 'قضايا الزواج والطلاق والحضانة والنفقة وتقسيم التركات.' },
              { title: 'القانون العمالي', text: 'عقود العمل والنزاعات العمالية وحقوق العامل وصاحب العمل.' },
            ],
          })),
          make('steps', moodProps(mood, '#FFFFFF', {
            title: 'كيف نعمل معك؟',
            subtitle: 'خطوات واضحة من أول استشارة حتى إغلاق القضية',
            items: [
              { title: 'استشارة أولى', text: 'نستمع لقضيتك ونراجع مستنداتك ونشرح لك الخيارات القانونية المتاحة.' },
              { title: 'دراسة القضية', text: 'ندرس الوقائع والأدلة ونضع خطة عمل بتكلفة ومدة متوقعة.' },
              { title: 'التنفيذ والمتابعة', text: 'نباشر الإجراءات ونطلعك على مستجدات قضيتك أولاً بأول.' },
              { title: 'الإغلاق والتوصيات', text: 'ننهي القضية ونزودك بتوصيات تحميك من تكرار النزاع مستقبلاً.' },
            ],
          })),
          make('team', moodProps(mood, mood.bg, {
            title: 'محامونا ومستشارونا',
            subtitle: 'فريق قانوني يتابع قضيتك بسرية واهتمام',
            items: [
              { photo: placeholderImage(0), name: 'المحامي فهد الراشد', role: 'شريك مؤسس — شركات', bio: 'يتولى قضايا الشركات والعقود التجارية والحوكمة.' },
              { photo: placeholderImage(1), name: 'المحامية نجلاء العمري', role: 'مستشارة أحوال شخصية', bio: 'تتولى قضايا الأسرة والحضانة والتركات بسرية واهتمام.' },
              { photo: placeholderImage(2), name: 'المستشار سامي الحربي', role: 'مستشار عقاري وعمالي', bio: 'يتابع النزاعات العقارية والعمالية وصياغة العقود.' },
            ],
          })),
          make('articles', moodProps(mood, '#FFFFFF', {
            title: 'مقالات قانونية تهمك',
            subtitle: 'شروحات مبسطة لحقوقك والتزاماتك في مواقف قانونية شائعة',
            dataSource: 'database',
            model: 'articles',
            limit: 3,
            order: 'latest',
            buttonText: 'اقرأ المقال',
          })),
          make('testimonials', moodProps(mood, mood.bg, {
            title: 'ماذا قال عملاؤنا؟',
            subtitle: 'آراء عن وضوح الاستشارة ومتابعة القضايا',
            items: [
              { text: 'راجعت عقود شركتي مع المكتب، وكانت الملاحظات واضحة وعملية.', name: 'مدير شركة تجارية', role: 'استشارة شركات' },
              { text: 'تعاملت المحامية مع قضيتي بسرية واحترام، وشرحت لي كل خطوة.', name: 'عميلة أحوال شخصية', role: 'قضية حضانة' },
              { text: 'أنجزوا مراجعة عقد الإيجار بسرعة ونبهوني لبنود مهمة لم أنتبه لها.', name: 'مالك عقار', role: 'استشارة عقارية' },
            ],
          })),
          make('faq', moodProps(mood, '#FFFFFF', {
            title: 'أسئلة شائعة',
            subtitle: 'إجابات عن السرية والأتعاب والاستشارة عن بعد',
            items: [
              { question: 'هل الاستشارة الأولى سرية؟', answer: 'نعم، جميع الاستشارات والمعلومات التي تشاركها معنا سرية ولا تُستخدم إلا لخدمة قضيتك.' },
              { question: 'كيف تُحسب أتعاب المحاماة؟', answer: 'تُحدد الأتعاب حسب نوع القضية وتعقيدها، وتُتفق عليها كتابة قبل بدء العمل بدون تكاليف مفاجئة.' },
              { question: 'ماذا أحضر في أول اجتماع؟', answer: 'احضر الهوية وجميع المستندات المتعلقة بقضيتك مثل العقود والمراسلات والأحكام السابقة إن وجدت.' },
              { question: 'هل يمكن الاستشارة عن بعد؟', answer: 'نعم، تتوفر الاستشارات الهاتفية والمرئية لمن لا يستطيع الحضور إلى المكتب.' },
            ],
          })),
          make('booking', moodProps(mood, mood.bg, {
            title: 'احجز استشارة قانونية',
            subtitle: 'اختر مجال الاستشارة والموعد المناسب، وسنتواصل معك للتأكيد بسرية تامة',
            action: '/bookings',
            btnText: 'تأكيد حجز الاستشارة',
            services: [
              { name: 'استشارة شركات' },
              { name: 'استشارة عقارية' },
              { name: 'استشارة أحوال شخصية' },
              { name: 'استشارة عمالية' },
            ],
          })),
          make('footer', footerProps(mood, {
            logoText: 'مكتب العدالة للمحاماة',
            about: 'مكتب محاماة واستشارات قانونية للشركات والأفراد، يقدم خدماته بسرية تامة وشرح مبسط للخيارات القانونية.',
            copyright: '© 2026 مكتب العدالة للمحاماة والاستشارات. جميع الحقوق محفوظة.',
            links: [
              { label: 'مجالات الممارسة', url: '#services' },
              { label: 'كيف نعمل', url: '#steps' },
              { label: 'احجز استشارة', url: '#booking' },
              { label: 'الأسئلة الشائعة', url: '#faq' },
            ],
          })),
        ],
      };
    },
  },
  {
    id: 'hotel',
    name: 'فندق وسياحة',
    sector: 'فنادق وسياحة',
    description: 'صفحة فندق: صور مرافق وغرف وأجنحة بالأسعار وخدمات إضافية وحجز إقامة.',
    mood: MOODS.hotel,
    build() {
      const mood = MOODS.hotel;
      return {
        title: 'فندق نسيم البحر',
        slug: 'hotel',
        components: [
          make('header', moodProps(mood, '#FFFFFF', {
            logoText: 'فندق نسيم البحر',
            ctaText: 'احجز إقامتك',
            ctaUrl: '#booking',
            links: [
              { label: 'الرئيسية', url: '#' },
              { label: 'الصور', url: '#gallery' },
              { label: 'الغرف', url: '#products' },
              { label: 'المرافق', url: '#features' },
              { label: 'احجز إقامتك', url: '#booking' },
            ],
          })),
          make('hero', moodProps(mood, mood.bg, {
            title: 'إقامة مريحة على البحر في قلب المدينة',
            subtitle: 'فندق نسيم البحر يوفر غرفاً وأجنحة مريحة ومرافق متكاملة للعائلات ورجال الأعمال، مع استقبال على مدار الساعة وخدمة غرف يومية.',
            primaryBtnText: 'احجز الآن',
            primaryBtnUrl: '#booking',
            secondaryBtnText: 'شاهد الغرف',
            secondaryBtnUrl: '#products',
            image: placeholderImage(3),
          })),
          make('gallery', moodProps(mood, '#FFFFFF', {
            title: 'جولة في الفندق',
            subtitle: 'صور من الغرف والمرافق وإطلالات الفندق',
            columns: '3',
            items: [
              { image: placeholderImage(0), caption: 'غرفة مطلة على البحر', link: '#' },
              { image: placeholderImage(1), caption: 'المسبح الخارجي', link: '#' },
              { image: placeholderImage(2), caption: 'جناح عائلي', link: '#' },
              { image: placeholderImage(3), caption: 'مطعم الفندق', link: '#' },
              { image: placeholderImage(0), caption: 'الصالة الرياضية', link: '#' },
              { image: placeholderImage(1), caption: 'بهو الاستقبال', link: '#' },
            ],
          })),
          make('products', moodProps(mood, mood.bg, {
            title: 'الغرف والأجنحة',
            subtitle: 'أسعار الليلة الواحدة وتشمل الإفطار، وتختلف حسب الموسم وتوفر الغرف',
            dataSource: 'manual',
            items: [
              { name: 'غرفة مفردة مطلة على المدينة', price: '280 ر.س / لليلة', oldPrice: '', image: placeholderImage(1), btnText: 'احجز الآن', btnUrl: '#booking' },
              { name: 'غرفة مزدوجة مطلة على البحر', price: '420 ر.س / لليلة', oldPrice: '520 ر.س', image: placeholderImage(2), btnText: 'احجز الآن', btnUrl: '#booking' },
              { name: 'جناح عائلي بغرفتين', price: '750 ر.س / لليلة', oldPrice: '', image: placeholderImage(3), btnText: 'احجز الآن', btnUrl: '#booking' },
            ],
          })),
          make('features', moodProps(mood, '#FFFFFF', {
            title: 'مرافق الفندق',
            subtitle: 'مرافق تخدم إقامتك للعمل أو الراحة',
            items: [
              { title: 'مسبح خارجي', text: 'مسبح مفتوح يومياً مع منطقة مخصصة للأطفال.' },
              { title: 'مطعم الفندق', text: 'إفطار يومي وقائمة أطباق شرقية وعالمية طوال اليوم.' },
              { title: 'صالة رياضية', text: 'أجهزة رياضية حديثة تعمل من الصباح حتى المساء.' },
              { title: 'إنترنت سريع', text: 'واي فاي مجاني في الغرف والمرافق العامة.' },
            ],
          })),
          make('price-list', moodProps(mood, mood.bg, {
            title: 'خدمات إضافية',
            subtitle: 'خدمات يمكنك إضافتها إلى إقامتك عند الحجز أو أثناء الإقامة',
            note: 'الأسعار بالريال السعودي وتخضع للتوفر.',
            items: [
              { name: 'إفطار إضافي للشخص', description: 'بوفيه إفطار في مطعم الفندق', price: '60 ر.س', badge: '' },
              { name: 'نقل من المطار', description: 'استقبال من المطار بسيارة خاصة', price: '150 ر.س', badge: 'بالحجز المسبق' },
              { name: 'دخول مبكر', description: 'تسجيل دخول قبل الموعد المعتاد حسب التوفر', price: '100 ر.س', badge: '' },
              { name: 'قاعة مناسبات', description: 'قاعة تتسع لخمسين ضيفاً مع تجهيزات صوتية', price: '1,500 ر.س', badge: 'لليوم' },
            ],
          })),
          make('testimonials', moodProps(mood, '#FFFFFF', {
            title: 'ماذا قال نزلاؤنا؟',
            subtitle: 'آراء من نزلاء أقاموا في الفندق',
            items: [
              { text: 'الغرفة نظيفة والإطلالة جميلة، وموظفو الاستقبال متعاونون.', name: 'عائلة النجار', role: 'إقامة عائلية' },
              { text: 'أقمت ليلتين لعمل، وكان الإنترنت سريعاً والغرفة هادئة.', name: 'م. رامي عادل', role: 'رحلة عمل' },
              { text: 'الإفطار متنوع والأطفال استمتعوا بالمسبح. سنعود مرة أخرى.', name: 'أم كريم', role: 'إقامة عائلية' },
            ],
          })),
          make('booking', moodProps(mood, mood.bg, {
            title: 'احجز إقامتك',
            subtitle: 'اختر نوع الإقامة وموعد الوصول، وسنؤكد حجزك برسالة أو اتصال',
            action: '/bookings',
            btnText: 'تأكيد الحجز',
            services: [
              { name: 'غرفة' },
              { name: 'جناح' },
              { name: 'قاعة مناسبات' },
            ],
          })),
          make('faq', moodProps(mood, '#FFFFFF', {
            title: 'أسئلة شائعة عن الإقامة',
            subtitle: 'إجابات عن مواعيد الدخول والإفطار والإلغاء',
            items: [
              { question: 'ما مواعيد تسجيل الدخول والمغادرة؟', answer: 'تسجيل الدخول من الساعة الثانية ظهراً، والمغادرة حتى الثانية عشرة ظهراً، ويمكن طلب دخول مبكر أو مغادرة متأخرة حسب التوفر.' },
              { question: 'هل الإفطار مشمول في السعر؟', answer: 'نعم، تشمل أسعار الغرف والأجنحة إفطاراً يومياً في مطعم الفندق.' },
              { question: 'هل يمكن إلغاء الحجز؟', answer: 'يمكن الإلغاء مجاناً قبل موعد الوصول بثمان وأربعين ساعة، وتطبق رسوم ليلة واحدة عند الإلغاء المتأخر.' },
              { question: 'هل توجد مواقف للسيارات؟', answer: 'نعم، تتوفر مواقف مجانية لنزلاء الفندق بجوار المبنى.' },
            ],
          })),
          make('footer', footerProps(mood, {
            logoText: 'فندق نسيم البحر',
            about: 'فندق يوفر غرفاً وأجنحة مريحة ومرافق متكاملة للعائلات ورجال الأعمال، مع استقبال على مدار الساعة.',
            copyright: '© 2026 فندق نسيم البحر. جميع الحقوق محفوظة.',
            links: [
              { label: 'الغرف والأجنحة', url: '#products' },
              { label: 'المرافق', url: '#features' },
              { label: 'احجز إقامتك', url: '#booking' },
              { label: 'الأسئلة الشائعة', url: '#faq' },
            ],
          })),
        ],
      };
    },
  },
  {
    id: 'delivery',
    name: 'شركة توصيل وشحن',
    sector: 'توصيل وشحن',
    description: 'صفحة شركة توصيل وشحن: خدمات توصيل وخطوات عمل وباقات وأسعار حسب المنطقة وطلب توصيل.',
    mood: MOODS.delivery,
    build() {
      const mood = MOODS.delivery;
      return {
        title: 'شركة سرعة للتوصيل والشحن',
        slug: 'delivery',
        components: [
          make('header', moodProps(mood, '#FFFFFF', {
            logoText: 'سرعة للتوصيل',
            ctaText: 'اطلب توصيلاً',
            ctaUrl: '#booking',
            links: [
              { label: 'الرئيسية', url: '#' },
              { label: 'خدماتنا', url: '#services' },
              { label: 'كيف يعمل', url: '#steps' },
              { label: 'الأسعار', url: '#pricing' },
              { label: 'اطلب توصيلاً', url: '#booking' },
            ],
          })),
          make('hero', moodProps(mood, mood.bg, {
            title: 'توصيل سريع لطلباتك وشحناتك داخل المدينة وبين المدن',
            subtitle: 'شركة سرعة للتوصيل والشحن توصل الطلبات والمستندات والشحنات بمتابعة مباشرة، مع خيار الدفع عند الاستلام وباقات خاصة للمتاجر.',
            primaryBtnText: 'اطلب توصيلاً الآن',
            primaryBtnUrl: '#booking',
            secondaryBtnText: 'تعرف على الأسعار',
            secondaryBtnUrl: '#pricing',
            image: placeholderImage(2),
          })),
          make('services', moodProps(mood, '#FFFFFF', {
            title: 'خدمات التوصيل والشحن',
            subtitle: 'خدمات للأفراد والمتاجر داخل المدينة وبين المدن',
            items: [
              { title: 'توصيل داخل المدينة', text: 'توصيل الطلبات والمستندات داخل المدينة في نفس اليوم عند الطلب قبل الظهر.' },
              { title: 'شحن بين المدن', text: 'شحن الطرود والشحنات بين المدن الرئيسية مع تتبع لمراحل الشحنة.' },
              { title: 'توصيل للمتاجر', text: 'توصيل طلبات متجرك لعملائك مع تحصيل الدفع عند الاستلام وتقارير دورية.' },
            ],
          })),
          make('steps', moodProps(mood, mood.bg, {
            title: 'كيف يعمل التوصيل؟',
            subtitle: 'أربع خطوات من طلب الخدمة حتى التسليم',
            items: [
              { title: 'اطلب الخدمة', text: 'املأ نموذج الطلب بعنوان الاستلام والتسليم ونوع الشحنة.' },
              { title: 'نستلم الشحنة', text: 'يصل المندوب إلى عنوانك ويستلم الشحنة ويصورها عند الاستلام.' },
              { title: 'تتبع طلبك', text: 'تابع حالة شحنتك من الاستلام حتى التسليم برسائل محدثة.' },
              { title: 'الاستلام والدفع', text: 'يستلم العميل الشحنة ويدفع عند الاستلام إن اخترت هذا الخيار.' },
            ],
          })),
          make('stats', moodProps(mood, '#FFFFFF', {
            title: 'سرعة في أرقام',
            subtitle: 'أرقام عن شحناتنا وتغطيتنا وفريقنا',
            items: [
              { value: '+25,000', label: 'شحنة تم توصيلها', note: 'للأفراد والمتاجر' },
              { value: '18', label: 'مدينة نغطيها', note: 'بشحن بين المدن' },
              { value: '3 ساعات', label: 'متوسط التوصيل داخل المدينة', note: 'حسب المنطقة والازدحام' },
              { value: '90', label: 'مندوب توصيل', note: 'في مناطق التغطية' },
            ],
          })),
          make('pricing', moodProps(mood, mood.bg, {
            title: 'باقات التوصيل',
            subtitle: 'باقات للأفراد والمتاجر، ويمكنك أيضاً الدفع لكل شحنة على حدة',
            plans: [
              { name: 'للأفراد', price: '25', period: 'ر.س / للشحنة', features: 'توصيل داخل المدينة\nتتبع برسائل نصية\nدفع عند الاستلام\nاستلام من الباب', btnText: 'اطلب الآن', btnUrl: '#booking', featured: 'no' },
              { name: 'للمتاجر', price: '499', period: 'ر.س / شهرياً', features: 'حتى 50 شحنة شهرياً\nتحصيل الدفع عند الاستلام\nتقارير أسبوعية\nمندوب مخصص لمتجرك', btnText: 'اشترك الآن', btnUrl: '#booking', featured: 'yes' },
              { name: 'شحن بين المدن', price: '45', period: 'ر.س / للشحنة', features: 'شحن بين المدن الرئيسية\nتتبع مباشر للشحنة\nتغليف أساسي مشمول\nتسليم خلال يومين إلى ثلاثة', btnText: 'اشحن الآن', btnUrl: '#booking', featured: 'no' },
            ],
          })),
          make('price-list', moodProps(mood, '#FFFFFF', {
            title: 'أسعار التوصيل حسب المنطقة',
            subtitle: 'أسعار الشحنة الواحدة داخل نطاق التغطية',
            note: 'الأسعار بالريال السعودي وقد تختلف حسب وزن الشحنة وحجمها.',
            items: [
              { name: 'داخل الحي', description: 'توصيل داخل الحي نفسه أو الأحياء الملاصقة', price: '15 ر.س', badge: 'نفس اليوم' },
              { name: 'داخل المدينة', description: 'توصيل لأي حي داخل المدينة', price: '25 ر.س', badge: '' },
              { name: 'بين المدن القريبة', description: 'شحن لمدينة قريبة خلال يوم إلى يومين', price: '45 ر.س', badge: '' },
              { name: 'بين المدن البعيدة', description: 'شحن لمدينة بعيدة خلال يومين إلى ثلاثة', price: '65 ر.س', badge: '' },
            ],
          })),
          make('features', moodProps(mood, mood.bg, {
            title: 'لماذا تختار سرعة؟',
            subtitle: 'مزايا تجعل توصيلك أوضح وأسهل في المتابعة',
            items: [
              { title: 'تتبع مباشر', text: 'تابع شحنتك من الاستلام حتى التسليم وتسلم إشعارات بكل مرحلة.' },
              { title: 'دفع عند الاستلام', text: 'حصّل قيمة طلباتك من عملائك عند التسليم ونحولها لك دورياً.' },
              { title: 'تغليف آمن', text: 'نوفر تغليفاً أساسياً يحمي الشحنات القابلة للكسر.' },
              { title: 'دعم سريع', text: 'فريق دعم يرد على استفساراتك عن الشحنات في أوقات العمل.' },
            ],
          })),
          make('testimonials', moodProps(mood, '#FFFFFF', {
            title: 'ماذا قال عملاؤنا؟',
            subtitle: 'آراء من أفراد وأصحاب متاجر يستخدمون خدمتنا',
            items: [
              { text: 'أرسل مستندات عملي معهم أسبوعياً، وتصل في نفس اليوم غالباً.', name: 'سارة منصور', role: 'عميلة أفراد' },
              { text: 'متجري يعتمد عليهم في التوصيل، وتقارير التحصيل واضحة ومنتظمة.', name: 'أحمد الزهراني', role: 'صاحب متجر' },
              { text: 'شحنت طرداً لمدينة أخرى ووصل خلال يومين كما وعدوا، والتتبع كان واضحاً.', name: 'يوسف العمري', role: 'عميل شحن' },
            ],
          })),
          make('booking', moodProps(mood, mood.bg, {
            title: 'اطلب توصيلاً',
            subtitle: 'املأ بيانات الشحنة وسنتواصل معك لتأكيد الاستلام والموعد',
            action: '/bookings',
            btnText: 'إرسال طلب التوصيل',
            services: [
              { name: 'توصيل سريع' },
              { name: 'شحن بين المدن' },
              { name: 'توصيل متجر' },
            ],
          })),
          make('faq', moodProps(mood, '#FFFFFF', {
            title: 'أسئلة شائعة عن التوصيل',
            subtitle: 'إجابات عن المدة والدفع والتتبع',
            items: [
              { question: 'كم يستغرق التوصيل داخل المدينة؟', answer: 'غالباً في نفس اليوم عند الطلب قبل الظهر، ويختلف الوقت حسب المنطقة والازدحام.' },
              { question: 'هل يمكن الدفع عند الاستلام؟', answer: 'نعم، يمكن لعميلك الدفع عند استلام الشحنة، ونحول المبلغ إليك حسب اتفاق التحصيل.' },
              { question: 'ما أكبر وزن يمكن شحنه؟', answer: 'نشحن الطرود حتى 30 كيلوغراماً للشحنة الواحدة، وللشحنات الأكبر تواصل معنا لترتيب خاص.' },
              { question: 'كيف أتتبع شحنتي؟', answer: 'تصلك رسائل نصية بمراحل الشحنة من الاستلام حتى التسليم، ويمكنك الاستفسار برقم الشحنة في أي وقت.' },
            ],
          })),
          make('footer', footerProps(mood, {
            logoText: 'شركة سرعة للتوصيل والشحن',
            about: 'شركة توصيل وشحن توصل الطلبات والشحنات داخل المدينة وبين المدن، مع تتبع مباشر وخيار الدفع عند الاستلام.',
            copyright: '© 2026 شركة سرعة للتوصيل والشحن. جميع الحقوق محفوظة.',
            links: [
              { label: 'خدماتنا', url: '#services' },
              { label: 'الأسعار', url: '#pricing' },
              { label: 'اطلب توصيلاً', url: '#booking' },
              { label: 'الأسئلة الشائعة', url: '#faq' },
            ],
          })),
        ],
      };
    },
  },
  {
    id: 'electronics-store',
    name: 'متجر إلكترونيات',
    sector: 'تجارة ومتاجر',
    description: 'متجر إلكترونيات كامل: قائمة ضخمة وسلايدر عروض وعد تنازلي ومنتجات وآراء عملاء ونشرة بريدية.',
    mood: MOODS.electronics,
    build() {
      const mood = MOODS.electronics;
      return {
        title: 'متجر التقنية للإلكترونيات',
        slug: 'electronics',
        components: [
          make('mega-menu', moodProps(mood, '#FFFFFF', {
            logoText: 'متجر التقنية',
            ctaText: 'سلة التسوق',
            ctaUrl: '#products',
            columns: [
              { title: 'الهواتف', links: 'أحدث الهواتف | #products\nإكسسوارات الهواتف | #products\nسماعات | #products' },
              { title: 'الحواسيب', links: 'لابتوبات | #products\nشاشات | #products\nملحقات | #products' },
              { title: 'العروض', links: 'عروض اليوم | #offers\nتصفية الموسم | #offers' },
            ],
          })),
          make('slider', moodProps(mood, mood.bg, {
            title: 'عروض الإلكترونيات لهذا الأسبوع',
            slides: [
              { image: placeholderImage(1), title: 'هواتف ذكية بخصم 25%', text: 'أحدث الهواتف بضمان سنتين وتقسيط بدون فوائد.', url: '#products' },
              { image: placeholderImage(2), title: 'لابتوبات للأعمال والدراسة', text: 'أجهزة خفيفة سريعة ببطارية تدوم طوال اليوم.', url: '#products' },
              { image: placeholderImage(3), title: 'سماعات وشاشات', text: 'صوت نقي وصورة أوضح لتجربة ترفيه كاملة.', url: '#products' },
            ],
          })),
          make('countdown', moodProps(mood, '#FFFFFF', {
            title: 'ينتهي عرض الإطلاق قريباً',
            subtitle: 'خصم إضافي 15% على كل الهواتف حتى نهاية الأسبوع',
            target: '2027-01-15T23:59',
          })),
          make('products', moodProps(mood, mood.bg, {
            title: 'أحدث الإلكترونيات',
            subtitle: 'منتجات أصلية بضمان الوكيل وتوصيل سريع',
            dataSource: 'database',
            model: 'store-products',
            buttonText: 'أضف إلى السلة',
          })),
          make('features', moodProps(mood, '#FFFFFF', {
            title: 'لماذا تشتري من متجر التقنية؟',
            items: [
              { title: 'ضمان الوكيل', text: 'كل منتجاتنا أصلية بضمان معتمد داخل المملكة.' },
              { title: 'تقسيط ميسر', text: 'قسّط مشترياتك على 4 دفعات بدون فوائد.' },
              { title: 'استبدال سريع', text: 'استبدال أو استرجاع خلال 14 يوماً بدون أسئلة.' },
              { title: 'دعم فني', text: 'فريق متخصص يساعدك في اختيار الجهاز المناسب.' },
            ],
          })),
          make('testimonial-slider', moodProps(mood, mood.bg, {
            title: 'ماذا قال عملاء متجر التقنية؟',
          })),
          make('newsletter', moodProps(mood, '#FFFFFF', {
            title: 'اشترك ليصلك جديد الإلكترونيات',
            text: 'عروض حصرية وإصدارات جديدة تصلك قبل الجميع، مرة واحدة أسبوعياً.',
          })),
          make('footer', footerProps(mood, { logoText: 'متجر التقنية', copyright: '© 2026 متجر التقنية. جميع الحقوق محفوظة.' })),
        ],
      };
    },
  },
  {
    id: 'delivery-restaurant',
    name: 'مطعم توصيل',
    sector: 'مطاعم وكافيهات',
    description: 'مطعم توصيل متكامل: قائمة طعام بتبويبات وأطباق وخطوات الطلب وموقع على الخريطة.',
    mood: MOODS.deliveryRestaurant,
    build() {
      const mood = MOODS.deliveryRestaurant;
      return {
        title: 'مطعم دار الشام للتوصيل',
        slug: 'delivery-restaurant',
        components: [
          make('header', moodProps(mood, '#FFFFFF', {
            logoText: 'دار الشام',
            ctaText: 'اطلب الآن',
            ctaUrl: '#menu',
            links: [
              { label: 'الرئيسية', url: '#' },
              { label: 'القائمة', url: '#menu' },
              { label: 'كيف تطلب؟', url: '#steps' },
              { label: 'موقعنا', url: '#map' },
            ],
          })),
          make('hero', moodProps(mood, mood.bg, {
            title: 'أكل شامي أصيل يصلك ساخناً لباب بيتك',
            subtitle: 'مشويات ومقبلات وحلويات تُحضّر طازجة كل يوم، وتوصيل خلال 45 دقيقة داخل المدينة.',
            primaryBtnText: 'اطلب الآن',
            primaryBtnUrl: '#menu',
            secondaryBtnText: 'تصفح القائمة',
            image: placeholderImage(2),
          })),
          make('tabs', moodProps(mood, '#FFFFFF', {
            title: 'قائمة الطعام',
            subtitle: 'اختر القسم الذي تشتهيه',
            items: [
              { label: 'المقبلات', body: 'حمص بالطحينة، متبل باذنجان، تبولة، فتوش، وكبة مقلية تقدم مع صوص الثوم.' },
              { label: 'الأطباق الرئيسية', body: 'مشكل مشاوي، كبسة لحم، منسف، شيش طاووق، وسمك مشوي على الفحم مع أرز مبهر.' },
              { label: 'الحلويات', body: 'كنافة نابلسية، بقلاوة بالفستق، مهلبية، وأم علي بالمكسرات.' },
              { label: 'المشروبات', body: 'عصائر طبيعية طازجة، تمر هندي، جلاب، وشاي مغربي بالنعناع.' },
            ],
          })),
          make('products', moodProps(mood, mood.bg, {
            title: 'أطباق يطلبها الجميع',
            subtitle: 'الأكثر مبيعاً هذا الأسبوع',
            items: [
              { name: 'مشكل مشاوي مشكّل', price: '89 ر.س', oldPrice: '110 ر.س', image: placeholderImage(1), btnText: 'أضف إلى الطلب', btnUrl: '#' },
              { name: 'كبسة دجاج عائلية', price: '75 ر.س', oldPrice: '', image: placeholderImage(3), btnText: 'أضف إلى الطلب', btnUrl: '#' },
              { name: 'كنافة نابلسية', price: '35 ر.س', oldPrice: '45 ر.س', image: placeholderImage(0), btnText: 'أضف إلى الطلب', btnUrl: '#' },
            ],
          })),
          make('steps', moodProps(mood, '#FFFFFF', {
            title: 'كيف تطلب؟',
            items: [
              { title: 'اختر أطباقك', text: 'تصفح القائمة وأضف ما يعجبك إلى طلبك.' },
              { title: 'أكد الطلب', text: 'اتصل بنا أو املأ نموذج الطلب وسنؤكد فوراً.' },
              { title: 'استلم ساخناً', text: 'يصلك الطلب خلال 45 دقيقة، والدفع عند الاستلام.' },
            ],
          })),
          make('testimonial-slider', moodProps(mood, mood.bg, {
            title: 'ماذا قال زبائن دار الشام؟',
          })),
          make('map', moodProps(mood, '#FFFFFF', {
            title: 'موقعنا ونطاق التوصيل',
            subtitle: 'نوصل داخل المدينة والمناطق المجاورة',
          })),
          make('contact', moodProps(mood, mood.bg, { title: 'اطلب بالهاتف أو راسلنا' })),
          make('footer', footerProps(mood, { logoText: 'دار الشام', copyright: '© 2026 مطعم دار الشام. جميع الحقوق محفوظة.' })),
        ],
      };
    },
  },
  {
    id: 'language-academy',
    name: 'أكاديمية لغات',
    sector: 'تعليم ودورات',
    description: 'أكاديمية لغات: دورات حقيقية ومستويات بتبويبات وباقات أسعار وأسئلة شائعة ونشرة بريدية.',
    mood: MOODS.languageAcademy,
    build() {
      const mood = MOODS.languageAcademy;
      return {
        title: 'أكاديمية الألسن لتعليم اللغات',
        slug: 'language-academy',
        components: [
          make('header', moodProps(mood, '#FFFFFF', {
            logoText: 'أكاديمية الألسن',
            ctaText: 'احجز درساً تجريبياً',
            ctaUrl: '#pricing',
            links: [
              { label: 'الرئيسية', url: '#' },
              { label: 'الدورات', url: '#courses' },
              { label: 'المستويات', url: '#levels' },
              { label: 'الأسعار', url: '#pricing' },
            ],
          })),
          make('hero', moodProps(mood, mood.bg, {
            title: 'تحدث لغة جديدة بثقة خلال أشهر',
            subtitle: 'دورات إنجليزية وفرنسية وألمانية بمستويات متدرجة، ودروس مباشرة مع معلمين معتمدين ومتابعة شخصية.',
            primaryBtnText: 'ابدأ درسك التجريبي',
            primaryBtnUrl: '#pricing',
            secondaryBtnText: 'اكتشف الدورات',
            image: placeholderImage(1),
          })),
          make('courses', moodProps(mood, '#FFFFFF', {
            title: 'دورات اللغات المتاحة',
            subtitle: 'ابدأ بالمستوى المناسب لك وتقدم خطوة بخطوة',
          })),
          make('tabs', moodProps(mood, mood.bg, {
            title: 'مستويات تعلم اللغة',
            subtitle: 'من أول كلمة حتى الاحتراف',
            items: [
              { label: 'المبتدئ A1-A2', body: 'أساسيات المحادثة اليومية: التعريف بالنفس، التسوق، والاتجاهات، مع نطق صحيح من أول درس.' },
              { label: 'المتوسط B1-B2', body: 'محادثات أطول وكتابة رسمية ومهنية، واستعداد لاختبارات مثل آيلتس وتوفل.' },
              { label: 'المتقدم C1', body: 'إتقان أكاديمي ومهني: عروض تقديمية، مقابلات عمل، وكتابة متقدمة بأسلوب طبيعي.' },
            ],
          })),
          make('pricing', moodProps(mood, '#FFFFFF', {
            title: 'باقات الاشتراك',
            subtitle: 'اختر الباقة المناسبة لهدفك وجدولك',
          })),
          make('accordion', moodProps(mood, mood.bg, {
            title: 'أسئلة الطلاب الشائعة',
            items: [
              { title: 'هل الدروس مباشرة أم مسجلة؟', body: 'الدروس مباشرة تفاعلية مع المعلم، وتُسجّل لتتمكن من مراجعتها في أي وقت.' },
              { title: 'كيف أعرف مستواي؟', body: 'نقدم اختبار تحديد مستوى مجانياً قبل التسجيل حتى تبدأ من النقطة الصحيحة.' },
              { title: 'هل أحصل على شهادة؟', body: 'نعم، شهادة إتمام معتمدة بعد اجتياز اختبار نهاية كل مستوى.' },
            ],
          })),
          make('testimonial-slider', moodProps(mood, '#FFFFFF', {
            title: 'قصص نجاح طلابنا',
          })),
          make('newsletter', moodProps(mood, mood.bg, {
            title: 'كلمة جديدة كل أسبوع',
            text: 'اشترك ليصلك درس لغوي قصير ونصائح للمذاكرة كل يوم اثنين.',
          })),
          make('footer', footerProps(mood, { logoText: 'أكاديمية الألسن', copyright: '© 2026 أكاديمية الألسن. جميع الحقوق محفوظة.' })),
        ],
      };
    },
  },
  {
    id: 'luxury-real-estate',
    name: 'عقارات فاخرة',
    sector: 'عقارات',
    description: 'شركة عقارات فاخرة: قائمة ضخمة وسلايدر عقارات وجولة فيديو وأرقام ومعرض صور.',
    mood: MOODS.luxuryRealEstate,
    build() {
      const mood = MOODS.luxuryRealEstate;
      return {
        title: 'دار الأصول للعقارات الفاخرة',
        slug: 'luxury-real-estate',
        components: [
          make('mega-menu', moodProps(mood, '#FFFFFF', {
            logoText: 'دار الأصول',
            ctaText: 'احجز جولة',
            ctaUrl: '#contact',
            columns: [
              { title: 'العقارات', links: 'فلل فاخرة | #properties\nشقق بانورامية | #properties\nبنتهاوس | #properties' },
              { title: 'الخدمات', links: 'إدارة أملاك | #services\nتقييم عقاري | #services\nاستشارات استثمار | #services' },
              { title: 'الشركة', links: 'من نحن | #about\nفريقنا | #team\nتواصل معنا | #contact' },
            ],
          })),
          make('slider', moodProps(mood, mood.bg, {
            title: 'عقارات تليق بطموحك',
            slides: [
              { image: placeholderImage(0), title: 'فيلا حديثة بحي النخيل', text: 'خمس غرف نوم ومسبح خاص وإطلالة على الحديقة.', url: '#properties' },
              { image: placeholderImage(2), title: 'بنتهاوس بإطلالة برج المملكة', text: 'تراس واسع وتشطيبات فندقية في قلب العاصمة.', url: '#properties' },
              { image: placeholderImage(3), title: 'شقق على الواجهة البحرية', text: 'إطلالات مباشرة على البحر ومرافق متكاملة.', url: '#properties' },
            ],
          })),
          make('stats', moodProps(mood, '#FFFFFF', {
            title: 'دار الأصول بالأرقام',
            items: [
              { value: '+450', label: 'عقار فاخر بعنايتنا', note: '' },
              { value: '18', label: 'عاماً من الخبرة', note: '' },
              { value: '%98', label: 'رضا العملاء', note: '' },
              { value: '+1200', label: 'صفقة ناجحة', note: '' },
            ],
          })),
          make('products', moodProps(mood, mood.bg, {
            title: 'عقارات مميزة للبيع',
            subtitle: 'مختارات هذا الشهر من أرقى الأحياء',
            items: [
              { name: 'فيلا بحي النخيل', price: '4,500,000 ر.س', oldPrice: '', image: placeholderImage(1), btnText: 'احجز جولة', btnUrl: '#contact' },
              { name: 'بنتهاوس برج الأعمال', price: '6,900,000 ر.س', oldPrice: '', image: placeholderImage(2), btnText: 'احجز جولة', btnUrl: '#contact' },
              { name: 'شقة على الواجهة البحرية', price: '2,300,000 ر.س', oldPrice: '2,600,000 ر.س', image: placeholderImage(3), btnText: 'احجز جولة', btnUrl: '#contact' },
            ],
          })),
          make('gallery', moodProps(mood, '#FFFFFF', {
            title: 'من داخل عقاراتنا',
            subtitle: 'تشطيبات راقية وتفاصيل مدروسة',
          })),
          make('video', moodProps(mood, mood.bg, {
            title: 'جولة افتراضية داخل فيلا النخيل',
            subtitle: 'شاهد العقار من الداخل قبل زيارتك',
            provider: 'mp4',
            url: 'https://example.com/tours/villa.mp4',
          })),
          make('testimonials', moodProps(mood, '#FFFFFF', {
            title: 'ثقة عملائنا أغلى أصولنا',
          })),
          make('contact', moodProps(mood, mood.bg, { title: 'احجز جولتك الخاصة' })),
          make('footer', footerProps(mood, { logoText: 'دار الأصول', copyright: '© 2026 دار الأصول للعقارات. جميع الحقوق محفوظة.' })),
        ],
      };
    },
  },
  {
    id: 'gym',
    name: 'صالة رياضية',
    sector: 'رياضة ولياقة',
    description: 'صالة رياضية: عرض اشتراك بعد تنازلي وباقات وأسئلة شائعة ونافذة عرض وروابط تواصل.',
    mood: MOODS.gym,
    build() {
      const mood = MOODS.gym;
      return {
        title: 'نادي القمة للياقة البدنية',
        slug: 'gym',
        components: [
          make('header', moodProps(mood, '#FFFFFF', {
            logoText: 'نادي القمة',
            ctaText: 'اشترك الآن',
            ctaUrl: '#pricing',
            links: [
              { label: 'الرئيسية', url: '#' },
              { label: 'الباقات', url: '#pricing' },
              { label: 'المدربون', url: '#team' },
              { label: 'تواصل معنا', url: '#contact' },
            ],
          })),
          make('hero', moodProps(mood, mood.bg, {
            title: 'جسم أقوى وصحة أفضل تبدأ من هنا',
            subtitle: 'أحدث الأجهزة، ومدربون معتمدون، وبرامج تغذية مصممة لهدفك سواء كان بناء عضلات أو خسارة وزن.',
            primaryBtnText: 'ابدأ تجربتك المجانية',
            primaryBtnUrl: '#pricing',
            secondaryBtnText: 'شاهد الباقات',
            image: placeholderImage(3),
          })),
          make('countdown', moodProps(mood, '#FFFFFF', {
            title: 'عرض الافتتاح ينتهي قريباً',
            subtitle: 'خصم 40% على الاشتراك السنوي لأول 100 مشترك',
            target: '2027-02-01T00:00',
          })),
          make('pricing', moodProps(mood, mood.bg, {
            title: 'باقات الاشتراك',
            subtitle: 'كل الباقات تشمل الأجهزة والحصص الجماعية',
          })),
          make('team', moodProps(mood, '#FFFFFF', {
            title: 'مدربونا',
            subtitle: 'خبراء معتمدون يرافقونك في كل خطوة',
          })),
          make('accordion', moodProps(mood, mood.bg, {
            title: 'أسئلة المشتركين',
            items: [
              { title: 'هل توجد تجربة مجانية؟', body: 'نعم، أول زيارة مجانية بالكامل وتشمل جولة وتقييماً بدنياً سريعاً.' },
              { title: 'ما مواعيد العمل؟', body: 'نفتح يومياً من السادسة صباحاً حتى منتصف الليل، وتوجد فترات خاصة للسيدات.' },
              { title: 'هل يمكن تجميد الاشتراك؟', body: 'نعم، يمكن تجميد الاشتراك حتى شهر واحد سنوياً عند السفر أو الظروف الطارئة.' },
            ],
          })),
          make('testimonial-slider', moodProps(mood, '#FFFFFF', {
            title: 'ماذا قال مشتركونا؟',
          })),
          make('popup', moodProps(mood, mood.bg, {
            title: 'خصم 40% على الاشتراك السنوي',
            body: 'سجل اليوم واحصل على شهر إضافي مجاناً مع خطة تغذية شخصية.',
            ctaText: 'اشترك الآن',
            ctaUrl: '#pricing',
            delay: 8,
          })),
          make('social-bar', moodProps(mood, '#FFFFFF', {
            title: 'تابع تماريننا اليومية',
            items: [
              { platform: 'instagram', url: 'https://instagram.com/' },
              { platform: 'youtube', url: 'https://youtube.com/' },
              { platform: 'tiktok', url: 'https://tiktok.com/' },
              { platform: 'whatsapp', url: 'https://wa.me/966500000000' },
            ],
          })),
          make('footer', footerProps(mood, { logoText: 'نادي القمة', copyright: '© 2026 نادي القمة. جميع الحقوق محفوظة.' })),
        ],
      };
    },
  },
  {
    id: 'transport',
    name: 'شركة نقل',
    sector: 'توصيل وشحن',
    description: 'شركة نقل وشحن: خدمات وخطوات عمل وأرقام وخريطة تغطية وشركاء ونشرة بريدية.',
    mood: MOODS.transport,
    build() {
      const mood = MOODS.transport;
      return {
        title: 'شركة الطريق للنقل والشحن',
        slug: 'transport',
        components: [
          make('header', moodProps(mood, '#FFFFFF', {
            logoText: 'الطريق',
            ctaText: 'اطلب نقلاً',
            ctaUrl: '#contact',
            links: [
              { label: 'الرئيسية', url: '#' },
              { label: 'خدماتنا', url: '#services' },
              { label: 'كيف نعمل؟', url: '#steps' },
              { label: 'تواصل معنا', url: '#contact' },
            ],
          })),
          make('hero', moodProps(mood, mood.bg, {
            title: 'ننقل بضاعتك بأمان وسرعة إلى أي مدينة',
            subtitle: 'أسطول حديث وسائقون محترفون وتتبع مباشر لشحنتك من باب المستودع حتى باب العميل.',
            primaryBtnText: 'احسب تكلفة النقل',
            primaryBtnUrl: '#contact',
            secondaryBtnText: 'خدماتنا',
            image: placeholderImage(0),
          })),
          make('services', moodProps(mood, '#FFFFFF', {
            title: 'خدمات النقل والشحن',
            items: [
              { title: 'نقل البضائع التجارية', text: 'شاحنات بأحجام مختلفة لنقل بضائع المتاجر والمصانع بين المدن.' },
              { title: 'نقل الأثاث', text: 'فك وتغليف ونقل وتركيب الأثاث المنزلي بعناية كاملة.' },
              { title: 'شحن مبرد', text: 'شاحنات مبردة لنقل الأغذية والأدوية بدرجات حرارة مضبوطة.' },
            ],
          })),
          make('steps', moodProps(mood, mood.bg, {
            title: 'كيف نعمل؟',
            items: [
              { title: 'اطلب عرض السعر', text: 'أخبرنا بنوع الشحنة والمسافة وسنرسل السعر خلال ساعة.' },
              { title: 'نستلم الشحنة', text: 'يصل السائق في الموعد المتفق عليه ونوثق الاستلام.' },
              { title: 'تتبع مباشر', text: 'رابط تتبع يصلك لمتابعة الشحنة لحظة بلحظة.' },
              { title: 'تسليم موثق', text: 'تسليم بتوقيع المستلم وإشعار فوري بالإتمام.' },
            ],
          })),
          make('stats', moodProps(mood, '#FFFFFF', {
            title: 'الطريق بالأرقام',
            items: [
              { value: '+120', label: 'شاحنة حديثة', note: '' },
              { value: '45', label: 'مدينة نغطيها', note: '' },
              { value: '%99', label: 'تسليم في الموعد', note: '' },
              { value: '+8000', label: 'شحنة شهرياً', note: '' },
            ],
          })),
          make('map', moodProps(mood, mood.bg, {
            title: 'نطاق تغطيتنا',
            subtitle: 'مقرنا الرئيسي في الرياض ونخدم كل مناطق المملكة',
          })),
          make('logo-strip', moodProps(mood, '#FFFFFF', {
            title: 'شركاء يعتمدون علينا',
            logos: [
              { image: placeholderImage(1), name: 'مصانع النور', url: '#' },
              { image: placeholderImage(2), name: 'متاجر الشرق', url: '#' },
              { image: placeholderImage(3), name: 'أغذية الخليج', url: '#' },
              { image: placeholderImage(0), name: 'مجموعة البناء', url: '#' },
            ],
          })),
          make('accordion', moodProps(mood, mood.bg, {
            title: 'أسئلة الشحن الشائعة',
            items: [
              { title: 'كيف تُحسب تكلفة النقل؟', body: 'تعتمد على وزن الشحنة وحجمها والمسافة ونوع الشاحنة، ويصلك عرض سعر نهائي قبل التنفيذ.' },
              { title: 'هل الشحنة مؤمنة؟', body: 'نعم، كل الشحنات مؤمنة ضد التلف والفقدان بقيمتها المعلنة.' },
              { title: 'هل توفرون التغليف؟', body: 'نوفر تغليفاً احترافياً للأثاث والبضائع الحساسة عند الطلب.' },
            ],
          })),
          make('newsletter', moodProps(mood, '#FFFFFF', {
            title: 'عروض الشحن للشركات',
            text: 'اشترك ليصلك جديد الأسعار والعروض الموسمية للشحن التجاري.',
          })),
          make('footer', footerProps(mood, { logoText: 'الطريق', copyright: '© 2026 شركة الطريق للنقل. جميع الحقوق محفوظة.' })),
        ],
      };
    },
  },
];

// قطاعات القوالب للتصفية: تبدأ بـ «الكل» ثم القطاعات الفريدة بترتيب ظهور القوالب
export const TEMPLATE_SECTORS = ['الكل', ...new Set(TEMPLATES.map((template) => template.sector))];

// ترشيح القوالب حسب القطاع: «الكل» أو قيمة فارغة تعيد كل القوالب
export function filterTemplates(sector = 'الكل') {
  const value = typeof sector === 'string' ? sector.trim() : sector;
  if (!value || value === 'الكل') return TEMPLATES;
  return TEMPLATES.filter((template) => template.sector === value);
}

// جلب قالب بمعرفه، ويعيد undefined إن لم يوجد
export function getTemplate(id) {
  return TEMPLATES.find((template) => template.id === id);
}

// ---------- تصدير القوالب واستيرادها ----------
// القالب المصدّر ملف JSON بصيغة ثابتة: { format, version, name, page }.
// الاستيراد يتحقق من الصيغة والإصدار وأنواع المكونات، وينظف الخصائص
// بمقارنتها بحقول كل مكون: أي مفتاح غريب أو قيمة مشبوهة تُحذف،
// وأي نوع مكون غير معروف يرفض القالب كله برسالة عربية واضحة.

export const TEMPLATE_FORMAT = 'roeia-builder-template';
export const TEMPLATE_VERSION = 1;

const TEMPLATE_COMMON_KEYS = ['bg', 'textColor', 'paddingY', 'align', 'accent'];
const MAX_TEMPLATE_COMPONENTS = 200;
const MAX_TEMPLATE_ITEMS = 50;
const MAX_TEMPLATE_TEXT = 10000;

export function serializeTemplate(page) {
  const source = page && typeof page === 'object' ? page : {};
  return {
    format: TEMPLATE_FORMAT,
    version: TEMPLATE_VERSION,
    name: typeof source.title === 'string' && source.title.trim() ? source.title : 'قالب',
    page: {
      title: typeof source.title === 'string' ? source.title : 'قالب مستورد',
      title_en: typeof source.title_en === 'string' ? source.title_en : '',
      slug: typeof source.slug === 'string' ? source.slug : 'home',
      locales: Array.isArray(source.locales) && source.locales.includes('en') ? ['ar', 'en'] : ['ar'],
      seo: normalizeSeo(source.seo),
      components: (Array.isArray(source.components) ? source.components : [])
        .filter((component) => component && getComponent(component.type))
        .map((component) => ({
          type: component.type,
          props: JSON.parse(JSON.stringify(component.props && typeof component.props === 'object' ? component.props : {})),
        })),
    },
  };
}

function isLocalizedShape(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const keys = Object.keys(value);
  return keys.length > 0 && keys.every((key) => (key === 'ar' || key === 'en') && typeof value[key] === 'string');
}

// تنظيف قيمة عامة بعمق محدود: نصوص مقصوصة، أرقام منتهية،
// وكائنات بمفاتيح بسيطة فقط. يعيد undefined للقيم المرفوضة.
function sanitizeTemplateValue(value, depth = 0) {
  if (typeof value === 'string') return value.slice(0, MAX_TEMPLATE_TEXT);
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (typeof value === 'boolean') return value;
  if (Array.isArray(value)) {
    if (depth >= 3) return undefined;
    return value.slice(0, 100).map((item) => sanitizeTemplateValue(item, depth + 1)).filter((item) => item !== undefined);
  }
  if (value && typeof value === 'object') {
    if (isLocalizedShape(value)) {
      const localized = {};
      if (typeof value.ar === 'string') localized.ar = value.ar.slice(0, MAX_TEMPLATE_TEXT);
      if (typeof value.en === 'string') localized.en = value.en.slice(0, MAX_TEMPLATE_TEXT);
      return localized.en === '' || localized.en === undefined ? (localized.ar ?? '') : localized;
    }
    if (depth >= 3) return undefined;
    const clean = {};
    for (const [key, item] of Object.entries(value)) {
      if (!/^[a-zA-Z][a-zA-Z0-9_]*$/.test(key)) continue;
      const sanitized = sanitizeTemplateValue(item, depth + 1);
      if (sanitized !== undefined) clean[key] = sanitized;
    }
    return clean;
  }
  return undefined;
}

function sanitizeFieldValue(field, value, fallback) {
  if (field.type === 'number') {
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
  }
  if (field.type === 'select') {
    if (field.optionsFrom === 'models') {
      return typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) ? value : fallback;
    }
    const allowed = (field.options || []).map((option) => option.value);
    return allowed.includes(value) ? value : fallback;
  }
  if (field.type === 'list') {
    if (!Array.isArray(value)) return fallback;
    return value.slice(0, MAX_TEMPLATE_ITEMS)
      .filter((item) => item && typeof item === 'object' && !Array.isArray(item))
      .map((item) => {
        const clean = {};
        for (const subField of field.itemFields || []) {
          if (subField.key in item) {
            const sanitized = sanitizeFieldValue(subField, item[subField.key], '');
            if (sanitized !== undefined) clean[subField.key] = sanitized;
          }
        }
        return clean;
      });
  }
  if (field.type === 'form-fields') {
    const sanitized = sanitizeTemplateValue(value);
    return Array.isArray(sanitized) ? sanitized : fallback;
  }
  // نصوص وروابط وصور وألوان: نص عادي أو نص مترجم {ar,en} للحقول النصية
  if ((field.type === 'text' || field.type === 'textarea') && isLocalizedShape(value)) {
    return sanitizeTemplateValue(value);
  }
  return typeof value === 'string' ? value.slice(0, MAX_TEMPLATE_TEXT) : fallback;
}

function sanitizeTemplateProps(component, props) {
  const instance = createInstance(component.id);
  const clean = { ...instance.props };
  const source = props && typeof props === 'object' && !Array.isArray(props) ? props : {};
  for (const field of component.fields) {
    if (field.key in source) {
      clean[field.key] = sanitizeFieldValue(field, source[field.key], clean[field.key]);
    }
  }
  for (const key of TEMPLATE_COMMON_KEYS) {
    if (!(key in source)) continue;
    if (key === 'paddingY') {
      const number = Number(source.paddingY);
      clean.paddingY = Number.isFinite(number) ? Math.min(200, Math.max(0, Math.round(number))) : clean.paddingY;
    } else if (key === 'align') {
      clean.align = ['start', 'center', 'end'].includes(source.align) ? source.align : clean.align;
    } else if (typeof source[key] === 'string') {
      clean[key] = source[key].slice(0, 100);
    }
  }
  return clean;
}

export function parseTemplate(input) {
  let data = input;
  if (typeof input === 'string') {
    try {
      data = JSON.parse(input);
    } catch {
      return { ok: false, error: 'الملف ليس JSON سليماً. اختر ملف قالب مصدّر من منشئ رؤية' };
    }
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { ok: false, error: 'هذا الملف ليس قالباً من منشئ رؤية' };
  }
  if (data.format !== TEMPLATE_FORMAT) {
    return { ok: false, error: 'هذا الملف ليس قالباً من منشئ رؤية' };
  }
  if (typeof data.version !== 'number' || !Number.isFinite(data.version)) {
    return { ok: false, error: 'إصدار القالب غير واضح في الملف' };
  }
  if (data.version > TEMPLATE_VERSION) {
    return { ok: false, error: 'هذا القالب من إصدار أحدث من المنشئ. حدّث منشئ رؤية أولاً ثم استورد القالب' };
  }
  if (data.version < 1) {
    return { ok: false, error: 'إصدار القالب غير مدعوم' };
  }
  const sourcePage = data.page;
  if (!sourcePage || typeof sourcePage !== 'object' || Array.isArray(sourcePage) || !Array.isArray(sourcePage.components)) {
    return { ok: false, error: 'القالب لا يحتوي صفحة سليمة' };
  }
  if (sourcePage.components.length > MAX_TEMPLATE_COMPONENTS) {
    return { ok: false, error: 'القالب كبير جداً: عدد المكونات أكبر من الحد المسموح' };
  }
  const components = [];
  for (const raw of sourcePage.components) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw) || typeof raw.type !== 'string') {
      return { ok: false, error: 'القالب يحتوي مكوناً غير سليم البنية' };
    }
    const component = getComponent(raw.type);
    if (!component) {
      return { ok: false, error: `يحتوي القالب على مكون غير معروف: ${raw.type}` };
    }
    if (raw.props !== undefined && (typeof raw.props !== 'object' || raw.props === null || Array.isArray(raw.props))) {
      return { ok: false, error: `خصائص مكون «${component.name}» في القالب غير سليمة` };
    }
    const instance = createInstance(component.id);
    instance.props = sanitizeTemplateProps(component, raw.props || {});
    components.push(instance);
  }
  const slug = typeof sourcePage.slug === 'string'
    ? sourcePage.slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '')
    : '';
  return {
    ok: true,
    name: typeof data.name === 'string' && data.name.trim() ? data.name.slice(0, 120) : 'قالب مستورد',
    page: {
      title: typeof sourcePage.title === 'string' && sourcePage.title.trim() ? sourcePage.title.slice(0, 255) : 'قالب مستورد',
      title_en: typeof sourcePage.title_en === 'string' ? sourcePage.title_en.slice(0, 255) : '',
      slug: slug || 'home',
      locales: Array.isArray(sourcePage.locales) && sourcePage.locales.includes('en') ? ['ar', 'en'] : ['ar'],
      seo: normalizeSeo(sourcePage.seo),
      components,
    },
  };
}
