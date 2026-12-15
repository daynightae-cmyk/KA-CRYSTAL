# 13 — بوابات الجودة | QA GATES

> «لا أدّعي ما لم أقِسه.» كل بوابة هنا لها **أمر أو فحص**، ونتيجة تُكتب في `docs/QA_REPORT.md`.

---

## G1 — البنية والتشغيل

```powershell
# من D:\kacrystal
npx --yes serve . -l 4173
# افتح كل مسار من قائمة 02_CHECK
```
| الفحص | النجاح |
|---|---|
| 8 مسارات رئيسية + 17 منتج + 404 تُفتح بلا 404 | 200 لكل صفحة |
| لا رابط داخلي مكسور | 0 broken links |
| لا أخطاء console | 0 error/warning حرجة |
| لا طلب شبكة خارجي غير الخطوط (ولا شيء من CDN) | 0 خارجي |

فحص الروابط (سريع):
```powershell
Get-ChildItem -Recurse -Filter *.html | Select-String -Pattern 'href="(/[^"#?]+)' -AllMatches |
  ForEach-Object { $_.Matches.Value } | Sort-Object -Unique
```

---

## G2 — RTL والعربية

| الفحص | الطريقة | النجاح |
|---|---|---|
| الاتجاه | `document.documentElement.dir` | `"rtl"` |
| لا `letter-spacing` عربي | grep على CSS: `letter-spacing` بجوار عناصر عربية | 0 حالة |
| وصل الحروف | لقطة نص «ذكرياتٌ محفورةٌ في الضوء» + «المكعبات الكلاسيكية» | متصلة، بلا قطع |
| الأرقام | كل الأسعار بأرقام لاتينية | 100% |
| المحاذاة | الفقرات يمين، اللابلز الإنجليزية يسار | مطابق |
| لا خلط داخل سطر | مراجعة بصرية للعناوين | 0 خلط غير مقصود |

```js
// في الـconsole
[...document.querySelectorAll('*')].filter(el=>{
  const s=getComputedStyle(el);
  return parseFloat(s.letterSpacing)>0 && /[\u0600-\u06FF]/.test(el.textContent)
      && !el.closest('.eyebrow');
}).length  // يجب أن يكون 0
```

---

## G3 — التخطيط (لا سكرول أفقي / لوحة = شاشة)

```js
// لكل صفحة، لكل مقاس
({ w: document.documentElement.clientWidth,
   sw: document.documentElement.scrollWidth,
   h: document.documentElement.scrollHeight,
   vh: window.innerHeight })
```
| المقاس | النجاح |
|---|---|
| 1920×1080 | `sw === w` |
| 1440×900 | `sw === w` |
| 1280×800 | `sw === w` |
| 1024×768 | `sw === w` |
| 834×1112 | `sw === w` |
| 768×1024 | `sw === w` |
| 430×932 | `sw === w` |
| 390×844 | `sw === w` |
| 360×740 | `sw === w` |

**اللوحات:** كل لوحة معلّمة `data-plate` → ارتفاعها ضمن `±8%` من `innerHeight` (عدا لوحات 110svh المعلنة).

---

## G4 — المحتوى والصدق (بوابة غير قابلة للتجاوز)

- [ ] لا سعر نهائي: كل سعر مصحوب بـ«إرشادي».
- [ ] لا رقم هاتف/واتساب (grep `+971`, `whatsapp`).
- [ ] لا تقييمات/عدادات/شعارات عملاء.
- [ ] لا «شحن مجاني» ولا مدة إنتاج.
- [ ] لا «تم الإرسال» (grep).
- [ ] كل صورة لها alt عربي وصفي.
- [ ] `S10_Studio` خلفية معتمة فقط (لا يُعرض كواجهة).
- [ ] لا نص من Mawj Gifts ولا مقارنة به.

```powershell
Select-String -Path *.html,**/*.html -Pattern 'تم الإرسال|شحن مجاني|\+971|تقييم|الأكثر مبيعًا' -SimpleMatch:$false
```

---

