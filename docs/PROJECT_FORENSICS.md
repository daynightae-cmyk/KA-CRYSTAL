# KA CRYSTAL — الفحص الجنائي للمشروع (U0 Forensics)

> تاريخ الفحص: 2026-12-17
> المستودع: `K:\Knoux Projects\KA-CRYSTAL` (نسخة العمل القانونية الوحيدة — canonical checkout)
> الفرع: `main` فقط.
> هذا الملف يسجّل ما تم فحصه فعليًا قبل أي تعديل جوهري، مع تصنيف كل اكتشاف.

---

## 1. الخلاصة التنفيذية

| البند | الحالة قبل U0 | الحالة بعد إصلاح U0 |
|---|---|---|
| مدير الحزم | `bun.lock` فقط (قديم وغير قابل للتثبيت frozen) + CI يستخدم `npm ci` | **npm** واحد فقط: `package-lock.json` (lockfileVersion 3، 71 حزمة، 0 ثغرات) |
| إصدار Node | غير مثبّت | `.nvmrc` = `22` + `engines.node: >=22.0.0 <23.0.0` + CI يقرأ `.nvmrc` |
| CI (آخر run على `88899b6`) | ❌ فشل عند `Setup Node.js`: `Dependencies lock file is not found` | ✅ تم إصلاح الـ workflow؛ التحقق النهائي يتم بعد الدفع |
| خطوط الويب | 14 خطًا مُعرّفًا في `src/index.css` بلا ملفات `.woff2` في `public/fonts/` | ✅ 14 ملف `.woff2` مستضافة ذاتيًا عبر `tools/fetch-fonts.mjs` |
| أصول `public/assets/{brand,scenes,textures}` | مفقودة رغم الإشارة إليها في الكود | ✅ 20 أصلًا مُستخرَجًا من `public/assets/aistudio/` عبر `tools/link-assets.mjs` |
| `public/404.html` | نص عربي مشوّه (`????`) | ✅ UTF-8 عربي سليم |
| الاختبارات | 12 اختبارًا | ✅ 22 اختبارًا (12 منطق + 10 حراسة تثبيت) |
| `npm run verify:all` | لم يكن موجودًا | ✅ exit 0 (typecheck + 22 test + build) |
| تقرير `docs/QA_REPORT.md` | ادّعى PASS غير مثبت | تم تصحيحه بأدلة أوامر فعلية |

---

## 2. الأدلة الجنائية لـ Git

الأوامر المنفَّذة والنتائج الفعلية:

```
$ git status --short --branch
## main...origin/main
(clean tree at start except untracked docs/AGENT_MASTER_EXECUTION_PROMPT_AR.md + docs/evidence/)

$ git rev-parse HEAD
88899b6dc2e30ee9a3ee0af2941f4cab993ce7d6

$ git rev-parse origin/main
88899b6dc2e30ee9a3ee0af2941f4cab993ce7d6   ← متطابق مع local HEAD

$ git for-each-ref refs/heads refs/remotes
refs/heads/main            88899b6  origin/main
refs/remotes/origin/HEAD   88899b6
refs/remotes/origin/main   88899b6

$ git worktree list --porcelain
worktree K:/Knoux Projects/KA-CRYSTAL
HEAD 88899b6dc2e30ee9a3ee0af2941f4cab993ce7d6
branch refs/heads/main

$ git stash list
(empty)

$ git remote -v
origin  https://github.com/daynightae-cmyk/KA-CRYSTAL.git (fetch/push)

$ git log --oneline -8
88899b6 chore: update sitemap timestamps and add QA report
8231ccc feat(catalog): update pricing data, add corporate packages, and configure CI deployment
df38833 docs: update AI studio assets and documentation files
4d91601 Initial commit
```

