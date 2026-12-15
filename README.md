# KA CRYSTAL — ذكرياتٌ محفورةٌ في الضوء

دار هدايا فاخرة في دولة الإمارات العربية المتحدة متخصصة في نقش الصور ثلاثية الأبعاد بالليزر داخل الكريستال البصري الكامل (`Kacrystal.com`).

> **تنويه الملكية:** الأسعار المنشورة في الكتالوج إرشادية (`indicative-pricing`) وتُعتمد عند الطلب. صفحات الخصوصية والشروط والاستبدال نُشرت كمسودات أولية تخضع لاعتماد المالك قبل النشر الرسمي.

---

## البنية المعمارية للمشروع

```
├── data/                   ← مصدر الحقيقة الوحيد للأسعار والباقات والأوصاف
│   ├── site.json
│   ├── collections.json
│   ├── products.json
│   ├── addons.json
│   └── packages.json
├── public/
│   ├── assets/
│   │   ├── scenes/         ← مشاهد الغلاف والحرفة والاستوديو
│   │   ├── textures/       ← خامات التدرّج البصري
│   │   ├── brand/          ← الشعار وصورة المشاركة OG
│   │   └── products/       ← 76+ صورة WebP مُولّدة من النماذج الهندسية
│   ├── fonts/              ← خطوط Amiri و Tajawal و Inter و Cormorant مستضافة محليًا (woff2)
│   ├── robots.txt
│   ├── sitemap.xml
│   ├── .nojekyll
│   └── 404.html            ← إعادة توجيه المسارات على GitHub Pages
├── src/
│   ├── components/         ← الغلاف، الخطوط الأيقونية، عارض الزوايا، عارض 3D
│   ├── pages/              ← 12 مسارًا محمّلة بكسل (Code-split routes)
│   ├── seo/                ← وسم الميتا التلقائي + JSON-LD Schema.org
│   ├── three/              ← نماذج التوريد T3D-01..T3D-10 ومحرّك الإضاءة 3200K
│   └── utils/              ← المنطق الصرف والاختبارات (node:test)
├── tools/build-catalog.mjs ← مدقّق الكتالوج ومولّد sitemap.xml
└── docs/                   ← تقارير الفحص والمرجع الهندسي
```

## أوامر التشغيل والتحقق

```bash
npm install         # تثبيت الاعتماديات بدون تعارضات (package-lock.json)
npm run dev         # خادم التطوير المحلي على المنفذ 3000
npm run typecheck   # فحص TypeScript (tsc --noEmit)
npm run test        # اختبارات المنطق والبيانات (node:test)
npm run build       # بناء النسخة الإنتاجية داخل dist/
npm run verify      # تشغيل typecheck + test + build معًا
node tools/build-catalog.mjs  # التحقق من الكتالوج وتوليد sitemap.xml
```

## تحديث الأسعار أو الباقات

جميع الأسعار موجودة حصرًا داخل مجلد `data/` — لا توجد أسعار مكتوبة داخل مكونات React:
- أسعار القطع: `data/products.json`
- سعر البداية لكل مجموعة: `data/collections.json`
- الإضافات وسلّم النسخ المتطابقة: `data/addons.json`
- باقات الشركات وأشكال عروض الأسعار: `data/packages.json`

بعد أي تعديل في الأسعار، شغّل:
```bash
node tools/build-catalog.mjs
npm run verify
```

## النشر على GitHub Pages أو نطاق مخصص

- للنشر تحت المسار الفرعي `/kacrystal/` على GitHub Pages:
  ```bash
  GITHUB_PAGES=true npm run build
  ```
- يشتغل ملف `.github/workflows/deploy.yml` تلقائيًا عند الدفع إلى `main`.
- عند ربط النطاق المخصص (`kacrystal.com`) لاحقًا عبر إعدادات GitHub Pages، أضف ملف `public/CNAME` يحتوي على `kacrystal.com` وأزل `GITHUB_PAGES=true`.

## إحصاءات التحقق

- راجع التقرير الكامل في [docs/QA_REPORT.md](docs/QA_REPORT.md).
- المدير الشريك: **Ahmed Al Hamidi** · البريد الرسمي: `admin@kacrystal.com`

---

## English Overview

Static Arabic-first RTL luxury catalog & client-side 2D/3D studio configurator for **KA CRYSTAL** (UAE). All image processing runs strictly inside the user browser with zero telemetry, zero external runtime font dependencies, and honest inquiry flows via `mailto:`.
