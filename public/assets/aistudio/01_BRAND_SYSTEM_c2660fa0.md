# 01 — نظام الهوية البصرية | BRAND SYSTEM

> كل قيمة هنا تُترجم حرفيًا إلى `assets/css/tokens.css`. لا ألوان خارج هذه القائمة. لا خطوط إضافية.

---

## 1. الفكرة الإبداعية

**The Memory House — بيت الذكريات.**
المكان الذي تدخل إليه بصورة… وتخرج منه بضوء. الموقع يجب أن يبدو كأنه **دار مجوهرات**، لا متجر هدايا.

الوعد: `We don't sell crystal. We preserve moments.` — «نحن لا نبيع الكريستال… نمنح اللحظات عمرًا أطول.»

الشعار الأساسي: **Memories. Set in Light.** / **ذكرياتٌ محفورةٌ في الضوء.**

---

## 2. التوكنز — الألوان

```css
:root{
  /* Surfaces */
  --obsidian:      #050506;   /* الخلفية الأساسية */
  --surface-1:     #0B0B0D;   /* طبقة أولى */
  --surface-2:     #111114;   /* كروت وألواح */
  --surface-3:     #17171B;   /* hover / رفع */

  /* Gold */
  --gold:          #C8A96A;   /* الذهبي الأساسي */
  --gold-light:    #F1DCA8;   /* هايلايت وحدود ضوء */
  --gold-deep:     #8A6A2F;   /* ظل وزخرفة */

  /* Crystal & text */
  --silver:        #E8EDF2;   /* نصوص ثانوية وزجاج */
  --ivory:         #F7F2E8;   /* النص الأساسي */

  /* Accents (أقل من 1% استخدامًا) */
  --emerald:       #0E3B2E;   /* ثقة / شركات */
  --ruby:          #7A1F2B;   /* حب / ذكرى */

  /* Lines & glass */
  --hairline:      rgba(200,169,106,.20);
  --hairline-soft: rgba(232,237,242,.10);
  --glass:         rgba(17,17,20,.55);
  --glass-strong:  rgba(11,11,13,.82);
  --text-muted:    rgba(232,237,242,.65);
  --text-faint:    rgba(232,237,242,.42);
}
```

### قواعد استخدام
- الخلفية **ليست سوداء صريحة**: تدرّج `#050506 → #0B0B0D` بزاوية 160°.
- الذهبي **لا يُستخدم كخلفية كبيرة أبدًا**. خطوط، حواف، توهج، طباعة فقط.
- الفضي ليس أبيض ناصعًا؛ بارد قليلًا مع انعكاس ذهبي.
- **ممنوع:** Neon، تدرّجات زرقاء/بنفسجية تقنية، أصفر فاقع، برتقالي مشبع، ظلال رمادية مسطحة.
- التباين: `--ivory` على `--obsidian` (≈16:1)، `--text-muted` ≥ 4.5:1.

### التدرّجات
```css
--grad-gold-silk: linear-gradient(100deg,#8A6A2F 0%,#C8A96A 38%,#F1DCA8 55%,#C8A96A 72%,#8A6A2F 100%);
--grad-obsidian:  linear-gradient(160deg,#050506 0%,#0B0B0D 55%,#111114 100%);
--grad-crystal:   linear-gradient(180deg,rgba(232,237,242,.14),rgba(200,169,106,.06) 45%,transparent);
```

> **تحذير تقني (من تجربة سابقة):** لا تكتب `backdrop-filter` و`-webkit-backdrop-filter` معًا — أدوات البناء قد تُسقط غير المُفضّل فيتعطّل الضباب. اكتب `backdrop-filter` فقط.

---

## 3. الخطوط

| الاستخدام | الخط | الوزن | ملاحظة |
|---|---|---|---|
| عنوان إنجليزي Display | **Cormorant Garamond** | 300 / 400 | أحرف كبيرة أو Sentence، تتبع 0.01em |
| نص إنجليزي | **Inter** | 300 / 400 / 500 | لابلز: 500 + letter-spacing 0.14em |
| عنوان عربي Display | **Amiri** | 400 / 700 | للعناوين الشاعرية فقط |
| عنوان عربي حديث | **Tajawal** | 300 / 500 | للعناوين الوظيفية |
| نص عربي | **Tajawal** | 400 | line-height 1.85 |
| أرقام ولابلز | **Inter** | 500 | `font-feature-settings:"tnum"` |

```css
--font-display-en: "Cormorant Garamond", Georgia, serif;
--font-body-en:    "Inter", "Segoe UI", system-ui, sans-serif;
--font-display-ar: "Amiri", "Traditional Arabic", serif;
--font-body-ar:    "Tajawal", "Segoe UI", Tahoma, sans-serif;
```

### مقاسات (كانون مضغوط — Desktop)
| الدور | الحجم | line-height | ملاحظة |
|---|---|---|---|
| Display / Hero | `clamp(44px, 7vw, 112px)` | 0.98 | عنوان واحد فقط |
| H2 | `clamp(32px, 4vw, 64px)` | 1.05 | |
| H3 | `clamp(22px, 2.2vw, 34px)` | 1.2 | |
| Body | `clamp(16px, 1.15vw, 19px)` | 1.65 (عربي 1.85) | |
| Caption | 13px | 1.5 | `--text-faint` |
| Eyebrow | 11–12px | 1 | Inter 500، `letter-spacing:.28em`، UPPERCASE |

