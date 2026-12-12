import { useAppStore } from '../store/useAppStore.ts';
import { localizedText } from '../utils/i18n.ts';

export const useCmsPage = (slug: string) => {
  const language = useAppStore((state) => state.language);
  const page = useAppStore((state) => state.bootstrap?.pages.find((item) => item.slug === slug) ?? null);
  const bootstrapOverride = useAppStore((state) => state.bootstrap?.pages_config?.[slug]);
  const previewOverride = useAppStore((state) => state.previewPagesConfig?.[slug]);
  const override = { ...(bootstrapOverride || {}), ...(previewOverride || {}) };

  const cmsTitle = page
    ? language === 'fa'
      ? page.title_fa?.trim() || ''
      : localizedText(language, page.title_fa, page.title_en)
    : '';
  const cmsSubtitle = page
    ? language === 'fa'
      ? page.subtitle_fa?.trim() || ''
      : localizedText(language, page.subtitle_fa, page.subtitle_en)
    : '';
  const metadataValue = (key: string): string | undefined => {
    const value = page?.metadata?.[key];
    return typeof value === 'string' ? value : undefined;
  };
  const pageBadge = localizedText(language, metadataValue('badge_fa'), metadataValue('badge_en'));
  const legacyBadge = localizedText(language, override.badge_fa, override.badge_en);

  return {
    page,
    language,
    badge: pageBadge || legacyBadge || '',
    logoUrl: metadataValue('logo_url') ?? override.logo_url ?? '',
    title: cmsTitle,
    subtitle: cmsSubtitle,
    content: page
      ? language === 'fa'
        ? page.content_fa?.trim() || ''
        : localizedText(language, page.content_fa, page.content_en)
      : '',
    metaTitle: page
      ? language === 'fa'
        ? page.meta_title || page.title_fa
        : localizedText(language, page.meta_title, page.meta_title_en || page.title_en)
      : '',
    metaDescription: page
      ? language === 'fa'
        ? page.meta_description || page.subtitle_fa || ''
        : localizedText(language, page.meta_description || page.subtitle_fa, page.meta_description_en || page.meta_description || page.subtitle_en || page.subtitle_fa)
      : '',
  };
};
