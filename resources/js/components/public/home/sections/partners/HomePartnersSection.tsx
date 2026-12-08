import React from 'react';
import type { Language, Partner } from '../../../../../types/index.ts';
import { InfiniteBrandSlider, Reveal } from '../../../../effects/index.ts';
import { localizedText } from '../../../../../utils/i18n.ts';

interface HomePartnersSectionProps {
  partners: Partner[];
  language: Language;
  text: (key: string) => string;
}

export const HomePartnersSection: React.FC<HomePartnersSectionProps> = ({ partners, language, text }) => {
  if (!partners.length) return null;
  const description =
    text('partners_description') ||
    (language === 'fa'
      ? 'همکاری پایدار با کارفرمایان و شرکای راهبردی، پشتوانهٔ اجرای پروژه‌های پیچیدهٔ صنعت نفت و گاز است.'
      : 'Long-standing partnerships with leading operators support the delivery of complex oil and gas projects.');

  return (
    <Reveal>
      <section id="home-partners" className="home-page-snap-section overflow-hidden border-y border-(--theme-border) bg-(--theme-surface) py-12">
        <div className="mx-auto mb-6 max-w-7xl px-4 text-center sm:px-6">
          <p className="text-xs font-semibold text-(--theme-primary-ink)">{text('partners_eyebrow')}</p>
          <h2 className="mt-1 text-xl font-extrabold text-(--theme-text)">
            {text('partners_title')}
          </h2>
          <p className="mx-auto mt-3 max-w-3xl text-sm leading-7 text-(--theme-text-muted)">
            {description}
          </p>
        </div>

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <InfiniteBrandSlider
            ariaLabel={language === 'fa' ? 'لوگوی کارفرمایان و شرکای تجاری' : 'Client and partner logos'}
            items={partners.map((partner) => ({
              id: partner.id,
              name: localizedText(language, partner.name_fa, partner.name_en),
              logoUrl: partner.logo_url,
              sector: localizedText(language, partner.sector_fa, partner.sector_en) || undefined,
            }))}
          />
        </div>
      </section>
    </Reveal>
  );
};
