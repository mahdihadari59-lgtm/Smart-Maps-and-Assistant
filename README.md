# پلتفرم هوشمند هرمزگان (HDP)

سامانه‌ای وب برای مدیریت و تحلیل داده‌های مکانی استان هرمزگان؛ شامل نقشه و فهرست نقاط مکانی، تکمیل اطلاعات با هوش مصنوعی، مسیریابی، گفت‌وگوی مکانی و ابزارهای داشبوردی. رابط کاربری فارسی و راست‌چین است و برنامه به‌صورت یک وب‌اپ React و یک سرویس Node.js/Express اجرا می‌شود.

## فهرست

- [قابلیت‌ها](#قابلیت‌ها)
- [معماری و فناوری‌ها](#معماری-و-فناوری‌ها)
- [پیش‌نیازها](#پیش‌نیازها)
- [راه‌اندازی محلی](#راه‌اندازی-محلی)
- [تنظیم سرویس‌ها و متغیرهای محیطی](#تنظیم-سرویس‌ها-و-متغیرهای-محیطی)
- [ساخت و اجرای تولیدی](#ساخت-و-اجرای-تولیدی)
- [اجرای محلی و دانش‌یار آفلاین](#اجرای-محلی-و-دانش‌یار-آفلاین)
- [استقرار روی Cloud Run](#استقرار-روی-cloud-run)
- [داده و پایگاه‌داده](#داده-و-پایگاه‌داده)
- [رابط‌های HTTP و WebSocket](#رابط‌های-http-و-websocket)
- [آزمون و عیب‌یابی](#آزمون-و-عیب‌یابی)
- [امنیت و ملاحظات عملیاتی](#امنیت-و-ملاحظات-عملیاتی)
- [ساختار مخزن](#ساختار-مخزن)

## قابلیت‌ها

- داشبورد، نقشه، جست‌وجو و مدیریت نقاط مکانی (POI)، بازارها و مدارس.
- ورود با حساب Google از طریق Firebase Authentication.
- ذخیره و ویرایش داده‌های هر کاربر در PostgreSQL؛ داده‌های نمونه هرمزگان برای شروع خودکار حساب جدید.
- تکمیل نام و نشانی مکان با Gemini و Google Maps grounding، همراه با ثبت سابقه تکمیل.
- پیشنهاد مسیر بر پایه داده‌های مکانی، فیلترهای شهر/نوع مکان و محاسبه مسیر محلی.
- دستیار گفت‌وگو، پرسش مکانی، تبدیل گفتار به متن و ارتباط زنده صوتی.
- کش آفلاین داده‌ها در `localStorage` مرورگر. این کش SQLite نیست و فقط روی همان مرورگر/دستگاه در دسترس است.

## معماری و فناوری‌ها

| بخش | فناوری |
| --- | --- |
| رابط کاربری | React 19، TypeScript، Vite 8، Tailwind CSS 4 |
| API و سرویس وب | Node.js، Express، WebSocket |
| داده | PostgreSQL، Drizzle ORM و Drizzle Kit |
| ورود کاربر | Firebase Web SDK و Firebase Admin SDK |
| هوش مصنوعی | Google Gemini API و Maps grounding |

در توسعه، Express سرور Vite را به‌صورت middleware راه‌اندازی می‌کند؛ در تولید، همان سرویس Express فایل‌های `dist/` را ارائه می‌دهد. بنابراین صرف اجرای `vite preview` برای آزمایش کامل برنامه کافی نیست و API یا WebSocket را اجرا نمی‌کند.

## پیش‌نیازها

- Node.js نسخه `22.12` یا جدیدتر. نسخه‌های پشتیبانی‌شده در `package.json` مشخص شده‌اند.
- Python نسخه `3.10` یا جدیدتر برای سرویس‌های محلی دانش و گراف.
- Bun برای نصب تکرارپذیر وابستگی‌ها از `bun.lock` (یا npm برای نصب معمولی).
- PostgreSQL برای حساب‌های واردشده و داده‌های دائمی.
- پروژه Firebase با فعال‌بودن روش ورود Google.
- کلید Gemini برای قابلیت‌های هوش مصنوعی. بدون آن، برخی قابلیت‌های مبتنی بر AI کار نمی‌کنند؛ بخش‌های محلی مسیریابی همچنان در دسترس‌اند.

## راه‌اندازی محلی

۱. وابستگی‌ها را نصب کنید:

```bash
bun install --frozen-lockfile
```

در صورت استفاده از npm، `npm install` را اجرا کنید. فایل `.env.example` را به `.env` کپی کرده و مقادیر موردنیاز را تنظیم کنید:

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
| `PORT` | اختیاری | پورت HTTP؛ پیش‌فرض `3000`. در پلتفرم‌های ابری مقدار محیطی پلتفرم استفاده می‌شود. |
| `LOCAL_KNOWLEDGE_API_URL` | اختیاری، توسعه محلی | آدرس FastAPI پاسخ استخراجی؛ پیش‌فرض `http://127.0.0.1:8000/api/knowledge/answer`. |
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
npm install
npm run dev:local
```

پس از اجرا، رابط در `http://localhost:3000` و مستندات تعاملی APIها در `http://localhost:8000/docs` و `http://localhost:8001/docs` در دسترس‌اند. فرمان `npm run dev:local` هر سه سرویس را اجرا می‌کند و با توقف آن، فرایندهای زیرمجموعه را هم می‌بندد. نیازمندی‌های Python در `.venv/` نصب می‌شوند و فایل‌های محیط مجازی/کش Python وارد Git نمی‌شوند. اگر بسته‌های Python نصب نشده باشند، اسکریپت راه‌اندازی فرمان نصب را نمایش می‌دهد.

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

آزمون بازیابی گراف:

```bash
.venv/bin/python -m unittest local_knowledge.test_engine
```

این مسیر کاملاً محلی و آفلاین است، اما سایر قابلیت‌های Gemini، ورود Google، پایگاه‌داده ابری و فایل‌های نقشه/فونت بیرونی ممکن است همچنان اینترنت بخواهند. داده‌های مکانی درخواستی از مرورگر فقط برای همان جست‌وجو به API محلی فرستاده می‌شوند و در پایگاه دانش ذخیره نمی‌شوند.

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

تمام endpointها زیر مسیر `/api` هستند. مسیرهای داده مکانی با Firebase Bearer ID token محافظت می‌شوند؛ مسیرهای AI و مسیریابی در پیاده‌سازی فعلی عمومی‌اند.

| مسیر | روش | احراز هویت | کاربرد |
| --- | --- | --- | --- |
| `/api/health` | GET | خیر | بررسی زنده‌بودن فرایند وب؛ اتصال PostgreSQL یا Gemini را بررسی نمی‌کند. |
| `/api/pois` | GET, POST | Firebase | فهرست و ایجاد رکورد مکانی کاربر. |
| `/api/pois/:id` | PATCH, DELETE | Firebase | ویرایش یا حذف رکورد کاربر. |
| `/api/pois/:id/enrich` | POST | Firebase | تکمیل رکورد با Gemini/Maps و ثبت گزارش. |
| `/api/pois/reset-demo` | POST | Firebase | جایگزینی داده‌های کاربر با داده‌های نمونه. |
| `/api/enrichment-logs` | GET | Firebase | گزارش‌های تکمیل مکان کاربر. |
| `/api/routing/plan` | POST | خیر | ساخت برنامه مسیر از داده‌های موجود یا داده‌های preview. |
| `/api/chat` | POST | خیر | گفت‌وگو با Gemini. |
| `/api/audio/transcribe` | POST | خیر | رونویسی صوت با Gemini. |
| `/api/grounding/reverse-geocode` | POST | خیر | تبدیل مختصات به اطلاعات مکانی با Maps grounding. |
| `/api/grounding/ask` | POST | خیر | پرسش مکانی با Gemini و Maps grounding. |
| `/api/local-knowledge/answer` | POST | خیر | پراکسی Express به RAG استخراجی آفلاین FastAPI در پورت ۸۰۰۰. |
| `/api/live-ws` | WebSocket | خیر | گفت‌وگوی زنده صوتی. |

سرویس محلی FastAPI روی پورت ۸۰۰۰ مسیرهای `/api/health` و `/api/knowledge/answer` را ارائه می‌کند. سرویس گراف روی پورت ۸۰۰۱ مسیرهای `/api/health`، `/api/graph` و `/api/graph/search` را دارد.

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
- درخواست‌های مدیریتی داده با ID token فایربیس احراز هویت می‌شوند و داده‌ها بر اساس کاربر فیلتر می‌شوند. با این حال endpointهای AI، مسیریابی و WebSocket در کد فعلی عمومی هستند؛ برای استقرار عمومی، هزینه و سوءاستفاده احتمالی را با rate limiting، سهمیه یا کنترل دسترسی در لایه ورودی مدیریت کنید.
- برای HTTPS، دامنه‌های مجاز Firebase و محدودسازی Firebase Web API key را در پلتفرم مقصد تنظیم کنید.
- endpoint سلامت فقط وضعیت HTTP را اعلام می‌کند؛ برای مانیتورینگ عملیاتی، اتصال پایگاه‌داده و وابستگی Gemini را جداگانه پایش کنید.

## ساختار مخزن

```text
.
├── server.ts                 # Express API، Vite middleware و WebSocket
├── package.json              # اسکریپت‌ها و وابستگی‌ها
├── firebase-applet-config.json # پیکربندی Web SDK فایربیس
├── src/
│   ├── components/           # نماها و اجزای React
│   ├── context/              # وضعیت ورود Firebase
│   ├── data/                 # داده نمونه هرمزگان
│   ├── db/                   # schema، اتصال و عملیات PostgreSQL
│   ├── lib/                  # Gemini و Firebase
│   ├── middleware/           # احراز هویت API
│   ├── utils/                # قواعد مکانی، مسیریابی، کش و آزمون‌ها
│   └── App.tsx               # پوسته اصلی برنامه
└── public/assets/            # دارایی‌های ثابت و محتوای مرجع
```
