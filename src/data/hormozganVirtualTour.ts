/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import hormuz360Img from '../assets/images/hormuz_360_pano_1797939049415.jpg';
import qeshm360Img from '../assets/images/qeshm_360_pano_1797939050876.jpg';
import makran360Img from '../assets/images/makran_360_pano_1797939052123.jpg';
import khamir360Img from '../assets/images/khamir_360_pano_1797939052727.jpg';
import lengeh360Img from '../assets/images/lengeh_360_pano_1797939052826.jpg';
import kish360Img from '../assets/images/kish_360_pano_1797939051228.jpg';

export type GuideLanguage = 'fa' | 'bnd' | 'en' | 'ar' | 'de' | 'fr';

export interface GuideLanguageMeta {
  code: GuideLanguage;
  bcp47: string;
  shortCode: string;
  nativeName: string;
  dir: 'rtl' | 'ltr';
}

export interface LocalGlossaryEntry {
  term: string;
  meaningFa: string;
  sampleSentenceFa: string;
}

export const GUIDE_LANGUAGES: GuideLanguageMeta[] = [
  { code: 'fa', bcp47: 'fa-IR', shortCode: 'FA', nativeName: 'فارسی', dir: 'rtl' },
  { code: 'bnd', bcp47: 'fa-IR', shortCode: 'BND', nativeName: 'بندری (محلی)', dir: 'rtl' },
  { code: 'en', bcp47: 'en-US', shortCode: 'EN', nativeName: 'English', dir: 'ltr' },
  { code: 'ar', bcp47: 'ar-SA', shortCode: 'AR', nativeName: 'العربية', dir: 'rtl' },
  { code: 'de', bcp47: 'de-DE', shortCode: 'DE', nativeName: 'Deutsch', dir: 'ltr' },
  { code: 'fr', bcp47: 'fr-FR', shortCode: 'FR', nativeName: 'Français', dir: 'ltr' },
];

export type QuickTopicKey = 'bestTime' | 'access' | 'research' | 'culture';

export interface VirtualTourHotspot {
  id: string;
  /** Horizontal position inside base panoramic frame (0..100%) */
  u: number;
  /** Vertical position inside base panoramic frame (15..85%) */
  v: number;
  title: Record<GuideLanguage, string>;
  description: Record<GuideLanguage, string>;
}

export interface VirtualTourScene {
  id: string;
  attractionId: string;
  imageUrl: string;
  countyFa: string;
  lat: number;
  lon: number;
  title: Record<GuideLanguage, string>;
  subtitle: Record<GuideLanguage, string>;
  narration: Record<GuideLanguage, string>;
  quickAnswers: Record<QuickTopicKey, Record<GuideLanguage, string>>;
  hotspots: VirtualTourHotspot[];
  localGlossary: LocalGlossaryEntry[];
}

export const GUIDE_UI_STRINGS: Record<
  GuideLanguage,
  {
    assistantTitle: string;
    assistantRole: string;
    playBtn: string;
    pauseBtn: string;
    resumeBtn: string;
    stopBtn: string;
    autoNarrate: string;
    speedLabel: string;
    quickTopicsTitle: string;
    topics: Record<QuickTopicKey, string>;
    speakingStatus: string;
    pausedStatus: string;
    readyStatus: string;
    noVoiceNotice: string;
    narrateHotspotBtn: string;
  }
> = {
  fa: {
    assistantTitle: 'تور لیدر مجازی هرمزگان',
    assistantRole: 'دستیار راهنمای صوتی چندزبانه',
    playBtn: 'پخش راهنما',
    pauseBtn: 'مکث',
    resumeBtn: 'ادامه',
    stopBtn: 'توقف',
    autoNarrate: 'پخش خودکار با تغییر صحنه',
    speedLabel: 'سرعت گوینده',
    quickTopicsTitle: 'سوالات سریع از راهنما:',
    topics: {
      bestTime: 'بهترین زمان بازدید',
      access: 'مسیر دسترسی',
      research: 'ارزش پژوهشی',
      culture: 'فرهنگ بومی',
    },
    speakingStatus: 'در حال روایت...',
    pausedStatus: 'متوقف شده',
    readyStatus: 'آماده برای شروع تور',
    noVoiceNotice:
      'مرورگر شما صدای فارسی نصب‌شده ندارد؛ متن راهنما فعال است و زبان‌های انگلیسی، عربی، آلمانی و فرانسوی با صدا پخش می‌شوند.',
    narrateHotspotBtn: 'شنیدن توضیح این نقطه',
  },
  bnd: {
    assistantTitle: 'راهنمای بندری و محلی هرمزگان',
    assistantRole: 'تور لیدر صوتی با گویش شیرین بندری',
    playBtn: 'بشنو با گویش بندری',
    pauseBtn: 'صبر کن',
    resumeBtn: 'ادامه بده',
    stopBtn: 'بسه دیگه',
    autoNarrate: 'هر صحنه خودش به بندری بگِه',
    speedLabel: 'تندی صدا',
    quickTopicsTitle: 'بپرس از کاکای بندری:',
    topics: {
      bestTime: 'کی بیایم خوبن؟',
      access: 'چطور برم اونجا؟',
      research: 'چه نکته علمی دارن؟',
      culture: 'رسم و رسوم مردم',
    },
    speakingStatus: 'داره با لهجه بندری تعریف اَکُنت...',
    pausedStatus: 'وایساده',
    readyStatus: 'آماده اِی کاکا؟ دکمه پخش بزن',
    noVoiceNotice:
      'مرورگر شما صدای فارسی نصب‌شده ندارد؛ متن کامل با گویش بندری و واژه‌نامه محلی فعال است.',
    narrateHotspotBtn: 'بشنو توضیحش به بندری',
  },
  en: {
    assistantTitle: 'Hormozgan Virtual Guide',
    assistantRole: 'Multilingual Audio Tour Assistant',
    playBtn: 'Play Guide',
    pauseBtn: 'Pause',
    resumeBtn: 'Resume',
    stopBtn: 'Stop',
    autoNarrate: 'Auto-narrate on scene change',
    speedLabel: 'Speed',
    quickTopicsTitle: 'Ask your guide:',
    topics: {
      bestTime: 'Best time',
      access: 'How to get there',
      research: 'Research value',
      culture: 'Local culture',
    },
    speakingStatus: 'Narrating live...',
    pausedStatus: 'Paused',
    readyStatus: 'Ready to guide',
    noVoiceNotice:
      'No matching speech voice is installed on this browser for the selected language; full written guidance remains active.',
    narrateHotspotBtn: 'Listen to this spot',
  },
  ar: {
    assistantTitle: 'المرشد الافتراضي لهرمزغان',
    assistantRole: 'مساعد الدليل الصوتي متعدد اللغات',
    playBtn: 'تشغيل الدليل',
    pauseBtn: 'إيقاف مؤقت',
    resumeBtn: 'متابعة',
    stopBtn: 'إيقاف',
    autoNarrate: 'سرد تلقائي عند تغيير المشهد',
    speedLabel: 'السرعة',
    quickTopicsTitle: 'أسئلة سريعة للمرشد:',
    topics: {
      bestTime: 'أفضل وقت للزيارة',
      access: 'طريقة الوصول',
      research: 'القيمة البحثية',
      culture: 'الثقافة المحلية',
    },
    speakingStatus: 'جارٍ السرد الصوتي...',
    pausedStatus: 'متوقف مؤقتًا',
    readyStatus: 'جاهز لبدء الجولة',
    noVoiceNotice:
      'لا يتوفر صوت مناسب للغة المختارة في هذا المتصفح؛ الدليل النصي الكامل متاح الآن.',
    narrateHotspotBtn: 'استمع لشرح هذه النقطة',
  },
  de: {
    assistantTitle: 'Virtueller Hormozgan-Guide',
    assistantRole: 'Mehrsprachiger Audio-Reiseassistent',
    playBtn: 'Audio starten',
    pauseBtn: 'Pause',
    resumeBtn: 'Fortsetzen',
    stopBtn: 'Stopp',
    autoNarrate: 'Automatisch beim Szenenwechsel',
    speedLabel: 'Tempo',
    quickTopicsTitle: 'Schnellfragen an den Guide:',
    topics: {
      bestTime: 'Beste Reisezeit',
      access: 'Anreise',
      research: 'Forschungswert',
      culture: 'Lokale Kultur',
    },
    speakingStatus: 'Wird vorgelesen...',
    pausedStatus: 'Pausiert',
    readyStatus: 'Bereit für die Tour',
    noVoiceNotice:
      'In diesem Browser ist keine passende Stimme installiert; der vollständige Textguide ist verfügbar.',
    narrateHotspotBtn: 'Diesen Punkt anhören',
  },
  fr: {
    assistantTitle: 'Guide Virtuel d’Hormozgan',
    assistantRole: 'Assistant Audio Multilingue',
    playBtn: 'Écouter le guide',
    pauseBtn: 'Pause',
    resumeBtn: 'Reprendre',
    stopBtn: 'Arrêter',
    autoNarrate: 'Lecture auto au changement de scène',
    speedLabel: 'Vitesse',
    quickTopicsTitle: 'Questions rapides au guide :',
    topics: {
      bestTime: 'Meilleure période',
      access: 'Comment s’y rendre',
      research: 'Valeur scientifique',
      culture: 'Culture locale',
    },
    speakingStatus: 'Narration en cours...',
    pausedStatus: 'En pause',
    readyStatus: 'Prêt pour la visite',
    noVoiceNotice:
      'Aucune voix compatible n’est installée dans ce navigateur ; le script complet reste affiché.',
    narrateHotspotBtn: 'Écouter ce point',
  },
};

