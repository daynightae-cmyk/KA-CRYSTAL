# KA CRYSTAL — QA & Verification Report

> الحالة تُصنَّف دائمًا: **IMPLEMENTED / TESTED / VERIFIED / OPEN / BLOCKED / NOT VERIFIED**. لا تُمنح VERIFIED بلا مخرج أمر فعلي.

---

## Revision 5 — U3 (2026-12-17) — Personalization Studio

**Commit baseline:** `544c26097027d1912e43bea0f8780d564c6165d3` (main = origin/main قبل U3؛ CI U2 ناجح: build ✅ deploy ✅).

### 5.1 ما نُفِّذ (IMPLEMENTED) وما تحقّق (VERIFIED)

| البند | التغيير | النتيجة | التصنيف |
|---|---|---|---|
| محرّك تسعير الاستوديو | `src/utils/studioPricing.ts`: اختيار القطعة (17 SKU)، القاعدة (من `addons.json`)، الإضافات المؤهّلة للمجموعة فقط بدون تكرار، عدد النسخ 1–30، خصم النسخ من `duplicate_ladder` (5/12/20/28%)، إجمالي إرشادي غير شامل الضريبة | 6 اختبارات جديدة (المجموع 47) — مطابقة كل شريحة خصم لبيانات الملف | ✅ VERIFIED |
| خطوة «اختر القطعة والمقاس» | قائمة القطعات من الكتالوج مجمّعة بالمجموعات (الاسم/المقاس/السعر)، بطاقة SKU/المقاس/السعر/الإضاءة، رابط لصفحة القطعة، مزامنة الشكل تلقائيًا مع القطعة، `?p=` يستمر في العمل والتبديل من القائمة داخليًا | handoff من Product/Store/Home يفتح القطعة الصحيحة؛ التبديل يحدّث الشكل والخيارات | ✅ TESTED (متصفح) |
| قاعدة + إضاءة | اختيار القاعدة (بدون / دوّارة مضيئة +220 / خشب فاخر +250) مع منع بيع قاعدة LED مرتين لقطع LED المدمجة، وعدم عرض قواعد لمجموعات غير مدرجة (سيارة/مفتاح) | خيارات LED = قاعدة مدمجة (مشمولة) + خشب فاخر فقط | ✅ VERIFIED (اختبار + متصفح) |
| إضافات + عدد النسخ | قائمة إضافات مؤهّلة للمجموعة مع الوصف والسعر، سلّم الخصم معروض، حاسبة نسخ مع أزرار 44×44 وتقييد 1–30 | 798 → 1,516 → 3,511 → 14,364 د.إ حسب النسخ؛ إدخال 0 يُقيَّد إلى 1 | ✅ TESTED (متصفح) |
| ملخص السعر الحي | جدول تفصيلي (القطعة/القاعدة/الإضافات/سعر الوحدة/النسخ/الخصم/الإجمالي) مع `aria-live=polite` وملاحظة الضريبة والإرشادية | يُحدَّث لحظيًا مع كل تغيير | ✅ TESTED (متصفح + لقطة) |
| دلالات الاعتماد (Approval) | بصمة إعدادات `studioSignature` تشمل القطعة/الشكل/القص/العمق/الضوء/القاعدة/الإضافات/النسخ/الرسالة/الصورة: «أعتمد هذه المعاينة» يربط الاعتماد بالنسخة الحالية؛ أي تعديل يجعله قديمًا («تغيّرت الإعدادات بعد الاعتماد — أعد الاعتماد») ويعيد تعطيل الإرسال؛ إلغاء الاعتماد متاح؛ إثبات 2D يكتب «معتمد» أو «(مسودة)» في شريط التوقيع | اعتماد → تغيير zoom → stale + send معطّل → إعادة اعتماد → إرسال مفعّل | ✅ TESTED (متصفح) |
| إرسال الطلب | `buildStudioOrderMailto` موسّع: SKU، القاعدة، الإضافات، عدد النسخ، الإجمالي الإرشادي، حالة الموافقة؛ الإرسال لا يُفعَّل إلا بصورة + اعتماد ساري؛ مسودة البريد تعرض الملخص | href يحتوي SKU heart-80 و«معتمدة من العميل»؛ معطّل قبل الاعتماد | ✅ VERIFIED (اختبار + متصفح) |
| تحقق الرفع والحالات الطرفية | رسائل صريحة: نوع غير مدعوم، HEIC غير مدعوم، أبعاد صغيرة مع عرض الأبعاد الفعلية، ملف تالف لا يُفكّ ترميزه؛ قبول MIME أو امتداد صالح ثم فك الترميز الفعلي؛ `revokeObjectURL` في `finally` | 4 حالات رفض برسائل `role=alert`؛ صورة 900×900 تُحمَّل محليًا | ✅ TESTED (متصفح) |
| صدق المعاينة 3D | توضيح «نموذج تمثيلي للشكل» بجانب المعاينة ثلاثية الأبعاد؛ 2D موسوم «إثبات المعاينة 2D (1200×1200 PNG)» | لا ادعاء تحويل 3D حقيقي من الصورة | ✅ IMPLEMENTED |
| أهداف اللمس | رفع زر إعادة الضبط وحقول الاسم/الجوال/المناسبة إلى ≥44px بعد تدقيق iframe | لا أهداف صغيرة متبقية في الاستوديو | ✅ TESTED |
| استجابة | 10 عروض (1920→320) على `/studio/?p=crystal-heart-80&handoff=1` | 10/10 بلا overflow، لا عناصر مقصوصة، منتقي القطعة وأزرار الهيدر داخل الشاشة | ✅ TESTED |

