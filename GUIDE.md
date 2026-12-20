# کنترل سایت با حرکت دست — بستهٔ قابل افزودن به سایت

این بسته به صفحه‌ای که خودتان امکان ویرایشش را دارید، نشانگر انگشت، انتخاب با شست و اشاره و اسکرول دو انگشتی اضافه می‌کند. افزونهٔ کنترل همهٔ سایت‌های مرورگر یا سیستم‌عامل نیست. ماژول مستقل JavaScript است و به کدها، نام پروژه‌ها یا API سایت سازنده وابسته نیست.

## از کجا شروع کنم؟

۱. ZIP را کامل استخراج کنید. ۲. فایل «آموزش.html» را برای مطالعه در مرورگر باز کنید؛ آموزش آفلاین است. ۳. پوشهٔ `demo` نمونهٔ اجرایی است؛ برای دوربین آن را از localhost یا HTTPS باز کنید، نه با دوبار کلیک روی index.html.

## چه چیزی داخل بسته است؟

- `آموزش.html`: راهنمای تصویری/متنی آفلاین همراه دکمهٔ کپی کدها.
- `demo/index.html` و `demo/demo.js`: گالری مستقل سه‌کارتی با پنل جزئیات.
- `hand-control/hand-control.js`: ماژول قابل استفاده در سایت خودتان.
- `hand-control/hand-control.css`: نشانگر، پیش‌نمایش و وضعیت hover.
- `hand-control/gestures.js`: فاصلهٔ نسبی انگشت‌ها و منطق انتخاب/اسکرول.
- `hand-control/worker.js`: اجرای مدل در Web Worker.
- `hand-control/models` و `hand-control/vendor`: مدل و فایل‌های MediaPipe و WASM محلی.
- `tests/gestures.test.mjs`: تست مستقل منطق حرکات، بدون درخواست دوربین.

## ۱. دمو را روی کامپیوتر باز کنید

ترمینال را در پوشهٔ استخراج‌شده باز کنید و یکی از این دو دستور را اجرا کنید:

```bash
python3 -m http.server 8080 --bind 127.0.0.1
```

یا اگر PHP دارید:

```bash
php -S 127.0.0.1:8080
```

سپس در مرورگر باز کنید:

```text
http://127.0.0.1:8080/demo/
```

روی «شروع با دوربین» کلیک و مجوز دوربین را قبول کنید. روی کامپیوتر بدون دوربین، پیام «دوربین قابل‌استفاده پیدا نشد» طبیعی است؛ ماوس و کیبورد همچنان کار می‌کنند.

روی گوشی، `127.0.0.1` به خود گوشی اشاره می‌کند، نه لپ‌تاپ. برای تست گوشی، فایل‌ها را روی هاست HTTPS خودتان قرار دهید؛ صرف بازکردن IP محلی لپ‌تاپ با HTTP معمولاً برای اجازهٔ دوربین کافی نیست.

## ۲. حرکات را امتحان کنید

- یک دست را در نور مناسب و کامل جلوی دوربین نگه دارید؛ ابتدا انگشت‌ها باز باشند.
- انگشت اشاره، نشانگر را جابه‌جا می‌کند.
- روی کارت هدف، شست و اشاره را کوتاه به هم نزدیک کنید تا انتخاب ثبت شود.
- انگشت‌ها را دوباره باز کنید؛ نگه‌داشتن pinch کلیک تکراری ایجاد نمی‌کند.
- برای اسکرول، اشاره و انگشت وسط را باز و دو انگشت دیگر را جمع کنید؛ دست را کمی بالا یا پایین ببرید. اسکرول روی صفحه‌ای که محتوای اضافه دارد دیده می‌شود.
- هنگام خارج‌شدن دست، نشانگر و انتخاب غیرفعال می‌شوند.
- دکمهٔ خاموش‌کردن و خروج از تب، دوربین را متوقف می‌کنند؛ برگشت به تب، دوربین را خودکار روشن نمی‌کند.

## ۳. فایل‌ها را به سایت خودتان اضافه کنید

پوشهٔ `hand-control` را با تمام زیرپوشه‌ها روی سایت کپی کنید. نمونهٔ ساده:

```text
public_html/
  index.html
  hand-control/
    hand-control.js
    hand-control.css
    gestures.js
    worker.js
    models/hand_landmarker.task
    vendor/mediapipe-0.10.14/...
```

نیازی به نصب Python یا PHP روی سرور برای خود این کتابخانه نیست؛ فایل‌ها استاتیک‌اند. هاست باید HTTPS معتبر و امکان ارائهٔ JS، WASM و فایل مدل را داشته باشد.

## ۴. فقط عناصر موردنظر را قابل انتخاب کنید

