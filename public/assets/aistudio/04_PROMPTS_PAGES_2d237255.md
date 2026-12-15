# 04 — برومبتات البناء الموسّعة | PAGE BUILD PROMPTS

> هذا الملف هو **البرومبتات التنفيذية**. انسخ الكتلة المطلوبة كما هي إلى الوكيل المنفذ.
> كل برومبت مستقل، ويشير إلى الملفات المرجعية بدلًا من إعادة كتابة المواصفات.
> **قاعدة:** لا ينفّذ الوكيل صفحة قبل وجود: `tokens.css` + `base.css` + `layout.css` + `components.css`.

---

## 0. MASTER PROMPT — أعطِه للوكيل أولًا (مرة واحدة)

```text
You are the Principal Front-End Architect and Art Director for KA CRYSTAL
(Kacrystal.com) — a UAE luxury brand that laser-engraves family photographs in 3D
inside optical crystal.

TASK
Build a fully static, production-grade luxury website in D:\kacrystal.
No framework, no build step: semantic HTML + handcrafted CSS + vanilla ES modules.
It must run from a plain static server (and GitHub Pages) with zero configuration.

READ BEFORE WRITING ANY CODE (in this order):
- docs/00_START_HERE.md        (state of the project, decisions pending)
- docs/01_BRAND_SYSTEM.md      (tokens, type, logo, motion — translate literally into CSS)
- docs/02_SITE_ARCHITECTURE.md (routes, plates, per-page section order)
- docs/03_ART_DIRECTION.md     (the "plate law", composition A–F, what looks cheap)
- docs/05_COMPONENTS.md        (button/card/panel/chip specs)
- docs/09_COPY_DECK_AR_EN.md   (all copy — never invent Arabic copy)
- docs/10_ASSETS_MANIFEST.md   (which image goes where, and its composition)
- data/*.json                  (site, collections, products, packages)

NON-NEGOTIABLE RULES
1. Arabic-first RTL (lang="ar" dir="rtl"). English appears only as small-caps eyebrows,
   brand lines and product names. Never letter-space Arabic. Never break Arabic ligatures.
2. Minimal copy: one headline + one line per plate. If a plate needs a paragraph, redesign it.
3. Every plate is roughly one viewport tall (gap ≈ 0). No page-level side scroll ever.
4. One primary CTA per screen. No "Add to cart", no fake checkout, no fake success states.
5. Honest data only: prices are indicative (AED), phone/WhatsApp/hours appear only if
   present in data/site.json. Never invent numbers, ratings, delivery times or testimonials.
6. Images from assets/scenes only, used per docs/10. Never present the AI-generated UI
   screenshot (S10_Studio) as if it were our real interface — the real UI is code.
7. Motion: transform/opacity only, 0.8–1.4s, cubic-bezier(.22,1,.36,1), one shared
   IntersectionObserver, and full support for prefers-reduced-motion.
8. Accessibility: skip link, one h1, real labels, visible focus ring, alt text on every
   image, keyboard-operable sliders and filters, aria-live for async states.
9. Performance budget: JS ≤ 90KB, CSS ≤ 70KB, LCP ≤ 2.5s, CLS ≤ 0.02.
   Lazy-load below the fold, preload the hero image and at most two fonts.
10. Every claim you report must be verifiable: measured numbers (scrollWidth/clientWidth,
    page height vs viewport, console errors, Lighthouse), file paths, exit codes.
    If you did not run a check — say "not verified". Never claim visual QA you did not do.

DELIVERY ORDER (stop after each unit and report)
U1 tokens/base/layout/components + header/footer partials
U2 Home (11 plates)
U3 Store index + filters + product page template (17 pages generated from data)
U4 Studio configurator
U5 Corporate + quote builder
U6 Craft + About + Contact + 404
U7 README + optimized images (WebP/AVIF 3 widths) + QA report

REPORT FORMAT AFTER EACH UNIT
REALITY (what existed) → CHANGES (files) → VISUAL (before/after at which widths)
→ FUNCTIONAL (interactions, data sources) → TESTS (exact commands + results)
→ GAPS (what is not verified or not done) → NEXT ACTION (one step).
```