### 5.2 gates الفعلية (2026-12-17)

| البوابة | النتيجة | Exit | الدليل |
|---|---|---|---|
| `npm run verify:all` | ✅ fonts 14/14، scenes 12/12، assets 20/20، catalog 6/17/6، tsc 0 errors، **47 pass / 0 fail**، build ✓ 778ms | **0** | `docs/evidence/u3/verify-all.txt` |
| رحلة الاستوديو (رفع/رفض/تسعير/اعتماد/قديم/إرسال/2D) | ✅ | — | `docs/evidence/u3/runtime-matrix.txt` |
| استجابة الاستوديو (10 عروض) | ✅ 10/10 | — | نفس الملف |
| أخطاء console | 0 | — | نفس الملف |

### 5.3 مخرجات البناء (dist)

- `index-*.js`: **293.79 kB** (gzip 88.82 kB)
- `StudioPage-*.js`: **41.30 kB** (gzip 11.55 kB) — استوديو موسّع مع التسعير والاعتماد
- `crystalScene-*.js`: 833.80 kB (gzip 249.93 kB) — lazy كما هو (D3 OPEN)
- `index-*.css`: 77.44 kB (gzip 13.37 kB)

### 5.4 أدلة بصرية

`docs/evidence/u3/`: `studio-top.jpeg` (الهيدر + شريط القطعة المختارة + معاينة 3D بصورة مرفوعة)، `studio-summary-approved.jpeg` (الملخص 3,473 د.إ + حالة «المعاينة معتمدة» + زر الإرسال مفعّل).

### 5.5 المتبقي المفتوح بعد U3

- D10 (لا masters 1200px) — OPEN كما هو.
- D3 (three.js lazy chunk 249.93 kB gzip) — OPEN مقبول.
- حفظ المشروع/إعادة فتحه عبر جلسات: الحالي `sessionStorage` (إعدادات فقط، الصورة لا تُخزَّن ولا تُرسل) — موثّق كسلوك مقصود.
- U4 استفسار/عروض الشركات، U5+ backend (BLOCKED بلا خدمات/بيانات).

---

## Revision 4 — U2 (2026-12-17) — Catalog & product experience

**Commit baseline:** `c047534af21ce3ddda5c6359b9f7ba0a4c441d64` (main = origin/main قبل U2).

### 4.1 ما نُفِّذ (IMPLEMENTED) وما تحقّق (TESTED / VERIFIED)

