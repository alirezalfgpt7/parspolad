import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { Banner, Language } from '../../../../../types/index.ts';
import { ZeroBrokenImage } from '../../../../ui/ZeroBrokenImage.tsx';
import './section.css';

interface HomeBannersSectionProps {
  banners: Banner[];
  language: Language;
}

export const HomeBannersSection: React.FC<HomeBannersSectionProps> = ({ banners, language }) => {
  const ArrowIcon = language === 'fa' ? ArrowLeft : ArrowRight;

  return banners.map((banner) => (
    <section
      key={banner.id}
      dir={language === 'fa' ? 'rtl' : 'ltr'}
      data-margin-top-preset={banner.margin_top_preset || 'standard'}
      data-margin-bottom-preset={banner.margin_bottom_preset || 'standard'}
      className="home-banner-section home-page-snap-section"
    >
      <div className="home-banner-card" data-height-preset={banner.height_preset || 'standard'}>
        <ZeroBrokenImage
          src={banner.image_url}
          alt={banner.title_fa}
          className="home-banner-image"
        />
        <div className="home-banner-overlay" aria-hidden="true" />
        <div className="home-banner-content">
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
            className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-lg px-6 py-3 text-sm font-semibold shadow-lg transition-transform hover:-translate-y-0.5 whitespace-nowrap"
          >
            <span>{language === 'fa' ? banner.cta_text_fa : banner.cta_text_en}</span>
            <ArrowIcon className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  ));
};
