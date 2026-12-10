import type { Article, Banner, KPI, Partner, Product, Project, Service } from '../types/index.ts';

export type HomepageSectionKey = 'projects' | 'articles' | 'services' | 'products' | 'partners' | 'kpis' | 'banners';
export const HOMEPAGE_BANNER_PLACEMENTS = [
  'landing_mid',
  'home',
  'home_before_performance',
  'home_after_performance',
  'home_after_capabilities',
  'home_after_products',
  'home_after_spotlight',
  'home_after_projects',
  'home_after_partners',
  'home_after_news',
] as const;

export const homepageContentSectionMap: Record<string, HomepageSectionKey | undefined> = {
  performance: 'kpis',
  capabilities: 'services',
  products: 'products',
  projects: 'projects',
  partners: 'partners',
  news: 'articles',
  banners: 'banners',
};

export interface HomepageSelectedItem {
  id: number;
  label: string;
}

export interface HomepageSectionSetting {
  enabled: boolean;
  mode: string;
  limit: number;
  selected_items: HomepageSelectedItem[];
}

export type HomepageSectionsSettings = Record<HomepageSectionKey, HomepageSectionSetting>;

export const publicListingDefinitions = [
  { key: 'products', label: 'صفحهٔ محصولات', labelEn: 'Products page', defaultLimit: 9, maxLimit: 50 },
  { key: 'projects', label: 'صفحهٔ پروژه‌ها', labelEn: 'Projects page', defaultLimit: 9, maxLimit: 50 },
  { key: 'articles', label: 'صفحهٔ اخبار و مقالات', labelEn: 'News and articles page', defaultLimit: 9, maxLimit: 50 },
  { key: 'services', label: 'صفحهٔ خدمات', labelEn: 'Services page', defaultLimit: 9, maxLimit: 50 },
  { key: 'machinery', label: 'صفحهٔ ماشین‌آلات', labelEn: 'Machinery page', defaultLimit: 9, maxLimit: 50 },
  { key: 'contracts', label: 'صفحهٔ قراردادها', labelEn: 'Contracts page', defaultLimit: 9, maxLimit: 50 },
  { key: 'licenses', label: 'صفحهٔ گواهینامه‌ها', labelEn: 'Certificates page', defaultLimit: 9, maxLimit: 50 },
  { key: 'faqs', label: 'صفحهٔ پرسش‌های متداول', labelEn: 'Frequently asked questions page', defaultLimit: 9, maxLimit: 50 },
  { key: 'albums', label: 'صفحهٔ آلبوم‌ها', labelEn: 'Albums page', defaultLimit: 9, maxLimit: 24 },
] as const;

export type PublicListingKey = (typeof publicListingDefinitions)[number]['key'];
export type PublicListingLimits = Record<PublicListingKey, number>;

export type HomepageProject = Pick<
  Project,
  | 'id' | 'slug' | 'title_fa' | 'title_en' | 'category_id' | 'category'
  | 'client_name_fa' | 'client_name_en' | 'contract_number' | 'year'
  | 'status' | 'summary_fa' | 'summary_en' | 'cover_image'
>;
export type HomepageArticle = Pick<
  Article,
  | 'id' | 'slug' | 'title_fa' | 'title_en' | 'excerpt_fa' | 'excerpt_en'
  | 'category_fa' | 'category_en' | 'cover_image' | 'image_fit'
  | 'author_fa' | 'published_at' | 'read_minutes'
>;
export type HomepageService = Pick<
  Service,
  'id' | 'slug' | 'title_fa' | 'title_en' | 'summary_fa' | 'summary_en' | 'sort_order'
>;
export type HomepageProduct = Pick<
  Product,
  'id' | 'slug' | 'name_fa' | 'name_en' | 'category_fa' | 'category_en'
  | 'model_code' | 'summary_fa' | 'summary_en' | 'image_url' | 'catalog_url'
>;

export interface HomepageSectionData {
  projects: HomepageProject[];
  articles: HomepageArticle[];
  services: HomepageService[];
  products: HomepageProduct[];
  partners: Partner[];
  kpis: KPI[];
  banners: Banner[];
}