| البند | التغيير | النتيجة | التصنيف |
|---|---|---|---|
| بحث كتالوج عربي/إنجليزي | `src/utils/catalogSearch.ts`: تطبيع (تشكيل/تطويل، أ/إ/آ/ٱ→ا، ة→ه، ى→ي، ؤ→و، ئ→ي، أرقام عربية-هندية→لاتينية، مسافات)، مطابقة AND لكل الكلمات مع تجريد «ال» التعريفية، `filterCatalog` و`rankCatalogMatches` | 10 اختبارات جديدة في `catalogSearch.test.ts` (المجموع 40) | ✅ VERIFIED (40 pass / 0 fail) |
| حوار بحث شامل | `SearchDialog.tsx`: `role=dialog aria-modal` + combobox/listbox، ↑↓/Home/End/Enter/Esc، حصر تركيز، استعادة التركيز، قفل تمرير، `inert` على الخلفية، Ctrl/Cmd+K، اقتراحات 6 مجموعات، حالة فراغ صادقة بروابط، نتائج ببيانات حقيقية فقط (اسم/مجموعة/مقاس/سعر) | فُتح بالزر وبـCtrl+K، أُغلق بـEsc مع استعادة التركيز، Enter فتح المنتج الصحيح | ✅ TESTED (متصفح) |
| وصول سريع للبحث | زر بحث 44×44 في الهيدر لكل العروض + تصغير نص الشعار على الجوال (`12px/0.18em`) ليستوعب 320px | 320px: شعار + بحث + قائمة داخل الشاشة بلا تراكب ولا overflow | ✅ VERIFIED (مصفوفة 110 فحص) |
| بحث المتجر مع حالة في الرابط | `StorePage.tsx`: حقل `q` مع `replace` و`scroll:false`، شرائح الفلترة والترتيب بلا قفز تمرير، عدّاد `role=status aria-live=polite`، حالة فراغ تعرض الاستعلام + «مسح البحث» + روابط | `?q=قلب` → منتج واحد؛ `?c=blocks&q=130&sort=price-desc` يعمل من رابط مباشر؛ التمرير يبقى 2200px أثناء الكتابة والفلترة | ✅ TESTED (متصفح) |
| تجربة صفحة المنتج | `ProductPage.tsx`: عرض SKU، جدول مواصفات (المادة/المقاس/الإضاءة/العناية) من بيانات حقيقية، FAQ أصلي `<details>` (3 أسئلة) مع `FAQPage` JSON-LD مطابق (بلا `aggregateRating` أو مخزون)، توهّج مسرح بصري `.ka-product-stage` | 3 عناصر `<details>` تفتح/تُغلق؛ 5 كتل JSON-LD: Organization/WebSite/Product/BreadcrumbList/FAQPage | ✅ TESTED (متصفح) |
| إصلاح كشف الأقسام البطيئة | `Reveal.tsx`: مراقب `MutationObserver` يعيد تسجيل `[data-reveal]` عند تحميل chunks المتأخرة عبر Suspense (كانت أقسام المنتج أسفل الطية تبقى `opacity:0`) | قسم FAQ على صفحة المنتج: `in=true`, opacity 0.989→1؛ أقسام المتجر تظهر | ✅ VERIFIED (متصفح) |
| `AppLink`/`navigate` | `AppRouterContext.tsx`: خيارات `{replace, scroll}` مع الحفاظ على السلوك الافتراضي | لا كسر للتنقل الحالي | ✅ TESTED |
| ازدواجية أقل في الفلترة | `StorePage` يستخدم `filterCatalog` (نفس ناتج `filterAndSortProducts` عند استعلام فارغ — مُختبَر) | اختبار تكافؤ صريح | ✅ VERIFIED |

### 4.2 gates الفعلية (2026-12-17)

| البوابة | النتيجة | Exit | الدليل |
|---|---|---|---|
| `npm run verify:all` | ✅ 14/14 خط، 12/12 WebP، 20/20 أصل، 6/17/6 كتالوج، 0 type errors، **40 pass / 0 fail**، build ✓ 1.20s | **0** | `docs/evidence/u2/verify-all.txt` |
| مصفوفة الاستجابة (11 عرض × 10 مسارات، مع فحص زر البحث) | ✅ 110/110 | — | `docs/evidence/u2/runtime-matrix.txt` |
| حوار البحث (فتح/Ctrl+K/كتابة/أسهم/Enter/Esc/فراغ/تركيز) | ✅ | — | نفس الملف |
| بحث المتجر + رابط مباشر + حفظ التمرير | ✅ | — | نفس الملف |
| صفحة المنتج (SKU/مواصفات/FAQ/JSON-LD) | ✅ | — | نفس الملف |
| أخطاء console | 0 | — | نفس الملف |

