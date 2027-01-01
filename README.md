# پلتفرم هوشمند هرمزگان (HDP)

سامانه هوشمند هرمزگان (HDP) یک پلتفرم فارسی برای نقشه و داده‌های مکانی، مسیریابی زنده، ترافیک، گردشگری، فرهنگ محلی و دستیار صوتی است. ساختار فعلی شامل رابط React، سرور Node.js/Express، پایگاه‌های PostgreSQL و Firebase و ابزارهای دانش محلی با SQLite و FastAPI است؛ ناوبری سراسری، ابزارهای رانندگی/حمل‌ونقل، تم تاریک و ابزارهای اختیاری SEO و تحلیل وب نیز در رابط فراهم شده‌اند.

[![Node.js](https://img.shields.io/badge/Node.js-22.12%2B-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![FastAPI](https://img.shields.io/badge/FastAPI-Local%20APIs-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![SQLite FTS5](https://img.shields.io/badge/SQLite-FTS5-003B57?logo=sqlite&logoColor=white)](https://www.sqlite.org/fts5.html)
[![Mapbox](https://img.shields.io/badge/Maps-Mapbox-000000?logo=mapbox&logoColor=white)](https://www.mapbox.com/)
[![Firebase](https://img.shields.io/badge/Backend-Firebase-FFCA28?logo=firebase&logoColor=black)](https://firebase.google.com/)
[![ElevenLabs](https://img.shields.io/badge/Voice-ElevenLabs-000000?logo=elevenlabs&logoColor=white)](https://elevenlabs.io/)
[![PWA](https://img.shields.io/badge/PWA-Installable-5A0FC8?logo=pwa&logoColor=white)](#وباپ-و-اندروید)
[![Offline RAG](https://img.shields.io/badge/Knowledge%20RAG-Offline%20%7C%20Extractive-147D64)](#اجرای-محلی-و-دانشیار-آفلاین)

## فهرست

- [قابلیت‌ها](#قابلیتها)
- [معماری و فناوری‌ها](#معماری-و-فناوریها)
- [پیش‌نیازها](#پیشنیازها)
- [وضعیت فعلی و روند پیشرفت](#وضعیت-فعلی-و-روند-پیشرفت)
- [راه‌اندازی محلی](#راهاندازی-محلی)
- [تنظیم سرویس‌ها و متغیرهای محیطی](#تنظیم-سرویسها-و-متغیرهای-محیطی)
- [ساخت و اجرای تولیدی](#ساخت-و-اجرای-تولیدی)
- [اجرای محلی و دانش‌یار آفلاین](#اجرای-محلی-و-دانشیار-آفلاین)
- [وب‌اپ و اندروید](#وباپ-و-اندروید)
- [استقرار روی Cloud Run](#استقرار-روی-cloud-run)
- [داده و پایگاه‌داده](#داده-و-پایگاهداده)
- [رابط‌های HTTP و WebSocket](#رابطهای-http-و-websocket)
- [آزمون و عیب‌یابی](#آزمون-و-عیبیابی)
- [امنیت و ملاحظات عملیاتی](#امنیت-و-ملاحظات-عملیاتی)
- [ساختار مخزن](#ساختار-مخزن)

## قابلیت‌ها

- داشبورد، نقشه، جست‌وجو و مدیریت نقاط مکانی (POI)، بازارها و مدارس.
- نقشه هرمزگان با لایه‌های مکانی، Mapbox، مسیر GPS زنده، اطلاعات ترافیک و نقاط حادثه‌خیز.
- پوشش‌های ترافیک بندرعباس و بندرلنگه، دوربین‌های سرعت و هشدار صوتی راننده، ثبت سفر و گزارش حادثه.
- جست‌وجوی سراسری و ناوبری workspace، فهرست کسب‌وکارها و محله‌ها، هواشناسی زنده و ابزارهای ایمنی رانندگی.
- ابزارهای داده‌محور تعرفه بنادر، عوارض جاده‌ای، ظرفیت جزایر و نگهداری خودرو.
- ثبت گزارش‌های ترافیکی و صوتی و همگام‌سازی بلادرنگ آن‌ها با Firebase Firestore و قواعد امنیتی.
- محتوای گردشگری، راهنمای مجازی و پانورامای ۳۶۰ درجه، تقویم رویدادهای فرهنگی و دانش ۱۳ شهرستان.
- واژه‌نامه و ابزار یادگیری گویش بندری، میان‌برهای صوتی راننده و تبدیل متن فارسی به گفتار.
- ورود با حساب Google از طریق Firebase Authentication.
- ذخیره و ویرایش داده‌های هر کاربر در PostgreSQL؛ داده‌های نمونه هرمزگان برای شروع خودکار حساب جدید.
- تکمیل نام و نشانی مکان با Gemini و Google Maps grounding، همراه با ثبت سابقه تکمیل.
- پیشنهاد مسیر بر پایه داده‌های مکانی، فیلترهای شهر/نوع مکان و محاسبه مسیر محلی.
- دستیار گفت‌وگو، پرسش مکانی، تبدیل گفتار به متن، گفت‌وگوی زنده و TTS از Gemini/ElevenLabs یا موتور مرورگر.
- وب‌اپ قابل نصب (PWA) و پیکربندی‌های Android TWA/Capacitor.
- تم روشن/تاریک پایدار در مرورگر؛ ادغام اختیاری Google Analytics 4، Google Ads و تأیید Google Search Console.
- کش آفلاین داده‌ها در `localStorage` مرورگر. این کش SQLite نیست و فقط روی همان مرورگر/دستگاه در دسترس است.

## معماری و فناوری‌ها

| بخش | فناوری |
| --- | --- |
| رابط کاربری | React 19، TypeScript، Vite 8، Tailwind CSS 4 |
| API و سرویس وب | Node.js 22.12+، Express، WebSocket و `node:sqlite` |
| API دانش آفلاین | Python 3.10+، FastAPI، Uvicorn و BM25 |
| ذخیره‌سازی | PostgreSQL/Drizzle برای رکوردهای کاربر، Firestore برای گزارش‌های همگانی و SQLite/FTS5 برای دانش محلی |
| نقشه | Mapbox GL JS و داده‌های مکانی هرمزگان |
| ورود و همگام‌سازی | Firebase Authentication و Firebase Firestore |
| AI و صدا | Gemini، Google Maps grounding، ElevenLabs TTS و Web Speech API مرورگر |
| بسته‌بندی | Vite PWA، Workbox، Android TWA و پیکربندی Capacitor |

در توسعه، Express سرور Vite را به‌صورت middleware راه‌اندازی می‌کند. `npm run dev` فقط سرویس Node را اجرا می‌کند؛ `npm run dev:local` پشته کامل را با FastAPI روی پورت‌های ۸۰۰۰ و ۸۰۰۱ هم بالا می‌آورد. SQLite محلی از سمت Node قابل دسترسی است. در تولید، `npm run build` و `npm start` سرویس Node و `dist/` را اجرا می‌کنند؛ FastAPIهای محلی به‌طور خودکار وارد این استقرار نمی‌شوند. `vite preview` فقط پیش‌نمایش رابط است و API یا WebSocket را اجرا نمی‌کند.

## پیش‌نیازها

- Node.js نسخه `22.12` یا جدیدتر. نسخه‌های پشتیبانی‌شده در `package.json` مشخص شده‌اند.
- Python نسخه `3.10` یا جدیدتر برای سرویس‌های محلی دانش و گراف.
- Bun برای نصب تکرارپذیر وابستگی‌ها از `bun.lock` (یا npm برای نصب معمولی).
- PostgreSQL برای حساب‌های واردشده و داده‌های مکانی دائمی؛ برای اجرای صرف دانش‌یار محلی لازم نیست.
- پروژه Firebase با فعال‌بودن ورود Google برای ورود کاربر و Firestore برای گزارش‌های همگانی.
- توکن عمومی Mapbox با پیشوند `pk.` برای نقشه‌های برداری؛ نقشه canvas جایگزین محلی دارد.
- کلید Gemini و در صورت نیاز کلید ElevenLabs برای قابلیت‌های ابری AI و صدا؛ دانش‌یار محلی به این کلیدها وابسته نیست.

## وضعیت فعلی و روند پیشرفت

| حوزه | وضعیت |
| --- | --- |
| وب‌اپ و API | رابط React، سرور Express و مسیرهای داده/صوت پیاده‌سازی شده‌اند؛ APIهای Express روی پورت `3000` هستند. |
| نقشه و جابه‌جایی | نقشه canvas در دسترس است؛ Mapbox، مسیر GPS زنده، ناوبری سراسری و داده‌های حمل‌ونقل/مسیر با پیکربندی مربوط فعال می‌شوند. |
| ترافیک و ایمنی | داده‌های ترافیک شهری، دوربین سرعت، هشدار صوتی، ثبت سفر و گزارش حوادث در رابط موجودند؛ تازگی داده‌های ثابت و در دسترس‌بودن سرویس‌های زنده به منبع آن‌ها بستگی دارد. |
| دانش آفلاین | JSON دانش هرمزگان با ۳٬۸۷۹ سند در زمان بررسی در گراف FastAPI جست‌وجو می‌شود؛ SQLite/FTS5 هم لایه واژه‌نامه و یادگیری بندری را پشتیبانی می‌کند. |
| داده همگام‌شده | PostgreSQL برای رکوردهای POI کاربر و Firebase Firestore برای گزارش‌های اجتماعی/صوتی و میان‌برهای راننده استفاده می‌شوند؛ این ذخیره‌سازها جایگزین یکدیگر نیستند. |
| فرهنگ و گردشگری | داده‌های چند شهرستان، تقویم فرهنگی، راهنمای مجازی و نمایش پانورامای ۳۶۰ درجه در رابط وجود دارند. |
| ابزارهای خدماتی | تعرفه بندری، عوارض، ظرفیت جزایر، مراقبت خودرو و آب‌وهوا در نماهای مجزا ارائه می‌شوند؛ برخی داده‌ها محلی و برخی نیازمند سرویس بیرونی‌اند. |
| صدا و راننده | Gemini Live، رونویسی، TTS فارسی، انتخاب ElevenLabs و موتور گفتار مرورگر در کد پشتیبانی می‌شوند؛ سرویس‌های ابری به کلید معتبر نیاز دارند. |
| ظاهر و تحلیل وب | تم تاریک با انتخاب ذخیره‌شده مرورگر؛ GA4، Ads و Search Console فقط با شناسه/توکن معتبر و تنظیم اختیاری فعال می‌شوند. |
| PWA و اندروید | سرویس‌ورکر، manifest، آیکون‌ها، Digital Asset Links و تنظیمات TWA/Capacitor اضافه شده‌اند؛ ساخت و امضای بسته نهایی اندروید باید جداگانه طبق راهنمای انتشار انجام شود. |
| محافظت API | محدودکننده‌های حافظه‌ای برای مسیرهای AI، آب‌وهوا و نگه‌داری داده تعریف شده‌اند؛ برای چند replica، rate limit توزیع‌شده در این محدودکننده‌ها وجود ندارد. |
| SEO و انتشار | عنوان/متادیتا، Open Graph، sitemap و robots.txt به‌روزرسانی شده‌اند؛ آزمون TypeScript، آزمون‌های Python و build وجود دارند. workflow خودکار CI در مخزن تعریف نشده است. |

### مرور گام‌به‌گام فایل‌ها و مسیر اجرا

این ترتیب، تغییرات اخیر مخزن را از منبع داده تا قابلیت قابل‌مشاهده در برنامه دنبال می‌کند:

| گام | فایل‌ها و پوشه‌ها | پیشرفت / خروجی |
| --- | --- | --- |
| ۱. گردآوری دانش | `ingest_all_kb.py`، `ingest_history.py`، `public/assets/aistudio/*.json` | داده‌های دانش و موضوعی در فایل‌های محلی JSON تجمیع می‌شوند؛ سند اصلی دانش، مبنای جست‌وجوی گراف است. |
| ۲. بازیابی آفلاین | `local_knowledge/engine.py`، `local_knowledge/api.py`، `local_knowledge/graph_api.py` | گراف سند/موجودیت و رتبه‌بندی BM25 در حافظه ساخته می‌شود؛ API پاسخ استخراجی را از پورت `8000` و API جست‌وجوی گراف را از `8001` ارائه می‌کنند. |
| ۳. SQLite و گویش | `local_knowledge/bandari_fts.py`، `local_knowledge/master_db.py`، `local_knowledge/hormozgan_offline_rag.db`، `src/db/bandariSqlite.ts`، `src/lib/dialectLearning.ts` | FTS5 و جداول محلی واژه‌نامه، عبارت‌ها و اطلاعات گویش بندری را پشتیبانی می‌کنند؛ منبع داده با SQLite محلی و واژه‌نامه کدبیس پر می‌شود. |
| ۴. نقشه و GPS | `src/components/MapboxHormozganCanvas.tsx`، `src/components/LiveGpsRoutingView.tsx`، `src/data/hormozganAccidents2025.ts` | نقشه Mapbox، موقعیت GPS، مسیر زنده و نمایش محورهای حادثه/ترافیک به رابط اضافه شده‌اند؛ کلید Mapbox اختیاری است. |
| ۵. گزارش‌های جامعه | `src/lib/trafficReports.ts`، `src/lib/voiceReports.ts`، `src/types/trafficReport.ts`، `src/types/voiceReport.ts`، `firestore.rules`، `security_spec.md` | گزارش‌های ترافیک و صدا از کلاینت Firebase/Firestore همگام می‌شوند؛ قواعد دسترسی و مشخصات امنیتی کنار کد هستند. |
| ۶. فرهنگ و گردشگری | `src/data/hormozganCulture.ts`، `src/data/hormozganTourism.ts`، `src/data/hormozganVirtualTour.ts`، `src/components/CultureCalendar.tsx`، `src/components/VirtualTourGuide.tsx`، `src/components/Panorama360Viewer.tsx` | محتوای گردشگری، میراث، تقویم و تورهای مجازی/۳۶۰ درجه به برنامه افزوده شده‌اند. |
| ۷. حمل‌ونقل و رانندگی | `src/data/bandarAbbasTrafficPlan.ts`، `src/data/bandarLengehTrafficPlan.ts`، `src/data/hormozganSpeedCameras.ts`، `src/data/hormozganTolls.ts`، `src/data/hormozganTransitLogistics.ts`، `src/data/vehicleCareData.ts`، `src/components/TrafficSpeedCameraVoicePanel.tsx`، `src/components/TripRecorderPanel.tsx` | داده‌های مسیر/ترافیک، هشدار دوربین و ابزارهای سفر، ترانزیت، عوارض و نگهداری خودرو به نماهای برنامه متصل شده‌اند. |
| ۸. جست‌وجو و نمای کار | `src/utils/globalSearch.ts`، `src/data/workspaceNavigation.ts`، `src/components/GlobalSearchModal.tsx`، `src/App.tsx` | جست‌وجوی سراسری و ناوبری بین بخش‌ها، مکان‌ها و ابزارهای برنامه یکپارچه شده‌اند؛ انتخاب تم در مرورگر ذخیره می‌شود. |
| ۹. آب‌وهوا و سرویس‌ها | `src/lib/weatherService.ts`، `src/utils/weatherClient.ts`، `src/components/WeatherForecastView.tsx`، `server.ts` | API آب‌وهوا و مسیرهای داده سرویس‌دهی می‌شوند؛ برخی پاسخ‌ها تحت محدودکننده نرخ سمت سرور قرار دارند. |
| ۱۰. SEO و تحلیل | `index.html`، `public/robots.txt`، `public/sitemap.xml`، `src/utils/googleAnalytics.ts`، `src/utils/googleAds.ts`، `.env.example` | متادیتا و نقشه سایت افزوده شده‌اند؛ ادغام GA4/Ads و تأیید Search Console با متغیرهای اختیاری فعال می‌شود. |
| ۱۱. صوت و راننده | `src/lib/elevenlabs.ts`، `src/utils/persianSpeech.ts`، `src/lib/driverShortcuts.ts`، `src/components/DriverVoiceShortcutsPanel.tsx`، `src/components/DialectDbLearningPanel.tsx` | گفتار فارسی نرمال‌سازی می‌شود؛ میان‌برهای راننده و یادگیری گویش به صدا، داده محلی و در صورت پیکربندی به TTS ابری متصل‌اند. |
| ۱۲. نصب روی موبایل | `vite.config.ts`، `capacitor.config.ts`، `twa-manifest.json`، `public/.well-known/assetlinks.json`، `android-play-store/PLAY_STORE_GUIDE.md` | manifest و سرویس‌ورکر PWA، پیکربندی TWA/Capacitor، سیاست حریم خصوصی و راهنمای بسته‌بندی اندروید فراهم شده‌اند. |
| ۱۳. اجرای محلی | `scripts/dev-local.sh`، `scripts/termux.sh`، `package.json`، `.env.example` | یک فرمان پشته سه‌پورتی را اجرا می‌کند؛ راه‌انداز Termux نصب پیش‌نیازها و شروع روی خود دستگاه را ساده می‌کند. |

موارد وابسته به سرویس بیرونی (Mapbox، Firebase، Gemini و ElevenLabs) با وجود رابط و کد یکپارچه، تا زمان تنظیم پیکربندی و کلید معتبر در محیط اجرا فعال نخواهند شد. FastAPI/گراف محلی، سرویس SQLite در Node، و بسته اندروید سه بخش مستقل با فرمان‌ها و محدودیت‌های استقرار جدا هستند.

## راه‌اندازی محلی

۱. وابستگی‌ها را نصب کنید:

```bash
bun install --frozen-lockfile
```

در صورت استفاده از npm، `npm install --no-package-lock` را اجرا کنید. فایل `.env.example` را به `.env` کپی کرده و مقادیر موردنیاز را تنظیم کنید:

```bash
cp .env.example .env
```

۲. تنظیم Firebase را انجام دهید:

- در Firebase Console، یک Web App ایجاد یا انتخاب کنید و ورود Google را در بخش Authentication فعال کنید.
- فیلدهای پیکربندی Web App را در `firebase-applet-config.json` با مقادیر همان پروژه جایگزین کنید. این فایل در build رابط کاربری استفاده می‌شود.
- دامنه `localhost` و دامنه‌های محیط‌های استقرار را در فهرست Authorized domains مجاز کنید.
- برای اجرای محلی Firebase Admin SDK، Application Default Credentials را تنظیم کنید؛ برای نمونه، `GOOGLE_APPLICATION_CREDENTIALS` را در `.env` به مسیر مطلق فایل service account خارج از مخزن اشاره دهید. روش جایگزین، اجرای `gcloud auth application-default login` است.

۳. یک پایگاه‌داده PostgreSQL بسازید، متغیرهای `SQL_*` را تنظیم و ساختار جدول‌ها را اعمال کنید:

```bash
bun run db:push
```

۴. سرور توسعه (رابط کاربری، API و WebSocket) را اجرا کنید:

```bash
bun run dev
```

برنامه به‌صورت پیش‌فرض در `http://localhost:3000` در دسترس است. برای نصب با npm، فرمان‌های معادل `npm run db:push` و `npm run dev` هستند.

## تنظیم سرویس‌ها و متغیرهای محیطی

متغیرها و توضیح‌های تکمیلی در `.env.example` نگهداری می‌شوند. مقادیر واقعی را در مخزن ثبت نکنید.

| متغیر | لازم برای | توضیح |
| --- | --- | --- |
| `GEMINI_API_KEY` | قابلیت‌های Gemini | کلید سمت سرور برای چت، grounding، صوت و گفت‌وگوی زنده. |
| `SQL_HOST` | API داده‌های کاربر | میزبان PostgreSQL یا مسیر socket در Cloud SQL. |
| `SQL_USER` | API داده‌های کاربر | کاربر محدود برنامه در پایگاه‌داده. |
| `SQL_PASSWORD` | API داده‌های کاربر | گذرواژه کاربر محدود برنامه. |
| `SQL_DB_NAME` | API داده‌های کاربر و Drizzle | نام پایگاه‌داده. |
| `SQL_ADMIN_USER` | `db:push` | کاربر مدیر/مالک برای اعمال schema؛ با کاربر runtime یکی نکنید مگر در محیط محلی آزمایشی. |
| `SQL_ADMIN_PASSWORD` | `db:push` | گذرواژه کاربر مدیر schema. |
| `PORT`, `HOST` | سرور Express | پورت پیش‌فرض `3000` و میزبان پیش‌فرض `0.0.0.0`. در پلتفرم ابری `PORT` را به پلتفرم واگذار کنید؛ برای محدودکردن دسترسی میزبان را تغییر دهید. |
| `LOCAL_HOST` | سرویس‌های محلی | میزبان bind برای FastAPIهای `8000/8001`؛ اسکریپت Termux به‌طور پیش‌فرض از `127.0.0.1` استفاده می‌کند. |
| `LOCAL_KNOWLEDGE_API_URL` | اختیاری، توسعه محلی | مقصد پراکسی Express؛ پیش‌فرض `http://127.0.0.1:8000/api/knowledge/answer`. |
| `LOCAL_GRAPH_API_URL`, `LOCAL_GRAPH_HEALTH_URL` | اختیاری، سرویس FastAPI | مقصد API گراف و health؛ پیش‌فرض‌ها به پورت `8001` اشاره می‌کنند. |
| `VITE_MAPBOX_ACCESS_TOKEN` | نقشه Mapbox | توکن عمومی `pk.*` که در باندل مرورگر قرار می‌گیرد؛ برای دامنه‌های برنامه در Mapbox محدودش کنید. `MAPBOX_ACCESS_TOKEN` برای تنظیم/گزارش وضعیت سمت سرور هم خوانده می‌شود و آن هم باید توکن public باشد. |
| `ELEVENLABS_API_KEY` | اختیاری، TTS ابری | کلید محرمانه سمت سرور؛ هرگز از پیشوند `VITE_` برای این کلید استفاده نکنید. |
| `ELEVENLABS_VOICE_ID`, `ELEVENLABS_MODEL_ID`, `ELEVENLABS_STABILITY`, `ELEVENLABS_SIMILARITY_BOOST`, `ELEVENLABS_TIMEOUT_MS` | اختیاری، TTS | تنظیم صدا، مدل، کیفیت و timeout؛ مقادیر پیش‌فرض در `.env.example` هستند. |
| `VOICE_LIVE_ENABLED`, `GEMINI_LIVE_MODEL`, `GEMINI_TRANSCRIBE_MODEL`, `VOICE_DEFAULT_NAME`, `VOICE_SYSTEM_LANGUAGE`, `VOICE_AUDIO_TIMEOUT_MS`, `VOICE_MAX_AUDIO_MB`, `VOICE_LIVE_WS_PATH` | اختیاری، Gemini voice | تنظیمات سمت سرور برای گفت‌وگوی زنده و صوت؛ به `GEMINI_API_KEY` نیاز دارند. |
| `VITE_VOICE_DEFAULT_LANG`, `VITE_VOICE_DEFAULT_RATE`, `VITE_VOICE_DEFAULT_PRESET`, `VITE_VOICE_LIVE_WS_PATH` | اختیاری، رابط صوتی | تنظیمات غیرمحرمانه‌ای که زمان build در رابط مرورگر قرار می‌گیرند. |
| `VITE_ANDROID_REF_PROJECT_ID`, `VITE_ANDROID_REF_DATABASE_ID` | اختیاری | ارجاع به پروژه/دیتابیس Firebase همراه؛ فقط در صورت اتصال به آن تنظیم شوند. |
| `VITE_GA_MEASUREMENT_ID` | اختیاری، Google Analytics 4 | شناسه اندازه‌گیری معتبر مانند `G-XXXXXXXXXX`؛ در build رابط قرار می‌گیرد. |
| `VITE_GOOGLE_SITE_VERIFICATION` | اختیاری، Search Console | مقدار تگ HTML verification که در صورت معتبر بودن به metadata صفحه اضافه می‌شود. |
| `VITE_GOOGLE_ADS_ID`, `VITE_GOOGLE_ADS_CONVERSION_LABEL` | اختیاری، Google Ads | شناسه Ads مانند `AW-XXXXXXXXXX` و برچسب تبدیل؛ این مقادیر عمومی‌اند و در سمت مرورگر استفاده می‌شوند. |
| `GOOGLE_APPLICATION_CREDENTIALS` | اختیاری، Firebase Admin محلی | مسیر فایل service account؛ در Cloud Run از هویت سرویس و ADC استفاده کنید. |

پیکربندی Firebase سمت مرورگر در `firebase-applet-config.json` است و با متغیرهای `.env` جایگزین نمی‌شود. Firebase Web API key به‌تنهایی رمز محرمانه نیست؛ محدودیت دامنه و API را در Google Cloud تنظیم کنید. `APP_URL` توسط کد فعلی مصرف نمی‌شود و لازم نیست تعریف شود.

## ساخت و اجرای تولیدی

فرمان build ابتدا رابط کاربری را در `dist/` می‌سازد و سپس سرور TypeScript را با esbuild به `server.js` تبدیل می‌کند:

```bash
bun run build
bun run start
```

فرمان‌های npm به‌ترتیب `npm run build` و `npm start` هستند. متغیر `NODE_ENV=production` باید در محیط تولید تنظیم شود. برنامه روی `0.0.0.0:$PORT` گوش می‌دهد تا با پلتفرم‌های ابری سازگار باشد. پس از build هر دو خروجی `dist/` و `server.js` لازم‌اند؛ فقط کپی‌کردن فایل‌های frontend برای اجرای برنامه کافی نیست.

`bun run preview`/`npm run preview` فقط پیش‌نمایش استاتیک Vite است و جایگزین اجرای `start` نیست. برای پاک‌کردن خروجی‌های محلی:

```bash
bun run clean
```

## اجرای محلی و دانش‌یار آفلاین

پشته توسعه محلی سه سرویس دارد و برای پرسش از دانش پایه به سرویس بیرونی یا Gemini نیاز ندارد:

| پورت | سرویس | نقش |
| --- | --- | --- |
| `3000` | React/Vite همراه Express | رابط کاربری، APIهای فعلی و پراکسی درخواست دانش محلی. |
| `8000` | FastAPI محلی | API دانش و ساخت پاسخ استخراجی از شواهد بازیابی‌شده. |
| `8001` | FastAPI گراف دانش | بارگذاری دانش‌نامه، ساخت گراف موجودیت/سند و رتبه‌بندی BM25 آفلاین. |

راه‌اندازی نخست:

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r local_knowledge/requirements.txt
npm install --no-package-lock
npm run dev:local
```

مخزن `bun.lock` دارد و فایل `package-lock.json` ندارد. اگر Bun نصب است، نصب تکرارپذیر وابستگی‌های Node را با `bun install --frozen-lockfile` انجام دهید؛ دستور `npm install --no-package-lock` جایگزین npm است و فایل lock جدیدی در مخزن نمی‌سازد. اگر وابستگی‌های Node ناقص باشند، پیش از اجرای سرویس‌ها دوباره نصبشان کنید تا بسته‌هایی مثل `vite-plugin-pwa` هم حاضر باشند.

پس از اجرا، رابط در `http://localhost:3000` و مستندات تعاملی APIها در `http://localhost:8000/docs` و `http://localhost:8001/docs` در دسترس‌اند. فرمان `npm run dev:local` هر سه سرویس را اجرا می‌کند و با `Ctrl+C` فرایندهای زیرمجموعه را هم می‌بندد. نیازمندی‌های Python در `.venv/` نصب می‌شوند و فایل‌های محیط مجازی/کش Python وارد Git نمی‌شوند. اگر بسته‌های Python نصب نشده باشند، اسکریپت راه‌اندازی فرمان نصب را نمایش می‌دهد.

### اجرای ساده در Termux

در Termux، مخزن را دریافت کنید و وابستگی‌ها را یک‌بار نصب کنید:

```bash
pkg install -y git
git clone https://github.com/mahdihadari59-lgtm/Smart-Maps-and-Assistant.git
cd Smart-Maps-and-Assistant
bash scripts/termux.sh setup
```

برای اجرای برنامه:

```bash
bash scripts/termux.sh start
```

رابط در `http://127.0.0.1:3000` باز می‌شود؛ با `Ctrl+C` هر سه سرویس متوقف می‌شوند. راه‌انداز در صورت نیاز Node.js LTS و Python را با `pkg` نصب می‌کند و سپس وابستگی‌های وب و FastAPI را آماده می‌سازد. Node.js نسخه `22.12` یا جدیدتر لازم است. به‌صورت پیش‌فرض سرویس‌ها فقط روی خود دستگاه در دسترس‌اند؛ برای دسترسی از دستگاه‌های دیگر، `HOST=0.0.0.0 LOCAL_HOST=0.0.0.0 bash scripts/termux.sh start` را اجرا کنید و فقط روی شبکه مورداعتماد از این حالت استفاده کنید.

گراف هنگام شروع از `public/assets/aistudio/knowledge_base_289393fb.json` بارگذاری می‌شود؛ سندها، شهرها، دسته‌ها، موضوع‌ها و کلیدواژه‌ها به گره‌ها و یال‌های محلی تبدیل می‌شوند. جست‌وجو متن پرسش را نرمال‌سازی می‌کند، با رتبه‌بندی BM25 و نزدیکی مکانی (در صورت وجود مختصات) اسناد مرتبط را می‌یابد و در کنار آن رکوردهای جاری فضای کاری مرورگر را هم جست‌وجو می‌کند. API پشتیبانی از `GET /api/graph` و `POST /api/graph/search` را دارد؛ مسیر `POST /api/knowledge/answer` نتایج را به پاسخ استخراجی تبدیل می‌کند. وقتی شاهد محلی پیدا نشود، پاسخ صریحاً اعلام می‌کند که مدرکی پیدا نشده و حدس نمی‌زند. این پیاده‌سازی RAG محلی بدون مولد زبانی است: متن پاسخ از اسناد بازیابی‌شده نقل/خلاصه‌سازی ساختاریافته می‌شود، نه آنکه مدل زبانی جدیدی تولید کند.

در تب «دستیار مسیر»، بخش دانش‌یار آفلاین درخواست‌ها را از Express روی ۳۰۰۰ به FastAPI روی ۸۰۰۰ می‌فرستد؛ FastAPI نیز سرویس گراف روی ۸۰۰۱ را فراخوانی می‌کند. در صورت نیاز می‌توان نشانی سرویس پاسخ را با `LOCAL_KNOWLEDGE_API_URL` تغییر داد. سلامت سرویس‌ها:

```bash
curl http://localhost:3000/api/health
curl http://localhost:8000/api/health
curl http://localhost:8001/api/health
```

برای بررسی یک پرسش سرتاسری از Express تا API دانش و گراف:

```bash
curl -X POST http://localhost:3000/api/local-knowledge/answer \
  -H 'Content-Type: application/json' \
  -d '{"query":"بندرعباس"}'
```

پاسخ موفق شامل `mode: "offline"`، `answer` و `evidence` است. این آزمون به کلید Gemini نیاز ندارد.

آزمون بازیابی گراف:

```bash
.venv/bin/python -m unittest local_knowledge.test_engine
```

این مسیر کاملاً محلی و آفلاین است، اما سایر قابلیت‌های Gemini، ورود Google، پایگاه‌داده ابری و فایل‌های نقشه/فونت بیرونی ممکن است همچنان اینترنت بخواهند. داده‌های مکانی درخواستی از مرورگر فقط برای همان جست‌وجو به API محلی فرستاده می‌شوند و در پایگاه دانش ذخیره نمی‌شوند.

## وب‌اپ و اندروید

Vite PWA با Workbox فایل‌های ثابت build‌شده (مانند JavaScript، CSS، آیکون‌ها و فونت‌ها) و فونت‌های Google را cache می‌کند. این cache، APIها، گزارش‌های Firebase، پاسخ‌های Gemini یا نقشه‌های Mapbox را آفلاین نمی‌کند؛ نصب PWA نیز به‌تنهایی به معنی پشتیبانی کامل همه قابلیت‌ها در حالت بی‌اینترنت نیست.

برای تولید PWA، build معمولی پروژه را اجرا کنید. فایل `vite.config.ts` تنظیمات manifest و سرویس‌ورکر را دارد؛ آیکون‌ها در `public/` هستند. برای ساخت برنامه اندروید، تنظیمات TWA و Capacitor و مراحل انتشار در `twa-manifest.json`، `capacitor.config.ts` و [`android-play-store/PLAY_STORE_GUIDE.md`](android-play-store/PLAY_STORE_GUIDE.md) آمده‌اند. پیش از انتشار، دامنه، شناسه بسته، امضای release و مقدار SHA-256 در `public/.well-known/assetlinks.json` را با برنامه واقعی هماهنگ کنید. این مخزن تنظیمات و راهنمای بسته‌بندی را فراهم می‌کند، اما خروجی release امضاشده یا انتشار در Play Store را شامل نمی‌شود.

## استقرار روی Cloud Run

مخزن یک Dockerfile ندارد؛ استقرار پیشنهادی استفاده از buildpack مبتنی بر Node در Cloud Run است:

1. در Google Cloud، APIهای Cloud Run، Cloud Build و در صورت استفاده از Cloud SQL، Cloud SQL Admin را فعال کنید.
2. پروژه را با Node.js `22.12+` بسازید. buildpack باید وابستگی‌های توسعه را هنگام build نصب کند، چون اسکریپت build از `esbuild` استفاده می‌کند.
3. سرویس را از source مستقر کنید و متغیرهای `GEMINI_API_KEY` و اطلاعات SQL را از Secret Manager به سرویس متصل کنید؛ secretها را در فایل‌های مخزن یا image قرار ندهید.
4. یک service account اختصاصی برای سرویس تنظیم کنید. در صورت اتصال به Cloud SQL، مجوز اتصال Cloud SQL را به آن بدهید، نمونه Cloud SQL را به سرویس متصل کنید و `SQL_HOST` را به مسیر `/cloudsql/PROJECT_ID:REGION:INSTANCE_ID` تنظیم کنید. در غیر این صورت، از شبکه خصوصی یا Cloud SQL Auth Proxy استفاده کنید.
5. متغیرهای `SQL_USER` و `SQL_PASSWORD` باید حساب محدود برنامه باشند. برای `SQL_ADMIN_USER` و `SQL_ADMIN_PASSWORD`، فقط هنگام مرحله استقرار schema از اعتبارنامه مدیر استفاده کنید؛ این دو مقدار را به سرویس runtime ندهید.
6. Firebase Authentication را برای دامنه Cloud Run مجاز کنید. Firebase Admin در Cloud Run از Application Default Credentials و هویت سرویس استفاده می‌کند؛ فایل service account را داخل مخزن یا image نگذارید.
7. مقدار `PORT` را به پلتفرم واگذار کنید. مسیر `/api/health` پاسخ liveness می‌دهد و برای مانیتورینگ ابتدایی قابل استفاده است.

نمونه کلی استقرار با Google Cloud CLI (نام پروژه، منطقه، سرویس و اتصال Cloud SQL را جایگزین کنید):

```bash
gcloud run deploy hdp-hormozgan \
  --source . \
  --region REGION \
  --allow-unauthenticated \
  --add-cloudsql-instances PROJECT_ID:REGION:INSTANCE_ID
```

این فرمان به‌تنهایی secretها، دسترسی‌های service account یا تنظیمات Firebase را ایجاد نمی‌کند؛ آن‌ها را پیش از ارسال ترافیک در Cloud Run پیکربندی کنید. `--allow-unauthenticated` فقط دسترسی به وب‌سایت را عمومی می‌کند و جایگزین احراز هویت Firebase برای APIهای داده نیست.

## داده و پایگاه‌داده

- جدول‌های `users`، `geo_records` و `enrichment_logs` در `src/db/schema.ts` تعریف شده‌اند.
- کاربر پس از نخستین ورود Firebase در PostgreSQL ایجاد/به‌روزرسانی می‌شود؛ داده‌های نمونه هرمزگان هنگام نخستین بارگیری فضای کاری کاربر درج می‌شوند.
- مسیر `db:push` از Drizzle Kit و متغیرهای مدیر `SQL_ADMIN_USER` و `SQL_ADMIN_PASSWORD` استفاده می‌کند. این فرمان schema را مستقیماً با پایگاه‌داده همگام می‌کند و مخزن فعلی migrationهای نسخه‌بندی‌شده ندارد.
- قبل از اجرای schema push روی داده‌های واقعی backup بگیرید و تغییر را ابتدا در محیط آزمایشی اعمال کنید.
- حساب runtime از متغیرهای جداگانه `SQL_USER` و `SQL_PASSWORD` استفاده می‌کند و باید فقط دسترسی لازم برنامه را داشته باشد.
- رکوردهای محلی مرورگر در `localStorage` هستند؛ حذف داده‌های مرورگر یا استفاده از دستگاه دیگر آن کش را حذف/غیرقابل‌دسترس می‌کند. منبع پایدار داده برای کاربر واردشده PostgreSQL است.

## رابط‌های HTTP و WebSocket

تمام endpointها زیر مسیر `/api` هستند. مسیرهای داده مکانی با Firebase Bearer ID token محافظت می‌شوند؛ مسیرهای عمومی AI، آب‌وهوا و ابزارهای داده مشمول محدودکننده‌های نرخ درون‌پردازه‌ای هستند.

| مسیر | روش | احراز هویت | کاربرد |
| --- | --- | --- | --- |
| `/api/health` | GET | خیر | بررسی زنده‌بودن فرایند وب؛ اتصال PostgreSQL یا Gemini را بررسی نمی‌کند. |
| `/api/database/status` | GET | خیر | گزارش وضعیت پایگاه‌داده/سرویس داده برای داشبورد. |
| `/api/database/sync-optimize` | POST | Firebase و کاربر تأییدشده | همگام‌سازی/بهینه‌سازی داده‌های SQLite و PostgreSQL؛ محدودیت نرخ دارد. |
| `/api/weather/live` | GET | خیر | دریافت داده زنده آب‌وهوا؛ محدودیت نرخ عمومی دارد. |
| `/api/traffic/bandar-abbas`, `/api/traffic/bandar-lengeh` | GET | خیر | داده‌های ترافیک شهری؛ محدودیت نرخ عمومی دارد. |
| `/api/counties/bandar-abbas/directory` | GET | خیر | فهرست محلی کسب‌وکارها و نقاط شهر. |
| `/api/settings/config` | GET | خیر | وضعیت عمومی پیکربندی سرور (از جمله وضعیت دسترس‌پذیری سرویس‌ها). |
| `/api/settings/voice` | GET | خیر | خواندن گزینه‌های گفت‌وگوی زنده و صوت. |
| `/api/settings/voice` | POST | Firebase و کاربر تأییدشده | تنظیم گزینه‌های گفت‌وگوی زنده و صوت در همان فرایند سرور. |
| `/api/settings/key` | POST | خیر | تنظیم کلید Gemini در زمان اجرا؛ برای محیط production آن را با secret manager پیکربندی کنید. |
| `/api/settings/elevenlabs` | GET | خیر | خواندن گزینه‌های TTS. |
| `/api/settings/elevenlabs` | POST | Firebase و کاربر تأییدشده | تنظیم گزینه‌های TTS در همان فرایند سرور. |
| `/api/elevenlabs/voices` | GET | خیر | دریافت گزینه‌های صدای ElevenLabs. |
| `/api/tts/elevenlabs`, `/api/tts/persian` | POST | خیر، محدودیت نرخ | تولید صوت با ElevenLabs یا مسیر فارسی سرور. |
| `/api/dialect/stats`, `/api/dialect/learn`, `/api/dialect/search` | GET | خیر | آمار، یادگیری و جست‌وجوی واژه‌های محلی/گویش. |
| `/api/dialect/translate` | POST | خیر، محدودیت نرخ | ترجمه/کمک زبانی برای گویش بندری؛ قابلیت‌های Gemini به کلید نیاز دارند. |
| `/api/dialect/export/jsonl` | GET | خیر | دریافت خروجی واژه‌نامه به قالب JSONL. |
| `/api/driver/shortcut-resolve` | POST | خیر | حل میان‌برهای صوتی راننده. |
| `/api/pois` | GET, POST | Firebase | فهرست و ایجاد رکورد مکانی کاربر. |
| `/api/pois/:id` | PATCH, DELETE | Firebase | ویرایش یا حذف رکورد کاربر. |
| `/api/pois/:id/enrich` | POST | Firebase | تکمیل رکورد با Gemini/Maps و ثبت گزارش. |
| `/api/pois/reset-demo` | POST | Firebase | جایگزینی داده‌های کاربر با داده‌های نمونه. |
| `/api/enrichment-logs` | GET | Firebase | گزارش‌های تکمیل مکان کاربر. |
| `/api/routing/plan` | POST | خیر، محدودیت نرخ | ساخت برنامه مسیر از داده‌های موجود یا داده‌های preview. |
| `/api/chat` | POST | خیر، محدودیت نرخ | گفت‌وگو با Gemini. |
| `/api/audio/transcribe` | POST | خیر، محدودیت نرخ | رونویسی صوت با Gemini. |
| `/api/grounding/reverse-geocode` | POST | خیر، محدودیت نرخ | تبدیل مختصات به اطلاعات مکانی با Maps grounding. |
| `/api/grounding/ask` | POST | خیر، محدودیت نرخ | پرسش مکانی با Gemini و Maps grounding. |
| `/api/local-knowledge/answer` | POST | خیر، محدودیت نرخ | پراکسی Express به RAG استخراجی آفلاین FastAPI در پورت ۸۰۰۰. |
| `/api/live-ws` | WebSocket | خیر | گفت‌وگوی زنده صوتی. |

سرویس محلی FastAPI روی پورت ۸۰۰۰ مسیرهای `/api/health` و `/api/knowledge/answer` را ارائه می‌کند. سرویس گراف روی پورت ۸۰۰۱ مسیرهای `/api/health`، `/api/graph` و `/api/graph/search` را دارد.

محدودکننده‌های حافظه‌ای فعلی حداکثر ۳۰ درخواست AI، ۶۰ درخواست آب‌وهوا/داده و ۱۰ درخواست نگه‌داری پایگاه‌داده را در هر دقیقه برای هر IP اعمال می‌کنند. این شمارنده‌ها بین replicaها به اشتراک گذاشته نمی‌شوند و با راه‌اندازی دوباره فرایند پاک می‌شوند؛ برای استقرار چندنمونه‌ای از محدودکننده توزیع‌شده در لایه ورودی استفاده کنید.

## آزمون و عیب‌یابی

```bash
bun run lint
bun run test
bun run build
```

| نشانه | بررسی |
| --- | --- |
| خطای `GEMINI_API_KEY is not configured` | کلید را در محیط همان فرایند سرور قرار دهید؛ کلید در frontend استفاده نمی‌شود. |
| خطای ورود یا `auth/unauthorized-domain` | Google sign-in را در Firebase فعال و دامنه جاری را به Authorized domains اضافه کنید؛ Web config باید از همان Firebase project باشد. |
| خطای اتصال/ورود PostgreSQL | `SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME` را بررسی کنید؛ برای ساخت جدول‌ها از اعتبارنامه‌های جداگانه `SQL_ADMIN_*` و `db:push` استفاده کنید. |
| صفحه بارگذاری می‌شود ولی API یا WebSocket کار نمی‌کند | در production از `npm start` پس از `npm run build` استفاده کنید، نه `vite preview`؛ مطمئن شوید هم `server.js` و هم `dist/` حاضرند. |
| سرویس ابری خطای پورت می‌دهد | مطمئن شوید نسخه جاری روی `PORT` محیطی گوش می‌دهد و ورودی سرویس به همان پورت HTTP هدایت می‌شود. |
| مسیر health موفق است اما ورود/داده شکست می‌خورد | `/api/health` فقط سلامت فرایند وب را بررسی می‌کند؛ Firebase و PostgreSQL را جداگانه بررسی کنید. |
| پاسخ Gemini با quota یا 403 شکست می‌خورد | اعتبار، محدودیت‌ها و سهمیه کلید Gemini را در پروژه Google Cloud بررسی کنید. |

## امنیت و ملاحظات عملیاتی

- هیچ‌کدام از کلیدهای Gemini، گذرواژه‌های SQL یا فایل service account را commit نکنید. `.env` در `.gitignore` قرار دارد؛ secretهای تولید را در Secret Manager یا سیستم secret پلتفرم نگه دارید.
- درخواست‌های مدیریتی داده با ID token فایربیس احراز هویت می‌شوند و داده‌ها بر اساس کاربر فیلتر می‌شوند. مسیرهای عمومی AI، تنظیم کلید Gemini، مسیریابی و WebSocket همچنان بدون احراز هویت‌اند؛ POST تنظیمات صدا و ElevenLabs و همگام‌سازی پایگاه‌داده به کاربر تأییدشده نیاز دارند. پیش از استقرار عمومی، مسیرهای مدیریتی و سرویس‌های پرهزینه را پشت کنترل دسترسی قابل‌اعتماد قرار دهید؛ محدودکننده‌های درون‌پردازه‌ای جایگزین کنترل دسترسی یا rate limit توزیع‌شده نیستند.
- متغیرهای `VITE_GA_MEASUREMENT_ID` و `VITE_GOOGLE_ADS_ID` قابلیت رهگیری سمت مرورگر را فعال می‌کنند و برای بارگذاری اسکریپت‌های Google به اینترنت نیاز دارند. پیش از فعال‌سازی، الزامات رضایت کاربر و حریم خصوصی در حوزه انتشار خود را بررسی کنید.
- برای HTTPS، دامنه‌های مجاز Firebase و محدودسازی Firebase Web API key را در پلتفرم مقصد تنظیم کنید.
- endpoint سلامت فقط وضعیت HTTP را اعلام می‌کند؛ برای مانیتورینگ عملیاتی، اتصال پایگاه‌داده و وابستگی Gemini را جداگانه پایش کنید.

## ساختار مخزن

```text
.
├── .env.example              # نمونه تنظیمات؛ بدون مقادیر واقعی
├── index.html                # metadata، Open Graph و canonical پایه
├── server.ts                 # Express API، Vite middleware و WebSocket
├── package.json              # اسکریپت‌ها و وابستگی‌ها
├── local_knowledge/          # APIهای FastAPI، گراف BM25 و ابزارهای FTS5
├── scripts/                  # راه‌انداز سه‌سرویسی و Termux
├── public/                   # دارایی‌ها، SEO، PWA و محتوای مرجع
├── android-play-store/       # راهنمای انتشار Android
├── capacitor.config.ts       # تنظیمات Capacitor
├── twa-manifest.json         # تنظیمات Trusted Web Activity
├── firestore.rules           # قواعد دسترسی Firestore
├── src/
│   ├── components/           # نقشه، گردشگری، فرهنگ، صدا و نماهای React
│   ├── context/              # وضعیت ورود Firebase
│   ├── data/                 # داده مکانی، فرهنگی و گردشگری هرمزگان
│   ├── db/                   # PostgreSQL و SQLite/FTS5
│   ├── lib/                  # APIها، گزارش‌های Firestore و منطق دامنه
│   ├── middleware/           # احراز هویت API
│   ├── utils/                # قواعد مکانی، جست‌وجو، تحلیل وب، مسیریابی و آزمون‌ها
│   └── App.tsx               # پوسته اصلی برنامه
```
