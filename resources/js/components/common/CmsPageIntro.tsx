import React from 'react';
import { Breadcrumb } from '../ui/Breadcrumb.tsx';
import { SeoHead } from './SeoHead.tsx';
import { useCmsPage } from '../../hooks/useCmsPage.ts';
import { sanitizeHtml } from '../../utils/sanitizeHtml.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import { DEFAULT_PUBLIC_PAGE_TITLE_SETTINGS } from '../../utils/brandingDefaults.ts';
import { CmsPageHeader } from './CmsPageHeader.tsx';
import {
  cmsPageProseStyle,
  readCmsPageTypography,
  resolveCmsPageTypography,
} from '../../utils/cmsPageTypography.ts';

interface CmsPageIntroProps {
  slug: string;
  className?: string;
  titleClassName?: string;
  showContent?: boolean;
  showSeo?: boolean;
  titleOverride?: string;
  subtitleOverride?: string;
  badgeOverride?: string;
}

export const CmsPageIntro: React.FC<CmsPageIntroProps> = ({
  slug,
  className = 'mb-10',
  titleClassName = 'text-3xl font-extrabold',
  showContent = true,
  showSeo = true,
  titleOverride,
  subtitleOverride,
  badgeOverride,
}) => {
  const { page, title, subtitle, content, metaTitle, metaDescription, language, badge, logoUrl } = useCmsPage(slug);
  const theme = useAppStore((state) => state.previewTheme || state.bootstrap?.theme);
  const savedTitleSettings = theme?.public_page_title_settings;
  const legacyWaveColor = savedTitleSettings?.wave_color || DEFAULT_PUBLIC_PAGE_TITLE_SETTINGS.wave_color;
  const titleSettings = {
    ...DEFAULT_PUBLIC_PAGE_TITLE_SETTINGS,
    ...savedTitleSettings,
    wave_colors: savedTitleSettings?.wave_colors ?? [legacyWaveColor, legacyWaveColor, legacyWaveColor],
  };
  const pageTypography = readCmsPageTypography(page?.metadata?.cms_typography);
  const resolvedTypography = resolveCmsPageTypography(titleSettings, pageTypography);
  if (!page) return null;
  const resolvedTitle = titleOverride || title;
  const resolvedSubtitle = subtitleOverride ?? subtitle;
  const resolvedBadge = badgeOverride || badge;

  return (
    <>
      {showSeo && (
        <SeoHead
          title={titleOverride || metaTitle}
          description={subtitleOverride || metaDescription}
          image={page.meta_image || undefined}
          canonicalUrl={page.canonical_url || undefined}
          language={language}
        />
      )}
      <Breadcrumb items={[{ label: resolvedTitle }]} />
      <header className={className}>
        <CmsPageHeader
          title={resolvedTitle}
          subtitle={resolvedSubtitle}
          badge={resolvedBadge || (language === 'fa' ? 'درباره ما' : 'About Us')}
          logoUrl={logoUrl}
          settings={titleSettings}
          typography={pageTypography}
          titleClassName={titleClassName}
        />
        {showContent && content && (
          <div
            className="prose mt-5 max-w-none text-sm leading-relaxed text-(--theme-text-muted) dark:prose-invert"
            style={cmsPageProseStyle(resolvedTypography)}
            dangerouslySetInnerHTML={{ __html: sanitizeHtml(content) }}
          />
        )}
      </header>
    </>
  );
};