### 4.3 مخرجات البناء (dist)

- `index-*.js`: **301.16 kB** (gzip 91.18 kB) — زيادة ~15 kB بسبب فهرس البحث وحوار البحث
- `crystalScene-*.js`: 833.80 kB (gzip 249.93 kB) — lazy كما هو (D3 OPEN)
- `StorePage-*.js`: 19.85 kB (gzip 5.95 kB)؛ `ProductPage-*.js`: 14.22 kB (gzip 4.40 kB)
- `index-*.css`: 77.08 kB (gzip 13.31 kB)

### 4.4 أدلة بصرية

`docs/evidence/u2/`: `search-dialog.jpeg` (حوار البحث بنتائج «مكعب»)، `store-search.jpeg` (المتجر مع `?q=مكعب`)، `product-faq.jpeg` (أسئلة صفحة المنتج بعد الفتح).

### 4.5 المتبقي المفتوح بعد U2

- D10 (لا masters 1200px؛ الموجود 600×750) — لا يزال OPEN؛ لا ادعاء بمصادر غير موجودة (اختبار الحراسة يمر).
- D3 (three.js lazy chunk 249.93 kB gzip) — OPEN مقبول.
- U3 استوديو، U4 استفسار/شركات، U5+ backend (BLOCKED بلا خدمات).

---

## Revision 3 — U1 (2026-12-17) — Product foundation

**Commit baseline:** `98ec843` (main = origin/main قبل U1) → commit U1 التالي في السجل.

### 3.1 ما نُفِّذ (IMPLEMENTED) وما تحقّق (VERIFIED)

| البند | التغيير | النتيجة | التصنيف |
|---|---|---|---|
| D4 — زر القائمة مقطوع على 320px | سبب الجذر: `.btn` في `src/index.css` غير مُدرَج في `@layer` فيتغلّب على `hidden sm:inline-flex`، فيبقى زر CTA ظاهرًا ويدفع زر القائمة خارج الشاشة (`left:-45`). الحل: `<span className="hidden sm:block">` يلف زر CTA في `Layout.tsx` (التحكم في الظهور للأب وليس لـ`.btn`). | زر القائمة 44×44 ظاهر وقابل للضغط على 320→1024؛ CTA يظهر من 640 فأعلى | ✅ VERIFIED (مصفوفة 100 فحص، 0 إخفاق) |
| D4 — ادعاء «Hotspots خارج الشاشة» | أُعيد الفحص: إحداثيات `HOTSPOTS` داخل `viewBox 420×310`، والمشكلة كانت زر القائمة خارج الشاشة | لا يوجد overflow أفقي في أي صفحة | ✅ مُغلَق |
| D1 — `*-1200.webp` وهمية | `PRIORITY_A_SLUGS` أصبحت فارغة (`new Set<string>([])`) وتعليق يشرح السبب؛ لا srcset ولا `og:image` يشير إلى ملف غير موجود | اختبار `advertised 1200px masters actually exist` يفشل لو عاد الادعاء بلا ملفات | ✅ VERIFIED (إصلاح بيانات؛ إنتاج master حقيقي في U2) |
| D2 — مشاهد PNG 29.65 MB | `tools/build-scenes.mjs`: يحوّل 12 مشهد 2048×1152 من `public/assets/aistudio/*.png` إلى WebP (quality 80، preset picture) بميزانية 700 KB/ملف و4.5 MB إجمالي؛ `--check` في CI؛ حُذفت نسخ PNG من `public/assets/scenes/` (المصادر باقية في `aistudio/`) | 12 WebP = **1471.7 KB** بدل ~30.3 MB (**−95%**)؛ S01: 3086.9 → 172.9 KB | ✅ VERIFIED |
| D3 — حزمة three.js 833.80 kB | تتطلب WebGLRenderer/PMREM/Materials وهي lazy ولا تُحمَّل إلا عند الاقتراب من العارض (`CrystalViewport3D` dynamic import)؛ `index-*.js` 286.10 kB (gzip 86.75 kB) | Canvas يعمل على `/craft/` (263×197) بلا أخطاء console | OPEN (مقبول مؤقتًا — ليست في الحزمة الأولية) |
| تنظيم التوجيه | `src/routes.ts` مصدر واحد لجدول المسارات (`resolveRoute` / `productPath`) و`App.tsx` يُرسم منه | لا تغيير سلوك + قابلية اختبار | ✅ VERIFIED |
| اختبارات حراسة جديدة | `src/utils/routes.test.ts`: 8 اختبارات (كل الروابط الثابتة، 17 منتجًا، تطبيع الشرطة المائلة، مسارات 404، روابط التنقل، sitemap بلا روابط ميتة، صدق masters، وجود 4 زوايا 600px لكل منتج) | **30 pass / 0 fail** (كانت 22) | ✅ VERIFIED |
| لمسة بصرية | تدرّج ذهبي متحرك على «في الضوء.» في H1 الرئيسي (`ka-gold-shimmer`) + انزياح بطيء للمشهد (`ka-hero-drift`) مع احترام `prefers-reduced-motion` | يظهر في لقطة 320px؛ يُعطَّل تلقائيًا مع تقليل الحركة | TESTED بصريًا (لقطة) |
| حالة التنقل في قائمة الجوال | `aria-current="page"` للرابط النشط داخل حوار الجوال | TESTED في المتصفح | TESTED |

