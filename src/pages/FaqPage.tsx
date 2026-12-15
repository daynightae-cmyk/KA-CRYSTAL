import React, { useState } from 'react';
import { ChevronDownIcon } from '../components/Icons';
import { ADDONS_META, SITE_INFO } from '../data/siteData';
import { AppLink } from '../components/AppRouterContext';
import { usePageMeta } from '../seo/usePageMeta';

interface FaqItem {
  id: string;
  q: string;
  a: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'subsurface',
    q: 'كيف يتم النقش داخل الكريستال دون لمس السطح؟',
    a: 'تُحوَّل صورتك إلى خريطة نقاط ثلاثية الأبعاد، ثم يُركَّز شعاع الليزر على أعماق محددة داخل كتلة الكريستال البصري فيكوّن نقاطًا دقيقة تبقى محمية داخل الزجاج دون طباعة أو ملصق سطحي.',
  },
  {
    id: 'approval',
    q: 'هل يُنفَّذ النقش قبل موافقتي على الشكل النهائي؟',
    a: 'لا — لا يبدأ أي نقش قبل اعتمادك الواضح للمعاينة الرقمية للصورة والزوايا والنص.',
  },
  {
    id: 'photo-privacy',
    q: 'أين تذهب صورتي عند تجربتها في استوديو التخصيص؟',
    a: 'تبقى صورتك داخل متصفحك على جهازك فقط. المعالجة بالرمادي، وضبط العمق والسطوع، والمعاينة ثلاثية الأبعاد تتم كلها محليًا، ولا تُرسَل الصورة إلا إذا اخترت إرفاقها يدويًا مع طلبك عبر البريد الإلكتروني.',
  },
  {
    id: 'photo-quality',
    q: 'ما نوع الصور الأفضل للنقش ثلاثي الأبعاد؟',
    a: 'الصور الواضحة ذات الإضاءة المتوازنة والتباين الجيد للوجوه تعطي أفضل عمق وتفصيل. يدعم الاستوديو صور JPG و PNG و WebP، مع إمكانية تكبير الصورة وتحريك موضعها قبل الاعتماد.',
  },
  {
    id: 'pricing-vat',
    q: 'هل الأسعار المعروضة في المتجر نهائية وشاملة الضريبة؟',
    a: `الأسعار المعروضة إرشادية بالدرهم الإماراتي (${SITE_INFO.brand.vat_note_ar})، وتُؤكَّد نهائيًا عند اعتماد التصميم والإضافات المختارة.`,
  },
  {
    id: 'addons',
    q: 'ما الإضافات الاختيارية المتوفرة عند الطلب؟',
    a: `تتوفر إضافات مثل كتابة اسم أو تاريخ أو عبارة قصيرة، وتحسين الصور القديمة أو منخفضة الدقة، وقاعدة LED الدوّارة للمكعبات، وتغليف الهدايا الفاخر. (${ADDONS_META.note})`,
  },
  {
    id: 'duplicates',
    q: 'هل تتوفر مزايا عند طلب نسخ مكررة من التصميم نفسه؟',
    a: 'نعم، في قسم الإضافات بالمتجر يظهر سلّم النسخ المكررة من التصميم ذاته (2–4 نسخ، 5–10 نسخ، 11–24 نسخة، و25+ نسخة) وتُؤكَّد التفاصيل عند اعتماد الطلب.',
  },
  {
    id: 'led-lighting',
    q: 'ما الفرق بين القطع الكلاسيكية والمضيئة LED؟',
    a: 'القطع الكلاسيكية تأتي من الكريستال البصري المصقول دون إضاءة مدمجة (مع إمكانية إضافة قاعدة في بعض المقاسات)، بينما تأتي المجموعة المضيئة LED بقاعدة إضاءة تبرز العمق ثلاثي الأبعاد من الأسفل.',
  },
  {
    id: 'corporate',
    q: 'هل يمكن تجهيز هدايا وجوائز للشركات بكميات أكبر؟',
    a: 'نعم، تتوفر صفحة مخصصة للشركات تشمل باقات إرشادية وحاسبة تقديرية للكميات من 25 قطعة فأكثر، مع إمكانية إضافة هوية الشركة والترتيب عبر البريد المباشر.',
  },
  {
    id: 'delivery',
    q: 'كيف يتم تحديد موعد التسليم وتكلفة الشحن؟',
    a: 'يتأكد موعد التجهيز والتسليم وتفاصيل الشحن مباشرة مع فريق KA CRYSTAL بعد مراجعة القطعة المعتمدة وقبل بدء التنفيذ.',
  },
];

