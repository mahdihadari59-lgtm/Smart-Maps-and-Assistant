# راهنمای بسته‌بندی، امضا و انتشار اپلیکیشن اندرویدی هرمزگان هوشمند (HDP) در Google Play

این مخزن اکنون کاملاً آماده تبدیل به اپلیکیشن اندرویدی امضاشده (`.aab` / `.apk`) برای انتشار در **Google Play Console** است. به دلیل محدودیت محیط ابری (نبود Android SDK / JDK / Gradle)، امضای نهایی فایل کلید خصوصی (`.keystore`) و ساخت بسته نهایی باید روی سیستم محلی یا CI/CD امن شما انجام شود تا کلید امضا کاملاً در اختیار خودتان باقی بماند.

---

## آماده سازی‌های انجام‌شده در پروژه

- **Web App Manifest کامل** (`vite.config.ts`): `id`, `name`, `short_name` (`هرمزگان HDP`), `lang: fa`, `dir: rtl`, `display: standalone`, `orientation: portrait-primary`، میان‌برهای اندروید (GPS، اضطراری ۱۱۵، هواشناسی) و سرویس ورکر آفلاین (`workbox`).
- **آیکون‌های رسمی اندروید و iOS** (`public/`):
  - `pwa-192x192.png` (`any`)
  - `pwa-512x512.png` (`any`)
  - `pwa-maskable-512x512.png` (`maskable` با حاشیه امن اندروید)
  - `apple-touch-icon.png` (`180x180`)
  - `icon.svg`
- **Digital Asset Links** (`public/.well-known/assetlinks.json`): جهت حذف نوار آدرس مرورگر و اجرای تمام‌صفحه (TWA) روی اندروید.
- **سیاست حفظ حریم خصوصی دوزبانه** (`public/privacy-policy.html`): آدرس قابل ثبت در Google Play Console.
- **فایل‌های پیکربندی ساخت اندروید**: `twa-manifest.json` (Bubblewrap / TWA) و `capacitor.config.ts` (Android Studio / Capacitor).

---

## روش اول (پیشنهادی و سریع): ساخت فایل `.aab` امضاشده با Bubblewrap (TWA)

### ۱. کلید امضای اختصاصی (Upload Keystore)
کلید امضا با alias **`smartmap`** ساخته شده و اثرانگشت عمومی SHA-256 آن در `public/.well-known/assetlinks.json` ثبت شده است:

```text
F4:5C:85:1E:84:37:AA:18:3C:C5:65:16:57:2D:AD:99:BB:D7:80:02:06:07:4D:C5:8F:50:9C:A3:0E:C9:6F:5A
```

> **مهم:** فایل `.keystore` و رمز عبور آن را فقط در جای امن روی سیستم خودتان نگهداری کنید و هرگز در Git کامیت نکنید.

### ۲. افزودن اثرانگشت Play App Signing (پس از آپلود اولیه)
پس از فعال‌سازی **Play App Signing** در Google Play Console، مقدار `SHA-256` نمایش‌داده‌شده در بخش *Setup → App signing* را هم در کنار اثرانگشت فعلی داخل آرایه `sha256_cert_fingerprints` در `public/.well-known/assetlinks.json` قرار دهید تا نوار آدرس مرورگر روی گوشی کاربران کاملاً حذف شود.

### ۳. ساخت بسته `.aab` آماده آپلود در Google Play

```bash
npm install -g @bubblewrap/cli
bubblewrap init --manifest=https://ais-pre-6rjh7fdq7fiuflfxshdwta-493919582025.us-west1.run.app/manifest.webmanifest
bubblewrap build
```

خروجی امضاشده: `app-release-bundle.aab` (آماده آپلود در Google Play Console) و `app-release-signed.apk` (برای نصب و تست مستقیم روی گوشی).

> **نکته:** می‌توانید از سرویس رسمی **PWABuilder.com** هم استفاده کنید؛ فقط نشانی برنامه منتشرشده خود را وارد کرده و خروجی Android `.aab` امضاشده را دریافت کنید.

---

## روش دوم: ساخت با Capacitor و Android Studio

در صورت نیاز به دسترسی‌های نیتیو عمیق‌تر (مثل سرویس پس‌زمینه GPS یا نوتیفیکیشن بومی):

```bash
npm run build
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npx cap sync android
npx cap open android
```

سپس در Android Studio:
1. دسترسی‌های `ACCESS_FINE_LOCATION` و `RECORD_AUDIO` را در `AndroidManifest.xml` بررسی کنید.
2. از منوی **Build → Generate Signed Bundle / APK** گزینه **Android App Bundle (.aab)** را انتخاب و با کلید امضای خود امضا کنید.

---

## چک‌لیست انتشار در Google Play Console

- [ ] شناسه بسته (Package ID): `ir.hormozgan.hdp`
- [ ] آدرس Privacy Policy: `https://<your-domain>/privacy-policy.html`
- [ ] فعال‌سازی Google Play App Signing و ثبت SHA-256 در `/.well-known/assetlinks.json`
- [ ] بارگذاری فایل `app-release-bundle.aab` در مسیر Internal Testing / Production
- [ ] بارگذاری اسکرین‌شات‌های موبایل، آیکون ۵۱۲×۵۱۲ و Feature Graphic ۱۰۲۴×۵۰۰
