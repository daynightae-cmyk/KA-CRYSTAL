# 05 — مكتبة المكوّنات | COMPONENTS

> كل مكوّن هنا يُبنى **مرة واحدة** في `assets/css/components.css` ويُستخدم في كل الصفحات.
> لا نسخ-لصق لأنماط داخل الصفحات.

---

## 1. الأزرار

```css
.btn{ /* base */
  display:inline-flex; align-items:center; gap:.6rem;
  min-height:52px; padding:0 26px;
  font:500 12px/1 var(--font-body-en); letter-spacing:.16em; text-transform:uppercase;
  border:1px solid var(--hairline); color:var(--ivory);
  background:transparent; border-radius:var(--radius-s);
  transition:color .5s var(--ease-lux), border-color .5s var(--ease-lux),
             background-color .5s var(--ease-lux), transform .5s var(--ease-lux);
  position:relative; overflow:hidden;
}
.btn::after{ /* light sweep on hover only */
  content:""; position:absolute; inset:0; pointer-events:none;
  background:linear-gradient(105deg,transparent 35%,rgba(241,220,168,.22) 50%,transparent 65%);
  transform:translateX(-120%); transition:transform .9s var(--ease-lux);
}
.btn:hover::after{ transform:translateX(120%); }
.btn:hover{ border-color:var(--gold); color:var(--gold-light); }
.btn:active{ transform:translateY(1px); }
.btn:focus-visible{ outline:1px solid var(--gold-light); outline-offset:4px; }
```

### الأنواع
| النوع | الوصف | الاستخدام |
|---|---|---|
| `.btn--primary` | خلفية `--grad-gold-silk`، نص `#050506`، بلا حدود | CTA الرئيسي فقط (واحد/شاشة) |
| `.btn--ghost` | شفاف + حد شعري | CTA ثانوي |
| `.btn--text` | بلا حدود، خط ذهبي يُرسم تحته عند hover | «شاهد المتجر» |
| `.btn--icon` | 44×44، رمز فقط | سهوم المعرض، إغلاق |
| `.btn--block` | عرض كامل | الجوال |

> على الجوال: `.btn` ارتفاع 54px، `font-size:13px`، الحشو 20px.

---

## 2. اللابل والـEyebrow

```css
.eyebrow{
  font:500 11px/1 var(--font-body-en); letter-spacing:.28em; text-transform:uppercase;
  color:var(--gold); display:flex; align-items:center; gap:12px;
}
.eyebrow::before{ content:""; width:28px; height:1px; background:var(--gold); opacity:.6; }
/* في RTL يظهر الخط يمين النص تلقائيًا بسبب flex-direction:row */
```

---

## 3. الكارت الزجاجي (Panel)

```css
.panel{
  background:var(--glass);
  backdrop-filter: blur(14px) saturate(115%);   /* لا تكتب -webkit- معه */
  border:1px solid var(--hairline);
  box-shadow: inset 0 1px 0 rgba(241,220,168,.06), 0 30px 80px -40px rgba(0,0,0,.8);
  border-radius:var(--radius-m);
  padding:clamp(20px,2.4vw,34px);
}
.panel--solid{ background:var(--surface-2); backdrop-filter:none; }
```
- **حدود متوهجة متغيّرة:** `.panel:nth-child(3n+1){border-color:rgba(200,169,106,.20)}` · `3n+2 → rgba(232,237,242,.16)` · `3n+3 → rgba(14,59,46,.28)`. فروق دقيقة فقط.
- لون الزجاج يجب أن يطابق لون الهيدر، حتى يقرأ السطح كوحدة واحدة.

---

## 4. كارت المنتج

```text
.product-card
├─ .product-card__media   aspect-ratio:4/5; overflow:hidden; position:relative
│   ├─ img                object-fit:cover; object-position:var(--crop,center)
│   ├─ .product-card__sweep   (light sweep on hover)
│   └─ .product-card__badge   (optional)
└─ .product-card__body    padding-top:14px
    ├─ .name              18px, --ivory
    ├─ .size              12px, --text-faint, latin numerals, letter-spacing .08em
    ├─ .price             15px, --gold  (+ sup «إرشادي» 10px --text-faint)
    └─ .hairline          1px, opacity .18, appears on hover
```
- الانتقال: `transform: translateY(-2px)` فقط، و`sweep` يمر مرة واحدة في كل hover-entry.
- لا حشو داخل الصورة. النص **تحت** الصورة دائمًا في شبكة المتجر.
- `--crop` يأتي من JSON: `right|center|left` → `object-position: right center`.

---

## 5. الـChip / الفلتر

