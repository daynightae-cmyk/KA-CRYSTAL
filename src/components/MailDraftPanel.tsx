import React, { useEffect, useRef, useState } from 'react';
import { CopyIcon, DownloadIcon, MailIcon } from './Icons';
import { downloadTextFile } from '../utils/browserExport';

interface MailDraftPanelProps {
  /** Encoded mailto: link with subject + body. */
  href: string;
  /** Plain-text body used for copy, preview and download. */
  bodyText: string;
  /** Suggested file name for the exported .txt summary. */
  downloadFileName: string;
  /** Prefix for data-testid attributes, e.g. "contact-draft". */
  testId: string;
  /** True when form fields changed after the draft was generated. */
  stale?: boolean;
  /** Optional explicit heading; defaults to the honest draft headline. */
  heading?: string;
}

/**
 * Explicit email-draft panel shared by the Contact and Corporate pages.
 *
 * There is no backend in this build: the site never claims an email was sent.
 * The panel only offers: open mail app (mailto), copy text, download summary.
 */
export const MailDraftPanel: React.FC<MailDraftPanelProps> = ({
  href,
  bodyText,
  downloadFileName,
  testId,
  stale = false,
  heading = 'جهّزنا مسودة رسالتك — ولم يُرسل شيء بعد.',
}) => {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const manualRef = useRef<HTMLTextAreaElement>(null);
  const [copyStatus, setCopyStatus] = useState<string | null>(null);
  const [copyFailed, setCopyFailed] = useState(false);
  const [downloadNote, setDownloadNote] = useState<string | null>(null);

  useEffect(() => {
    setCopyStatus(null);
    setCopyFailed(false);
    setDownloadNote(null);
    headingRef.current?.focus({ preventScroll: false });
  }, [href]);

  const handleCopy = async () => {
    if (stale) return;
    try {
      if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
        throw new Error('clipboard-unavailable');
      }
      await navigator.clipboard.writeText(bodyText);
      setCopyFailed(false);
      setCopyStatus('تم نسخ نص المسودة — الصقه في تطبيق البريد لديك.');
    } catch {
      setCopyFailed(true);
      if (detailsRef.current) detailsRef.current.open = true;
      setCopyStatus('لم نتمكن من النسخ التلقائي — حدّد النص أدناه وانسخه يدويًا.');
      window.setTimeout(() => {
        manualRef.current?.focus();
        manualRef.current?.select();
      }, 0);
    }
  };

  const handleDownload = () => {
    if (stale) return;
    downloadTextFile(downloadFileName, bodyText);
    setDownloadNote(`تم تجهيز ملف الملخص (${downloadFileName}) للتنزيل. لم يُرسل أي بريد.`);
  };

  return (
    <section
      data-testid={`${testId}-panel`}
      aria-label="مسودة البريد"
      className="border border-[rgba(200,169,106,0.35)] bg-[#050506] rounded-[2px] overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="h-[2px] w-full"
        style={{
          background:
            'linear-gradient(90deg, rgba(200,169,106,0) 0%, #C8A96A 35%, #F1DCA8 50%, #C8A96A 65%, rgba(200,169,106,0) 100%)',
        }}
      />
      <div className="p-4 sm:p-5 space-y-3">
        <h3
          ref={headingRef}
          tabIndex={-1}
          data-testid={`${testId}-heading`}
          className="text-sm sm:text-base text-[#F1DCA8] font-medium m-0 outline-none focus-visible:underline"
        >
          {heading}
        </h3>
        <p className="text-xs text-[#E8EDF2]/70 m-0 leading-relaxed">
          لا يوجد إرسال مباشر من الموقع — راجع المسودة ثم أكمل الإرسال من تطبيق البريد لديك.
          البريد المستلم:{' '}
          <span className="font-en-label text-[#F7F2E8]">admin@kacrystal.com</span>
        </p>

        {stale && (
          <p
            role="status"
            data-testid={`${testId}-stale`}
            className="text-xs text-[#F1DCA8] bg-[#3b2c0e]/35 border border-[rgba(200,169,106,0.35)] px-3 py-2 rounded-[2px] m-0"
          >
            تغيّرت الحقول بعد تجهيز المسودة — اضغط «إعادة تجهيز المسودة» لتحديث النص قبل الإرسال.
          </p>
        )}

        <div className="flex flex-wrap gap-2.5">
          <a
            href={stale ? undefined : href}
            data-testid={`${testId}-open`}
            aria-disabled={stale}
            tabIndex={stale ? -1 : undefined}
            onClick={(e) => {
              if (stale) e.preventDefault();
            }}
            className={`btn btn--primary btn--sm ${stale ? 'opacity-40 pointer-events-none' : ''}`}
          >
            <MailIcon className="w-4 h-4" />
            <span>فتح البريد</span>
          </a>
          <button
            type="button"
            onClick={handleCopy}
            disabled={stale}
            data-testid={`${testId}-copy`}
            className="btn btn--ghost btn--sm"
          >
            <CopyIcon className="w-3.5 h-3.5" />
            <span>نسخ النص</span>
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={stale}
            data-testid={`${testId}-download`}
            className="btn btn--ghost btn--sm"
          >
            <DownloadIcon className="w-3.5 h-3.5" />
            <span>تنزيل الملخص (.txt)</span>
          </button>
        </div>

        {copyStatus && (
          <p
            role={copyFailed ? 'alert' : 'status'}
            data-testid={`${testId}-copy-note`}
            className="text-xs text-[#C8A96A] m-0"
          >
            {copyStatus}
          </p>
        )}
        {downloadNote && (
          <p
            role="status"
            data-testid={`${testId}-download-note`}
            className="text-xs text-[#C8A96A] m-0"
          >
            {downloadNote}
          </p>
        )}

        <details
          ref={detailsRef}
          className="ka-disclosure"
          data-testid={`${testId}-preview`}
        >
          <summary>معاينة نص المسودة</summary>
          <textarea
            ref={manualRef}
            readOnly
            rows={8}
            value={bodyText}
            onFocus={(e) => e.currentTarget.select()}
            aria-label="نص المسودة"
            data-testid={`${testId}-body`}
            dir="rtl"
            className="mt-3 w-full bg-[#111114] text-[#E8EDF2] text-xs leading-relaxed border border-[rgba(200,169,106,0.22)] rounded-[2px] px-3 py-2.5 font-body"
          />
        </details>
      </div>
    </section>
  );
};
