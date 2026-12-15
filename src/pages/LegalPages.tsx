import React from 'react';
import { AppLink } from '../components/AppRouterContext';
import { usePageMeta } from '../seo/usePageMeta';

interface LegalSection {
  heading: string;
  paragraphs: string[];
}

interface LegalDocumentProps {
  pageId: 'privacy' | 'terms' | 'returns';
  eyebrow: string;
  title: string;
  subtitle: string;
  path: string;
  metaTitle: string;
  metaDescription: string;
  sections: LegalSection[];
}

const LegalDocumentLayout: React.FC<LegalDocumentProps> = ({
  pageId,
  eyebrow,
  title,
  subtitle,
  path,
  metaTitle,
  metaDescription,
  sections,
}) => {
  usePageMeta({
    title: metaTitle,
    description: metaDescription,
    path,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: 'https://kacrystal.com/' },
        { '@type': 'ListItem', position: 2, name: title, item: `https://kacrystal.com${path}` },
      ],
    },
  });

  return (
    <div data-page={pageId} className="pt-28 pb-24">
      <div className="ka-container max-w-4xl space-y-10">
        {/* Header & Draft Approval Notice */}
        <header className="space-y-4 border-b border-[rgba(200,169,106,0.2)] pb-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="eyebrow">{eyebrow}</span>
            <span className="font-en-label text-[11px] tracking-[0.16em] text-[#F1DCA8] border border-[rgba(200,169,106,0.35)] bg-[#111114] px-3 py-1 rounded-[2px]">
              PENDING APPROVAL · مسودة
            </span>
          </div>
          <h1
            className="font-ar-display text-[#F7F2E8] leading-[1.2] m-0"
            style={{ fontSize: 'clamp(32px, 4vw, 54px)' }}
          >
            {title}
          </h1>
          <p className="text-base text-[#E8EDF2]/80 m-0">{subtitle}</p>
          <div
            role="note"
            className="border border-[rgba(200,169,106,0.28)] bg-[#0b0b0d] px-4 py-3 rounded-[2px] text-sm text-[#F1DCA8]"
          >
            نسخة مسودة — تخضع لاعتماد المالك.
          </div>
        </header>

        {/* Policy Clauses */}
        <div className="space-y-8">
          {sections.map((section, idx) => (
            <section
              key={section.heading}
              className="panel panel--solid space-y-3"
              aria-labelledby={`${pageId}-sec-${idx}`}
            >
              <h2
                id={`${pageId}-sec-${idx}`}
                className="font-ar-display text-2xl text-[#F7F2E8] m-0 flex items-baseline gap-3"
              >
                <span className="font-en-label text-xs text-[#C8A96A]">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span>{section.heading}</span>
              </h2>
              <div className="space-y-2.5 text-sm md:text-base text-[#E8EDF2]/85 leading-relaxed">
                {section.paragraphs.map((p) => (
                  <p key={p} className="m-0">
                    {p}
                  </p>
                ))}
              </div>
            </section>
          ))}
        </div>

        {/* Footer cross-links */}
        <nav
          aria-label="صفحات السياسات والمعلومات"
          className="pt-6 border-t border-[rgba(200,169,106,0.16)] flex flex-wrap items-center justify-between gap-4"
        >
          <div className="flex flex-wrap gap-2">
            <AppLink to="/privacy/" className="chip">
              الخصوصية
            </AppLink>
            <AppLink to="/terms/" className="chip">
              الشروط والأحكام
            </AppLink>
            <AppLink to="/returns/" className="chip">
              الاسترجاع والتعديل
            </AppLink>
            <AppLink to="/faq/" className="chip">
              الأسئلة الشائعة
            </AppLink>
          </div>
          <AppLink to="/contact/" className="btn btn--ghost btn--sm">
            تواصل مع الدار
          </AppLink>
        </nav>
      </div>
    </div>
  );
};