---

## 1. الصفحة الرئيسية `/` — `index.html`

```text
BUILD: Home page for KA CRYSTAL at /index.html

NARRATIVE ARC (dark → light → invitation):
01 Light Seam Intro → 02 Hero → 03 Promise → 04 Universe → 05 Hero Piece
→ 06 Craft → 07 Studio Teaser → 08 Journey → 09 Two Doors
→ 10 Trust Strip → 11 Closing

PLATE 01 — LIGHT SEAM INTRO (100svh, once per session, max 1.6s, skippable)
- Pure #050506. The gold symbol SVG (assets/brand/logo_symbol_gold.svg) draws itself:
  stroke-dasharray animation on the 5 gold paths, 1.2s, then a single point of light
  appears at the seam centre and fades. Then the whole plate fades to plate 02.
- If sessionStorage.kacrystal_intro_seen === "1", skip entirely (no flash).
- If prefers-reduced-motion: show a static symbol for 400ms or skip.
- No text at all.

PLATE 02 — HERO (100svh, composition A)
- Background: assets/scenes/S01_Cover.png, object-position: right center.
  The crystal sits on the right third → all type goes to the LEFT (RTL: type block on the
  right edge is wrong; mirror it: in RTL the reading start is right, but the product is on
  the right of the photo, so place the text block over the LEFT dark area, aligned right,
  i.e. text: direction rtl, text-align right, anchored left side of the grid).
  Resolve visually: text must sit on clean black, never on the crystal.
- Type stack (no paragraph):
    EYEBROW  · UNTIED ARAB EMIRATES · PERSONALIZED LUXURY   (12px, .28em, gold, LTR)
    H1       · ذكرياتٌ محفورةٌ في الضوء.        clamp(44px,7vw,112px) Amiri
    LINE     · نحوّل صورتك إلى كتلة ضوء تبقى للأبد.    17–19px, muted
    CTA      · [ابدأ ذكراك] → /studio/      + secondary text link [شاهد المتجر] → /collections/
- Bottom-left: scroll cue = 1px vertical gold line that animates down, plus "01 — الضوء".
- Parallax: background translateY 0→-4% over the first 100vh (transform only).
- Above-the-fold rule: LCP image preloaded, no entrance animation on the H1 beyond a
  600ms fade+20px.

PLATE 03 — THE PROMISE (100svh, composition B)
- Image: S02_BigIdea, full-bleed, scrim gradient from bottom.
- One statement only:
    «نحن لا نبيع الكريستال… نمنح اللحظات عمرًا أطول.»
    + English micro-line: WE DON'T SELL CRYSTAL. WE PRESERVE MOMENTS.
- No CTA. This plate is silence.

PLATE 04 — UNIVERSE (110svh, composition E)
- Image: S05_Universe (products right, keep left dark).
- H2: ذكرى واحدة… بلا حدود من الأشكال.
- Interactive shape rail: 6 chips (تعليقات السيارة / الميداليات / المكعبات / القلوب /
  المضيئة LED / جوائز الشركات). Hovering a chip dims the image by 8% and shows that
  collection's one-line meaning + a small gold hairline that points to nothing decorative.
  Clicking goes to /collections/?c={slug}.
  Data source: data/collections.json (name_ar, meaning_ar, slug).
- Must work as 6 plain links with JS disabled.

PLATE 05 — HERO PIECE (100svh, composition A mirrored)
- Image: S08_HeroPiece (product right, negative space top/left).
- Eyebrow: THE HERO PIECE · H2: قطعةٌ تتصدّر المجلس… وتُروى حكايتها.
- Line: صورة العائلة، محفورة بأبعادها الثلاثة، ومضيئة من الداخل.
- Spec chips (text, not images): كريستال بصري · نقش ليزر 3D · إضاءة متعددة الألوان · ريموت
  (only if data says led:true for that product; otherwise drop the LED chips — read from
  data/products.json item led-facet-130 and hide with JS if absent).
- Price line: من 1,299 د.إ — with a small superscript note «سعر إرشادي».
- CTA: [تخصيص هذه القطعة] → /studio/?p=led-crystal-facet-130

PLATE 06 — THE CRAFT (100svh, composition D)
- Image: S06_Craft as the right column visual (or as full-bleed with left text).
- Three rows, numbered by a gold hairline, no cards:
    01 MAP       · نرسم صورتك في ملايين نقطة داخل الكريستال.
    02 ENGRAVE   · الليزر يكتب داخل الزجاج… لا على سطحه.
    03 ILLUMINATE· الضوء يوقظ النقش من الداخل.
- Link: [كيف نصنعها] → /craft/
- Motion: each row activates when it crosses 55% of the viewport (single observer),
  the number goes from 20% to 100% opacity.

PLATE 07 — STUDIO TEASER (95svh, composition D reversed)
- Image: S10_Studio BUT heavily darkened (opacity .5 + scrim) and NEVER used as "the UI".
- H2: صورك… شكلك… وحكايتك.
- Drop zone: a bordered area (1px gold hairline, dashed) with copy
  «اسحب صورتك هنا — أو اضغط للاختيار» + micro «تبقى الصورة على جهازك».
- Real behaviour: dragging a file highlights it; dropping/choosing a valid image stores it in
  sessionStorage-less memory (File object) and navigates to /studio/?handoff=1&name=<file>.
  Implementation detail: since pages are static, pass via sessionStorage a flag only, and ask
  the user to re-select in the studio if the File cannot be transferred; NEVER pretend it moved.
  Simpler accepted implementation: the drop zone links to /studio/ and the studio opens the
  file picker automatically when ?handoff=1.
- CTA secondary: [افتح الاستوديو] → /studio/

PLATE 08 — THE JOURNEY (100svh, composition C)
- Image: S12_Journey, letterboxed 21:9 band in the middle of the plate.
- H2: من الذكرى إلى التحفة… في ثلاث خطوات.
- Three steps with hairlines, no cards, no icons:
    أنشئ · ارفع صورتك واختر الشكل وشاهد النتيجة.
    اعتمد · لا نقش قبل موافقتك على المعاينة.
    استلم · نصنع، نفحص، ونسلّم في علبة KA CRYSTAL.

PLATE 09 — TWO DOORS (90svh)
- Two large panels side by side (55/45), each with a scene image at low opacity and a
  gold hairline frame:
    للأفراد → /collections/     «هدية تحمل صورتك.»
    للشركات → /corporate/       «ذكريات بحجم علامتك.»
- Hover: the panel's image gains 4% brightness and its hairline goes to full gold.
- Mobile: stacked, 45svh each.

PLATE 10 — TRUST STRIP (50svh, no image)
- Four statements on one line (wrap on mobile), separated by 1px hairline:
    صورتك لا تترك جهازك · لا نقش قبل اعتمادك · كريستال بصري · تغليف توقيع الدار
- Color: muted; one gold word per statement max.

PLATE 11 — CLOSING (100svh)
- Background: assets/textures/closing-fade.webp (full-bleed, darkened 40%).
- H2 (Amiri, large): الذكرى القادمة… تبدأ من هنا.
- CTA: [ابدأ الآن] → /studio/  + micro-line: Kacrystal.com
- Bottom: 6 small links (the nav), muted.

ACCEPTANCE CRITERIA
- 11 plates, page height ≈ 11 × viewport ± 10%, scrollWidth === clientWidth at 1920/1440/768/390.
- Hero text never overlaps the crystal in the image at any width.
- No plate repeats the previous composition.
- 0 console errors. Reduced-motion run shows no animation but all content visible.
- LCP image ≤ 400KB after optimization; total first-view payload ≤ 1.2MB.
```

