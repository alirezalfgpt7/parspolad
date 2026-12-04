import React from 'react';
import type { Language, Partner } from '../../../../../types/index.ts';
import { InfiniteBrandSlider, Reveal } from '../../../../effects/index.ts';

interface HomePartnersSectionProps {
  partners: Partner[];
  language: Language;
  text: (key: string) => string;
}

export const HomePartnersSection: React.FC<HomePartnersSectionProps> = ({ partners, language, text }) => {
  if (!partners.length) return null;

  return (
    <Reveal>
      <section id="home-partners" className="home-page-snap-section overflow-hidden border-y border-(--theme-border) bg-(--theme-surface) py-12">
        <div className="mx-auto mb-8 max-w-7xl px-4 text-center sm:px-6">
          <p className="text-xs font-semibold text-(--theme-primary-ink)">{text('partners_eyebrow')}</p>
          <h2 className="mt-1 text-xl font-extrabold text-(--theme-text)">
            {text('partners_title')}
          </h2>
        </div>

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <InfiniteBrandSlider
            items={partners.map((partner) => ({
              id: partner.id,
              name: language === 'fa' ? partner.name_fa : partner.name_en,
              logoUrl: partner.logo_url,
              sector: partner.sector_fa,
            }))}
          />
        </div>
      </section>
    </Reveal>
  );
};