### قواعد عربية إلزامية
- **لا `letter-spacing` على العربية مطلقًا** (يكسر الوصل).
- `dir="rtl"` على `<html>`، والمحاذاة يمين.
- لا تخلط عربي/إنجليزي في سطر واحد إلا لأسماء لاتينية (KA CRYSTAL، LED).
- الأرقام في السياق العربي: `font-family: var(--font-body-en)` لتظهر لاتينية نظيفة.
- اختبر التشكيل والوصل: «ذكرياتٌ محفورةٌ في الضوء» — يجب أن تظهر متصلة، بلا قطع.

---

## 4. الشعار

**الملف الوحيد المسؤول:** `assets/brand/logo_symbol_gold.svg` (شكل)، و`logo_lockup_horizontal.svg` (شكل + اسم).
استبداله بملف العميل الأصلي = تغيير ملف واحد + تحديث `data/site.json` (لا كود).

### الاستخدام
- في الهيدر: الشكل + `KA CRYSTAL` بخط Inter 500، `letter-spacing:.28em`، 15–16px.
- المساحة الآمنة: ارتفاع الحرف «K» من كل جهة.
- الحد الأدنى: 120px عرضًا رقميًا للـlockup، 28px للرمز.
- نسخة الفوتر: رمز فقط + اسم، بـ opac 0.7.
- على الصور: يوضع في زاوية سلبية فقط، مع scrim خفيف إن لزم.

### ممنوع
❌ تمدد/ضغط · ❌ توهج قوي · ❌ تغيير التتبع · ❌ وضع على منطقة مزدحمة بلا scrim · ❌ إعادة رسمه بالـAI · ❌ تدويره.

### لغة الحركة للشعار (اختياري، خفيف)
`stroke-dashoffset` يرسم الشق الذهبي مرة واحدة عند أول تحميل (1.6s)، ثم ثبات. لا loop.

---

## 5. الأيقونات

- خطية فقط، شبكة **24px**، سماكة **1.5**، أطراف `round` عند اللزوم.
- اللون: `currentColor`؛ تُلوَّن من الأب.
- المجموعة المطلوبة: store, studio, corporate, craft, house, mail, upload, crop, depth, light, size, shield, truck(محظور حتى تُعتمد مدة), whatsapp(محظور حتى يُعتمد الرقم), arrow-left/right, close, menu, check, plus, minus.
- **ممنوع:** أيقونات ملوّنة أو ممتلئة أو 3D.

---

## 6. الشبكة والمسافات

```css
--container: 1560px;
--gutter: clamp(16px, 3vw, 32px);
--margin-x: clamp(20px, 6vw, 96px);
--section-y: clamp(88px, 12vh, 160px);
--radius-s: 2px;  --radius-m: 4px;  --radius-l: 8px; /* الفخامة = حواف شبه حادة */
```
- 12 عمودًا، gutter 32px على العرض الكبير.
- مساحة سلبية **35–45%** في كل لوحة.
- فواصل: خط شعري ذهبي 1px بشفافية 20% — لا حدود سميكة، لا ظلال ثقيلة.
- الظل الوحيد المسموح: `0 30px 80px -40px rgba(0,0,0,.8)`.

---

## 7. لغة الحركة

```css
--ease-lux: cubic-bezier(.22,1,.36,1);
--dur-1: .8s;  --dur-2: 1.1s;  --dur-3: 1.4s;
--stagger: 80ms;
```
- الدخول: `opacity 0→1` + `translateY(20px→0)`.
- الخروج: `opacity 1→0` + `translateY(0→-10px)`.
- Parallax: 1.02–1.06x فقط، مرتبط بالسكرول.
- Light Sweep: يمر **مرة واحدة** عند الدخول، وليس loop.
- الكريستال: وميض caustic بطيء (12–20s) لا فلاش.
- **ممنوع:** bounce، spin سريع، zoom مفاجئ، typewriter، مؤثرات صوتية تلقائية.

### أداء الحركة
- `transform` و`opacity` فقط. لا `top/left/width/height` في الحركة.
- `will-change` يُضاف عند الدخول ويُزال بعد الانتهاء.
- كل حركة داخل `@media (prefers-reduced-motion: no-preference)`.
- `IntersectionObserver` واحد مشترك، لا مراقب لكل عنصر.

---

## 8. الصور — قواعد الاستخدام

- المصدر: `assets/scenes/S*.png` (2048×1152). تُولَّد منها نسخ `assets/opt/{name}-{800|1400|2048}.webp` (P0-3).
- `object-fit: cover`، و`object-position` حسب الحقل `crop` في `data/*.json`.
- فوق أي صورة نص: طبقة تدرّج سوداء (من جهة النص) بشفافية 55–85%.
- **ممنوع:** فلتر مشبع، blur كامل، فلاتر «AI look»، إطار أبيض، زوايا دائرية كبيرة.

---

## 9. الأصوات (اختياري — P2)

جرس كريستال ناعم عند اعتماد التصميم في الاستوديو فقط، **مع زر كتم ظاهر**، والافتراضي **صامت**. لا موسيقى خلفية تلقائية.

---

## 10. قائمة تحقق سريعة قبل أي تسليم بصري

- [ ] كل الألوان من التوكنز (لا hex عشوائي في CSS).
- [ ] لا `letter-spacing` على العربية.
- [ ] كل عنوان له Eyebrow إنجليزي صغير أو سطر عربي واحد فقط.
- [ ] المساحة السلبية ≥ 35% في اللوحة الرئيسية.
- [ ] لا كارت مكرر أكثر من 6 في صف واحد.
- [ ] الحركة تعمل وتُلغى مع `prefers-reduced-motion`.
- [ ] لا نص فوق وجه داخل صورة.