---

## 2. المتجر `/collections/index.html`

```text
BUILD: Store index for KA CRYSTAL

DATA: data/collections.json (6) + data/products.json (17 items).
CARD FIELDS: name_ar, size, price_aed, badge_ar?, image, crop, collection.

LAYOUT
- Header plate (70svh): S07_Collections as background (darkened .55, blur 2px only on the
  edges via mask — not a full blur), H1 «لكل شكل… معنى.», one line
  «سبعة عشر شكلًا… كلٌّ منها يحمل ذكرى مختلفة.»
- Filter bar (sticky under the header, glass, 56px tall):
    [الكل] + 6 collections + sort select [الأحدث | السعر ↑ | السعر ↓ | الحجم]
  Filters are <a href="?c=slug"> links (work without JS) + JS enhancement for instant
  filtering without navigation. Sorting is JS-only; without JS the default order stands.
  Active chip: gold hairline + gold text, no fill.
- Grid: 3 / 2 / 1 columns. Card:
    aspect-ratio 4/5, overflow hidden, image object-fit cover with object-position from crop.
    Hairline border rgba(200,169,106,.18). On hover: a 120%-wide diagonal light-sweep
    (linear-gradient, transform translateX, 900ms, once), image brightness +4%, and the
    name underline draws in from the right (RTL).
    Text block below image (never over it): name (18px), size (12px muted, LTR numerals),
    price (15px gold, «من 449 د.إ» + tiny «إرشادي»).
    Badge (if any): 10px uppercase, top-right of the image, glass + gold hairline.
- Empty state (if a filter yields nothing — should not happen): «لا شيء هنا بعد.» + link.
- Size comparator band (60svh): SVG drawn to scale — 50, 100, 130, 150 mm squares next to a
  simplified hand silhouette outline (100mm reference). Labels in mm (LTR). A range input
  selects a size and highlights the matching square. No photos.
- LED band: 3 product cards variant (wider, 16/9) using S08_HeroPiece crops.
- CTA band: «لا تجد شكلك؟» → /studio/ with line «أرسل صورتك… ونقترح الشكل.»

RULES
- Prices always rendered as: عن 449 د.إ · إرشادي  (never "خصم", never struck-through fake compare).
- No "أضف إلى السلة". Card click → product page.
- Product URLs: /collections/{collection}/{slug}/

ACCEPTANCE
- 17 cards, correct names/prices from JSON, no hardcoded product HTML (generate from data at
  build time OR render client-side into a <noscript>-safe fallback — choose: generate static
  HTML with a small Node script `tools/build-catalog.mjs` that writes the cards once; commit
  the generated HTML. Document how to re-run it after a price change).
- Filter + sort work; URL reflects state; back button works.
- Grid never overflows at 390px; card text never clipped.
```