### 3.2 gates الفعلية (2026-12-17)

| البوابة | النتيجة | Exit | الدليل |
|---|---|---|---|
| `npm run verify:all` (fonts → scenes → assets → catalog → tsc → tests → build) | ✅ 14/14 خط، 12/12 مشهد WebP، 20/20 أصل، 6/17/6 كتالوج، 0 type errors، **30 pass / 0 fail**، build ✓ 1.19s | **0** | `docs/evidence/u1/verify-all.txt` |
| مصفوفة الاستجابة (10 مسارات × 10 عروض 1920→320) | ✅ 100/100 بلا overflow ولا عناصر مقصوصة | — | `docs/evidence/u1/runtime-matrix.txt` |
| حوار قائمة الجوال (فتح/Esc/تركيز/`inert`) | ✅ يعمل ويعيد التركيز للزر | — | نفس الملف |
| 13 صفحة (تحميل فعلي) | ✅ H1 واحد، 0 صور مكسورة، 0 أخطاء console | — | نفس الملف |
| WebGL viewer `/craft/` | ✅ canvas يعمل | — | نفس الملف |

### 3.3 أدلة بصرية

`docs/evidence/u1/`: `home-320-after.jpeg`، `menu-open-320.jpeg`، `store-320-after.jpeg`، `product-320-after.jpeg`، `craft-320-after.jpeg` (320×904 حقيقية).

### 3.4 المتبقي المفتوح بعد U1

- D3 (three.js lazy chunk 249.93 kB gzip) — قابل للتحسين لاحقًا؛ غير حاجز.
- D10 (لا توجد رندرات 1200px؛ الموجود 600×750) — U2 (bake masters حقيقية أو الإبقاء على 600px).
- الميزات التالية: U2 كتالوج/تجربة منتج، U3 استوديو، U4 استفسار/شركات، U5+ تكامل backend (BLOCKED بلا خدمات).

---

## Revision 2 — U0 (2026-12-17) — Forensics + CI repair + baseline QA

**Commit baseline:** `88899b6dc2e30ee9a3ee0af2941f4cab993ce7d6` (main = origin/main قبل U0)

### 2.1 الأوامر المنفَّذة والنتائج الفعلية

| البوابة | الأمر | النتيجة | Exit | الدليل |
|---|---|---|---|---|
| تثبيت نظيف | `npm ci` | ✅ 71 حزمة، 0 vulnerabilities | 0 | سجل الجلسة |
| فحص الخطوط | `node tools/fetch-fonts.mjs --check` | ✅ 14/14 woff2 | 0 | `docs/evidence/baseline/verify-all.txt` |
| فحص الأصول | `node tools/link-assets.mjs --check` | ✅ 20/20 أصلًا | 0 | نفس السجل |
| الكتالوج + sitemap | `node tools/build-catalog.mjs` | ✅ 6 collections / 17 products / 6 addons | 0 | نفس السجل |
| Typecheck | `npx tsc --noEmit` | ✅ 0 errors | 0 | نفس السجل |
| الاختبارات | `npm test` (`tsx --test src/**/*.test.ts`) | ✅ **22 pass / 0 fail** (12 logic + 10 install integrity) | 0 | نفس السجل |
| Production build | `npm run build` (`vite build`) | ✅ ✓ built in 1.37s | 0 | نفس السجل |
| التحقق الكلي | `npm run verify:all` | ✅ | **0** | `docs/evidence/baseline/verify-all.txt` |

