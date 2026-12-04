import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { Banner, Language } from '../../../../../types/index.ts';
import { ZeroBrokenImage } from '../../../../ui/ZeroBrokenImage.tsx';

interface HomeBannersSectionProps {
  banners: Banner[];
  language: Language;
}

export const HomeBannersSection: React.FC<HomeBannersSectionProps> = ({ banners, language }) => {
  const ArrowIcon = language === 'fa' ? ArrowLeft : ArrowRight;

  return banners.map((banner) => (
    <section key={banner.id} className="home-page-snap-section mx-auto mb-16 max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="relative overflow-hidden rounded-2xl bg-slate-900 px-6 py-12 text-white sm:px-12">
        <ZeroBrokenImage
          src={banner.image_url}
          alt={banner.title_fa}
          className="absolute inset-0 h-full w-full object-cover opacity-25"
        />
        <div className="relative z-10 flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-extrabold sm:text-3xl" style={{ textWrap: 'balance' }}>
              {language === 'fa' ? banner.title_fa : banner.title_en}
            </h2>
            <p className="mt-2.5 text-sm text-slate-200">
              {language === 'fa' ? banner.subtitle_fa : banner.subtitle_en}
            </p>
          </div>
          <Link
            to={banner.cta_link}
            style={{ backgroundColor: 'var(--theme-btn-bg)', color: 'var(--theme-btn-text)' }}
            className="inline-flex items-center gap-2 rounded-lg px-6 py-3 text-sm font-semibold shadow-lg transition-transform hover:-translate-y-0.5 whitespace-nowrap shrink-0"
          >
            <span>{language === 'fa' ? banner.cta_text_fa : banner.cta_text_en}</span>
            <ArrowIcon className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  ));
};