## G5 — الوصولية

| الفحص | النجاح |
|---|---|
| skip link | يعمل ويظهر عند التركيز |
| ترتيب Tab | منطقي، لا مصائد تركيز |
| تركيز ظاهر | كل عنصر تفاعلي له `:focus-visible` |
| labels | كل input له label مرتبط |
| تباعد | contrast ≥ 4.5:1 للنص العادي (استخدم DevTools) |
| الصور | alt موجود (أو `alt=""` للزخرفي) |
| الحركة | `prefers-reduced-motion` يوقف كل شيء |
| Zoom 200% | لا فقدان محتوى |

> Lighthouse Accessibility: الهدف ≥ 95. **يُقاس ويُسجَّل** (لا يُفترض).

---

## G6 — الأداء

```powershell
npx --yes lighthouse http://localhost:4173 --only-categories=performance,accessibility,best-practices,seo --preset=desktop --output=json --output-path=.\docs\evidence\lh-home.json
```
| المقياس | الحد |
|---|---|
| Performance | ≥ 90 (Desktop) / ≥ 75 (Mobile 4G) |
| LCP | ≤ 2.5s |
| CLS | ≤ 0.02 |
| JS | ≤ 90 KB مضغوط |
| CSS | ≤ 70 KB مضغوط |
| صور أول شاشة | ≤ 900 KB |

---

## G7 — الوظائف الحقيقية

| الوظيفة | الاختبار |
|---|---|
| فلترة المتجر | 6 مجموعات + الكل + الرجوع للخلف |
| ترتيب السعر | تحقق رقمي (129 قبل 1299) |
| كارت → منتج | 17/17 تعمل |
| الاستوديو: رفع | 3 أنواع صور + ملف خاطئ |
| الاستوديو: قص | لا فراغ داخل الشكل عند أي zoom |
| الاستوديو: تنزيل | PNG يفتح ويحوي الشعار |
| الاستوديو: طلب | mailto يحتوي كل الحقول |
| حاسبة الشركات | 12 تركيبة (4 كميات × 3 تغليفات) منطقية |
| النماذج | بريد صحيح/خاطئ/فارغ |

**لا تُعلن وظيفة تعمل قبل تنفيذها بيدك.**

---

## G8 — مصفوفة المتصفحات

| المتصفح | الحد الأدنى |
|---|---|
| Chrome 120+ | كامل |
| Edge 120+ | كامل |
| Safari 16+ | كامل (اختبر `backdrop-filter` و`aspect-ratio`) |
| Firefox 120+ | كامل (اختبر `:has` إن استُخدم) |
| iOS Safari 16+ | تحقق من `100svh` واللمس |
| Android Chrome | تحقق من اللمس والزوم |

> إن لم يُختبر متصفح، يُكتب في GAPS: «لم يُختبر Safari».

---

## G9 — الأدلة المطلوبة في كل تسليم

```text
docs/evidence/
├─ before-<page>-<width>.png
├─ after-<page>-<width>.png
├─ console-<page>.txt
├─ metrics-<page>.json      (scrollWidth/Height/liveHeight)
├─ lh-<page>.json
└─ QA_REPORT.md             (يُحدَّث، لا يُعاد كتابته)
```

**تنسيق التقرير:**
```text
REALITY   : ...
CHANGES   : ...
VISUAL    : before/after + المقاسات
FUNCTIONAL: ...
TESTS     : الأمر → النتيجة (exit code / أرقام)
GAPS      : ما لم يُختبر
NEXT      : خطوة واحدة
```

---

## G10 — بوابة الإطلاق

- [ ] G1..G9 ناجحة أو الفجوات معلنة.
- [ ] صفر بيانات وهمية.
- [ ] صفر أخطاء console.
- [ ] الصفحة الرئيسية + المتجر + الاستوديو معتمدة من المالك بصريًا.
- [ ] الأسعار الإرشادية معتمدة كصياغة.
- [ ] `README` محدّث.
- [ ] Git: commit واضح + وصف + دفع (بعد تصريح المالك).