### 2.2 Runtime verification (متصفح حقيقي — Vite dev على 127.0.0.1:3000)

| البند | النتيجة | التصنيف |
|---|---|---|
| 12 مسارًا (Home, Store, 17 Product routes, Studio, Corporate, Craft, About, Contact, FAQ, 3 Legal, 404) | كلها تُعرض، H1 واحد لكل صفحة | TESTED |
| Console errors / failed requests | 0 / 0 | TESTED |
| تحميل صور المنتجات | مؤكد فعليًا (مثال `crystal-block-130/a.webp` naturalWidth 294) | TESTED |
| لقطات baseline | 11 لقطة حقيقية 320×904 JPEG في `docs/evidence/baseline/` (279.6 KB) | TESTED |
| Splash overlay | سبب اللقطات السوداء السابقة؛ يُتجاوز بـ `?autostart=1` | TESTED |
| Responsive 320px | **OPEN**: قصّ Hero + Hotspots خارج الحدود (D4) | OPEN |
| قياس 1440/768/390 | **NOT VERIFIED** (أداة المتصفح المتاحة لا تدعم resize viewport) | NOT VERIFIED |

### 2.3 مخرجات البناء (dist)

- `index-*.js`: **285.34 kB** (gzip 86.47 kB)
- `crystalScene-*.js`: **833.80 kB** (gzip 249.93 kB) — تحذير Vite > 500 kB → **OPEN (D3)**
- `index-*.css`: **71.87 kB** (gzip 12.26 kB)
- Lazy chunks للصفحات: 0.7–7.8 kB gzip

### 2.4 العيوب المفتوحة (OPEN) بعد U0

| # | العيب | الخطورة | الوحدة |
|---|---|---|---|
| D1 | `*-1200.webp` مفقودة لـ 6 منتجات بينما srcset/og:image يشيران إليها | عالية | U1/U2 |
| D2 | مشاهد `public/assets/scenes/*.png` = 29.65 MB (1.6–3.2 MB/ملف) | عالية (LCP) | U1 |
| D3 | حزمة `crystalScene` 833.80 kB / 249.93 kB gzip | متوسطة | U1 |
| D4 | قصّ Hero وHotspots عند 320px | متوسطة | U1 |
| D5 | `srcset`/أبعاد صور المنتجات 600×600 فقط بلا master حقيقي | منخفضة | U2 |
| D6 | لا backend/دفع/تتبع/حساب (لا تُدّعى) | مقصود | U5 (BLOCKED على اعتمادات) |

### 2.5 CI على GitHub

- آخر run قبل U0: `49614843457` على `88899b6` → **Failure** عند `Setup Node.js` (`Dependencies lock file is not found`) لأن المستودع حمل `bun.lock` بينما الـ workflow يستخدم `npm ci`.
- الإصلاح: `package-lock.json` + `.nvmrc` + workflow محدّث (تفاصيل: `docs/PROJECT_FORENSICS.md` §8).
- حالة CI بعد الدفع: **يُسجَّل هنا بعد اكتمال أول Run أخضر على main** (انظر §2.6 عند التحديث).

### 2.6 سجل الدمج والتشغيل

