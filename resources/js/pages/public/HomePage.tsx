import React, { useEffect, useState } from 'react';
import { apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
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
    const metadataKey = `${key}_${language}`;
    const configuredValue = spotlightOverride[metadataKey as keyof typeof spotlightOverride];
    if (typeof configuredValue === 'string' && configuredValue.trim()) return configuredValue;

    const pageValue = spotlight?.metadata?.[metadataKey];
    return typeof pageValue === 'string' ? pageValue : '';
  };
  const performanceText = {
    eyebrow: language === 'fa' ? spotlightOverride.performance_eyebrow_fa : spotlightOverride.performance_eyebrow_en,
    title: language === 'fa' ? spotlightOverride.performance_title_fa : spotlightOverride.performance_title_en,
    titleAccent: language === 'fa' ? spotlightOverride.performance_title_accent_fa : spotlightOverride.performance_title_accent_en,
    subtitle: language === 'fa' ? spotlightOverride.performance_subtitle_fa : spotlightOverride.performance_subtitle_en,
    footer: language === 'fa' ? spotlightOverride.performance_footer_fa : spotlightOverride.performance_footer_en,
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
  const spotlightBadge =
    (language === 'fa' ? spotlightOverride.badge_fa : spotlightOverride.badge_en) ||
    (spotlight ? (language === 'fa' ? spotlight.subtitle_fa : spotlight.subtitle_en) : '');
  const spotlightTitle =
    (language === 'fa' ? spotlightOverride.title_fa : spotlightOverride.title_en) ||
    (spotlight ? (language === 'fa' ? spotlight.title_fa : spotlight.title_en) : '');
  const spotlightSubtitle =
    language === 'fa' ? spotlightOverride.subtitle_fa : spotlightOverride.subtitle_en;
  const spotlightImages = spotlight
    ? [spotlight.metadata?.image_url, spotlight.metadata?.secondary_image_url].filter(
        (image): image is string => typeof image === 'string' && image.trim().length > 0,
      )
    : [];
  const spotlightPrimaryLink =
    typeof spotlight?.metadata?.primary_link === 'string' ? spotlight.metadata.primary_link.trim() : '';
  const spotlightPrimaryLabel = String(
    spotlight?.metadata?.[language === 'fa' ? 'primary_label_fa' : 'primary_label_en'] || '',
  ).trim();
  const spotlightSecondaryLink =
    typeof spotlight?.metadata?.secondary_link === 'string' ? spotlight.metadata.secondary_link.trim() : '';
  const spotlightSecondaryLabel = String(
    spotlight?.metadata?.[language === 'fa' ? 'secondary_label_fa' : 'secondary_label_en'] || '',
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
  const productsEyebrow =
    (language === 'fa' ? spotlightOverride.products_eyebrow_fa : spotlightOverride.products_eyebrow_en) ||
    (language === 'fa' ? 'محصولات اصلی' : 'CORE EQUIPMENT');
  const productsTitle =
    (language === 'fa' ? spotlightOverride.products_title_fa : spotlightOverride.products_title_en) ||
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
  const companyTitle =
    (language === 'fa' ? bootstrap?.company?.name_fa : bootstrap?.company?.name_en) ||
    (language === 'fa' ? 'پارس پولاد آقایی' : 'PARS POOLAD AGHAEE');

  return (
    <div className="home-page-content">
      <SeoHead
        title={(language === 'fa' ? bootstrap?.seo?.site_title : bootstrap?.seo?.site_title_en)
          || bootstrap?.seo?.site_title
          || ''}
        description={
          language === 'fa'
            ? bootstrap?.seo?.meta_description
            : bootstrap?.seo?.meta_description_en
        }
        language={language}
      />

      <HomePerformanceSection
        kpis={kpis}
        language={language}
        text={performanceText}
        backgroundUrl={performanceBackgroundUrl}
        backgroundColor={performanceBackgroundColor}
        overlayColor={performanceOverlayColor}
        overlayOpacity={performanceOverlayOpacity}
      />
      <HomeCapabilitiesSection services={services} language={language} text={homeText} />
      <HomeProductsSection
        products={products}
        language={language}
        eyebrow={productsEyebrow}
        title={productsTitle}
        backgroundUrl={productsBackgroundUrl}
        backgroundColor={productsBackgroundColor}
        overlayOpacity={productsOverlayOpacity}
      />
      {spotlight && (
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
      {featuredProjects.length > 0 && (
        <HomeProjectsSection projects={featuredProjects} language={language} text={homeText} />
      )}
      <HomePartnersSection partners={partners} language={language} text={homeText} />
      {articles.length > 0 && (
        <HomeNewsSection articles={articles} language={language} text={homeText} />
      )}
      <HomeBannersSection banners={banners} language={language} />
    </div>
  );
};