export const PrivacyPage: React.FC = () => (
  <LegalDocumentLayout
    pageId="privacy"
    eyebrow="PRIVACY POLICY"
    title="سياسة الخصوصية وحماية الصور"
    subtitle="خصوصية صوركم الشخصية والتفاصيل المرسلة لدار KA CRYSTAL."
    path="/privacy/"
    metaTitle="سياسة الخصوصية — KA CRYSTAL"
    metaDescription="سياسة الخصوصية وحماية الصور العائلية في استوديو KA CRYSTAL — الصور تُعالج محليًا على جهازك ولا تُنشر دون موافقة مكتوبة."
    sections={[
      {
        heading: 'معالجة الصور في الاستوديو محليًا',
        paragraphs: [
          'عند رفع صورتك في استوديو التخصيص المباشر، تتم جميع عمليات التحويل، وتعديل السطوع والتباين، ومعاينة النقاط ثلاثية الأبعاد محليًا داخل متصفحك على جهازك فقط.',
          'لا يتم رفع صورتك تلقائيًا إلى أي خادم خارجي أثناء المعاينة، وتغادر جهازك فقط عندما تختار إرسالها طوعًا مع طلبك عبر البريد الإلكتروني.',
        ],
      },
      {
        heading: 'بيانات التواصل وطلبات الشركات',
        paragraphs: [
          'البيانات التي تدخلها في نماذج التواصل أو طلبات الشركات (الاسم، البريد الإلكتروني، الجوال الاختياري، وتفاصيل المناسبة) تُستخدم حصرًا للرد على استفسارك وتنسيق اعتماد المعاينة الرقمية.',
          'لا نشارك بياناتك أو صورك مع أي طرف ثالث لأغراض تسويقية أو إعلانية.',
        ],
      },
      {
        heading: 'عدم استخدام الصور في العرض العام',
        paragraphs: [
          'نلتزم بعدم عرض أي صورة عائلية أو تصميم خاص على الموقع أو في قنوات التواصل إلا بعد الحصول على موافقة صريحة ومكتوبة من العميل.',
        ],
      },
    ]}
  />
);

export const TermsPage: React.FC = () => (
  <LegalDocumentLayout
    pageId="terms"
    eyebrow="TERMS OF SERVICE"
    title="الشروط والأحكام"
    subtitle="الإطار المنظم للمعاينة، التسعير الإرشادي، والاعتماد قبل النقش."
    path="/terms/"
    metaTitle="الشروط والأحكام — KA CRYSTAL"
    metaDescription="الشروط والأحكام لطلبات النقش الشخصي والشركات في KA CRYSTAL: الأسعار الإرشادية، ضريبة القيمة المضافة، واعتماد المعاينة قبل التنفيذ."
    sections={[
      {
        heading: 'الأسعار الإرشادية واعتماد الطلب',
        paragraphs: [
          'جميع الأسعار الظاهرة في الموقع إرشادية بالدرهم الإماراتي (د.إ) ولا تشمل ضريبة القيمة المضافة بنسبة 5% ما لم يُذكر خلاف ذلك عند اعتماد الطلب.',
          'المقاسات المذكورة لكل قطعة مقاسات مرجعية تقريبية ضمن تفاوت ±2 مم.',
        ],
      },
      {
        heading: 'قاعدة الاعتماد قبل النقش',
        paragraphs: [
          'لا يبدأ النقش بالليزر على أي قطعة إلا بعد مراجعة المعاينة الرقمية واعتمادها بشكل واضح مع فريق KA CRYSTAL.',
          'الطلبات تُجهّز عبر التواصل المباشر لتأكيد الصورة، والمقاس، والإضافات الاختيارية، وتفاصيل التسليم.',
        ],
      },
      {
        heading: 'الملكية الفكرية وحقوق الصور',
        paragraphs: [
          'تؤكد عند إرسال أي صورة أو شعار مؤسسي امتلاكك الحق القانوني في استخدامه وتخصيصه للنقش داخل الكريستال.',
        ],
      },
    ]}
  />
);

export const ReturnsPage: React.FC = () => (
  <LegalDocumentLayout
    pageId="returns"
    eyebrow="MODIFICATION & RETURNS"
    title="سياسة التعديل والاسترجاع"
    subtitle="القطع المخصصة بالصورة والاسم ومراجعة العيوب التصنيعية."
    path="/returns/"
    metaTitle="سياسة التعديل والاسترجاع — KA CRYSTAL"
    metaDescription="توضيح آلية تعديل الصورة قبل الاعتماد ومعالجة القطع المخصصة بالليزر لدى KA CRYSTAL."
    sections={[
      {
        heading: 'التعديل قبل اعتماد المعاينة',
        paragraphs: [
          'يمكنك تغيير الصورة أو النص الإضافي أو تعديل الشكل قبل إعطاء الموافقة النهائية على المعاينة الرقمية.',
        ],
      },
      {
        heading: 'طبيعة القطع المخصصة',
        paragraphs: [
          'نظرًا لأن كل قطعة تُنقش بالليزر ثلاثي الأبعاد داخل الكريستال خصيصًا بصورتك المعتمدة، لا يمكن إعادة القطعة أو استبدالها بعد اعتماد المعاينة والبدء بالتنفيذ ما لم يكن هناك خلل فني أو تلف أثناء التسليم.',
        ],
      },
      {
        heading: 'الإبلاغ عن أي خلل عند الاستلام',
        paragraphs: [
          'تخضع كل قطعة لفحص الوجوه والحواف والقاعدة والتغليف قبل التسليم. في حال وصول القطعة متضررة أو غير مطابقة للمعاينة المعتمدة، تواصل معنا فور الاستلام عبر البريد admin@kacrystal.com للمراجعة والاستبدال وفق التقييم الفني.',
        ],
      },
    ]}
  />
);
