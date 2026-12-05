import React from 'react';
import { BrandLogo } from './BrandLogo.tsx';
import { DynamicLucideIcon } from '../ui/LucideIconMap.tsx';
import { DecorativeCube, WaveHeroEffect } from '../effects/index.ts';
import type {
  CmsPageTypographyOverrides,
  PublicPageTitleSettings,
} from '../../types/index.ts';
import {
  cmsFontFamilyCss,
  resolveCmsPageTypography,
} from '../../utils/cmsPageTypography.ts';

interface CmsPageHeaderProps {
  title: string;
  subtitle?: string;
  badge?: string;
  logoUrl?: string;
  settings: PublicPageTitleSettings;
  typography?: CmsPageTypographyOverrides;
  titleClassName?: string;
  showIconOnMobile?: boolean;
  previewContent?: React.ReactNode;
}

export const CmsPageHeader: React.FC<CmsPageHeaderProps> = ({
  title,
  subtitle,
  badge,
  logoUrl,
  settings,
  typography = {},
  titleClassName = 'text-3xl font-extrabold',
  showIconOnMobile = false,
  previewContent,
}) => {
  const resolvedTypography = resolveCmsPageTypography(settings, typography);
  const brandBoxStyle = {
    width: `${settings.brand_box_size}px`,
    height: `${settings.brand_box_size}px`,
  };
  const iconBoxStyle = {
    width: `${settings.icon_box_size}px`,
    height: `${settings.icon_box_size}px`,
  };
  const hasVisibleText = (settings.show_badge && Boolean(badge))
    || settings.show_title
    || (settings.show_subtitle && Boolean(subtitle))
    || Boolean(previewContent);
  const verticalOffset = settings.content_alignment === 'center'
    ? (settings.padding_bottom - settings.padding_top) / 2
    : 0;
  const alignmentStyle = {
    transform: verticalOffset === 0 ? undefined : `translateY(${verticalOffset}px)`,
  };
  const alignItems = settings.content_alignment === 'top'
    ? 'flex-start'
    : settings.content_alignment === 'bottom'
      ? 'flex-end'
      : 'center';

  return (
    <div
      className="relative overflow-hidden border"
      style={{
        backgroundColor: settings.background_color,
        borderColor: settings.border_color,
        borderRadius: `${settings.radius}px`,
        clipPath: `inset(0 round ${settings.radius}px)`,
      }}
    >
      <div
        className="flex flex-wrap justify-between gap-6 px-6 sm:px-10"
        style={{
          minHeight: `${settings.min_height}px`,
          paddingTop: `${settings.padding_top}px`,
          paddingBottom: `${settings.padding_bottom}px`,
          alignItems,
        }}
      >
        {(settings.show_brand_logo || hasVisibleText) && (
          <div className="flex min-w-0 flex-1 items-center gap-5" style={alignmentStyle}>
            {settings.show_brand_logo && (
              <div
                aria-label="لوگوی صفحه"
                className="shrink-0 overflow-hidden rounded-2xl border p-1 shadow-xl"
                style={{
                  ...brandBoxStyle,
                  backgroundColor: settings.icon_background_color,
                  borderColor: settings.border_color,
                }}
              >
                <BrandLogo
                  placement="about"
                  overrideUrl={logoUrl || undefined}
                  alt={title}
                  className="h-full w-full"
                />
              </div>
            )}
            {hasVisibleText && (
              <div className="min-w-0">
                {settings.show_badge && badge && (
                  <p
                    className="mb-1 font-semibold"
                    style={{
                      color: settings.wave_colors[0],
                      fontSize: `${settings.badge_font_size}px`,
                      fontFamily: cmsFontFamilyCss(resolvedTypography.subtitle_font_family, '--font-heading'),
                    }}
                  >
                    {badge}
                  </p>
                )}
                {settings.show_title && (
                  <h1
                    className={titleClassName}
                    style={{
                      color: resolvedTypography.title_color,
                      fontSize: `${resolvedTypography.title_font_size}px`,
                      fontFamily: cmsFontFamilyCss(resolvedTypography.title_font_family, '--font-heading'),
                    }}
                  >
                    {title}
                  </h1>
                )}
                {settings.show_subtitle && subtitle && (
                  <p
                    className="mt-1.5 leading-7"
                    style={{
                      color: resolvedTypography.subtitle_color,
                      fontSize: `${resolvedTypography.subtitle_font_size}px`,
                      fontFamily: cmsFontFamilyCss(resolvedTypography.subtitle_font_family, '--font-active'),
                    }}
                  >
                    {subtitle}
                  </p>
                )}
                {previewContent}
              </div>
            )}
          </div>
        )}
        {settings.header_decoration === 'cube' ? (
          <div className="shrink-0" style={alignmentStyle}>
            <DecorativeCube
              size="lg"
              className="h-20 w-20 shrink-0 rounded-2xl border border-white/15 bg-white/5"
            />
          </div>
        ) : settings.header_decoration === 'icon' && settings.show_icon && (
          <div
            role="img"
            aria-label="آیکن سربرگ صفحات عمومی"
            className={`${showIconOnMobile ? 'grid' : 'hidden sm:grid'} shrink-0 place-items-center rounded-2xl border`}
            style={{
              ...iconBoxStyle,
              ...alignmentStyle,
              color: settings.icon_color,
              backgroundColor: settings.icon_background_color,
              borderColor: settings.border_color,
            }}
          >
            <DynamicLucideIcon
              name={settings.icon_name}
              style={{ width: `${settings.icon_size}px`, height: `${settings.icon_size}px` }}
            />
          </div>
        )}
      </div>
      {settings.wave_enabled && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0">
          <WaveHeroEffect
            bottomFill="transparent"
            waveColors={settings.wave_colors}
            heightClassName="!h-12"
          />
        </div>
      )}
    </div>
  );
};