در صفحهٔ خودتان، روی دکمه‌هایی که قرار است با دست انتخاب شوند، `data-hand-select` بگذارید. رویداد click معمول دکمه هم باید رفتار واقعی آن را پیاده کند. افزودن ویژگی به یک دکمهٔ بی‌عمل، به‌خودی‌خود منطق جدیدی برای آن نمی‌سازد.

نمونهٔ کاملِ اتصال اولیه:

```html
<link rel="stylesheet" href="/hand-control/hand-control.css">

<button id="startHand">شروع کنترل با دست</button>
<button id="stopHand">خاموش‌کردن دوربین</button>
<p id="handStatus" role="status" aria-live="polite"></p>

<button id="openGallery" data-hand-select>نمایش گالری</button>
<section id="gallery" hidden>محتوای گالری شما</section>

<script type="module">
  import { HandControl } from '/hand-control/hand-control.js';

  const status = document.querySelector('#handStatus');
  const start = document.querySelector('#startHand');
  const control = new HandControl({
    selector: '[data-hand-select]',
    preview: true,
    scroll: true,
    onStatus: message => { status.textContent = message; },
    onError: error => { status.textContent = error.message; }
  });

  start.addEventListener('click', async () => {
    start.disabled = true;
    try { await control.start(); }
    catch (error) { status.textContent = error.message; }
    finally { start.disabled = false; }
  });

  document.querySelector('#stopHand').addEventListener('click', () => {
    control.stop();
  });

  document.querySelector('#openGallery').addEventListener('click', () => {
    document.querySelector('#gallery').hidden = false;
  });
</script>
```

اگر فایل‌ها داخل ساب‌پوشه‌اند، مسیر import و CSS را با آدرس واقعی سایت تنظیم کنید. مسیرهای Worker، WASM و مدل از محل خود ماژول محاسبه می‌شوند؛ پوشه‌های داخلی را از هم جدا نکنید.

## ۵. رفتار سفارشی به‌جای click پیش‌فرض

پیش‌فرض کتابخانه فقط روی عناصر علامت‌خورده، `click()` اجرا می‌کند. برای رابط‌های پیچیده می‌توانید به‌جایش یک callback تعریف کنید:

```js
const control = new HandControl({
  selector: '[data-hand-select]',
  onSelect: element => {
    const action = element.dataset.action;
    if (action === 'next') showNextSlide();
    if (action === 'close') closePanel();
  },
  onStatus: message => {
    document.querySelector('#handStatus').textContent = message;
  }
});
```

`showNextSlide` و `closePanel` در این مثال، تابع‌های خود سایت شما هستند و باید تعریف شوند. وقتی `onSelect` تعریف کنید، click خودکار اجرا نمی‌شود. برای خرید نهایی، حذف، پرداخت و کارهای حساس، تأیید عادی رابط را نگه دارید و فقط با یک تشخیص حرکتی عملیات قطعی انجام ندهید.

## ۶. تنظیمات کاربردی

```js
const control = new HandControl({
  selector: '[data-hand-select]',
  scope: document.querySelector('#interactiveArea'),
  preview: true,
  mirror: true,
  scroll: true,
  scrollRoot: document.querySelector('#scrollArea'),
  onStatus: message => console.log(message),
  onSelect: element => element.click()
});
```

- `scope`: محدودهٔ نقشهٔ نشانگر و انتخاب؛ اگر مشخص نشود، فضای قابل‌دیدن صفحه استفاده می‌شود.
- `selector`: فقط عناصر منطبق با این انتخابگر قابل انتخاب‌اند.
- `preview`: نمایش تصویر و نقاط دست. خاموش‌کردن آن، خود دوربین را خاموش نمی‌کند.
- `mirror`: پیش‌نمایش و جهت حرکت سلفی به‌صورت آینه‌ای؛ پیش‌فرض true.
- `scroll`: فعال‌بودن حالت اسکرول دو انگشتی.
- `scrollRoot`: عنصر اسکرول‌شوندهٔ سفارشی؛ در پنل dialog، خود پنل یا عنصر `data-hand-scroll` داخل آن اولویت دارد.
- `start()`: فقط از رویداد کاربر فراخوانی کنید؛ اجازهٔ دوربین را دور نزنید.
- `stop()`: توقف دوربین و پردازش.
- `destroy()`: هنگام حذف کامپوننت، علاوه بر توقف، عناصر و listenerها را پاک می‌کند.

گزینهٔ `streamFactory` فقط یک adapter توسعه‌دهنده برای ورودی MediaStream و تست است. دموی عادی از آن استفاده نمی‌کند و دوربین واقعی را درخواست می‌کند. وجود این گزینه به‌معنای تشخیص ساختگی یا کلیک ازپیش‌نوشته‌شده نیست.

## ۷. در React، Next، Vue یا سایت PHP چطور؟