---

## 3. صفحة المنتج (قالب × 17) `/collections/{collection}/{slug}/`

```text
BUILD: Product page template, generated by tools/build-catalog.mjs from data/products.json

SECTIONS
1. Breadcrumb (11px, muted, gold slashes).
2. Buy plate (100svh, two columns 58/42):
   LEFT visual: the scene image, object-position from crop, subtle 21:9 letterbox inside the
   column; a thin gold hairline frame offset 12px outward (not a border on the image).
   RIGHT glass panel (sticky within the plate, top: 96px):
     name (H1, 34–44px Amiri) · size (12px LTR) · price «من 449 د.إ» + «سعر إرشادي، غير شامل
     الضريبة» · 3 bullets from bullets_ar · CTA [ابدأ التخصيص] → /studio/?p={slug}
     · secondary [استفسار بالبريد] → mailto:admin@kacrystal.com?subject=...&body=...
     (subject: استفسار عن {name_ar} — KA CRYSTAL; body prefilled with product + page URL)
     · micro: «لا نقش قبل اعتماد المعاينة.»
3. What's inside: 3 items with gold hairlines: القطعة · القاعدة (إن وُجدت) · التغليف.
4. How it's made: 3 micro-steps + link /craft/.
5. Size guide: SVG to real scale + «المقاسات تقريبية ±2 مم».
6. Pair with: 3 products from the same collection (or nearest price).
7. Two questions: 
   - «هل السعر نهائي؟» → «الأسعار إرشادية وتُعتمد عند الطلب.»
   - «هل يمكن تغيير الصورة بعد الطلب؟» → «لا نقش قبل موافقتك على المعاينة الرقمية.»
8. Footer.

RULES
- LED products must show the LED note if data/products.json has led:true and a note
  («عدد الألوان ووجود الريموت يُعتمد قبل التنفيذ»).
- Never display stock counts or delivery dates.
- Every product page has unique <title>, description and og:image.

ACCEPTANCE
- 17 folders exist with index.html; each opens standalone and links correctly.
- No broken links to /studio/ or /craft/.
- Product name appears once as h1.
```