- لا فروع بعيدة أخرى، لا PRs مفتوحة، لا stashes، لا worktrees إضافية، لا tags.
- حماية الفرع: `gh api .../branches/main/protection` → `404 Branch not protected` ⇒ الدفع المباشر إلى `origin/main` متاح.
- الحساب: `daynightae-cmyk` بصلاحيات `repo` + `workflow` + `admin`.
- هوية الـ commit في المستودع: `Basma Moussa Media Implementation <basma.moussa@daynightae-cmyk.com>`.
- الملفات غير المتعقَّبة عند الفحص: `docs/AGENT_MASTER_EXECUTION_PROMPT_AR.md` و`docs/evidence/` (أدلة محلية) — أُبقيت.

### تصنيف الاكتشافات (KEEP / MERGE / REPAIR / ARCHIVE / DELETE-ONLY-AFTER-PROOF)

| الاكتشاف | التصنيف | القرار |
|---|---|---|
| `docs/AGENT_MASTER_EXECUTION_PROMPT_AR.md` | KEEP | وثيقة تشغيل ملزِمة — تُحفظ في المستودع |
| `docs/evidence/forensics/bun.lock.pre-npm-migration` | ARCHIVE | أُرشف `bun.lock` قبل إزالته (نسخة كاملة 70,674 بايت) |
| `bun.lock` | DELETE-ONLY-AFTER-PROOF | أُرشف أولًا ثم أُزيل (تم إثبات وجود نسخة مطابقة) |
| `public/assets/aistudio/` (50 ملفًا، 34.57 MB) | KEEP | المصدر القانوني للأصول والتصميم — لم يُمس |
| `docs/evidence/baseline/home-1440.png` + `home-1440-v2.png` (8.5 KB لكل منهما) | DELETE-ONLY-AFTER-PROOF | كانت لقطات سوداء غير صالحة (بسبب طبقة Splash) — استُبدلت بلقطات حقيقية 320px |
| `docs/evidence/baseline/dom.txt` (0 بايت) | DELETE-ONLY-AFTER-PROOF | ملف فارغ — أُزيل |
| `public/assets/aistudio/*.md` (00–14) | KEEP (تاريخي/تصميمي) | مرجع تصميم؛ لا يُنفَّذ حرفيًا (انظر §6) |

---

## 3. بنية المستودع الفعلية

```
KA-CRYSTAL/
├─ .github/workflows/deploy.yml   # CI: setup-node(.nvmrc) → npm ci → fonts/assets checks → catalog → verify → Pages
├─ data/                          # مصدر الكتالوج (JSON)
│  ├─ site.json  collections.json  products.json  addons.json  packages.json
├─ src/
│  ├─ App.tsx                     # موجّه يدوي (history API) لـ 12 مسارًا + 17 صفحة منتج
│  ├─ index.css                   # 14 @font-face + رموز الهوية (obsidian/champagne/silver/ivory)
│  ├─ components/                 # Layout, AppRouterContext, BrandMark, CrystalViewport3D, Icons,
│  │                              # MultiAngleCard, Reveal, SampleRotator, SplashIntro
│  ├─ pages/                      # Home, Store, Product, Studio, Corporate, Craft, About, Contact,
│  │                              # Faq, LegalPages (Privacy/Terms/Returns), NotFound
│  ├─ seo/usePageMeta.ts          # title/description/canonical/OG/JSON-LD
│  ├─ three/                      # crystalModels, crystalModelSpecs, crystalScene, productFrameBaker
│  ├─ utils/                      # logic.ts, logic.test.ts, installIntegrity.test.ts
│  └─ data/siteData.ts            # أنواع + SCENE_ASSETS + withBase + getProductAnglePaths
├─ public/
│  ├─ 404.html  robots.txt  sitemap.xml  .nojekyll
│  ├─ fonts/ (14 woff2)  assets/brand|scenes|textures|products|sample  assets/aistudio (المصدر)
├─ tools/                         # build-catalog.mjs, fetch-fonts.mjs, link-assets.mjs
└─ docs/                          # QA_REPORT.md, PROJECT_FORENSICS.md, COMPETITIVE_RESEARCH.md, evidence/
```

**أرقام فعلية (بعد إصلاح U0، باستثناء `node_modules` و`.git`):**