export const HORMOZGAN_VIRTUAL_SCENES: VirtualTourScene[] = [
  {
    id: 'hormuz-360',
    attractionId: 'hormuz-rainbow-valley',
    imageUrl: hormuz360Img,
    countyFa: 'هرمز (شهرستان بندرعباس)',
    lat: 27.0585,
    lon: 56.4535,
    title: {
      fa: 'جزیره رنگین‌کمان هرمز',
      bnd: 'جزیره رنگ‌ورنگ هرمز (هرمز نازنین)',
      en: 'Hormuz Rainbow Island',
      ar: 'جزيرة هرمز الملونة',
      de: 'Regenbogeninsel Hormuz',
      fr: 'Île Arc-en-Ciel d’Hormuz',
    },
    subtitle: {
      fa: 'دره رنگین‌کمان، ساحل سرخ و دیاپیر نمکی ۵۰۰ میلیون ساله',
      bnd: 'دره رنگین‌کمان، خاک سرخ گلک و آب آبی تنگه هرمز',
      en: 'Rainbow Valley, Red Beach & 500-Million-Year-Old Salt Dome',
      ar: 'وادي قوس قزح والشاطئ الأحمر والقبة الملحية التاريخية',
      de: 'Regenbogental, Roter Strand & 500 Mio. Jahre alter Salzdom',
      fr: 'Vallée Arc-en-Ciel, Plage Rouge et dôme de sel millénaire',
    },
    narration: {
      fa: 'به جزیره رنگین‌کمان هرمز خوش آمدید. در این نمای پانورامای ۳۶۰ درجه، تپه‌های اکسید آهن، گوگرد و نمک‌های رنگین را می‌بینید که با آب فیروزه‌ای تنگه هرمز پیوند خورده‌اند. این جزیره یکی از شگفت‌انگیزترین گنبدهای نمکی زمین با بیش از پانصد میلیون سال قدمت است. لطفاً برای حفاظت از این میراث طبیعی، از برداشتن خاک سرخ گلک خودداری کنید.',
      bnd: 'سلام کاکا، خوش اومدی به جزیره هرمز! دور تا دور خودت بگرد و ببین ای همه کوه رنگ‌ورنگ از سرخ و زرد گرفته تا آب فیروزه‌ای دریا، چه قشنگ دست‌به‌دست هم دادن. مردم هرمز از قدیم به خاک سرخش اَگَن «گِلَک» که توو نون تُمُشی و سُراغ اَریزن. جون تو کاکا، خاک هرمز نَبَر خونه تا این نگین خلیج فارس همیشَک قشنگ بمونت!',
      en: 'Welcome to Rainbow Valley on Hormuz Island. Pan around this 360-degree view to admire crimson iron-oxide ridges, sulfur yellow hills, and shimmering turquoise waters along the Strait of Hormuz. Formed as a salt diapir over 500 million years ago, this living geological museum showcases more than seventy mineral hues. Please help preserve this fragile soil by never taking sand home.',
      ar: 'مرحبًا بكم في جزيرة هرمز الساحرة. تجول في هذا المشهد البانورامي بزاوية 360 درجة لمشاهدة التلال الحمراء الغنية بأكسيد الحديد والأصفر الكبريتي التي تلتقي بمياه مضيق هرمز الفيروزية. تُعد هرمز واحدة من أروع القباب الملحية في العالم بعمر يتجاوز خمسمائة مليون سنة. نرجو الحفاظ على التربة النادرة وعدم أخذها.',
      de: 'Willkommen auf der Regenbogeninsel Hormuz. Drehen Sie sich in dieser 360-Grad-Ansicht um und entdecken Sie rote Eisenoxid-Hügel, gelben Schwefel und das türkisfarbene Wasser der Straße von Hormus. Dieser Salzdom ist über 500 Millionen Jahre alt und zeigt mehr als siebzig Mineralienfarben. Bitte schützen Sie den empfindlichen Boden.',
      fr: 'Bienvenue sur l’île d’Hormuz. Explorez ce panorama à 360 degrés où les collines d’oxyde de fer rouge et de soufre doré plongent dans les eaux turquoise du détroit d’Ormuz. Formée par un dôme de sel vieux de plus de 500 millions d’années, cette île offre plus de soixante-dix teintes minérales uniques. Merci de préserver ce sol précieux.',
    },
    quickAnswers: {
      bestTime: {
        fa: 'بهترین زمان بازدید از هرمز اواخر آبان تا فروردین است؛ هوای جزیره در این بازه بسیار مطبوع و نور خورشید برای عکاسی رنگ‌های خاک ایده‌آل است.',
        bnd: 'از آخر آبان تا فروردین بیا هرمز که هوا خنک و باحالن! توو تابستون شرجی اَزنت، ولی زمستوناش مثل بهشتن کاکا.',
        en: 'Visit between mid-November and early April for mild breezes, clear skies, and vibrant sunlight across the red and ochre cliffs.',
        ar: 'أفضل فترة للزيارة من نوفمبر إلى أبريل حيث يكون الطقس لطيفًا والضوء مثاليًا لتصوير الألوان الطبيعية.',
        de: 'Ideal sind Mitte November bis April mit milden Temperaturen und optimalem Licht für die leuchtenden Mineralfarben.',
        fr: 'La meilleure période s’étend de novembre à avril, avec une brise douce et une lumière idéale pour les falaises colorées.',
      },
      access: {
        fa: 'سفر به هرمز با شناورهای مسافربری از اسکله شهید حقانی بندرعباس (حدود ۴۵ دقیقه) یا اسکله شهید ذاکری قشم انجام می‌شود.',
        bnd: 'بِش اسکله حقانی بندرعباس، سوار شناور بش که چهل و پنج دقیقه بعد توو هرمز ای. از قشم هم هر روز شناور هَست.',
        en: 'Reach Hormuz by passenger ferry from Shahid Haqqani Port in Bandar Abbas (about 45 minutes) or from Qeshm Island.',
        ar: 'يمكن الوصول إلى الجزيرة عبر القوارب السريعة من ميناء الشهيد حقاني في بندر عباس أو من جزيرة قشم خلال نحو 45 دقيقة.',
        de: 'Die Überfahrt erfolgt per Fähre ab Bandar Abbas (Hafen Shahid Haqqani, ca. 45 Minuten) oder ab der Insel Qeshm.',
        fr: 'L’accès se fait en ferry depuis le port Shahid Haqqani de Bandar Abbas (environ 45 minutes) ou depuis l’île de Qeshm.',
      },
      research: {
        fa: 'جزیره هرمز آزمایشگاه طبیعی زمین‌ساخت نمکی (Salt Tectonics)، کانی‌شناسی اکسید آهن و ارزیابی اثرات گردشگری بر ژئوسایت‌های حساس است.',
        bnd: 'ای جزیره یه موزه زنده زمین‌شناسی‌ین که گنبد نمکش بیش از پونصد میلیون سال عمر دارن و پژوهشگرای دنیا اَیان سرش تحقیق اَکُنن.',
        en: 'A world-class field lab for salt diapir tectonics, hematite mineralogy, coastal geomorphology, and sustainable geotourism capacity.',
        ar: 'مختبر طبيعي عالمي لدراسة تكتونيات الملح ومعادن أكسيد الحديد وتأثيرات السياحة البيئية على الجيولوجيا الحساسة.',
        de: 'Ein einzigartiges Freiluftlabor für Salztektonik, Hämatit-Mineralogie und nachhaltiges Geotourismus-Management.',
        fr: 'Un laboratoire naturel majeur pour la tectonique salifère, la minéralogie de l’hématite et le géotourisme durable.',
      },
      culture: {
        fa: 'خاک سرخ خوراکی «گلک» در آشپزی سنتی هرمز (مثل سس سوراغ و نان تمشی) و نقاشی‌های ساحلی مردم بومی جایگاه ویژه‌ای دارد.',
        bnd: 'خوراک محلی هرمز با نون تُمُشی، مَهیاوه و سُراغ گِلَک خیلی معروفن. مردم مهمون‌نوازش هم با یه لیوان چای کَرَک ازت پذیرایی اَکُنن!',
        en: 'Local islanders sustainably use edible red soil called Gelak in traditional Suragh sauce and celebrate coastal art at the Nadalian Museum.',
        ar: 'تُستخدم التربة الحمراء الصالحة للأكل المسماة «كلك» في صلصة السوراغ التقليدية وفي الفنون الساحلية المحلية.',
        de: 'Die essbare rote Erde Gelak wird in der traditionellen Küche für Suragh-Soße sowie in der lokalen Küstenkunst genutzt.',
        fr: 'La terre rouge comestible « Gelak » entre dans la sauce traditionnelle Suragh et inspire les artistes locaux de l’île.',
      },
    },
    hotspots: [
      {
        id: 'hormuz-red-hills',
        u: 24,
        v: 44,
        title: {
          fa: 'تپه‌های اکسید آهن و گوگرد',
          bnd: 'کوهون رنگ‌ورنگ و خاک گلک',
          en: 'Iron-Oxide & Sulfur Ridges',
          ar: 'تلال أكسيد الحديد والكبريت',
          de: 'Eisenoxid- und Schwefelhügel',
          fr: 'Crêtes d’oxyde de fer et soufre',
        },
        description: {
          fa: 'ترکیب هماتیت سرخ، زردآلوهای گوگردی و سنگ‌های آهکی رنگ‌های منحصربه‌فرد دره رنگین‌کمان را می‌سازد.',
          bnd: 'ای کوهون سرخ و زرد از ترکیب سنگ آهن و گوگردن که وقتی آفتاب می‌خوره، مثل فرش رنگی اَدِرَخشن.',
          en: 'Layers of hematite, sulfur compounds, and limestone create over 70 distinct natural pigments across these ridges.',
          ar: 'طبقات الهيماتيت والكبريت والحجر الجيري تصنع أكثر من سبعين درجة لونية طبيعية.',
          de: 'Hämatit, Schwefel und Kalkstein bilden hier mehr als 70 natürliche Mineraltöne.',
          fr: 'L’hématite, le soufre et le calcaire composent plus de 70 nuances naturelles.',
        },
      },
      {
        id: 'hormuz-strait',
        u: 64,
        v: 42,
        title: {
          fa: 'ساحل سرخ و تنگه هرمز',
          bnd: 'لب دریای سرخ هرمز',
          en: 'Red Beach & Strait of Hormuz',
          ar: 'الشاطئ الأحمر ومضيق هرمز',
          de: 'Roter Strand & Straße von Hormus',
          fr: 'Plage Rouge et détroit d’Ormuz',
        },
        description: {
          fa: 'تماس امواج فیروزه‌ای با ماسه‌های قرمز هماتیتی، یکی از کمیاب‌ترین خطوط ساحلی جهان را شکل می‌دهد.',
          bnd: 'موج فیروزه‌ای دریا وقتی اَخُورِه به ماسه سرخ ساحل، یه منظره‌ای اَسازِه که همتا نداره!',
          en: 'Where gentle turquoise waves wash onto deep crimson iron-rich sand at the entrance of the Persian Gulf.',
          ar: 'حيث تعانق الأمواج الفيروزية الرمال الحمراء النادرة عند مدخل الخليج الفارسي.',
          de: 'Hier treffen türkise Wellen auf tiefroten eisenhaltigen Sand am Eingang des Persischen Golfs.',
          fr: 'Où les vagues turquoise rencontrent le sable pourpre à l’entrée du golfe Persique.',
        },
      },
      {
        id: 'hormuz-salt-cove',
        u: 86,
        v: 60,
        title: {
          fa: 'خلیجک شرقی و بلورهای نمک',
          bnd: 'خور شرقی و سنگون نمک',
          en: 'Eastern Cove & Salt Outcrops',
          ar: 'الخليج الشرقي والبلورات الملحية',
          de: 'Östliche Bucht & Salzkristalle',
          fr: 'Crique orientale et cristaux de sel',
        },
        description: {
          fa: 'رسوبات نمکی دیاپیر در جوار صخره‌های ساحلی، الگوی فرسایش بسیار ارزشمندی برای زمین‌شناسان ایجاد کرده است.',
          bnd: 'اینجا سنگون نمک کنار دریا برق اَزَنن؛ باد و موج طی هزاران سال شکلشون داده.',
          en: 'Coastal salt outcrops shaped by wind and tide offer prime subjects for geological field documentation.',
          ar: 'تكوينات ملحية ساحلية شكلتها الرياح والأمواج وتعد مرجعًا ثمينًا للباحثين الجيولوجيين.',
          de: 'Von Wind und Gezeiten geformte Salzformationen bieten ideale Forschungspunkte.',
          fr: 'Affleurements salins sculptés par le vent et les marées, idéaux pour l’observation géologique.',
        },
      },
    ],
    localGlossary: [
      { term: 'گِلَک', meaningFa: 'خاک سرخ خوراکی و معدنی هرمز', sampleSentenceFa: 'خاک گِلَک رو توو سُراغ و غذاهای سنتی هرمز استفاده اَکُنن.' },
      { term: 'سُراغ', meaningFa: 'سس سنتی تهیه‌شده از ماهی مومغ و گلک', sampleSentenceFa: 'نون تُمُشی با سُراغ مزه‌ی اصیل هرمز اَدِه.' },
      { term: 'نون تُمُشی', meaningFa: 'نان نازک سنتی جنوب پخته‌شده روی تاوه', sampleSentenceFa: 'توو صبحونه‌ی هرمز همیشه نون تُمُشی تازَه هست.' },
      { term: 'بِش / بَش', meaningFa: 'برو (فعل حرکت در گویش بندری)', sampleSentenceFa: 'بِش سمت ساحل سرخ که غروبش دیدن دارن.' },
    ],
  },
  {
    id: 'qeshm-360',
    attractionId: 'qeshm-stars-valley',
    imageUrl: qeshm360Img,
    countyFa: 'قشم',
    lat: 26.8548,
    lon: 56.1011,
    title: {
      fa: 'ژئوپارک جهانی قشم — دره ستارگان',
      bnd: 'دره ستارگون قشم (افسانه برکه خلف)',
      en: 'Qeshm UNESCO Geopark — Valley of Stars',
      ar: 'حديقة قشم الجيولوجية — وادي النجوم',
      de: 'UNESCO-Geopark Qeshm — Tal der Sterne',
      fr: 'Géoparc UNESCO de Qeshm — Vallée des Étoiles',
    },
    subtitle: {
      fa: 'ستون‌ها و سازندهای فرسایشی با قدمت حدود دو میلیون سال',
      bnd: 'ستونون طلایی سنگ‌تراشیده با قصه قدیمی سقوط ستاره',
      en: 'Towering Eroded Sandstone Pillars Sculpted Over 2 Million Years',
      ar: 'أعمدة صخرية وتكوينات رسوبية تشكلت منذ مليوني عام',
      de: 'Zwei Millionen Jahre alte Sandsteinsäulen und Schluchten',
      fr: 'Colonnes de grès sculptées par l’érosion depuis 2 millions d’années',
    },
    narration: {
      fa: 'هم‌اکنون در قلب دره ستارگان قشم، نخستین ژئوپارک جهانی ایران در یونسکو، ایستاده‌اید. به دور خود بچرخید و دیواره‌های مارن و ماسه‌سنگی را ببینید که طی دو میلیون سال توسط باران‌های فصلی و بادهای تند خلیج فارس به شکل مجسمه‌های آسمانی تراشیده شده‌اند. در افسانه‌های مردم روستای برکه خلف، این دره یادگار سقوط یک ستاره است.',
      bnd: 'برار و کاکا، اَلان وسط دره ستارگون قشم وایسادی! مردم روستای برکه خلف اَگَن قدیم‌ندیم یه ستاره از آسمون افتاد زمین و ای دره عجیب ساخته شد. باد و بارون دو میلیون سال ای سنگون رو تراش دادن. عصری که آفتاب اَره پایین، رنگ دیواره‌ئون مثل طلا اَشُه!',
      en: 'You are now standing inside the Valley of Stars, the centerpiece of Iran’s first UNESCO Global Geopark on Qeshm Island. Look around 360 degrees at the golden sandstone columns and wind-carved corridors shaped over roughly two million years. Local folklore from Berkeh Khalaf village whispers that a fallen star sculpted this canyon.',
      ar: 'أنت الآن تقف في قلب وادي النجوم بجزيرة قشم، أول حديقة جيولوجية عالمية في إيران مدرجة لدى اليونسكو. أدر المشهد لترى الأعمدة الرملية الذهبية التي نحتتها الرياح والأمطار الموسمية على مدى مليوني عام.',
      de: 'Sie stehen mitten im Tal der Sterne im ersten UNESCO-Geopark Irans auf der Insel Qeshm. Drehen Sie den Blick um 360 Grad zu den goldenen Sandsteintürmen, die Wind und Regen über rund zwei Millionen Jahre geformt haben.',
      fr: 'Vous êtes au cœur de la Vallée des Étoiles, joyau du premier Géoparc mondial UNESCO d’Iran sur l’île de Qeshm. Admirez à 360 degrés ces cheminées de grès doré façonnées par l’érosion depuis deux millions d’années.',
    },
    quickAnswers: {
      bestTime: {
        fa: 'ساعات عصر و نزدیک غروب در فصل‌های آبان تا اسفند زیباترین رنگ طلایی را روی دیواره‌ها ایجاد می‌کند.',
        bnd: 'از آبان تا اسفند، دَمِ غروب بیا اینجا که نور آفتاب همه‌جا رو طلایی اَکُنت و باد خنکی هم اَیَاد.',
        en: 'Late afternoons between November and March paint the canyon walls in warm amber with comfortable hiking temperatures.',
        ar: 'فترة ما بعد الظهر من نوفمبر إلى مارس تمنح الجدران لونًا ذهبيًا رائعًا وأجواء معتدلة للمشي.',
        de: 'Der späte Nachmittag von November bis März taucht die Schluchten in warmes Gold bei angenehmem Klima.',
        fr: 'La fin d’après-midi entre novembre et mars embrase les parois de lumière dorée avec une météo douce.',
      },
      access: {
        fa: 'از شهر قشم حدود ۲۵ دقیقه در جاده ساحلی جنوب به سمت روستای برکه خلف حرکت کنید؛ دسترسی جاده‌ای آسفالته است.',
        bnd: 'از شهر قشم بیست‌وپنج دقیقه بِش سمت جنوب، جاده‌ی برکه خلف؛ همش آسفالتن و راهش سرراستن.',
        en: 'Located about 25 minutes by coastal road south of Qeshm City near the village of Berkeh Khalaf.',
        ar: 'يبعد نحو 25 دقيقة بالسيارة عبر الطريق الساحلي الجنوبي من مدينة قشم قرب قرية بركه خلف.',
        de: 'Rund 25 Fahrminuten über die südliche Küstenstraße ab Qeshm-Stadt nahe dem Dorf Berkeh Khalaf.',
        fr: 'À environ 25 minutes en voiture au sud de la ville de Qeshm, près du village de Berkeh Khalaf.',
      },
      research: {
        fa: 'این سایت برای مطالعات نرخ فرسایش لایه‌های پلیوسن، ژئومورفولوژی مناطق خشک و اکوتوریسم پایدار یونسکو بسیار مهم است.',
        bnd: 'نخستین ژئوپارک جهانی ایران توو یونسکو همیجاست؛ برای شناخت خاک و فرسایش باد و بارون خیلی ارزش دارن.',
        en: 'Key study site for Pliocene sandstone erosion rates, arid geomorphology, and UNESCO sustainable geotourism models.',
        ar: 'موقع مهم لدراسة معدلات التعرية الجيولوجية ونماذج السياحة الجيولوجية المستدامة.',
        de: 'Wichtiger Forschungsstandort für Erosionsraten des Pliozäns und nachhaltige UNESCO-Geopark-Konzepte.',
        fr: 'Site clé pour l’étude de l’érosion pliocène et du modèle de géotourisme durable de l’UNESCO.',
      },
      culture: {
        fa: 'صنایع دستی بانوان برکه خلف، معماری بومی جزیره و افسانه صدای باد در شب بخشی از میراث زنده پیرامون دره هستند.',
        bnd: 'زنون هنرمند برکه خلف گُلابَتون‌دوزی و خوس‌دوزی قشنگی اَبافن و شب که باد توو دره اَپِیچِه، صداش مثل قصه قدیمی‌ین.',
        en: 'Acoustics of wind echoing through the narrow fissures inspire centuries of island storytelling and local handicrafts.',
        ar: 'ألهم صدى الرياح بين الشقوق الصخرية الكثير من القصص الشعبية والحرف اليدوية في الجزيرة.',
        de: 'Der Klang des Windes in den Felsgängen prägt seit Jahrhunderten die Legenden und das Kunsthandwerk Qeshms.',
        fr: 'L’acoustique du vent dans les failles nourrit depuis longtemps les légendes et l’artisanat local.',
      },
    },
    hotspots: [
      {
        id: 'qeshm-arch',
        u: 38,
        v: 43,
        title: {
          fa: 'طاق و ستون‌های رسوبی مرکزی',
          bnd: 'طاق و ستون سنگی وسط دره',
          en: 'Central Eroded Arch & Pillars',
          ar: 'الأعمدة والأقواس الرسوبية الوسطى',
          de: 'Zentraler Bogen & Felssäulen',
          fr: 'Arche et piliers sédimentaires',
        },
        description: {
          fa: 'انحلال لایه‌های نرم‌تر مارنی باعث پیدایش طاق‌های طبیعی و ستون‌های متوازن در قلب دره شده است.',
          bnd: 'آب و باد لایه‌ی نرم‌تر زیر رو شُستن و ای طاق سنگی رو مثل دروازه درست کردن.',
          en: 'Differential erosion of softer marl beneath denser sandstone caps forms dramatic arches and hoodoos.',
          ar: 'أدى تآكل الطبقات الطينية اللينة أسفل الصخور الصلبة إلى تشكل هذه الأقواس الطبيعية الفريدة.',
          de: 'Unterschiedliche Verwitterung von Mergel und Sandstein formt diese spektakulären Felstore.',
          fr: 'L’érosion différentielle des marnes sous le grès crée ces arches naturelles spectaculaires.',
        },
      },
      {
        id: 'qeshm-monolith',
        u: 64,
        v: 36,
        title: {
          fa: 'ستون برج‌مانند شرقی',
          bnd: 'ستون بلند و پرصدای شرقی',
          en: 'Sentinel Hoodoo Spire',
          ar: 'البرج الصخري الشرقي',
          de: 'Östlicher Felsturm',
          fr: 'Pinacle sentinelle oriental',
        },
        description: {
          fa: 'ارتفاع این ستون‌های فرسایشی بیش از ده متر است و به‌دلیل آکوستیک طبیعی در شب صدایی شبیه نجوا دارد.',
          bnd: 'بلندیش بیش از ده مترن؛ شب که باد اَیاد توو شکافش، انگار دارِه با آدم گپ اَزَنه.',
          en: 'Rising over 10 meters, this vertical spire traps evening winds producing eerie resonant tones.',
          ar: 'يرتفع لأكثر من عشرة أمتار ويُصدر أصداء صوتية عند مرور الرياح ليلًا.',
          de: 'Über 10 Meter hoch; abendliche Winde erzeugen hier faszinierende Klangresonanzen.',
          fr: 'Haut de plus de 10 mètres, ce pinacle résonne étrangement sous le vent du soir.',
        },
      },
      {
        id: 'qeshm-floor',
        u: 50,
        v: 72,
        title: {
          fa: 'کف دره و مسیر پیمایش علمی',
          bnd: 'کف دره و راه قدم‌زدن',
          en: 'Canyon Floor Field Trail',
          ar: 'مسار أرضية الوادي العلمي',
          de: 'Forschungspfad im Talboden',
          fr: 'Sentier géologique au fond du canyon',
        },
        description: {
          fa: 'مسیر گردشگری مشخص‌شده برای جلوگیری از تخریب سازندهای شکننده و مطالعه رسوبات فصلی.',
          bnd: 'از همین راه مشخص‌شده بِش که دیواره‌ئون نازک دره آسیب نبینن.',
          en: 'Designated footpath protecting delicate marl deposits while allowing close inspection of stratified layers.',
          ar: 'مسار مخصص يحمي الرواسب الهشة ويتيح للباحثين معاينة الطبقات الصخرية عن قرب.',
          de: 'Ausgewiesener Pfad zum Schutz der empfindlichen Mergelschichten entlang der Schlucht.',
          fr: 'Sentier balisé préservant les dépôts fragiles tout en révélant la stratification rocheuse.',
        },
      },
    ],
    localGlossary: [
      { term: 'بِرکه', meaningFa: 'آب‌انبار سنتی گنبددار جنوب', sampleSentenceFa: 'روستای برکه خلف اسمش از آب‌انبارهای قدیمی گرفته‌ن.' },
      { term: 'گَلابَتون‌دوزی', meaningFa: 'سوزن‌دوزی با نخ‌های طلایی و نقره‌ای', sampleSentenceFa: 'لباس بندری با گلابتون‌دوزی قشم خیلی درخشندن.' },
      { term: 'گَپ زَدَن', meaningFa: 'صحبت کردن و خوش‌وبش', sampleSentenceFa: 'دور آتیش کنار ساحل گپ زدن صفا دارن.' },
    ],
  },
  {
    id: 'makran-360',
    attractionId: 'jask-makran-coast',
    imageUrl: makran360Img,
    countyFa: 'جاسک',
    lat: 25.6439,
    lon: 57.7745,
    title: {
      fa: 'سواحل مکران و دماغه کوه‌مبارک جاسک',
      bnd: 'ساحل بکر مکران و کوه‌مبارک جاسک',
      en: 'Makran Coast & Kuh-e Mobarak Cliffs',
      ar: 'ساحل مكران ومنحدرات كوه مبارك',
      de: 'Makran-Küste & Kuh-e-Mobarak-Klippen',
      fr: 'Côte de Makran et falaises de Kuh-e Mobarak',
    },
    subtitle: {
      fa: 'تلاقی امواج دریای عمان با طاق‌های صخره‌ای طلایی در شرق هرمزگان',
      bnd: 'موج سبز دریای عمان و طاق سنگی طلایی شرق هرمزگان',
      en: 'Where the Sea of Oman Meets Golden Eroded Arches in Eastern Hormozgan',
      ar: 'التقاء أمواج بحر عُمان بالأقواس الصخرية الذهبية شرق هرمزغان',
      de: 'Wo der Golf von Oman auf goldene Felsbögen trifft',
      fr: 'Là où la mer d’Oman embrasse les arches dorées d’Hormozgan',
    },
    narration: {
      fa: 'به شرقی‌ترین نگین هرمزگان، ساحل بکر مکران و صخره‌های کوه‌مبارک در شهرستان جاسک خوش آمدید. در این نمای ۳۶۰ درجه، تلاقی امواج زمردی دریای عمان را با طاق‌های سنگی طلایی می‌بینید. این منطقه یکی از شاخص‌ترین پهنه‌های زمین‌ساخت فرورانش مکران و از دروازه‌های تاریخی تجارت دریایی در اقیانوس هند بوده است.',
      bnd: 'خوش اومدی به جاسک کاکا، لب دریای عمان! اینجا مکران هرمزگانن که موج بلند و زمردیش اَکوبه به سنگ طلایی کوه‌مبارک و طاق سنگی قشنگ ساخته. ناخداهای قدیمی از همین‌جا بادبان اَکشیدن و اَرَفتن هند و زنگبار.',
      en: 'Welcome to the dramatic Makran Coast and Kuh-e Mobarak headland in Jask, eastern Hormozgan. Rotate around to take in golden eroded sea arches overlooking the emerald Sea of Oman. Geologically shaped by the active Makran Subduction Zone, this shoreline also served as a vital historic maritime landmark for sailors crossing between India and Persia.',
      ar: 'مرحبًا بكم في ساحل مكران البكر ورأس كوه مبارك في جاسك شرقي هرمزغان. شاهد في هذه الجولة البانورامية الأقواس الصخرية الذهبية المطلة على مياه بحر عُمان الزمردية.',
      de: 'Willkommen an der unberührten Makran-Küste am Kap Kuh-e Mobarak bei Jask. Genießen Sie den 360-Grad-Blick auf goldene Felsenbögen über dem smaragdgrünen Golf von Oman.',
      fr: 'Bienvenue sur la côte sauvage de Makran et le cap de Kuh-e Mobarak à Jask. Explorez ce panorama ouvert sur les arches dorées baignées par les eaux émeraude de la mer d’Oman.',
    },
    quickAnswers: {
      bestTime: {
        fa: 'آبان تا اواخر اسفند با طلوع‌های خیره‌کننده بر فراز دریای عمان و دمای معتدل بهترین فصل سفر به جاسک است.',
        bnd: 'از آبان تا اسفند بیا جاسک که صبحاش خنک و آفتابش رو دریای عمان دیدن دارن!',
        en: 'From November through March, cool ocean breezes and golden sunrises create ideal coastal exploration weather.',
        ar: 'من نوفمبر حتى مارس، حيث النسائم البحرية اللطيفة وشروق الشمس الذهبي على بحر عُمان.',
        de: 'Von November bis März bieten kühle Meeresbrisen und goldene Sonnenaufgänge perfekte Bedingungen.',
        fr: 'De novembre à mars, la brise marine et les levers de soleil dorés offrent des conditions idéales.',
      },
      access: {
        fa: 'از مسیر جاده ساحلی ۹۱ بندرعباس – میناب – سیریک – جاسک حدود ۳۱۵ کیلومتر؛ همچنین فرودگاه جاسک فعال است.',
        bnd: 'از بندرعباس بِش میناب و سیریک تا برسی جاسک، حدود سیصد کیلومتر راه ساحلی‌ین؛ فرودگاه جاسک هم فعالن.',
        en: 'Accessible via coastal Highway 91 from Bandar Abbas through Minab and Sirik (approx. 315 km) or via Jask Airport.',
        ar: 'عبر الطريق الساحلي 91 من بندر عباس مرورًا بميناب وسيريك نحو 315 كم، أو عبر مطار جاسك.',
        de: 'Über die Küstenstraße 91 ab Bandar Abbas über Minab und Sirik (ca. 315 km) oder per Flug nach Jask.',
        fr: 'Par la route côtière 91 depuis Bandar Abbas via Minab et Sirik (env. 315 km) ou par l’aéroport de Jask.',
      },
      research: {
        fa: 'محدوده فرورانش مکران، ژئومورفولوژی طاق‌های دریایی و زیستگاه‌های لاک‌پشت‌های دریایی محورهای اصلی پژوهش در جاسک هستند.',
        bnd: 'این ساحل برای بررسی لاک‌پشتون دریایی، سنگون مکران و راه تجارت قدیمی اقیانوس هند خیلی مهمن.',
        en: 'Major research hub for the Makran Subduction Zone, marine arch evolution, sea turtle nesting beaches, and Indo-European telegraph history.',
        ar: 'مركز بحثي مهم لدراسة نطاق اندساس مكران وتكوين الأقواس البحرية وموائل السلاحف البحرية.',
        de: 'Bedeutendes Forschungsgebiet für die Makran-Subduktionszone, Küstenbögen und Meeresschildkröten-Habitate.',
        fr: 'Terrain d’étude majeur pour la zone de subduction de Makran, les arches marines et la nidification des tortues.',
      },
      culture: {
        fa: 'مردمان جاسک حافظ فرهنگ دریانوردی مکران، آیین‌های صیادی و پیوند زیبای سنت‌های هرمزگانی و بلوچی هستند.',
        bnd: 'توو جاسک فرهنگ دریانوردی بندری با مهمون‌نوازی بلوچی قاطی شده؛ ماهی‌اش هم توو تمام جنوب بی‌نظیرن!',
        en: 'Jask blends Hormozgani maritime heritage with Baluch coastal traditions, music, and historic ocean navigation lore.',
        ar: 'يمزج ساحل جاسك بين التراث البحري لهرمزغان والتقاليد الساحلية البلوشية والموسيقى المحلية.',
        de: 'Jask vereint maritime Hormozgan-Traditionen mit belutschischer Küstenkultur und Seefahrtsgeschichte.',
        fr: 'Jask mêle patrimoine maritime d’Hormozgan et traditions côtières baloutches.',
      },
    },
    hotspots: [
      {
        id: 'makran-arch',
        u: 44,
        v: 52,
        title: {
          fa: 'طاق دریایی کوه‌مبارک',
          bnd: 'طاق سنگی کوه‌مبارک',
          en: 'Kuh-e Mobarak Sea Arch',
          ar: 'قوس كوه مبارك البحري',
          de: 'Felsbogen von Kuh-e Mobarak',
          fr: 'Arche marine de Kuh-e Mobarak',
        },
        description: {
          fa: 'فرسایش مداوم امواج اقیانوسی طاقی طبیعی در صخره آهکی ساخته که یکی از نمادهای سواحل مکران است.',
          bnd: 'موج اقیانوس توو صخره‌ی طلایی این طاق بزرگ رو تراش داده که نماد جاسکن.',
          en: 'Carved continuously by Indian Ocean swells into golden coastal rock, standing as an icon of Makran.',
          ar: 'نحتته أمواج المحيط في الصخر الذهبي ليصبح أحد أشهر معالم ساحل مكران.',
          de: 'Von der Brandung des Indischen Ozeans in goldenes Küstengestein geformt.',
          fr: 'Sculptée par la houle de l’océan Indien, cette arche est emblématique de Makran.',
        },
      },
      {
        id: 'makran-cove',
        u: 76,
        v: 72,
        title: {
          fa: 'خلیجک شنی و غار دریایی',
          bnd: 'ساحل دنج و خونه لاک‌پشتون',
          en: 'Hidden Cove & Sea Grotto',
          ar: 'الخليج المخفي والكهف البحري',
          de: 'Versteckte Bucht & Meeresgrotte',
          fr: 'Crique cachée et grotte marine',
        },
        description: {
          fa: 'سواحل بکر ماسه‌ای در پای صخره‌ها زیستگاه امنی برای پرندگان ساحلی و لاک‌پشت‌های دریایی هستند.',
          bnd: 'ای ساحل خلوت پای کوه، پناهگاه پرنده‌ئون دریایی و لاک‌پشتای خلیج فارسن.',
          en: 'Secluded sandy coves beneath sheer cliffs shelter shorebirds and seasonal sea turtle nests.',
          ar: 'خليج رملي هادئ أسفل المنحدرات يوفر مأوى للطيور البحرية والسلاحف.',
          de: 'Abgeschiedene Buchten unter steilen Klippen bieten Schutz für Seevögel und Schildkröten.',
          fr: 'Ces criques isolées au pied des falaises abritent oiseaux côtiers et tortues marines.',
        },
      },
      {
        id: 'makran-horizon',
        u: 18,
        v: 36,
        title: {
          fa: 'افق دریای عمان و مسیر تجارت کهن',
          bnd: 'راه قدیمی ناخداها سمت هند',
          en: 'Sea of Oman Maritime Horizon',
          ar: 'أفق بحر عُمان وطريق التجارة القديم',
          de: 'Horizont des Golfs von Oman',
          fr: 'Horizon de la mer d’Oman',
        },
        description: {
          fa: 'مسیر تاریخی دریانوردان خلیج فارس، هند و شرق آفریقا و ایستگاه قدیمی خط تلگراف هندواروپا.',
          bnd: 'از همین دریای عمان قدیم لنجون بادبانی اَرَفتن هند و آفریقا و خبر تجارت اَآوَردن.',
          en: 'Ancient sailing route linking the Persian Gulf, India, and East Africa alongside the 19th-century telegraph line.',
          ar: 'طريق ملاحي تاريخي ربط الخليج الفارسي بالهند وشرق إفريقيا.',
          de: 'Historische Seeroute zwischen Persischem Golf, Indien und Ostafrika.',
          fr: 'Ancienne route maritime reliant le golfe Persique, l’Inde et l’Afrique de l’Est.',
        },
      },
    ],
    localGlossary: [
      { term: 'ناخدا', meaningFa: 'کاپیتان و فرمانده لنج دریانوردی', sampleSentenceFa: 'ناخدای مکران راه ستاره‌ئون توو شب خوب اَدُنِه.' },
      { term: 'مَکران', meaningFa: 'ساحل تاریخی شرق هرمزگان تا دریای عمان', sampleSentenceFa: 'آفتاب طلوع ساحل مکران بی‌مثالن.' },
      { term: 'جُهاز / لِنج', meaningFa: 'شناور چوبی باری و صیادی سنتی', sampleSentenceFa: 'لنجون صیادی صبح زود اَرن دل دریا.' },
    ],
  },
  {
    id: 'khamir-360',
    attractionId: 'khamir-mangrove',
    imageUrl: khamir360Img,
    countyFa: 'بندرخمیر',
    lat: 26.9426,
    lon: 55.7495,
    title: {
      fa: 'جنگل‌های دریایی حرای بندرخمیر',
      bnd: 'خور و جنگل سبز حرای بندرخمیر',
      en: 'Hara Mangrove Forest — Bandar Khamir',
      ar: 'غابات المانغروف (حرا) في بندر خمير',
      de: 'Hara-Mangrovenwald — Bandar Khamir',
      fr: 'Forêt de Mangroves d’Hara — Bandar Khamir',
    },
    subtitle: {
      fa: 'ذخیره‌گاه زیست‌کره یونسکو و آبراهه‌های جزرومدی آینه‌گون',
      bnd: 'درختون شناور روی آب شور و قایق‌سواری صبحگاهی',
      en: 'UNESCO Biosphere Reserve & Mirror-Like Tidal Waterways',
      ar: 'محمية محيط حيوي لدى اليونسكو وممرات مائية هادئة',
      de: 'UNESCO-Biosphärenreservat & spiegelglatte Gezeitenkanäle',
      fr: 'Réserve de biosphère UNESCO et canaux turquoise',
    },
    narration: {
      fa: 'آرامش صبحگاهی ذخیره‌گاه زیست‌کره خوران در بندرخمیر را تجربه کنید. این جنگل‌های شناور آبزی از گونه حرا با مکانیسم طبیعی نمک‌زدایی، آب شور خلیج فارس را تصفیه می‌کنند و یکی از مهم‌ترین پناهگاه‌های پرندگان مهاجر و کانون‌های ترسیب کربن آبی در خاورمیانه به شمار می‌روند.',
      bnd: 'ببین کاکا چه آرامشی توو خُور بندرخمیر هست! این درختای سبز حرا آب شور دریا رو خودشون شیرین اَکُنن و جون اَدَن به ماهی و پرنده. صبح زود که مَد بالا اَیاد، سوار قایق بش و بزن توو آبراهه‌ئون مثل آینه!',
      en: 'Glide quietly through the morning mist of the Khouran UNESCO Biosphere Reserve in Bandar Khamir. These floating Avicennia marina mangroves naturally desalinate Persian Gulf seawater, sheltering flamingos and herons while storing vital blue carbon.',
      ar: 'استمتع بهدوء الصباح في محمية خوران للمحيط الحيوي في بندر خمير. تقوم أشجار المانغروف بتحلية مياه البحر طبيعيًا وتُعد ملاذًا للطيور المهاجرة.',
      de: 'Erleben Sie die Morgenruhe im UNESCO-Biosphärenreservat Khouran bei Bandar Khamir. Die schwimmenden Mangroven entsalzen Meerwasser auf natürliche Weise und binden wichtiges Blue Carbon.',
      fr: 'Glissez dans la brume matinale de la réserve de biosphère UNESCO de Khouran à Bandar Khamir. Ces mangroves filtrent naturellement l’eau salée et abritent de nombreux oiseaux migrateurs.',
    },
    quickAnswers: {
      bestTime: {
        fa: 'بهترین زمان قایق‌سواری و پرنده‌نگری در ساعات اولیه صبح و هنگام مد آب، از آبان تا اسفند است.',
        bnd: 'صبح زود وقتی آب بالا اُومده (مد) از آبان تا اسفند بیا که هم هوا خنکن هم پرنده‌ئون زیادن.',
        en: 'Early mornings during high tide between November and March offer calm mirror reflections and active birdlife.',
        ar: 'ساعات الصباح الباكر خلال المد العالي من نوفمبر إلى مارس هي الأنسب للتجول ومراقبة الطيور.',
        de: 'Frühe Morgenstunden bei Flut von November bis März sind ideal für ruhige Bootsfahrten und Vogelbeobachtung.',
        fr: 'Tôt le matin à marée haute, entre novembre et mars, pour observer les oiseaux dans le calme.',
      },
      access: {
        fa: 'حدود یک ساعت رانندگی از بندرعباس در محور ساحلی بندرخمیر تا اسکله گردشگری لشتغان و پل خمیر.',
        bnd: 'یه ساعت از بندرعباس بِش جاده ساحلی غرب تا برسی اسکله گردشگری خمیر و لشتغان.',
        en: 'About a 1-hour scenic drive west of Bandar Abbas along the coastal road to Khamir’s eco-boat pier.',
        ar: 'نحو ساعة بالسيارة غرب بندر عباس إلى مرسى القوارب البيئية في بندر خمير.',
        de: 'Rund eine Autostunde westlich von Bandar Abbas bis zum Öko-Bootsanleger von Khamir.',
        fr: 'Environ une heure de route à l’ouest de Bandar Abbas jusqu’à l’embarcadère écotouristique de Khamir.',
      },
      research: {
        fa: 'پایش ترسیب کربن آبی، زیست‌شناسی نمک‌زدایی درخت حرا و سرشماری پرندگان آبزی تالاب بین‌المللی رامسر.',
        bnd: 'اینجا یکی از مهم‌ترین تالاب‌های جهانه برای پاک‌کردن آب دریا و زندگی پرنده‌های مهاجر.',
        en: 'Primary ecosystem site for blue carbon quantification, mangrove salt-excretion physiology, and Ramsar migratory bird censuses.',
        ar: 'موقع أساسي لأبحاث الكربون الأزرق وفسيولوجيا تحلية المياه وتعداد الطيور المهاجرة.',
        de: 'Spitzenstandort für Blue-Carbon-Forschung, Salzphysiologie und Ramsar-Wasservogelzählungen.',
        fr: 'Site majeur pour l’étude du carbone bleu, du dessalement naturel et des oiseaux migrateurs Ramsar.',
      },
      culture: {
        fa: 'بندرخمیر با مدیریت محلی تالاب، قایق‌سازی سنتی و فرهنگ مهمان‌نواز ملوانی به‌عنوان الگوی «بندر سبز» شناخته می‌شود.',
        bnd: 'بندرخمیر شهر سبز ایرانه؛ مردمش عاشق دریا و قایق‌سازی‌ان و با روی باز بهت خوشامد اَگَن.',
        en: 'Bandar Khamir champions community-led wetland conservation and earned recognition as a national green wetland city.',
        ar: 'تشتهر بندر خمير بحماية السكان المحليين للأهوار وتقاليد بناء القوارب والضيافة البحرية.',
        de: 'Bandar Khamir gilt als Vorbild für gemeindebasierten Feuchtgebietsschutz und grüne Küstenentwicklung.',
        fr: 'Bandar Khamir est reconnue pour la protection participative de ses zones humides et son accueil maritime.',
      },
    },
    hotspots: [
      {
        id: 'khamir-channel',
        u: 46,
        v: 58,
        title: {
          fa: 'آبراهه جزرومدی حرا',
          bnd: 'آبراهه سبز و آروم حرا',
          en: 'Tidal Mirror Channel',
          ar: 'القناة المائية للمانغروف',
          de: 'Gezeitenkanal im Mangrovenwald',
          fr: 'Canal de marée turquoise',
        },
        description: {
          fa: 'کانال‌های طبیعی هنگام مد مسیر قایق‌سواری بی‌صدا برای مشاهده ریشه‌های تنفسی درختان حرا هستند.',
          bnd: 'وقتی مَد بالا اَیاد، قایق آروم از لای درختون رد اَبه و ریشه‌ئون حرا اَدینی.',
          en: 'Calm navigable channels at high tide expose breathing roots (pneumatophores) and nursery waters for fish.',
          ar: 'قنوات هادئة عند المد تكشف عن الجذور التنفسية للأشجار ومناطق تكاثر الأسماك.',
          de: 'Ruhige Kanäle bei Flut zeigen die Atemwurzeln der Mangroven und Kinderstuben der Fische.',
          fr: 'Canaux calmes révélant les racines aériennes et les nurseries naturelles de poissons.',
        },
      },
      {
        id: 'khamir-mountains',
        u: 24,
        v: 26,
        title: {
          fa: 'کوهستان‌های آهکی پس‌زمینه',
          bnd: 'کوهون خشک پشت جنگل سبز',
          en: 'Limestone Mountain Backdrop',
          ar: 'الجبال الجيرية في الأفق',
          de: 'Kalksteingebirge im Hintergrund',
          fr: 'Montagnes calcaires en toile de fond',
        },
        description: {
          fa: 'هم‌جواری کوهستان‌های خشک زاگرس جنوبی با تالاب سبز دریایی یکی از نادرترین تضادهای اقلیمی ایران است.',
          bnd: 'یه طرف کوه خشک زاگرسه، یه طرف جنگل سبز وسط آب؛ خیلی کم‌نظیرن!',
          en: 'Dramatic contrast between arid southern Zagros limestone ridges and the thriving marine forest below.',
          ar: 'تباين مدهش بين جبال زاغروس الجافة والغابة البحرية الخضراء.',
          de: 'Beeindruckender Kontrast zwischen trockenem Zagros-Kalkstein und üppigem Meereswald.',
          fr: 'Contraste saisissant entre les reliefs arides du Zagros et la forêt marine verdoyante.',
        },
      },
    ],
    localGlossary: [
      { term: 'خُور', meaningFa: 'شاخه یا آبراهه دریایی میان ساحل و جنگل حرا', sampleSentenceFa: 'قایق‌سواری توو خُور بندرخمیر خیلی آرومن.' },
      { term: 'مَد', meaningFa: 'بالا آمدن آب دریا در شبانه‌روز', sampleSentenceFa: 'موقع مَد راه آبراهه‌ئون باز اَبه.' },
      { term: 'اَبه', meaningFa: 'می‌شود (در گویش بندری)', sampleSentenceFa: 'صبح زود که هوا خنکن، عکس گرفتن خوب اَبه.' },
    ],
  },
  {
    id: 'lengeh-360',
    attractionId: 'bandar-lengeh-heritage',
    imageUrl: lengeh360Img,
    countyFa: 'بندرلنگه',
    lat: 26.5579,
    lon: 54.8807,
    title: {
      fa: 'بندرلنگه و بادگیرهای تاریخی ساحل',
      bnd: 'بندرلنگه، بادگیرا و لنجون قدیمی',
      en: 'Bandar Lengeh Heritage & Windcatchers',
      ar: 'بندر لنجه وملاقف الهواء التاريخية',
      de: 'Historisches Bandar Lengeh & Windtürme',
      fr: 'Patrimoine et tours à vent de Bandar Lengeh',
    },
    subtitle: {
      fa: 'مروارید خلیج فارس با عمارت‌های مرجانی، بادگیرها و لنج‌های چوبی',
      bnd: 'مروارید خلیج فارس با خونه مرجانی و لنج‌سازی یونسکو',
      en: 'Pearl of the Persian Gulf — Coral-Stone Facades, Badgirs & Wooden Dhows',
      ar: 'لؤلؤة الخليج الفارسي بمبانيها التراثية ومراكبها الخشبية',
      de: 'Perle des Persischen Golfs mit Badgirs und traditionellen Dhows',
      fr: 'Perle du golfe Persique, badgirs et boutres en bois',
    },
    narration: {
      fa: 'به میدان ساحلی تاریخی بندرلنگه خوش آمدید. بادگیرهای چهارجهته که نسیم خنک دریا را بدون مصرف انرژی به داخل خانه‌ها هدایت می‌کنند، گواهی درخشان بر هوش معماری مردمان جنوب ایران هستند. در سمت دریا نیز لنج‌های چوبی سنتی دیده می‌شوند که ساخت آن‌ها در فهرست میراث جهانی یونسکو ثبت شده است.',
      bnd: 'کاکا خوش اومدی به بندرلنگه و بندر کنگ! نگاه کن اون بادگیرای بلند چطور باد خنک دریا رو بی‌برق اَکِشَن توو خونه. اون سمت لب دریا هم لنجون چوبی‌ین که استادکارای خودمونه بدون نقشه اَسازیَن و ثبت یونسکوان!',
      en: 'Welcome to the sunlit heritage waterfront of Bandar Lengeh. Towering four-sided windcatchers called badgirs capture cooling sea breezes with zero electricity, while wooden lenj dhows—honored by UNESCO—rest gently in the turquoise harbor.',
      ar: 'مرحبًا بكم في الواجهة البحرية التراثية لبندر لنجه. تعمل ملاقف الهواء التاريخية على تبريد المنازل بنسيم البحر دون كهرباء، وتصطف المراكب الخشبية المسجلة لدى اليونسكو على الميناء.',
      de: 'Willkommen am historischen Hafen von Bandar Lengeh. Vierseitige Windtürme (Badgirs) leiten die kühle Meeresbrise ganz ohne Strom ins Innere, während traditionelle Lenj-Boote im Hafen ankern.',
      fr: 'Bienvenue sur le front de mer historique de Bandar Lengeh. Les tours à vent (badgirs) rafraîchissent naturellement les demeures tandis que les boutres traditionnels inscrits à l’UNESCO reposent dans le port.',
    },
    quickAnswers: {
      bestTime: {
        fa: 'آبان تا فروردین با هوای دلپذیر ساحلی و نور طلایی روی گچ‌بری‌های عمارت فکری و بندر کنگ بهترین زمان بازدید است.',
        bnd: 'از آبان تا فروردین بیا که قدم‌زدن لب ساحل و دیدن عمارت فکری خیلی صفا دارن.',
        en: 'November through April offers pleasant seaside strolls and warm afternoon light over the carved stucco facades.',
        ar: 'من نوفمبر إلى أبريل للاستمتاع بالمشي الساحلي والضوء الدافئ على الواجهات التراثية.',
        de: 'November bis April für entspannte Spaziergänge im warmen Licht der historischen Fassaden.',
        fr: 'De novembre à avril pour flâner au bord de l’eau sous une lumière douce.',
      },
      access: {
        fa: 'دسترسی از محور ساحلی بندرعباس – بندرخمیر – بندرلنگه (حدود ۱۹۰ کیلومتر) یا پرواز مستقیم به فرودگاه بندرلنگه.',
        bnd: 'از بندرعباس بِش بندرخمیر تا برسی بندرلنگه، حدود صدونود کیلومتر جاده ساحلی‌ین؛ فرودگاه هم داره.',
        en: 'About 190 km west of Bandar Abbas along the coastal highway, or via direct flights to Bandar Lengeh Airport.',
        ar: 'يبعد نحو 190 كم غرب بندر عباس عبر الطريق الساحلي أو عبر مطار بندر لنجه.',
        de: 'Etwa 190 km westlich von Bandar Abbas entlang der Küstenstraße oder per Direktflug.',
        fr: 'À environ 190 km à l’ouest de Bandar Abbas par la route côtière ou en avion.',
      },
      research: {
        fa: 'تحلیل تهویه طبیعی بادگیرها (CFD)، مستندسازی دانش یونسکو لنج‌سازی بندر کنگ و تاریخ تجارت مروارید.',
        bnd: 'دانش ساخت لنج چوبی و خنک‌کردن خونه‌ها با بادگیر توو دنیا معروف و ثبت یونسکوان.',
        en: 'Architectural aerodynamics of passive windcatchers, UNESCO wooden shipbuilding craft documentation, and Gulf pearl trade archives.',
        ar: 'دراسة التهوية الطبيعية في الملاقف وتوثيق صناعة السفن الخشبية وتاريخ تجارة اللؤلؤ.',
        de: 'Forschung zu passiver Kühlung in Windtürmen, UNESCO-Bootsbaukunst und Perlentradition.',
        fr: 'Études sur la ventilation naturelle des badgirs, la charpenterie navale UNESCO et le commerce des perles.',
      },
      culture: {
        fa: 'بندرلنگه و بندر کنگ مرکز موسیقی دریانوردی، ناخدایی، شعر شروه و صنایع دستی دریایی غرب هرمزگان هستند.',
        bnd: 'آهنگ دریانوردی، دَمّام، شروه و داستانای مروارید از قدیم قلب لنگه و کنگ رو زنده نگه داشته.',
        en: 'Rich maritime music, traditional captaincy guilds, and wood-carving heritage thrive in Bandar Lengeh and nearby Kong.',
        ar: 'تزدهر في بندر لنجه وكنج الموسيقى البحرية وفنون النواخذة والحرف اليدوية الساحلية.',
        de: 'Maritime Musik, Kapitänstraditionen und Holzschnitzkunst prägen das Leben in Lengeh und Kong.',
        fr: 'Musique maritime, savoir-faire des capitaines et sculpture sur bois font vivre Lengeh et Kong.',
      },
    },
    hotspots: [
      {
        id: 'lengeh-badgir',
        u: 68,
        v: 28,
        title: {
          fa: 'بادگیرهای چندجهته عمارت فکری',
          bnd: 'بادگیرای خنک عمارت فکری',
          en: 'Multi-Directional Windcatchers',
          ar: 'ملاقف الهواء متعددة الاتجاهات',
          de: 'Vierseitige Windtürme (Badgirs)',
          fr: 'Tours à vent multidirectionnelles',
        },
        description: {
          fa: 'شاهکار مهندسی اقلیمی برای تهویه و خنک‌سازی طبیعی ساختمان‌ها در تابستان‌های مرطوب خلیج فارس.',
          bnd: 'بی‌هیچ برقی باد دریا رو اَگیرن و توو گرمای تابستون خونه رو خنک اَکُنن.',
          en: 'Ingenious passive cooling towers engineered to draw in coastal breezes even on calm humid days.',
          ar: 'تحفة هندسية مناخية لتبريد المباني طبيعيًا في صيف الخليج الفارسي.',
          de: 'Meisterwerk passiver Klimatechnik für natürliche Kühlung im feuchten Golfklima.',
          fr: 'Chef-d’œuvre bioclimatique assurant un rafraîchissement naturel en climat humide.',
        },
      },
      {
        id: 'lengeh-dhows',
        u: 18,
        v: 44,
        title: {
          fa: 'لنج‌های سنتی چوبی (میراث یونسکو)',
          bnd: 'لنجون چوبی دست‌ساز (یونسکو)',
          en: 'Traditional Lenj Dhows (UNESCO)',
          ar: 'المراكب الخشبية التقليدية (اليونسكو)',
          de: 'Traditionelle Lenj-Boote (UNESCO)',
          fr: 'Boutres traditionnels Lenj (UNESCO)',
        },
        description: {
          fa: 'دانش ساخت و هدایت لنج‌های چوبی در بندر کنگ و بندرلنگه بخشی از میراث ناملموس یونسکو است.',
          bnd: 'استادکارای بندر کنگ و لنگه ای لنجون رو با تجربه سینه به سینه و چوب ساج اَسازن.',
          en: 'Crafted by master shipwrights without blueprints, carrying centuries of Gulf sailing heritage.',
          ar: 'صناعة السفن الخشبية وإدارتها جزء من التراث العالمي غير المادي لليونسكو.',
          de: 'Ohne Baupläne gefertigte Holzschiffe als lebendiges UNESCO-Kulturerbe.',
          fr: 'Façonnés sans plans par les maîtres charpentiers, inscrits au patrimoine de l’UNESCO.',
        },
      },
    ],
    localGlossary: [
      { term: 'بادگیر', meaningFa: 'برج تهویه طبیعی هوا در معماری جنوب', sampleSentenceFa: 'بادگیرای لنگه توو تابستون خونه رو خنک اَکُنن.' },
      { term: 'لِنج‌سازی', meaningFa: 'هنر سنتی ساخت کشتی‌های چوبی (ثبت یونسکو)', sampleSentenceFa: 'لنج‌سازی بندر کنگ میراث همه‌ی خلیج فارسن.' },
      { term: 'مَروا / مروارید', meaningFa: 'گوهر تاریخی تجارت دریایی خلیج فارس', sampleSentenceFa: 'بندرلنگه رو از قدیم مروارید خلیج فارس اَگُفتَن.' },
    ],
  },
  {
    id: 'kish-360',
    attractionId: 'kish-greek-ship',
    imageUrl: kish360Img,
    countyFa: 'کیش (شهرستان بندرلنگه)',
    lat: 26.5356,
    lon: 53.9165,
    title: {
      fa: 'سواحل مرجانی و غروب کشتی یونانی کیش',
      bnd: 'ساحل مرجانی کیش و غروب کشتی یونانی',
      en: 'Kish Coral Coast & Greek Ship Sunset',
      ar: 'شاطئ كيش المرجاني والسفينة اليونانية',
      de: 'Korallenküste Kish & Griechisches Schiff',
      fr: 'Côte corallienne de Kish et navire grec',
    },
    subtitle: {
      fa: 'آب‌های شفاف مرجانی، ماسه سفید و نماد غروب خلیج فارس',
      bnd: 'آب زلال مرجانی و غروب طلایی رو دریای کیش',
      en: 'Crystal Coral Waters, White Sand & Iconic Persian Gulf Sunset',
      ar: 'مياه مرجانية صافية ورمال بيضاء وغروب أيقوني',
      de: 'Kristallklares Korallenwasser und legendärer Sonnenuntergang',
      fr: 'Eaux coralliennes cristallines et coucher de soleil mythique',
    },
    narration: {
      fa: 'از غروب طلایی جزیره مرجانی کیش لذت ببرید. در مقابل شما، کشتی یونانی که از سال ۱۳۴۵ خورشیدی در آب‌های کم‌عمق ساحل آرام گرفته است، در کنار ماسه‌های سفید مرجانی و نخلستان ساحلی یکی از محبوب‌ترین مناظر خلیج فارس را می‌سازد.',
      bnd: 'غروب قشنگ جزیره کیش رو نگاه کن کاکا! آب این‌قد زلالن که کف دریا اَبینی. اون کشتی یونانی هم از سال چهل‌وپنج اینجا آرام گرفته و کنار نخلون و ماسه سفید، دل همه‌ی مسافرا رو اَبَره!',
      en: 'Enjoy the golden sunset along Kish Island’s white coral shore. Resting offshore since 1966, the silhouette of the grounded Greek Ship glows against the amber Persian Gulf horizon, framed by gentle waves and swaying palms.',
      ar: 'استمتع بغروب الشمس الذهبي على ساحل جزيرة كيش المرجاني الأبيض حيث ترسو السفينة اليونانية التاريخية منذ عام 1966 في مشهد ساحر.',
      de: 'Genießen Sie den goldenen Sonnenuntergang an der weißen Korallenküste von Kish mit der markanten Silhouette des Griechischen Schiffs.',
      fr: 'Savourez le coucher de soleil doré sur le sable corallien de Kish, face à la silhouette emblématique du navire grec échoué depuis 1966.',
    },
    quickAnswers: {
      bestTime: {
        fa: 'آبان تا فروردین بهترین آب‌وهوا برای تفریحات دریایی، غواصی مرجانی و تماشای غروب کشتی یونانی است.',
        bnd: 'از آبان تا فروردین بیا کیش که برای غواصی، دوچرخه‌سواری و غروب لب ساحل عالی‌ین.',
        en: 'Between November and April, pleasant temperatures make diving, cycling, and sunset visits unforgettable.',
        ar: 'من نوفمبر إلى أبريل للاستمتاع بالغوص والأنشطة البحرية ومشاهدة الغروب.',
        de: 'November bis April bieten ideales Wetter zum Tauchen, Radfahren und für Sonnenuntergänge.',
        fr: 'Entre novembre et avril, le climat est idéal pour la plongée, le vélo et les couchers de soleil.',
      },
      access: {
        fa: 'پرواز مستقیم از بندرعباس و مراکز استان‌ها یا سفر دریایی از بندر چارک و بندر آفتاب.',
        bnd: 'یا با پرواز از بندرعباس بیا یا بِش بندر چارک و آفتاب و با لندینگ‌کرافت بزن به جزیره کیش.',
        en: 'Direct flights from Bandar Abbas and major cities, or ferry crossings from Bandar Charak and Aftab.',
        ar: 'رحلات جوية مباشرة من بندر عباس والمدن الكبرى أو عبر العبارات من ميناء جارك وآفتاب.',
        de: 'Direktflüge ab Bandar Abbas und Großstädten oder Fähren ab Bandar Charak und Aftab.',
        fr: 'Vols directs depuis Bandar Abbas et les grandes villes, ou ferry depuis Charak et Aftab.',
      },
      research: {
        fa: 'پایش سلامت آب‌سنگ‌های مرجانی خلیج فارس، هیدرولوژی قنات ۲۵۰۰ ساله کاریز و باستان‌شناسی شهر حریره.',
        bnd: 'مرجانون زیر آب، قنات قدیمی کاریز و شهر تاریخی حریره کیش گنج واقعی برای پژوهش‌ان.',
        en: 'Key marine biology site for coral reef resilience, ancient coral-ceiling Kariz aqueduct hydrology, and Harireh excavations.',
        ar: 'موقع بحثي مهم لدراسة الشعاب المرجانية وقناة كاريز القديمة وآثار مدينة حريره.',
        de: 'Wichtig für Korallenriff-Forschung, die antike Kariz-Wasserleitung und Archäologie in Harireh.',
        fr: 'Site majeur pour le suivi des coraux, l’aqueduc antique de Kariz et la cité d’Harireh.',
      },
      culture: {
        fa: 'کیش تاریخی با صید مروارید، دریانوردی سنتی و موسیقی بومی خلیج فارس پیوندی دیرینه دارد.',
        bnd: 'پشت این همه زیبایی امروزی کیش، تاریخ قدیمی صید مروارید و نغمه‌ئون شیرین خلیج فارس زنده‌ست.',
        en: 'Beyond its modern promenade, Kish preserves deep traditions of historic pearl diving, sailing, and Gulf poetry.',
        ar: 'ترتبط كيش تاريخيًا بصيد اللؤلؤ والملاحة التقليدية والشعر والموسيقى الخليجية.',
        de: 'Neben der modernen Promenade bewahrt Kish eine lange Tradition des Perlentauchens und der Seefahrt.',
        fr: 'Au-delà de son visage moderne, Kish perpétue la mémoire de la pêche aux perles et de la poésie du Golfe.',
      },
    },
    hotspots: [
      {
        id: 'kish-ship',
        u: 34,
        v: 48,
        title: {
          fa: 'کشتی به گل‌نشسته یونانی',
          bnd: 'کشتی قدیمی یونانی لب آب',
          en: 'The Historic Greek Ship',
          ar: 'السفينة اليونانية التاريخية',
          de: 'Historisches Griechisches Schiff',
          fr: 'Le navire grec historique',
        },
        description: {
          fa: 'کشتی باری ساخت اسکاتلند (۱۹۴۳) که بیش از نیم قرن به یکی از شاخص‌ترین نمادهای گردشگری خلیج فارس تبدیل شده است.',
          bnd: 'بیش از پنجاه سالن که اینجا کنار ساحل کیش وایساده و دَم غروب عکساش معروف‌ترینن.',
          en: 'Built in Scotland in 1943, this grounded cargo vessel has become Kish’s most photographed sunset landmark.',
          ar: 'سفينة شحن بُنيت في اسكتلندا عام 1943 وأصبحت أشهر معالم الغروب في الجزيرة.',
          de: 'Ein 1943 in Schottland gebautes Frachtschiff und das berühmteste Wahrzeichen der Insel.',
          fr: 'Cargo construit en Écosse en 1943, devenu le symbole le plus photographié de Kish.',
        },
      },
      {
        id: 'kish-palms',
        u: 78,
        v: 44,
        title: {
          fa: 'نوار ساحلی مرجانی و نخلستان',
          bnd: 'ساحل سفید و نخلستون کیش',
          en: 'Coral Beach & Palm Promenade',
          ar: 'الشاطئ المرجاني وممشى النخيل',
          de: 'Korallenstrand & Palmenpromenade',
          fr: 'Plage corallienne et promenade',
        },
        description: {
          fa: 'بستر روشن مرجانی باعث انعکاس شفاف رنگ آبی و فیروزه‌ای دریا در طول نوار ساحلی کیش می‌شود.',
          bnd: 'ماسه سفید مرجانی آب رو آینه‌وار آبی اَکُنت و کنار نخلون صفا دارن.',
          en: 'Bright white coral sands reflect crystal hues of turquoise and frame the island’s coastal cycling path.',
          ar: 'تعكس الرمال المرجانية البيضاء ألوان البحر الفيروزية الصافية على طول الممشى.',
          de: 'Heller Korallensand reflektiert das kristallklare Türkis entlang des Küstenradwegs.',
          fr: 'Le sable corallien blanc sublime les nuances turquoise le long de la piste côtière.',
        },
      },
    ],
    localGlossary: [
      { term: 'کاریز', meaningFa: 'قنات تاریخی زیرزمینی با سقف مرجانی کیش', sampleSentenceFa: 'قنات کاریز بیش از دو هزار سال آب شیرین اَآوَرده.' },
      { term: 'نَخلستون', meaningFa: 'باغ نخل و خرما کنار ساحل', sampleSentenceFa: 'دَم غروب کنار نخلستون کیش نسیم خنکی اَیاد.' },
      { term: 'زُلال / صاف', meaningFa: 'آب شفاف مرجانی که کف دریا پیداست', sampleSentenceFa: 'آب ساحل کیش اون‌قد زُلالن که ماهیا پیدا هستن.' },
    ],
  },
];