---

## 4. الاستوديو `/studio/` — (البرومبت الكامل في 06) — ملخص للوكيل

```text
BUILD: Personalization studio — the heart of the site.
Full spec: docs/06_STUDIO_CONFIGURATOR.md. Follow it literally; do not simplify the state model.

NON-NEGOTIABLES
- The uploaded photo is processed 100% in the browser (canvas). Nothing is uploaded anywhere.
  State this truthfully in the UI: «صورتك لا تترك جهازك.»
- No fake "order sent". The final action generates a real email draft (mailto) + a downloadable
  preview PNG the user attaches themselves. If a backend is added later, wire it explicitly.
- Works with keyboard; sliders have <label> + aria-valuetext; the preview has an accessible
  description of the current settings.
```

---

## 5. الشركات `/corporate/`

```text
BUILD: Corporate page

SECTIONS
1. Header (80svh): S09_Ecosystem or S07_Collections darkened; H1 «ذكريات… بحجم علامتك.»
   Line: «من هدية واحدة… إلى ألف.» + 6 occasion chips (data/packages.json occasions).
2. Tiers: 3 panels, equal height, Signature is featured (gold hairline 2px + slight lift).
   Each: name_ar/en, pieces, «من 29,000 د.إ» (or «حسب المشروع» for Bespoke), 4–5 includes,
   CTA [اطلب عرض سعر] → scrolls to the form with the tier preselected.
3. Quote builder (composition D): quantity range 25–500 (step 25), shape select (3), packaging
   select (standard / branded), occasion select. Output: an indicative RANGE, computed from
   per_piece_aed with a visible formula note:
   «تقدير إرشادي = عدد القطع × سعر القطعة (يخفض مع الحجم). السعر النهائي بعد مراجعة التصميم.»
   Show: «≈ 14,500 – 17,000 د.إ» style range, never a single fake final price.
   When the tier changes, animate the number with a 400ms count (cancellable, reduced-motion safe).
4. Process: 4 steps with hairlines: نقاش · عيّنة · إنتاج · تسليم مجدول.
5. Delivery types: 4 blocks with abstract gold monograms (no fake company logos):
   جوائز الموظفين · هدايا العملاء · تسليم العقارات · الفنادق والأجنحة.
6. Quote form: الاسم · الشركة · البريد · الجوال · العدد · المناسبة · ملاحظات.
   Submits per docs/12 (draft email to admin@kacrystal.com with the computed estimate inside).

RULES: no client logos, no case-study numbers, no "trusted by 200 brands".
```

---

## 6. الحرفة `/craft/`

```text
BUILD: Craft page

1. Header (100svh): S06_Craft full-bleed; H1 «دقةٌ تحت السطح… يكشفها الضوء.»
   Line: «ملايين النقاط… داخل الزجاج، لا على سطحه.»
2. Scroll-linked triptych: three full-width bands, each pins for ~60vh while a gold progress
   line fills; copy:
     MAP — نقرأ صورتك ونحوّلها إلى خريطة نقاط.
     ENGRAVE — شعاع ليزر يكتب داخل الكريستال دون أن يمسّ سطحه.
     ILLUMINATE — قاعدة الضوء توقظ النقش، فيظهر العمق.
   Implementation: position: sticky on each band's text column; no scroll hijacking.
3. Exploded view: inline SVG (crystal block + LED base + engraving plane) with 5 hotspots.
   Each hotspot = <button aria-expanded> opening a small text panel (no images).
   Hotspots: الحافة المصقولة · مستوى النقش · عمق الصورة · قاعدة LED · الفحص النهائي.
4. Specs table: مادة الكريستال البصري · سماكة 20–70 مم · دقة النقش · قاعدة الإضاءة · التغليف.
   Only facts we can stand behind — no invented tolerances.
5. QC: 4 checks (قص الصورة، وضوح الوجوه، استقامة القاعدة، التغليف).
```