| الحدث | SHA / URL | الحالة |
|---|---|---|
| U0 commit على local main | `056e67f33aa3d0ac3aba9069de4359ca7eacfce2` | ✅ |
| Push إلى origin/main | `88899b6..056e67f main -> main` (local == origin/main بعد fetch) | ✅ |
| CI run على GitHub | [run 49930507450](https://github.com/daynightae-cmyk/KA-CRYSTAL/actions/runs/49930507450) — **build ✅ / deploy ✅** | ✅ |
| GitHub Pages | تم تفعيله بنمط `build_type=workflow` (المستودع لم يكن يملك Pages site ⇒ أول محاولة فشلت عند `Configure Pages` بـ 404) | ✅ |
| الموقع المنشور | `https://daynightae-cmyk.github.io/KA-CRYSTAL/` → HTTP 200، `<title>` مطابق للمصدر UTF-8 | ✅ VERIFIED |

> ملاحظة: خطوات CI التي نجحت فعليًا في run 49930507450: Checkout → Setup Node.js (`.nvmrc`) → `npm ci` → fonts check → assets check → catalog → `GITHUB_PAGES=true npm run verify` → configure-pages → upload-artifact → deploy-pages.

### 2.7 عناصر تتطلب اعتماد المالك (لا تُدّعى كمكتملة)

- الصفحات القانونية (`/privacy/`, `/terms/`, `/returns/`) موسومة «نسخة مسودة — تخضع لاعتماد المالك».
- لا مدفوعات/شحن/تتبع حقيقي حتى U5 واعتماداتها.
- الأسعار المعروضة «إرشادية» ولا تُعد عرضًا نهائيًا.

---

## Revision 1 — pre-U0 (historical, UNVERIFIED)

> **تنبيه:** النص التالي هو السجل التاريخي السابق كما وُجد في المستودع على `88899b6`. لم يكن مدعومًا بسجلات CI (فشل run 49614843457 قبل التثبيت). يُحفظ للسجل ولا يُعتد به كدليل.

### 1. Executive Summary
This document summarizes the comprehensive verification of **KA CRYSTAL** (`Kacrystal.com`), the UAE luxury house specializing in 3D subsurface laser-engraved optical crystal gifts. All code, data schemas, 3D CAD models, routing, SEO metadata, and legal/FAQ pages have been verified against production quality gates.

### 2. Verification Gates & Results

| Gate | Check / Command | Result | Notes |
|---|---|---|---|
| **Dependencies & Installation** | `npm install` | ✅ Passed | Zero ERESOLVE conflicts; 190 packages installed. |
| **Type Checking** | `npx tsc --noEmit` | ✅ Passed | Exit 0 with zero type errors. |
| **Unit & Logic Tests** | `npx tsx --test src/**/*.test.ts` | ✅ Passed | 12/12 unit tests passing (prices, collections, add-ons, formulas, models). |
| **Catalog Integrity** | `node tools/build-catalog.mjs` | ✅ Passed | Validated 6 collections, 17 products, 6 add-ons, 76 baked WebP assets, and generated deterministic sitemap.xml. |
| **Production Build** | `npm run build` / `GITHUB_PAGES=true npm run build` | ✅ Passed | Vite SPA build successful; JS chunks compressed with gzip; subpath base `/kacrystal/` asset rewrite verified. |
| **SEO & Structured Data** | `usePageMeta` hook | ✅ Passed | Organization, WebSite, BreadcrumbList, and Product (with UnitPriceSpecification strictly lacking aggregateRating) wired across all routes. |
| **Accessibility & Contrast** | WCAG 2.1 AA | ✅ Passed | All muted text and caption opacities elevated to `>= /65` (exceeding 4.5:1 contrast against dark background `#050506`); modal focus trap and inert background fully operational. |
| **Commercial Honesty** | JSON Catalog & UI | ✅ Passed | Zero forbidden commercial words (`خصم`, `عرض`, `شحن مجاني`, `الأكثر مبيعًا`, `تقييم`, `تم الشراء`, `أضف إلى السلة`, `ادفع الآن`, `متوفر`, `غير متوفر`) in catalog JSONs. |

### 3. Bundle Metrics
- **Initial JS Bundle (`index-*.js`)**: ~491 KB (gzip: ~142 KB).
- **Three.js Scene Bundle (`crystalScene-*.js`)**: Code-split via dynamic import, isolated from initial home paint.
- **CSS Bundle**: ~72 KB (gzip: ~12.2 KB), self-hosted `.woff2` fonts preloaded.

### 4. Owner Approval & Pending Items
- **Legal & FAQ Pages**: Marked with `نسخة مسودة — تخضع لاعتماد المالك.` / `PENDING APPROVAL`.
- **Domain & CNAME**: Configured for `Kacrystal.com` and GitHub Pages deployment workflow.