export const FaqPage: React.FC = () => {
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0].id);

  usePageMeta({
    title: 'الأسئلة الشائعة — KA CRYSTAL',
    description:
      'إجابات واضحة حول النقش ثلاثي الأبعاد داخل الكريستال البصري، خصوصية الصور، الاعتماد قبل التنفيذ، والأسعار الإرشادية.',
    path: '/faq/',
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: 'https://kacrystal.com/' },
          { '@type': 'ListItem', position: 2, name: 'الأسئلة الشائعة', item: 'https://kacrystal.com/faq/' },
        ],
      },
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: FAQ_ITEMS.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.a,
          },
        })),
      },
    ],
  });

  const toggle = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <div data-page="faq" className="pt-28 pb-24">
      <div className="ka-container max-w-4xl space-y-10">
        <header className="space-y-4 border-b border-[rgba(200,169,106,0.2)] pb-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="eyebrow">FREQUENTLY ASKED QUESTIONS</span>
            <span className="font-en-label text-[11px] tracking-[0.16em] text-[#F1DCA8] border border-[rgba(200,169,106,0.35)] bg-[#111114] px-3 py-1 rounded-[2px]">
              PENDING APPROVAL · مسودة
            </span>
          </div>
          <h1
            className="font-ar-display text-[#F7F2E8] leading-[1.2] m-0"
            style={{ fontSize: 'clamp(32px, 4.2vw, 56px)' }}
          >
            الأسئلة الشائعة
          </h1>
          <p className="text-base text-[#E8EDF2]/80 m-0">
            كل ما تحتاج معرفته عن الحرفة، الخصوصية، والاعتماد قبل النقش.
          </p>
          <div
            role="note"
            className="border border-[rgba(200,169,106,0.28)] bg-[#0b0b0d] px-4 py-3 rounded-[2px] text-sm text-[#F1DCA8]"
          >
            نسخة مسودة — تخضع لاعتماد المالك.
          </div>
        </header>

        <div className="divide-y divide-[rgba(200,169,106,0.18)] border-y border-[rgba(200,169,106,0.18)]">
          {FAQ_ITEMS.map((item, idx) => {
            const expanded = openId === item.id;
            const panelId = `faq-panel-${item.id}`;
            const btnId = `faq-btn-${item.id}`;
            return (
              <div key={item.id} className="py-1">
                <h2 className="m-0">
                  <button
                    id={btnId}
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={panelId}
                    onClick={() => toggle(item.id)}
                    className="w-full py-5 px-2 flex items-center justify-between gap-4 text-right text-[#F7F2E8] hover:text-[#F1DCA8] transition-colors cursor-pointer bg-transparent border-0"
                  >
                    <span className="flex items-baseline gap-3 text-base md:text-lg font-medium">
                      <span className="font-en-label text-xs text-[#C8A96A]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span>{item.q}</span>
                    </span>
                    <ChevronDownIcon
                      className={`w-5 h-5 shrink-0 text-[#C8A96A] transition-transform duration-300 ${
                        expanded ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                </h2>
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={btnId}
                  hidden={!expanded}
                  className="px-2 pb-5 pr-8 text-sm md:text-base text-[#E8EDF2]/85 leading-relaxed"
                >
                  <p className="m-0">{item.a}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="panel flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-ar-display text-2xl text-[#F7F2E8] m-0">لديك سؤال آخر؟</h2>
            <p className="text-sm text-[#E8EDF2]/75 m-0">نقرأ كل رسالة ونرد مباشرة عبر البريد.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <AppLink to="/studio/" className="btn btn--primary btn--sm">
              افتح الاستوديو
            </AppLink>
            <AppLink to="/contact/" className="btn btn--ghost btn--sm">
              تواصل معنا
            </AppLink>
          </div>
        </div>
      </div>
    </div>
  );
};