---

## 7. العلامة `/about/`

```text
BUILD: About / the house

1. Header (100svh): S03_Atelier; H1 «هويةٌ إماراتية… وحرفةٌ عالمية.»
2. Story: exactly two short paragraphs (max 45 words each) — no invented dates or history.
   Use the copy from docs/09 COPY DECK.
3. Six pillars: 2×3 grid of text blocks separated by hairlines (no cards, no icons):
   العاطفة أولًا · الحرفة أولًا · الاعتماد أولًا · الخصوصية · التواصل المباشر · جاهزون للشركات.
4. UAE Limited Edition (concept, marked «قادم»): 4 words with a gold hairline each:
   الصقر · السفينة · شجرة الغاف · السدو — each with one line, no product photos, a small
   label [مفهوم قادم] so nothing is falsely sold.
5. Signature block: «Ahmed Al Hamidi — Manager Partner» in Cormorant + Arabic line.
```

---

## 8. التواصل `/contact/`

```text
BUILD: Contact page (no big hero image; type-forward, 2 columns)

LEFT: H1 «حوار… ليس تذكرة.»
  · admin@kacrystal.com as a real mailto link (large, gold hover underline).
  · ساعات العمل (only if present in data/site.json; otherwise omit entirely).
  · «نرد على كل طلب خلال يوم عمل واحد.» (only if owner approves this promise; else
    «نقرأ كل رسالة.»)
  · Privacy micro-line.
RIGHT: form per docs/12 (name, email, phone optional, occasion, product, message).
  Validation: required name/email/message, email pattern, inline text errors, aria-invalid.
  Submit → builds a mailto draft + shows a real state panel:
    «جهّزنا رسالتك. اضغط لإرسالها من تطبيق البريد.» with a [فتح البريد] button,
    plus [نسخ النص] (Clipboard API with real success/failure feedback).
  NEVER show «تم الإرسال» unless a real transport returned success.

ACCEPTANCE: form works with keyboard only; no data leaves the page without the user's action.
```

---

## 9. 404 + مبادئ الصفحات القانونية

```text
BUILD: 404.html
- Background assets/textures/evolution-seam.webp (opacity .35) + obsidian overlay.
- One line: «الضوء لم يجد طريقه.» + [إلى البيت] → /
- No nav duplication beyond the header.

LEGAL (P1, لا تُنفّذ في P0): /privacy/ /terms/ /returns/ — نصوص تُعتمد من المالك.
حتى ذلك الحين: روابط الفوتر القانونية تُشير إلى /contact/ كصفحة مؤقتة، ولا تُنشأ صفحات فارغة.
```

---

## 10. قائمة تحقق لكل برومبت (أضفها في نهاية تقرير الوكيل)

- [ ] القيم من التوكنز فقط.
- [ ] RTL سليم، بلا `letter-spacing` عربي، بلا قطع وصل.
- [ ] لوحة واحدة = شاشة، لا سكرول أفقي (قياس مرفق).
- [ ] صفر أخطاء console (مرفق).
- [ ] بلا JS: المحتوى يظهر والفلاتر تعمل كروابط.
- [ ] `prefers-reduced-motion` مُختبر.
- [ ] كل صورة `alt` عربي وصفي (أو `alt=""` للزخرفي).
- [ ] لا سعر نهائي، لا رقم هاتف، لا وعد تشغيلي غير معتمد.
- [ ] before/after screenshots بنفس المقاسات.