export const bannersForHomepagePlacement = (banners: Banner[], placement: string): Banner[] =>
  banners.filter((banner) =>
    banner.placement === placement ||
    (placement === 'home_after_spotlight' && ['landing_mid', 'home'].includes(banner.placement)),
  );

const sectionDefaults: Record<HomepageSectionKey, { mode: string; limit: number; modes: string[]; max: number }> = {
  projects: { mode: 'latest', limit: 6, modes: ['latest', 'oldest', 'featured', 'selected'], max: 12 },
  articles: { mode: 'latest', limit: 3, modes: ['latest', 'oldest', 'selected'], max: 12 },
  services: { mode: 'ordered', limit: 4, modes: ['ordered', 'selected'], max: 4 },
  products: { mode: 'ordered', limit: 4, modes: ['ordered', 'selected'], max: 12 },
  partners: { mode: 'ordered', limit: 50, modes: ['ordered', 'selected'], max: 50 },
  kpis: { mode: 'ordered', limit: 50, modes: ['ordered', 'selected'], max: 50 },
  banners: { mode: 'ordered', limit: 50, modes: ['ordered', 'selected'], max: 50 },
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const defaultHomepageSectionsSettings = (): HomepageSectionsSettings => ({
  projects: { enabled: true, mode: 'latest', limit: 6, selected_items: [] },
  articles: { enabled: true, mode: 'latest', limit: 3, selected_items: [] },
  services: { enabled: true, mode: 'ordered', limit: 4, selected_items: [] },
  products: { enabled: true, mode: 'ordered', limit: 4, selected_items: [] },
  partners: { enabled: true, mode: 'ordered', limit: 50, selected_items: [] },
  kpis: { enabled: true, mode: 'ordered', limit: 50, selected_items: [] },
  banners: { enabled: true, mode: 'ordered', limit: 50, selected_items: [] },
});

export const defaultPublicListingLimits = (): PublicListingLimits =>
  Object.fromEntries(publicListingDefinitions.map(({ key, defaultLimit }) => [key, defaultLimit])) as PublicListingLimits;

export const normalizeHomepageSectionsSettings = (value: unknown): HomepageSectionsSettings => {
  const source = isRecord(value) ? value : {};

  return Object.fromEntries(
    Object.entries(sectionDefaults).map(([key, defaults]) => {
      const section = isRecord(source[key]) ? source[key] : {};
      const mode = typeof section.mode === 'string' && defaults.modes.includes(section.mode)
        ? section.mode
        : defaults.mode;
      const rawLimit = Number(section.limit);
      const limit = Number.isFinite(rawLimit)
        ? Math.max(0, Math.min(defaults.max, Math.floor(rawLimit)))
        : defaults.limit;
      const selectedItems = Array.isArray(section.selected_items)
        ? section.selected_items.flatMap((item): HomepageSelectedItem[] => {
            if (typeof item === 'number' && Number.isInteger(item) && item > 0) {
              return [{ id: item, label: `رکورد #${item}` }];
            }
            if (!isRecord(item) || typeof item.id !== 'number' || !Number.isInteger(item.id) || item.id < 1) return [];
            return [{
              id: Number(item.id),
              label: typeof item.label === 'string' && item.label.trim() ? item.label : `رکورد #${item.id}`,
            }];
          })
        : [];

      return [
        key,
        {
          enabled: typeof section.enabled === 'boolean' ? section.enabled : true,
          mode,
          limit,
          selected_items: selectedItems,
        },
      ];
    }),
  ) as HomepageSectionsSettings;
};

export const normalizePublicListingLimits = (value: unknown): PublicListingLimits => {
  const source = isRecord(value) ? value : {};

  return Object.fromEntries(
    publicListingDefinitions.map(({ key, defaultLimit, maxLimit }) => {
      const rawLimit = Number(source[key]);
      const limit = Number.isFinite(rawLimit)
        ? Math.max(1, Math.min(maxLimit, Math.floor(rawLimit)))
        : defaultLimit;
      return [key, limit];
    }),
  ) as PublicListingLimits;
};