این کتابخانه وابستگی به فریم‌ورک ندارد و در سمت مرورگر اجرا می‌شود. در React/Next، داخل کامپوننت client و پس از mount نمونه بسازید؛ در cleanup، `destroy()` را اجرا کنید. در Vue هم lifecycle متناظر را استفاده کنید. در سایت PHP کافی است کد HTML و import جاوااسکریپت در خروجی صفحه وجود داشته باشد. این ماژول نباید هنگام SSR که `document` وجود ندارد ساخته شود.

کنترل فقط به DOM همان صفحه و محدودهٔ انتخاب‌شده دسترسی دارد. محتوای cross-origin iframe، shadow DOM بسته و دکمه‌های داخلی canvas، صرفاً با افزودن این selector قابل کنترل نیستند؛ برای آن‌ها adapter لازم است. `element.click()` هم رویداد trusted نیست و برای برخی قابلیت‌های محدودشدهٔ مرورگر مثل popup/fullscreen جای کلیک واقعی کاربر را نمی‌گیرد.

## ۸. حریم خصوصی و هزینه

فریم‌ها در مرورگر به Worker منتقل می‌شوند و مدل همان‌جا اجرا می‌شود. کد این بسته هیچ endpoint برای ارسال فریم، ذخیرهٔ ویدیو یا ضبط صدا ندارد و `audio:false` درخواست می‌کند. بازکردن صفحه، دوربین را خودکار روشن نمی‌کند. مدل زبانی یا API پولی لازم نیست؛ هزینهٔ هاست و انتقال فایل‌ها و مصرف CPU دستگاه جداست.

مدل حدود ۸ مگابایت است و WASM هم فایل نسبتاً بزرگی دارد؛ بارگذاری اولیه می‌تواند زمان ببرد. نسخهٔ MediaPipe روی 0.10.14 ثابت شده و فایل‌ها محلی‌اند. پس از استقرار، درخواست‌ها را در Network مرورگر بررسی کنید.

## ۹. خطاهای رایج

**آموزش باز می‌شود ولی دمو کار نمی‌کند:** HTML آموزش را می‌توان مستقیم باز کرد؛ دموی دوربین به localhost/HTTPS نیاز دارد.

**خطای Worker/مدل:** ساختار پوشه‌ها، پاسخ 200 فایل task و WASM، MIME صحیح و نبود صفحهٔ خطای HTML به‌جای فایل را چک کنید. مدل را از ZIP بیرون بکشید؛ از داخل ZIP اجرا نکنید.

**CSP سایت جلوی اجرا را می‌گیرد:** اگر سایت policy دارد، تغییر را فقط با بررسی سازگاری انجام دهید. Worker باید same-origin مجاز باشد؛ loader این نسخهٔ WASM ممکن است به مجوزهای ارزیابی WASM/اسکریپت متناسب با مرورگر نیاز داشته باشد. CSP را کامل حذف نکنید. این کتابخانه policy سایت شما را خودکار تغییر نمی‌دهد.

**نشانگر می‌لرزد یا انتخاب سخت است:** نور، کادر کامل دست، ثابت‌بودن گوشی و فاصلهٔ مناسب را بررسی کنید. دکمه‌های بزرگ‌تر و فاصلهٔ مناسب بین آن‌ها کمک می‌کند. مدل ممکن است در نور کم، انسداد انگشت‌ها یا دستگاه ضعیف خطا کند.

**گوشی:** صفحه را مستقیم در Safari یا Chrome باز کنید؛ اگر مرورگر داخلی اینستاگرام دسترسی دوربین نداد، گزینهٔ بازکردن در مرورگر اصلی را استفاده کنید. روی آیفون و اندروید واقعی جداگانه تست کنید.

## ۱۰. آزمون و محدودیت

برای تست منطق حرکات (اختیاری، با Node.js):

```bash
node tests/gestures.test.mjs
```

این تست‌ها حرکت واقعی جلوی دوربین را جایگزین نمی‌کنند. برنامه را با دوربین خودتان، ماوس، لمس، Tab/Enter/Escape، ردکردن اجازه، خاموش‌کردن و خروج از تب بررسی کنید. برچسب `data-hand-select` را روی همهٔ عناصر سایت نگذارید؛ فقط اهدافی که طراحی و تست کرده‌اید.

نسخهٔ SDK این بسته بازنویسی مستقل برای استفادهٔ مجدد است. تجربهٔ قبلی سایت و کلیپ آزمایشی دسکتاپ، تضمین عملکرد روی هر سایت یا گوشی نیست. گزارش بررسی همین بسته در `TEST-RESULTS.md` قرار دارد.

## منابع و فایل‌های ثالث

- مستندات MediaPipe: https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker/web_js
- مجوز دوربین مرورگر: https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia
- نسخهٔ کتابخانه و فایل مجوز آن در پوشهٔ vendor نگه داشته شده است.
- منبع مدل و توضیحات ثالث در THIRD-PARTY-NOTICES.md آمده است.
