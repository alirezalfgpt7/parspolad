import React, { useEffect, useState } from 'react';
import { Download, Eye } from 'lucide-react';
import { apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import type { License } from '../../types/index.ts';
import { CmsPageIntro } from '../../components/common/CmsPageIntro.tsx';
import { SlidingProfileCardEffect } from '../../components/effects/index.ts';
import { Modal } from '../../components/ui/Modal.tsx';
import { Pagination } from '../../components/ui/Pagination.tsx';
import { ZeroBrokenImage } from '../../components/ui/ZeroBrokenImage.tsx';
import { usePublicListingLimit } from '../../hooks/usePublicListingLimit.ts';
import { localizedText } from '../../utils/i18n.ts';

export const LicensesPage: React.FC = () => {
  const { language, addToast } = useAppStore();
  const perPage = usePublicListingLimit('licenses');
  const [licenses, setLicenses] = useState<License[]>([]);
  const [licensePage, setLicensePage] = useState(1);
  const [licenseLastPage, setLicenseLastPage] = useState(1);
  const [previewLicense, setPreviewLicense] = useState<License | null>(null);

  const downloadUrl = (license: License) => license.document_url || license.image_url;

  const downloadLabel = (license: License) => {
    const fileUrl = downloadUrl(license).split(/[?#]/, 1)[0];
    const isPdf = fileUrl.toLowerCase().endsWith('.pdf');

    return language === 'fa'
      ? `دانلود ${isPdf ? 'گواهینامه PDF' : 'تصویر گواهینامه'}`
      : `Download ${isPdf ? 'certificate PDF' : 'certificate image'}`;
  };

  useEffect(() => {
    let active = true;
    apiRequest<{ data: License[]; meta: { last_page: number } }>(`/licenses?page=${licensePage}&per_page=${perPage}`)
      .then((response) => {
        if (!active) return;
        setLicenses(response.data);
        setLicenseLastPage(response.meta.last_page);
      })
      .catch((error: unknown) => {
        if (active) addToast('error', error instanceof Error ? error.message : 'دریافت گواهینامه‌ها ناموفق بود.');
      });

    return () => {
      active = false;
    };
  }, [licensePage, perPage, addToast]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <CmsPageIntro slug="licenses" />
      <section>
        <h2 className="mb-5 text-xl font-bold text-(--theme-text)">
          {language === 'fa' ? 'گواهینامه‌ها و تأییدیه‌ها' : 'Certificates and Accreditations'}
        </h2>
        {licenses.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {licenses.map((license) => {
              const title = localizedText(language, license.title_fa, license.title_en);
              const issuer = localizedText(language, license.issuer_fa, license.issuer_en);
              const issueDate = license.issue_date || (language === 'fa' ? 'تاریخ در دسترس نیست' : 'Date unavailable');

              return (
                <SlidingProfileCardEffect
                  key={license.id}
                  className="min-h-80"
                  name={title}
                  role={issuer}
                  bio={`${license.code} · ${language === 'fa' ? 'تاریخ صدور' : 'Issued'}: ${issueDate}`}
                  imageUrl={license.image_url}
                  viewLabel={language === 'fa' ? 'مشاهده گواهینامه' : 'View certificate'}
                  meta={
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setPreviewLicense(license)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 px-2.5 py-1.5 font-semibold text-white transition hover:bg-white/10"
                        aria-label={language === 'fa' ? `بزرگنمایی ${title}` : `Preview ${title}`}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>{language === 'fa' ? 'پیش‌نمایش' : 'Preview'}</span>
                      </button>
                      <a
                        href={downloadUrl(license)}
                        download
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-2.5 py-1.5 font-semibold text-white transition hover:bg-white/25"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>{downloadLabel(license)}</span>
                      </a>
                    </div>
                  }
                />
              );
            })}
          </div>
        ) : (
          <p className="rounded-xl border border-(--theme-card-border) bg-(--theme-card-surface) px-4 py-8 text-center text-sm text-(--theme-text-muted)">
            {language === 'fa' ? 'گواهینامه‌ای برای نمایش وجود ندارد.' : 'No certificates to display.'}
          </p>
        )}
        <Pagination page={licensePage} lastPage={licenseLastPage} onChange={setLicensePage} />
      </section>

      <Modal
        open={Boolean(previewLicense)}
        onClose={() => setPreviewLicense(null)}
        title={previewLicense ? localizedText(language, previewLicense.title_fa, previewLicense.title_en) : ''}
        size="lg"
      >
        {previewLicense && (
          <div className="space-y-4">
            <ZeroBrokenImage
              src={previewLicense.image_url}
              alt={localizedText(language, previewLicense.title_fa, previewLicense.title_en)}
              className="max-h-[70vh] w-full rounded-lg object-contain"
            />
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-(--theme-text-muted) tabular-nums">
              <span>
                {language === 'fa' ? 'صادرکننده' : 'Issuer'}: {localizedText(language, previewLicense.issuer_fa, previewLicense.issuer_en)}
                {' · '}
                {language === 'fa' ? 'تاریخ صدور' : 'Issued'}: {previewLicense.issue_date || (language === 'fa' ? 'تاریخ در دسترس نیست' : 'Date unavailable')}
              </span>
              {previewLicense.document_url && (
                <a
                  href={previewLicense.document_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-(--theme-link) hover:underline"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{language === 'fa' ? 'دریافت فایل اصلی' : 'Download original file'}</span>
                </a>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