- إجمالي المستودع: **135.5 MB**
- `src`: 32 ملفًا — 0.40 MB
- `public`: 164 ملفًا — 66.64 MB (منها `assets/aistudio` 34.57 MB، `assets/scenes` 29.65 MB، `assets/brand` 1.03 MB، `fonts` 14 ملفًا)
- `tools`: 3 ملفات — 0.02 MB
- `docs`: 15+ ملفًا
- الكتالوج: **6 مجموعات، 17 منتجًا، 6 إضافات** (كلها في `data/*.json`)

---

## 4. خريطة Routes → Pages → Data → Actions → Tests

| المسار | الصفحة | المصدر الأساسي | الإجراءات (Actions) | الحالة وقت الفحص |
|---|---|---|---|---|
| `/` | HomePage | siteData, SCENE_ASSETS, SplashIntro, SampleRotator | CTA → Store / Studio / Corporate / Contact | ✅ تعمل — H1 واحد، 0 console errors |
| `/collections/` | StorePage | `data/products.json`, `collections.json`, `addons.json` | فلترة/بحث/فرز، روابط المنتجات | ✅ تعمل |
| `/collections/:collection/:slug/` (×17) | ProductPage | product + `getProductAnglePaths` + MultiAngleCard | تبديل الزوايا، رابط الاستوديو، طلب عرض سعر | ✅ تعمل — **عيب srcset 1200w مفتوح (§7)** |
| `/studio/` | StudioPage | رفع صورة محلي، crop، معاينة، تصدير PNG 1200×1200 | توليد إثبات، فتح بريد/واتساب | ✅ تعمل — المعاينة محلية |
| `/corporate/` | CorporatePage | `data/packages.json` | حاسبة كميات، ملخص طلب عرض | ✅ تعمل |
| `/craft/` | CraftPage | محتوى الحرفة | قراءة فقط | ✅ تعمل |
| `/about/` | AboutPage | محتوى | قراءة فقط | ✅ تعمل |
| `/contact/` | ContactPage | نموذج | تجميع رسالة → بريد/واتساب (بلا خادم) | ✅ تعمل |
| `/faq/` | FaqPage | أسئلة | أكورديون | ✅ تعمل |
| `/privacy/`, `/terms/`, `/returns/` | LegalPages | مسودات معلّمة «بانتظار اعتماد المالك» | قراءة فقط | ✅ تعمل — محتوى قانوني غير معتمد |
| أي مسار آخر | NotFoundPage | — | روابط رجوع | ✅ تعمل (+ `public/404.html` مُصلح) |

**الاختبارات الموجودة:**
- `src/utils/logic.test.ts` — 12 اختبارًا (أسعار، إضافات، صيغ، نماذج).
- `src/utils/installIntegrity.test.ts` — 10 اختبارات حراسة جديدة (lockfile، single lockfile، CInpm، Node pinning، الخطوط، الأصول، 404 UTF-8).
- النتيجة: **22/22 pass، 0 fail** (`node --test` عبر `tsx`).

---

## 5. فحص تشغيل Preview قبل التعديل (Before)

- dev server: Vite على `http://127.0.0.1:3000` (أُوقف سيرفر قديم كان يحجز `lightningcss.win32-x64-msvc.node` وأُعيد تشغيله).
- ملاحظة مهمة: طبقة `SplashIntro` (`fixed #050506` لمدة 2.75 ثانية) كانت سبب اللقطات السوداء السابقة (8.5 KB). تم تجاوزها عبر `?autostart=1` عند التصوير.
- تم فتح 12 مسارًا في متصفح حقيقي: H1 واحد لكل صفحة، **0 console errors، 0 failed requests**.
- تم تأكيد تحميل صور المنتجات فعليًا (مثال: `/assets/products/crystal-block-130/a.webp` → naturalWidth 294→600).
- **قياس فعلي Viewport: 320×904 DPR 1** (أداة المتصفح المتاحة لا تدعم تغيير الأبعاد؛ سُجِّل القياس الفعلي بدقة).
- لقطات Before الحقيقية: `docs/evidence/baseline/*-320.jpeg` (11 لقطة، 279.6 KB إجمالًا) + سجل `docs/evidence/baseline/verify-all.txt`.

