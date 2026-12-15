import React, { useState } from 'react';
import { CopyIcon, MailIcon } from '../components/Icons';
import { PACKAGES, PRODUCTS } from '../data/siteData';
import { ValidationErrors, buildGeneralMailto, validateLeadForm } from '../utils/logic';
import { usePageMeta } from '../seo/usePageMeta';

export const ContactPage: React.FC = () => {
  usePageMeta({
    title: 'تواصل معنا — حوار مباشر | KA CRYSTAL',
    description:
      'تواصل مباشرة مع فريق KA CRYSTAL عبر البريد الإلكتروني admin@kacrystal.com أو جهّز مسودة رسالتك فورًا.',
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
  const [mailtoHref, setMailtoHref] = useState<string | null>(null);
  const [plainDraft, setPlainDraft] = useState<string>('');
  const [copyStatus, setCopyStatus] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCopyStatus(null);
    const errs = validateLeadForm({
      name,
      email,
      phone,
      occasion,
      product,
      message,
    });
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const href = buildGeneralMailto({ name, email, phone, occasion, product, message });
    const summaryText = [
      `الاسم: ${name.trim()}`,
      `البريد: ${email.trim()}`,
      `الجوال: ${phone.trim() || '—'}`,
      `المناسبة: ${occasion || '—'}`,
      `القطعة: ${product || '—'}`,
      `الرسالة:\n${message.trim().slice(0, 1200)}`,
    ].join('\n');

    setMailtoHref(href);
    setPlainDraft(summaryText);
    window.location.href = href;
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(plainDraft);
      setCopyStatus('تم النسخ.');
    } catch {
      setCopyStatus('لم نتمكن من النسخ — حدّد النص يدويًا.');
    }
  };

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
              اكتب لنا التفاصيل — نقرأ كل رسالة.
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

          <p className="text-xs text-[#E8EDF2]/60 leading-relaxed m-0">
            نستخدم بياناتك للرد على رسالتك فقط. لا نشاركها مع أي طرف.
          </p>
        </div>

        {/* Right: Validated Lead Form (builds real mailto draft) */}
        <div className="lg:col-span-7">
          <form onSubmit={handleSubmit} noValidate className="panel space-y-5">
            <h2 className="font-ar-display text-2xl text-[#F7F2E8] m-0">أرسل رسالة</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="c-name" className="block text-xs text-[#E8EDF2]/80 mb-1">
                  الاسم *
                </label>
                <input
                  id="c-name"
                  type="text"
                  required
                  value={name}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? 'c-name-err' : undefined}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-[#111114] text-[#F7F2E8] text-sm border border-[rgba(200,169,106,0.22)] rounded-[2px] px-3 py-2.5"
                />
                {errors.name && (
                  <p id="c-name-err" className="text-xs text-[#f2a8b1] mt-1 mb-0">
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
                  type="email"
                  required
                  value={email}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'c-email-err' : undefined}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#111114] text-[#F7F2E8] text-sm border border-[rgba(200,169,106,0.22)] rounded-[2px] px-3 py-2.5"
                />
                {errors.email && (
                  <p id="c-email-err" className="text-xs text-[#f2a8b1] mt-1 mb-0">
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
                  type="tel"
                  value={phone}
                  aria-invalid={Boolean(errors.phone)}
                  aria-describedby={errors.phone ? 'c-phone-err' : undefined}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-[#111114] text-[#F7F2E8] text-sm border border-[rgba(200,169,106,0.22)] rounded-[2px] px-3 py-2.5"
                />
                {errors.phone && (
                  <p id="c-phone-err" className="text-xs text-[#f2a8b1] mt-1 mb-0">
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
                  value={occasion}
                  onChange={(e) => setOccasion(e.target.value)}
                  className="w-full bg-[#111114] text-[#F7F2E8] text-xs border border-[rgba(200,169,106,0.22)] rounded-[2px] px-3 py-2.5"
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
                  value={product}
                  onChange={(e) => setProduct(e.target.value)}
                  className="w-full bg-[#111114] text-[#F7F2E8] text-xs border border-[rgba(200,169,106,0.22)] rounded-[2px] px-3 py-2.5"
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
                <span className="num-tabular text-[#E8EDF2]/65">{message.length}/1200</span>
              </div>
              <textarea
                id="c-msg"
                rows={4}
                required
                maxLength={1200}
                value={message}
                aria-invalid={Boolean(errors.message)}
                aria-describedby={errors.message ? 'c-msg-err' : undefined}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full bg-[#111114] text-[#F7F2E8] text-sm border border-[rgba(200,169,106,0.22)] rounded-[2px] px-3 py-2.5"
              />
              {errors.message && (
                <p id="c-msg-err" className="text-xs text-[#f2a8b1] mt-1 mb-0">
                  {errors.message}
                </p>
              )}
            </div>

            <button type="submit" className="btn btn--primary">
              <MailIcon className="w-4 h-4" />
              <span>جهّز الرسالة</span>
            </button>

            {mailtoHref && (
              <div className="border border-[rgba(200,169,106,0.3)] bg-[#050506] p-4 rounded-[2px] space-y-3">
                <p className="text-sm text-[#F1DCA8] m-0">
                  جهّزنا رسالتك — أكمل الإرسال من تطبيق البريد.
                </p>
                <div className="flex flex-wrap gap-3">
                  <a href={mailtoHref} className="btn btn--ghost btn--sm">
                    فتح البريد
                  </a>
                  <button type="button" onClick={handleCopy} className="btn btn--ghost btn--sm">
                    <CopyIcon className="w-3.5 h-3.5" />
                    <span>نسخ النص</span>
                  </button>
                </div>
                {copyStatus && <p className="text-xs text-[#C8A96A] m-0">{copyStatus}</p>}
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};
