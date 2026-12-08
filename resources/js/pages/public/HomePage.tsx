import React, { useEffect, useState } from 'react';
import { apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import { bannersForHomepagePlacement } from '../../utils/homepageSections.ts';
import { localizedText } from '../../utils/i18n.ts';
import type { HomepageSectionData } from '../../utils/homepageSections.ts';
import { SeoHead } from '../../components/common/SeoHead.tsx';
import { DEFAULT_PAGES_CONFIG } from '../../utils/brandingDefaults.ts';
import { useCmsPage } from '../../hooks/useCmsPage.ts';
import { HomePerformanceSection } from '../../components/public/home/sections/performance/HomePerformanceSection.tsx';
import { HomeCapabilitiesSection } from '../../components/public/home/sections/capabilities/HomeCapabilitiesSection.tsx';
import { HomeProductsSection } from '../../components/public/home/sections/products/HomeProductsSection.tsx';
import { HomeSpotlightSection } from '../../components/public/home/sections/spotlight/HomeSpotlightSection.tsx';
import { HomeProjectsSection } from '../../components/public/home/sections/projects/HomeProjectsSection.tsx';
import { HomePartnersSection } from '../../components/public/home/sections/partners/HomePartnersSection.tsx';
import { HomeNewsSection } from '../../components/public/home/sections/news/HomeNewsSection.tsx';
import { HomeBannersSection } from '../../components/public/home/sections/banners/HomeBannersSection.tsx';
import '../../components/public/home/sections/shared/section.css';

export const HomePage: React.FC = () => {
  const { bootstrap, previewPagesConfig, language } = useAppStore();
  const [homeContent, setHomeContent] = useState<HomepageSectionData | null>(null);
  const { page: spotlight } = useCmsPage('home-spotlight');
  const homePage = bootstrap?.pages.find((page) => page.slug === 'home');

  useEffect(() => {
    let active = true;
    apiRequest<{ data: HomepageSectionData }>('/homepage-sections')
      .then(({ data }) => {
        if (
          !Array.isArray(data?.projects) ||
          !Array.isArray(data.articles) ||
          !Array.isArray(data.services) ||
          !Array.isArray(data.products) ||
          !Array.isArray(data.partners) ||
          !Array.isArray(data.kpis) ||
          !Array.isArray(data.banners)
        ) {
          throw new TypeError('The homepage sections API response must include all section arrays.');
        }
        if (active) setHomeContent(data);
      })
      .catch((error: unknown) => console.error('Could not load homepage sections:', error));

    return () => {
      active = false;
    };
  }, []);

  const kpis = homeContent?.kpis || [];
  const services = homeContent?.services || [];
  const products = homeContent?.products || [];
  const partners = homeContent?.partners || [];
  const banners = homeContent?.banners || [];
  const featuredProjects = homeContent?.projects || [];
  const articles = homeContent?.articles || [];
  const spotlightOverride = {
    ...DEFAULT_PAGES_CONFIG.home_spotlight,
    ...(bootstrap?.pages_config?.home_spotlight || {}),
    ...(previewPagesConfig?.home_spotlight || {}),
  };
  const homeText = (key: string): string => {
    const faKey = `${key}_fa`;
    const enKey = `${key}_en`;
    const configuredFa = spotlightOverride[faKey as keyof typeof spotlightOverride];
    const configuredEn = spotlightOverride[enKey as keyof typeof spotlightOverride];
    const pageFa = spotlight?.metadata?.[faKey];
    const pageEn = spotlight?.metadata?.[enKey];
    return localizedText(
      language,
      (typeof configuredFa === 'string' && configuredFa.trim()) || (typeof pageFa === 'string' ? pageFa : ''),
      (typeof configuredEn === 'string' && configuredEn.trim()) || (typeof pageEn === 'string' ? pageEn : ''),
    );
  };
  const performanceText = {
    eyebrow: localizedText(language, spotlightOverride.performance_eyebrow_fa, spotlightOverride.performance_eyebrow_en),
    title: localizedText(language, spotlightOverride.performance_title_fa, spotlightOverride.performance_title_en),
    titleAccent: localizedText(language, spotlightOverride.performance_title_accent_fa, spotlightOverride.performance_title_accent_en),
    subtitle: localizedText(language, spotlightOverride.performance_subtitle_fa, spotlightOverride.performance_subtitle_en),
    footer: localizedText(language, spotlightOverride.performance_footer_fa, spotlightOverride.performance_footer_en),
  };
  const performanceBackgroundUrl = spotlightOverride.performance_background_url || '';
  const configuredBackgroundColor = spotlightOverride.performance_background_color || '';
  const performanceBackgroundColor = /^#[\da-f]{6}$/i.test(configuredBackgroundColor)
    ? configuredBackgroundColor
    : '';
  const configuredOverlayColor = spotlightOverride.performance_overlay_color || '#080d17';
  const performanceOverlayColor = /^#[\da-f]{6}$/i.test(configuredOverlayColor)
    ? configuredOverlayColor
    : '#080d17';
  const configuredOverlayOpacity = Number(spotlightOverride.performance_overlay_opacity);
  const performanceOverlayOpacity = Number.isFinite(configuredOverlayOpacity)
    ? Math.min(100, Math.max(0, configuredOverlayOpacity)) / 100
    : 0;
  const spotlightBadge = localizedText(
    language,
    spotlightOverride.badge_fa || spotlight?.subtitle_fa,
    spotlightOverride.badge_en || spotlight?.subtitle_en,
  );
  const spotlightTitle = localizedText(
    language,
    spotlightOverride.title_fa || spotlight?.title_fa,
    spotlightOverride.title_en || spotlight?.title_en,
  );
  const spotlightSubtitle = localizedText(language, spotlightOverride.subtitle_fa, spotlightOverride.subtitle_en);
  const spotlightImages = spotlight
    ? [spotlight.metadata?.image_url, spotlight.metadata?.secondary_image_url].filter(
        (image): image is string => typeof image === 'string' && image.trim().length > 0,
      )
    : [];
  const spotlightPrimaryLink =
    typeof spotlight?.metadata?.primary_link === 'string' ? spotlight.metadata.primary_link.trim() : '';
  const spotlightPrimaryLabel = localizedText(
    language,
    typeof spotlight?.metadata?.primary_label_fa === 'string' ? spotlight.metadata.primary_label_fa : '',
    typeof spotlight?.metadata?.primary_label_en === 'string' ? spotlight.metadata.primary_label_en : '',
  ).trim();
  const spotlightSecondaryLink =
    typeof spotlight?.metadata?.secondary_link === 'string' ? spotlight.metadata.secondary_link.trim() : '';
  const spotlightSecondaryLabel = localizedText(
    language,
    typeof spotlight?.metadata?.secondary_label_fa === 'string' ? spotlight.metadata.secondary_label_fa : '',
    typeof spotlight?.metadata?.secondary_label_en === 'string' ? spotlight.metadata.secondary_label_en : '',
  ).trim();
  const getHexColor = (value: string | undefined, fallback: string): string =>
    value && /^#[\da-f]{6}$/i.test(value) ? value : fallback;
  const spotlightBackgroundColor = getHexColor(spotlightOverride.section_background_color, '#0f172a');
  const spotlightTextColor = getHexColor(spotlightOverride.section_text_color, '#ffffff');
  const spotlightAccentColor = getHexColor(spotlightOverride.section_accent_color, '#fbbf24');
  const spotlightBackgroundUrl =
    typeof spotlight?.metadata?.section_background_url === 'string'
      ? spotlight.metadata.section_background_url.trim()
      : '';
  const configuredBackgroundOpacity = Number(spotlight?.metadata?.section_background_overlay_opacity);
  const spotlightBackgroundOpacity = Number.isFinite(configuredBackgroundOpacity)
    ? Math.min(100, Math.max(0, configuredBackgroundOpacity)) / 100
    : 0.35;
  const rawSectionVisibility = spotlight?.metadata?.home_section_visibility;
  const sectionVisibility = typeof rawSectionVisibility === 'object' && rawSectionVisibility !== null
    ? rawSectionVisibility as Record<string, unknown>
    : {};
  const isSectionVisible = (key: string) => sectionVisibility[key] !== false;
  const homeSeoTitle = language === 'fa'
    ? homePage?.meta_title || homePage?.title_fa || bootstrap?.seo?.site_title || ''
    : homePage?.meta_title_en || homePage?.title_en || bootstrap?.seo?.site_title_en || bootstrap?.seo?.site_title || '';
  const homeSeoDescription = language === 'fa'
    ? homePage?.meta_description || homePage?.subtitle_fa || bootstrap?.seo?.meta_description
    : homePage?.meta_description_en || homePage?.meta_description || homePage?.subtitle_en
      || homePage?.subtitle_fa || bootstrap?.seo?.meta_description_en || bootstrap?.seo?.meta_description;
  const renderBannersAt = (placement: string) => {
    const placedBanners = bannersForHomepagePlacement(banners, placement);
    return isSectionVisible('banners') && placedBanners.length > 0
      ? <HomeBannersSection banners={placedBanners} language={language} />
      : null;
  };
  const productsEyebrow = localizedText(language, spotlightOverride.products_eyebrow_fa, spotlightOverride.products_eyebrow_en) ||
    (language === 'fa' ? 'محصولات اصلی' : 'CORE EQUIPMENT');
  const productsTitle = localizedText(language, spotlightOverride.products_title_fa, spotlightOverride.products_title_en) ||
    (language === 'fa'
      ? 'زنجیره‌ای از تجهیزات، یکپارچگی مهندسی'
      : 'A Complete Equipment Chain, Integrated Engineering');
  const productsBackgroundUrl = spotlightOverride.products_background_url || '';
  const productsBackgroundColor = /^#[\da-f]{6}$/i.test(spotlightOverride.products_background_color || '')
    ? (spotlightOverride.products_background_color as string)
    : '#07111f';
  const productsOverlayOpacity = Number.isFinite(Number(spotlightOverride.products_overlay_opacity))
    ? Math.min(100, Math.max(0, Number(spotlightOverride.products_overlay_opacity))) / 100
    : 0;
  const capabilitiesBackgroundUrl = spotlightOverride.capabilities_background_url || '';
  const capabilitiesBackgroundColor = /^#[\da-f]{6}$/i.test(spotlightOverride.capabilities_background_color || '')
    ? spotlightOverride.capabilities_background_color as string
    : '#071522';
  const capabilitiesAccentColor = /^#[\da-f]{6}$/i.test(spotlightOverride.capabilities_accent_color || '')
    ? spotlightOverride.capabilities_accent_color as string
    : '#22d3ee';
  const capabilitiesOverlayOpacity = Number.isFinite(Number(spotlightOverride.capabilities_overlay_opacity))
    ? Math.min(100, Math.max(0, Number(spotlightOverride.capabilities_overlay_opacity))) / 100
    : 0.72;
  const productsAllLabel = localizedText(language, spotlightOverride.products_all_fa, spotlightOverride.products_all_en) ||
    (language === 'fa' ? 'مشاهده همه محصولات' : 'View all products');
  const productsDetailsLabel = localizedText(language, spotlightOverride.products_details_fa, spotlightOverride.products_details_en) ||
    (language === 'fa' ? 'مشاهده جزئیات محصول' : 'View product details');
  const companyTitle = localizedText(language, bootstrap?.company?.name_fa, bootstrap?.company?.name_en) ||
    (language === 'fa' ? 'پارس پولاد آقایی' : 'PARS POOLAD AGHAEE');

  return (
    <div className="home-page-content">
      <SeoHead
        title={homeSeoTitle}
        description={homeSeoDescription}
        image={homePage?.meta_image || undefined}
        canonicalUrl={homePage?.canonical_url || undefined}
        language={language}
      />

      {renderBannersAt('home_before_performance')}
      {isSectionVisible('performance') && (
        <HomePerformanceSection
          kpis={kpis}
          language={language}
          text={performanceText}
          backgroundUrl={performanceBackgroundUrl}
          backgroundColor={performanceBackgroundColor}
          overlayColor={performanceOverlayColor}
          overlayOpacity={performanceOverlayOpacity}
        />
      )}
      {renderBannersAt('home_after_performance')}
      {isSectionVisible('capabilities') && (
        <HomeCapabilitiesSection
          services={services}
          language={language}
          text={homeText}
          backgroundUrl={capabilitiesBackgroundUrl}
          backgroundColor={capabilitiesBackgroundColor}
          accentColor={capabilitiesAccentColor}
          overlayOpacity={capabilitiesOverlayOpacity}
        />
      )}
      {renderBannersAt('home_after_capabilities')}
      {isSectionVisible('products') && (
        <HomeProductsSection
          products={products}
          language={language}
          eyebrow={productsEyebrow}
          title={productsTitle}
          allLabel={productsAllLabel}
          detailsLabel={productsDetailsLabel}
          backgroundUrl={productsBackgroundUrl}
          backgroundColor={productsBackgroundColor}
          overlayOpacity={productsOverlayOpacity}
        />
      )}
      {renderBannersAt('home_after_products')}
      {spotlight && isSectionVisible('spotlight') && (
        <HomeSpotlightSection
          page={spotlight}
          language={language}
          companyTitle={companyTitle}
          logoUrl={spotlightOverride.logo_url || ''}
          badge={spotlightBadge}
          title={spotlightTitle}
          subtitle={spotlightSubtitle}
          images={spotlightImages}
          primaryLink={spotlightPrimaryLink}
          primaryLabel={spotlightPrimaryLabel}
          secondaryLink={spotlightSecondaryLink}
          secondaryLabel={spotlightSecondaryLabel}
          backgroundColor={spotlightBackgroundColor}
          textColor={spotlightTextColor}
          accentColor={spotlightAccentColor}
          backgroundUrl={spotlightBackgroundUrl}
          backgroundOpacity={spotlightBackgroundOpacity}
        />
      )}
      {renderBannersAt('home_after_spotlight')}
      {isSectionVisible('projects') && featuredProjects.length > 0 && (
        <HomeProjectsSection projects={featuredProjects} language={language} text={homeText} />
      )}
      {renderBannersAt('home_after_projects')}
      {isSectionVisible('partners') && (
        <HomePartnersSection partners={partners} language={language} text={homeText} />
      )}
      {renderBannersAt('home_after_partners')}
      {isSectionVisible('news') && articles.length > 0 && (
        <HomeNewsSection articles={articles} language={language} text={homeText} />
      )}
      {renderBannersAt('home_after_news')}
    </div>
  );
};
