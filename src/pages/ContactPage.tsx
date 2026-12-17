import React, { useMemo, useState } from 'react';
import { MailIcon } from '../components/Icons';
import { MailDraftPanel } from '../components/MailDraftPanel';
import { PACKAGES, PRODUCTS } from '../data/siteData';
import {
  LEAD_LIMITS,
  ValidationErrors,
  buildGeneralDraft,
  validateLeadForm,
} from '../utils/logic';
import { usePageMeta } from '../seo/usePageMeta';

interface ContactDraft {
  href: string;
  bodyText: string;
  signature: string;
}

export const ContactPage: React.FC = () => {
  usePageMeta({
    title: 'تواصل معنا — حوار مباشر | KA CRYSTAL',
    description:
      'تواصل مباشرة مع فريق KA CRYSTAL: جهّز مسودة رسالة بريد إلى admin@kacrystal.com مع تحقق واضح من الحقول وتنزيل الملخص — دون إرسال مباشر من الموقع.',
    path: '/contact/',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: 'https://kacrystal.com/' },
        { '@type': 'ListItem', position: 2, name: 'تواصل', item: 'https://kacrystal.com/contact/' },
      ],
    },
  });
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [occasion, setOccasion] = useState('');
  const [product, setProduct] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [draft, setDraft] = useState<ContactDraft | null>(null);

  const currentSignature = useMemo(
    () => JSON.stringify([name, email, phone, occasion, product, message]),
    [name, email, phone, occasion, product, message]
  );
  const draftStale = draft !== null && draft.signature !== currentSignature;

  const clearError = (key: keyof ValidationErrors) => {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateLeadForm({
      name,
      email,
      phone,
      occasion,
      product,
      message,
    });
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      setDraft(null);
      const order: Array<[keyof ValidationErrors, string]> = [
        ['name', 'c-name'],
        ['email', 'c-email'],
        ['phone', 'c-phone'],
        ['message', 'c-msg'],
      ];
      const first = order.find(([key]) => errs[key]);
      if (first) document.getElementById(first[1])?.focus();
      return;
    }

    const built = buildGeneralDraft({ name, email, phone, occasion, product, message });
    setDraft({
      href: built.href,
      bodyText: built.bodyText,
      signature: JSON.stringify([name, email, phone, occasion, product, message]),
    });
  };

  const fieldBase =
    'w-full bg-[#111114] text-[#F7F2E8] text-sm border rounded-[2px] px-3 py-2.5 min-h-[44px] transition-colors focus:border-[#C8A96A] focus:outline-none';
  const fieldClass = (hasError: boolean) =>
    `${fieldBase} ${
      hasError ? 'border-[#b4545f]' : 'border-[rgba(200,169,106,0.22)]'
    }`;

  return (
    <div data-page="contact" className="pt-28 pb-24">
      <div className="ka-container grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Left: Direct Typographic Contact */}
        <div className="lg:col-span-5 space-y-8">
          <div className="space-y-4">
            <span className="eyebrow">DIRECT CONNECTION</span>
            <h1
              className="font-ar-display text-[#F7F2E8] leading-[1.12] m-0"
              style={{ fontSize: 'clamp(36px, 4.4vw, 62px)' }}
            >
              حوار… ليس تذكرة.
            </h1>
            <p className="text-base text-[#E8EDF2]/75 m-0">
              اكتب لنا التفاصيل — نجهّز لك مسودة بريد جاهزة، وترسلها أنت من بريدك.
            </p>
          </div>

          <div className="border-y border-[rgba(200,169,106,0.2)] py-6 space-y-3">
            <span className="text-xs text-[#E8EDF2]/65 block">البريد المباشر</span>
            <a
              href="mailto:admin@kacrystal.com"
              className="font-en-label text-xl md:text-2xl text-[#F1DCA8] hover:text-[#C8A96A] underline underline-offset-8 decoration-[rgba(200,169,106,0.4)] transition-colors"
            >
              admin@kacrystal.com
            </a>
          </div>

          <ol className="list-none p-0 m-0 space-y-3 text-xs text-[#E8EDF2]/70">
            {[
              ['01', 'اكتب تفاصيلك هنا — التحقق فوري وواضح.'],
              ['02', 'نجهّز مسودة بريد كاملة قابلة للنسخ والتنزيل.'],
              ['03', 'تراجعها وترسلها من تطبيق البريد لديك. لا إرسال تلقائي.'],
            ].map(([num, text]) => (
              <li key={num} className="flex items-start gap-3">
                <span className="font-en-label text-[#C8A96A] shrink-0">{num}</span>
                <span>{text}</span>
              </li>
            ))}
          </ol>

          <p className="text-xs text-[#E8EDF2]/60 leading-relaxed m-0">
            نستخدم بياناتك للرد على رسالتك فقط. لا نشاركها مع أي طرف، ولا تُرسل إلى أي خادم —
            مسودة البريد تُبنى داخل متصفحك.
          </p>
        </div>

        {/* Right: Validated Lead Form (builds explicit email draft only) */}
        <div className="lg:col-span-7 space-y-5">
          <form
            onSubmit={handleSubmit}
            noValidate
            data-testid="contact-form"
            className="panel space-y-5"
          >
            <h2 className="font-ar-display text-2xl text-[#F7F2E8] m-0">أرسل رسالة</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="c-name" className="block text-xs text-[#E8EDF2]/80 mb-1">
                  الاسم *
                </label>
                <input
                  id="c-name"
                  data-testid="contact-name"
                  type="text"
                  required
                  autoComplete="name"
                  maxLength={LEAD_LIMITS.name}
                  value={name}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? 'c-name-err' : undefined}
                  onChange={(e) => {
                    setName(e.target.value);
                    clearError('name');
                  }}
                  className={fieldClass(Boolean(errors.name))}
                />
                {errors.name && (
                  <p id="c-name-err" role="alert" className="text-xs text-[#f2a8b1] mt-1 mb-0">
                    {errors.name}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="c-email" className="block text-xs text-[#E8EDF2]/80 mb-1">
                  البريد الإلكتروني *
                </label>
                <input
                  id="c-email"
                  data-testid="contact-email"
                  type="email"
                  required
                  autoComplete="email"
                  maxLength={LEAD_LIMITS.email}
                  dir="ltr"
                  value={email}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'c-email-err' : undefined}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearError('email');
                  }}
                  className={`${fieldClass(Boolean(errors.email))} text-left`}
                />
                {errors.email && (
                  <p id="c-email-err" role="alert" className="text-xs text-[#f2a8b1] mt-1 mb-0">
                    {errors.email}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="c-phone" className="block text-xs text-[#E8EDF2]/80 mb-1">
                  الجوال (اختياري)
                </label>
                <input
                  id="c-phone"
                  data-testid="contact-phone"
                  type="tel"
                  autoComplete="tel"
                  maxLength={LEAD_LIMITS.phone}
                  dir="ltr"
                  value={phone}
                  aria-invalid={Boolean(errors.phone)}
                  aria-describedby={errors.phone ? 'c-phone-err' : undefined}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    clearError('phone');
                  }}
                  className={`${fieldClass(Boolean(errors.phone))} text-left`}
                />
                {errors.phone && (
                  <p id="c-phone-err" role="alert" className="text-xs text-[#f2a8b1] mt-1 mb-0">
                    {errors.phone}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="c-occ" className="block text-xs text-[#E8EDF2]/80 mb-1">
                  المناسبة
                </label>
                <select
                  id="c-occ"
                  data-testid="contact-occasion"
                  value={occasion}
                  onChange={(e) => setOccasion(e.target.value)}
                  className={fieldClass(false)}
                >
                  <option value="">اختر المناسبة</option>
                  {PACKAGES.occasions.map((o) => (
                    <option key={o.id} value={o.ar}>
                      {o.ar}
                    </option>
                  ))}
                  <option value="هدية شخصية">هدية شخصية</option>
                </select>
              </div>

              <div>
                <label htmlFor="c-prod" className="block text-xs text-[#E8EDF2]/80 mb-1">
                  القطعة
                </label>
                <select
                  id="c-prod"
                  data-testid="contact-product"
                  value={product}
                  onChange={(e) => setProduct(e.target.value)}
                  className={fieldClass(false)}
                >
                  <option value="">اختر القطعة</option>
                  {PRODUCTS.map((p) => (
                    <option key={p.id} value={p.name_ar}>
                      {p.name_ar}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <label htmlFor="c-msg" className="text-[#E8EDF2]/80">
                  رسالتك *
                </label>
                <span
                  data-testid="contact-message-count"
                  className={`num-tabular ${
                    message.length >= LEAD_LIMITS.message ? 'text-[#C8A96A]' : 'text-[#E8EDF2]/65'
                  }`}
                >
                  {message.length}/{LEAD_LIMITS.message}
                </span>
              </div>
              <textarea
                id="c-msg"
                data-testid="contact-message"
                rows={4}
                required
                maxLength={LEAD_LIMITS.message}
                value={message}
                aria-invalid={Boolean(errors.message)}
                aria-describedby={errors.message ? 'c-msg-err' : undefined}
                onChange={(e) => {
                  setMessage(e.target.value);
                  clearError('message');
                }}
                className={fieldClass(Boolean(errors.message))}
              />
              {errors.message && (
                <p id="c-msg-err" role="alert" className="text-xs text-[#f2a8b1] mt-1 mb-0">
                  {errors.message}
                </p>
              )}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <button
                type="submit"
                data-testid="contact-submit"
                className="btn btn--primary"
              >
                <MailIcon className="w-4 h-4" />
                <span>{draft ? 'إعادة تجهيز المسودة' : 'جهّز الرسالة'}</span>
              </button>
              <p className="text-[11px] text-[#E8EDF2]/60 m-0">
                لا يوجد إرسال مباشر من الموقع — نجهّز مسودة بريد فقط.
              </p>
            </div>
          </form>

          {draft && (
            <MailDraftPanel
              href={draft.href}
              bodyText={draft.bodyText}
              downloadFileName="KA-CRYSTAL-inquiry.txt"
              testId="contact-draft"
              stale={draftStale}
            />
          )}
        </div>
      </div>
    </div>
  );
};
