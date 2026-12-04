import React from 'react';
import { Link } from 'react-router-dom';
import { PlayCircle } from 'lucide-react';
import type { Language, PageContent } from '../../../../../types/index.ts';
import { BrandLogo } from '../../../../common/BrandLogo.tsx';
import { CssSlideshowEffect, EffectAction, EffectImage } from '../../../../effects/index.ts';
import { ZeroBrokenImage } from '../../../../ui/ZeroBrokenImage.tsx';
import { sanitizeHtml } from '../../../../../utils/sanitizeHtml.ts';
import { pickReadableForeground } from '../../../../../utils/themeContrast.ts';
import './section.css';

interface HomeSpotlightSectionProps {
  page: PageContent;
  language: Language;
  companyTitle: string;
  logoUrl: string;
  badge: string;
  title: string;
  subtitle: string | undefined;
  images: string[];
  primaryLink: string;
  primaryLabel: string;
  secondaryLink: string;
  secondaryLabel: string;
  backgroundColor: string;
  textColor: string;
  accentColor: string;
  backgroundUrl: string;
  backgroundOpacity: number;
}

export const HomeSpotlightSection: React.FC<HomeSpotlightSectionProps> = ({
  page,
  language,
  companyTitle,
  logoUrl,
  badge,
  title,
  subtitle,
  images,
  primaryLink,
  primaryLabel,
  secondaryLink,
  secondaryLabel,
  backgroundColor,
  textColor,
  accentColor,
  backgroundUrl,
  backgroundOpacity,
}) => (
  <section
    id="home-spotlight"
    className="home-spotlight-section home-page-snap-section relative isolate overflow-hidden border-y border-(--theme-border) py-16"
    style={{
      '--spotlight-background': backgroundColor,
      '--spotlight-text': textColor,
      '--spotlight-accent': accentColor,
      backgroundColor,
      color: textColor,
    } as React.CSSProperties}
  >
    {backgroundUrl && (
      <ZeroBrokenImage
        src={backgroundUrl}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 -z-10 h-full w-full object-cover"
      />
    )}
    {backgroundUrl && (
      <div
        className="absolute inset-0 -z-10"
        aria-hidden="true"
        style={{ backgroundColor, opacity: backgroundOpacity }}
      />
    )}
    <div className="relative mx-auto grid max-w-7xl items-stretch gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
      <div className="flex flex-col justify-between gap-6 lg:col-span-6">
        <div>
          <div className="flex items-center gap-3.5">
            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-white/15 bg-black/30 p-1">
              <BrandLogo
                placement="about"
                overrideUrl={logoUrl}
                alt={companyTitle}
                className="h-full w-full"
              />
            </div>
            <div>
              <p className="text-xs font-semibold" style={{ color: accentColor }}>{badge}</p>
              <h2 className="mt-1 text-2xl font-extrabold leading-snug sm:text-3xl" style={{ textWrap: 'balance' }}>
                {title}
              </h2>
            </div>
          </div>
          {subtitle && (
            <p className="mt-3 text-xs leading-relaxed" style={{ color: accentColor }}>{subtitle}</p>
          )}
          <div
            className="cms-rich-content mt-4 max-w-none text-sm"
            style={{ color: textColor }}
            dangerouslySetInnerHTML={{ __html: sanitizeHtml(language === 'fa' ? page.content_fa : page.content_en) }}
          />
        </div>
        <div className="flex flex-wrap gap-3">
          {primaryLink && primaryLabel && (
            <EffectAction
              as={Link}
              to={primaryLink}
              style={{
                backgroundColor: accentColor,
                color: pickReadableForeground(accentColor, backgroundColor, 4.5),
              }}
              className="rounded-lg px-5 py-2.5 text-xs font-semibold transition-opacity hover:opacity-90 whitespace-nowrap"
            >
              {primaryLabel}
            </EffectAction>
          )}
          {secondaryLink && secondaryLabel && (
            <Link
              to={secondaryLink}
              style={{
                backgroundColor,
                borderColor: `${textColor}55`,
                color: pickReadableForeground(backgroundColor, textColor, 4.5),
              }}
              className="inline-flex items-center gap-2 rounded-lg border px-5 py-2.5 text-xs font-semibold transition-opacity hover:opacity-85 whitespace-nowrap"
            >
              <PlayCircle className="h-4 w-4" />
              <span>{secondaryLabel}</span>
            </Link>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-4 lg:col-span-6">
        {images.length > 0 && (
          <div
            className="relative min-h-64 flex-1 overflow-hidden rounded-2xl border border-white/10"
            style={{ backgroundColor: 'rgb(2 6 23 / 45%)', borderColor: `${textColor}33` }}
          >
            <CssSlideshowEffect images={images} intervalPerSlideSeconds={5} />
          </div>
        )}
        {images.length > 1 && (
          <div className="grid grid-cols-2 gap-3">
            {images.map((image) => (
              <div key={image} className="h-24 overflow-hidden rounded-xl border border-white/10">
                <EffectImage src={image} alt={title} className="h-full w-full object-cover" />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  </section>
);