### عيوب Responsive ظهرت في لقطات 320px
- قصّ في Hero الرئيسي (العنوان/الـ CTA يخرجان جزئيًا عن الإطار).
- Hotspots في مشاهد Home تخرج عن حدود الشاشة عند 320px.
- (تُعالَج في U1.)

---

## 6. فحص وثائق التصميم `public/assets/aistudio/` (00–14) والتعارضات

- الوثائق 00–14 هي **مراجع تصميم/تاريخية** (بعضها يصف بنية HTML/CSS/Vanilla ثابتة من `D:\kacrystal`).
- القرار (ADR مختصر): **البنية الرسمية هي React 19 + TypeScript + Vite + Three.js الموجودة على `main`**. لا يُعاد بناء تطبيق موازٍ. تُنقل الأفكار والمواصفات فقط.
- `01_BRAND_SYSTEM` هو المرجع الملزم للهوية:
  - Obsidian: `#050506`, `#0B0B0D`, `#111114`
  - Champagne gold: `#C8A96A`, `#F1DCA8`, `#8A6A2F`
  - Crystal silver: `#E8EDF2` — Ivory: `#F7F2E8`
  - خطوط: Cormorant / Inter للإنجليزية، Amiri / Tajawal للعربية — بلا نيون، بلا تقييمات/أسعار/عملاء مختلقين.
- ملفات `*.json` داخل `aistudio` (products/collections/packages/site) هي نسخ أصلية قديمة؛ المصدر التشغيلي هو `data/*.json`.

---

## 7. العيوب المكتشفة (سجل مفتوح — تُعالج في الوحدات التالية)

| # | العيب | الدليل | الخطورة | الوحدة المستهدفة |
|---|---|---|---|---|
| D1 | `getProductAnglePaths` يعلن نسخ `-1200.webp` لـ 6 منتجات (PRIORITY_A_SLUGS) **ولا وجود لأي `*-1200.webp`** | `src/data/siteData.ts:151-158` + `Get-ChildItem public/assets/products -Filter *-1200.webp` = 0 | عالية (srcset مكسور + `og:image` مفقود) | ✅ U1: أُفرغت `PRIORITY_A_SLUGS` + اختبار حراسة (إنتاج masters حقيقية = U2) |
| D2 | مشاهد `public/assets/scenes/*.png` بحجم 29.65 MB (1.6–3.2 MB لكل ملف) | §3 | عالية (LCP/perf) | ✅ U1: `tools/build-scenes.mjs` → 12 WebP = 1471.7 KB (−95%) + `--check` في CI |
| D3 | حزمة `crystalScene-*.js` = 833.80 kB minified / 249.93 kB gzip + تحذير Vite >500 kB | `verify-all.txt` | متوسطة | U1: lazy-only (غير محمّلة أوليًا)، canvas يعمل؛ OPEN مقبول |
| D4 | قصّ Hero وHotspots خارج الشاشة عند 320px | لقطات `*-320.jpeg` | متوسطة | ✅ U1: السبب `.btn` غير مُدرَج في `@layer` دفع زر القائمة لـ`left:-45`؛ أُصلح + 100/100 فحص استجابة |
| D5 | `public/404.html` كان نصه العربي `????` | كان في main قبل الإصلاح | متوسطة | ✅ أُصلح في U0 |
| D6 | 14 خطًا في `index.css` بلا ملفات woff2 | Vite font warnings | متوسطة | ✅ أُصلح في U0 |
| D7 | `public/assets/{brand,scenes,textures}` مفقودة | build/browser 404 | عالية | ✅ أُصلح في U0 |
| D8 | `bun.lock` غير قابل للتثبيت frozen + لا lockfile لـ npm + CI يفشل | run 49614843457 | حاجزة | ✅ أُصلح في U0 |
| D9 | `docs/QA_REPORT.md` ادّعى PASS بلا تنفيذ فعلي | مراجعة الملف | توثيقية | ✅ صُحِّح في U0 |
| D10 | `public/assets/products/*` أبعادها 600×600 فقط (لا نسخ master) | فحص الصور | منخفضة | U2 (bake masters أو إزالة الادعاء) |