```css
.chip{
  min-height:40px; padding:0 16px; display:inline-flex; align-items:center;
  border:1px solid var(--hairline-soft); color:var(--text-muted);
  font:500 12px/1 var(--font-body-ar); border-radius:999px; background:transparent;
  transition:color .4s var(--ease-lux), border-color .4s var(--ease-lux);
}
.chip[aria-pressed="true"], .chip.is-active{ color:var(--gold-light); border-color:var(--gold); }
```
- الفلتر النشط: خط ذهبي + نص ذهبي فقط (**بلا تعبئة**).
- لا badge رقمي على أي فلتر.

---

## 6. الأرقام والأسعار

- السعر: `‎من 449 د.إ` — رقم لاتيني (`font-family: Inter`)، «د.إ» بالعربية.
- الأرقام دائمًا `tabular-nums`.
- «سعر إرشادي» = `<sup>` بحجم 10px، `--text-faint`، ظاهر دائمًا مع أي سعر.

---

## 7. الهيدر

```text
.header (fixed, 76px → 64px بعد السكرول)
├─ .header__brand     الشعار + KA CRYSTAL
├─ .header__nav       6 روابط (12px، letter-spacing .12em)
├─ .header__cta       .btn--ghost صغير (ارتفاع 40px)
└─ .header__progress  1px gold، width = scroll%
```
- الخلفية: شفافة → `--glass-strong` + `border-bottom:1px solid var(--hairline-soft)` بعد 80px.
- الرابط النشط: خط ذهبي تحته 1px، لا لون فقط.
- على الجوال: `.header__nav` يصبح لوحة كاملة الشاشة (`.nav-open`)، مع إغلاق بـEsc.

---

## 8. الفوتر

- 3 أعمدة + عمود العلامة (4 على الديسكتوب، 2 على التابلت، 1 على الجوال).
- خط شعري ذهبي أعلى الفوتر بعرض كامل.
- لا أيقونات سوشيال حتى تُعتمد الحسابات.
- سطر حقوق واحد فقط: `© 2026 KA CRYSTAL`.

---

## 9. مؤشر التحميل / الحالة الفارغة / الخطأ

```css
.state{ display:flex; flex-direction:column; gap:10px; align-items:flex-start;
        color:var(--text-muted); font-size:15px; }
.state__title{ color:var(--ivory); font-size:18px; }
```
- التحميل: خط ذهبي 1px ينمو من صفر إلى 100% (بلا spinner دوّار).
- الخطأ: نص واضح + إجراء واحد («حاول صورة أخرى»).
- الفارغ: جملة واحدة + رابط واحد.

---

## 10. حركة الظهور (Reveal)

```js
// assets/js/reveal.js — مراقب واحد لكل الصفحة
const io = new IntersectionObserver((entries)=>{
  for (const e of entries) if (e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); }
}, { threshold: 0.18, rootMargin: '0px 0px -8% 0px' });
document.querySelectorAll('[data-reveal]').forEach((el,i)=>{
  el.style.setProperty('--delay', (i % 6) * 80 + 'ms'); io.observe(el);
});
```

```css
@media (prefers-reduced-motion: no-preference){
  [data-reveal]{ opacity:0; transform:translateY(20px);
    transition:opacity .9s var(--ease-lux) var(--delay,0ms),
               transform .9s var(--ease-lux) var(--delay,0ms); }
  [data-reveal].in{ opacity:1; transform:none; }
}
```

---

## 11. خط الضوء (Seam Progress)

```html
<svg class="seam" viewBox="0 0 2 100" preserveAspectRatio="none" aria-hidden="true">
  <path d="M1 0 V100" stroke="url(#seamGrad)" stroke-width="0.6"/>
</svg>
```
- `stroke-dasharray:100; stroke-dashoffset` = `100 - scrollPercent`.
- يوضع في `.layout__rail` بعرض 1px على حافة المحتوى، ويختفي تحت 768px.
- لا يعترض المؤشر: `pointer-events:none`.

---

## 12. جدول المواصفات

- بلا حدود رأسية. خط أفقي شعري بين الصفوف فقط.
- العمود الأول: عربي 13px `--text-muted`؛ الثاني: قيمة لاتينية 13px `--ivory`.
- على الجوال: يتحول إلى قائمة `dl` عمودية.

---

## 13. قائمة التحقق للمكوّن الجديد

- [ ] يستخدم التوكنز فقط.
- [ ] يعمل RTL وLTR.
- [ ] `focus-visible` ظاهر.
- [ ] لا يعتمد على اللون وحده لنقل الحالة.
- [ ] لا يزيد عن 3 مستويات تداخل.
- [ ] موثّق هنا قبل استخدامه في صفحتين أو أكثر.