---

## 8. القرارات المتخذة في U0

1. **مدير الحزم:** npm فقط (workflow كان يستخدم `npm ci` أصلًا). أُزيل `bun.lock` بعد أرشفته، ووُلِّد `package-lock.json` من السجل الرسمي (71 حزمة، 0 ثغرات).
2. **Node:** `.nvmrc` = `22`، `engines.node: ">=22.0.0 <23.0.0"`، CI `node-version-file: '.nvmrc'`. (محليًا Node v24.21.0 يظهر تحذير `EBADENGINE` غير ضار؛ CI يعمل على 22.)
3. **الخطوط:** استضافة ذاتية عبر `tools/fetch-fonts.mjs` (يدعم `--check`) بدل CDN وقت التشغيل.
4. **الأصول المفقودة:** `tools/link-assets.mjs` (يدعم `--check`) ينسخ 20 أصلًا من `aistudio` إلى المسارات العامة (copy لا move — الأصل محفوظ؛ Git يدمج المتماثل تلقائيًا).
5. **الحراسة:** `src/utils/installIntegrity.test.ts` يمنع تكرار فشل lockfile/CI.
6. **الـ workflow:** `npm ci` → فحص الخطوط → فحص الأصول → `build-catalog` → `npm run verify` (typecheck + tests + build) مع `GITHUB_PAGES=true` → رفع artifact → نشر Pages.

---

## 9. أوامر التحقق الفعلية (بعد الإصلاح)

```
$ npm ci                                               # exit 0 (71 حزمة)
$ npm run verify:all                                   # exit 0
  ├─ fonts:check      → 14/14 woff2 ✓
  ├─ assets:check     → 20/20 أصلًا ✓
  ├─ catalog          → 6 collections / 17 products / 6 addons + sitemap.xml
  ├─ typecheck (tsc)  → 0 errors
  ├─ test             → 22 pass / 0 fail
  └─ build (vite)     → ✓ built in 1.37s
```

**مخرجات البناء (dist):**
- `index-*.js` 285.34 kB (gzip 86.47 kB)
- `crystalScene-*.js` 833.80 kB (gzip 249.93 kB) ← D3
- `index-*.css` 71.87 kB (gzip 12.26 kB)
- باقي الصفحات lazy chunks (0.7–7.8 kB gzip)

السجل الكامل: `docs/evidence/baseline/verify-all.txt`.

---

## 10. إغلاق U0 على GitHub (مُتحقَّق)

- **Commit:** `056e67f33aa3d0ac3aba9069de4359ca7eacfce2` — `chore(u0): repair CI npm install, pin Node 22, self-host fonts/assets, add baseline evidence`.
- **Push:** `88899b6..056e67f  main -> main` ثم `git fetch origin` أكّد `local main == origin/main`.
- **CI run:** [49930507450](https://github.com/daynightae-cmyk/KA-CRYSTAL/actions/runs/49930507450) — `build` ✅ و`deploy` ✅.
  - المحاولة الأولى فشلت عند خطوة `Configure Pages` (`Not Found` — GitHub Pages لم يكن مُفعَّلًا في المستودع أصلًا)، بينما نجحت كل خطوات البناء (npm ci / fonts / assets / catalog / verify).
  - أُفعِل GitHub Pages عبر API بنمط `build_type=workflow` (المستودع عام والحساب Admin)، ثم أُعيد تشغيل الـ run المكسور بنجاح.
- **الموقع المنشور:** `https://daynightae-cmyk.github.io/KA-CRYSTAL/` → HTTP 200، و`<title>` المرفوع مطابق للمصدر بترميز UTF-8 سليم.
- **قبول U0:** lockfile موحّد ✅، CI build + deploy ناجحان ✅، local/CI commands متطابقة ✅، `origin/main` SHA مُتحقَّق ✅.
