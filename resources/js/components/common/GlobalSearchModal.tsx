import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  Building2,
  FileText,
  FolderKanban,
  HelpCircle,
  Images,
  Package,
  Search,
  Settings,
  Wrench,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore.ts';
import type { Article, License, PageContent, PhotoAlbumSummary, Product, Project, Service } from '../../types/index.ts';
import { Modal } from '../ui/Modal.tsx';
import { ZeroBrokenImage } from '../ui/ZeroBrokenImage.tsx';
import { InlineLoader } from './InlineLoader.tsx';
import { useLiveSearch } from '../../hooks/useLiveSearch.ts';

interface SearchResult {
  projects: Array<Project & { image_url?: string | null }>;
  products: Array<Product & { image_url?: string | null }>;
  services: Array<Service & { image_url?: string | null }>;
  articles: Array<Article & { image_url?: string | null }>;
  licenses: Array<License & { image_url?: string | null }>;
  machinery: Array<{ id: number; name_fa: string; name_en: string; asset_code: string; model?: string | null; location_fa?: string | null; location_en?: string | null; image_url?: string | null }>;
  contracts: Array<{ id: number; contract_number: string; title_fa: string; title_en: string; scope_fa?: string | null; scope_en?: string | null; image_url?: string | null }>;
  albums: Array<PhotoAlbumSummary & { image_url?: string | null }>;
  pages: Array<PageContent & { image_url?: string | null }>;
  faqs: Array<{ id: number; question_fa: string; question_en: string; image_url?: string | null }>;
}

const SearchThumbnail: React.FC<{ image?: string | null; alt: string }> = ({ image, alt }) => (
  <ZeroBrokenImage
    src={image || undefined}
    alt={alt}
    loading="lazy"
    className="h-11 w-14 shrink-0 rounded-lg border border-(--theme-border) object-cover"
  />
);

const SearchItemText: React.FC<{ title: string; description?: string | null; code?: string | null }> = ({ title, description, code }) => (
  <span className="min-w-0 flex-1 text-start">
    <strong className="block truncate text-sm font-bold text-(--theme-text)">{title}</strong>
    {(description || code) && (
      <small className="mt-0.5 block text-xs leading-5 text-(--theme-text-muted)">
        {description || code}
      </small>
    )}
  </span>
);

export const GlobalSearchModal: React.FC = () => {
  const { searchOpen, searchQuery, setSearchOpen, language } = useAppStore();
  const [query, setQuery] = useState('');
  const { results, loading } = useLiveSearch<SearchResult>(query);
  const navigate = useNavigate();

  useEffect(() => {
    if (searchOpen) setQuery(searchQuery);
  }, [searchOpen, searchQuery]);

  useEffect(() => {
    if (!searchOpen) {
      setQuery('');
    }
  }, [searchOpen]);

  const go = (url: string) => {
    setSearchOpen(false);
    setQuery('');
    navigate(url);
  };

  return (
    <Modal
      open={searchOpen}
      onClose={() => setSearchOpen(false)}
      title={language === 'fa' ? 'جستجوی سراسری در سامانه پارس پولاد آقایی' : 'Global Site Search'}
      size="lg"
    >
      <div className="group relative" dir={language === 'fa' ? 'rtl' : 'ltr'}>
        <Search className="pointer-events-none absolute inset-s-4 top-1/2 h-5 w-5 -translate-y-1/2 text-(--theme-primary)" />
        <input
          type="text"
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={language === 'fa' ? 'نام پروژه، شماره قرارداد، محصول (مثل لاینر هنگر، سرچاهی، API 6FA)...' : 'Search projects, products, ISO certificates...'}
          className="w-full rounded-2xl border border-(--theme-input-border) bg-(--theme-input-bg) py-3.5 pe-12 ps-12 text-sm font-medium text-(--theme-input-text) shadow-xs outline-none placeholder:text-(--theme-placeholder) focus:border-(--theme-primary) focus:ring-4 focus:ring-(--theme-primary)/10"
          onKeyDown={(event) => {
            if (event.key === 'Enter' && results) {
              const first = results.projects[0] ? `/projects/${results.projects[0].slug}`
                : results.products[0] ? `/products/${results.products[0].slug}`
                : results.services[0] ? '/services'
                : results.licenses[0] ? '/licenses'
                : results.contracts[0] ? '/contracts'
                : results.machinery[0] ? '/machinery'
                : results.albums[0] ? `/albums/${results.albums[0].slug}`
                : results.articles[0] ? `/news/${results.articles[0].slug}`
                : results.pages[0] ? `/${results.pages[0].slug}`
                : results.faqs[0] ? '/faq'
                : null;
              if (first) go(first);
            }
          }}
        />
      </div>

      <div className="mt-4 max-h-[70vh] space-y-4 overflow-y-auto sm:max-h-96" dir={language === 'fa' ? 'rtl' : 'ltr'}>
        {loading && <div className="flex justify-center py-6 text-xs text-(--theme-text-muted)"><InlineLoader label={language === 'fa' ? 'در حال جستجو...' : 'Searching...'} /></div>}

        {!loading && results && (
          <>
            {results.projects.length > 0 && (
              <div>
                <h4 className="mb-2 flex items-center gap-1.5 rounded-lg border border-(--theme-primary)/20 bg-(--theme-primary)/8 px-2.5 py-2 text-xs font-bold text-(--theme-primary)">
                  <FolderKanban className="h-3.5 w-3.5" />
                  <span>{language === 'fa' ? 'پروژه‌ها' : 'Projects'}</span>
                </h4>
                <div className="space-y-1">
                  {results.projects.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => go(`/projects/${p.slug}`)}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-start text-sm text-(--theme-text) transition-colors hover:bg-(--theme-surface-muted)"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <SearchThumbnail image={p.image_url} alt={language === 'fa' ? p.title_fa : p.title_en} />
                        <SearchItemText
                          title={language === 'fa' ? p.title_fa : p.title_en}
                          description={language === 'fa' ? p.summary_fa : p.summary_en}
                          code={p.contract_number}
                        />
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {results.products.length > 0 && (
              <div>
                <h4 className="mb-2 flex items-center gap-1.5 rounded-lg border border-(--theme-primary)/20 bg-(--theme-primary)/8 px-2.5 py-2 text-xs font-bold text-(--theme-primary)">
                  <Package className="h-3.5 w-3.5" />
                  <span>{language === 'fa' ? 'محصولات و تجهیزات' : 'Products & Equipment'}</span>
                </h4>
                <div className="space-y-1">
                  {results.products.map((pr) => (
                    <button
                      key={pr.id}
                      type="button"
                      onClick={() => go(`/products/${pr.slug}`)}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-start text-sm text-(--theme-text) transition-colors hover:bg-(--theme-surface-muted)"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <SearchThumbnail image={pr.image_url} alt={language === 'fa' ? pr.name_fa : pr.name_en} />
                        <SearchItemText
                          title={language === 'fa' ? pr.name_fa : pr.name_en}
                          description={language === 'fa' ? pr.summary_fa : pr.summary_en}
                          code={pr.model_code}
                        />
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {results.services.length > 0 && (
              <div>
                <h4 className="mb-2 flex items-center gap-1.5 rounded-lg border border-(--theme-primary)/20 bg-(--theme-primary)/8 px-2.5 py-2 text-xs font-bold text-(--theme-primary)">
                  <Wrench className="h-3.5 w-3.5" />
                  <span>{language === 'fa' ? 'خدمات مهندسی' : 'Engineering Services'}</span>
                </h4>
                <div className="space-y-1">
                  {results.services.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => go('/services')}
                      className="block w-full rounded-lg px-3 py-2 text-start text-sm font-medium text-(--theme-text) transition-colors hover:bg-(--theme-surface-muted)"
                    >
                      <span className="flex items-center gap-2.5">
                        <SearchThumbnail image={s.image_url} alt={language === 'fa' ? s.title_fa : s.title_en} />
                        <SearchItemText
                          title={language === 'fa' ? s.title_fa : s.title_en}
                          description={language === 'fa' ? s.summary_fa : s.summary_en}
                        />
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {results.licenses.length > 0 && (
              <div>
                <h4 className="mb-2 flex items-center gap-1.5 rounded-lg border border-(--theme-primary)/20 bg-(--theme-primary)/8 px-2.5 py-2 text-xs font-bold text-(--theme-primary)">
                  <Award className="h-3.5 w-3.5" />
                  <span>{language === 'fa' ? 'گواهینامه‌ها و استانداردها' : 'Certificates & Standards'}</span>
                </h4>
                <div className="space-y-1">
                  {results.licenses.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => go('/licenses')}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-start text-sm text-(--theme-text) transition-colors hover:bg-(--theme-surface-muted)"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <SearchThumbnail image={l.image_url} alt={language === 'fa' ? l.title_fa : l.title_en} />
                        <SearchItemText
                          title={language === 'fa' ? l.title_fa : l.title_en}
                          description={l.category}
                          code={l.code}
                        />
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {results.contracts?.length > 0 && (
              <div>
                <h4 className="mb-2 flex items-center gap-1.5 rounded-lg border border-(--theme-primary)/20 bg-(--theme-primary)/8 px-2.5 py-2 text-xs font-bold text-(--theme-primary)">
                  <FileText className="h-3.5 w-3.5" />
                  <span>{language === 'fa' ? 'قراردادها' : 'Contracts'}</span>
                </h4>
                <div className="space-y-1">
                  {results.contracts.map((contract) => (
                    <button key={contract.id} type="button" onClick={() => go('/contracts')}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-start text-sm text-(--theme-text) transition-all hover:-translate-y-px hover:bg-(--theme-surface-muted)">
                        <span className="flex min-w-0 items-center gap-2.5">
                          <SearchThumbnail image={contract.image_url} alt={language === 'fa' ? contract.title_fa : contract.title_en} />
                          <SearchItemText
                            title={language === 'fa' ? contract.title_fa : contract.title_en}
                            description={language === 'fa' ? contract.scope_fa : contract.scope_en}
                            code={contract.contract_number}
                          />
                        </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {results.machinery?.length > 0 && (
              <div>
                <h4 className="mb-2 flex items-center gap-1.5 rounded-lg border border-(--theme-primary)/20 bg-(--theme-primary)/8 px-2.5 py-2 text-xs font-bold text-(--theme-primary)">
                  <Settings className="h-3.5 w-3.5" />
                  <span>{language === 'fa' ? 'ماشین‌آلات و تجهیزات' : 'Machinery'}</span>
                </h4>
                <div className="space-y-1">
                  {results.machinery.map((item) => (
                    <button key={item.id} type="button" onClick={() => go('/machinery')}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-start text-sm text-(--theme-text) transition-all hover:-translate-y-px hover:bg-(--theme-surface-muted)">
                        <span className="flex min-w-0 items-center gap-2.5">
                          <SearchThumbnail image={item.image_url} alt={language === 'fa' ? item.name_fa : item.name_en} />
                          <SearchItemText
                            title={language === 'fa' ? item.name_fa : item.name_en}
                            description={language === 'fa' ? item.location_fa : item.location_en}
                            code={item.asset_code || item.model}
                          />
                        </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {results.albums?.length > 0 && (
              <div>
                <h4 className="mb-2 flex items-center gap-1.5 rounded-lg border border-(--theme-primary)/20 bg-(--theme-primary)/8 px-2.5 py-2 text-xs font-bold text-(--theme-primary)">
                  <Images className="h-3.5 w-3.5" />
                  <span>{language === 'fa' ? 'آلبوم‌های تصاویر' : 'Photo albums'}</span>
                </h4>
                <div className="space-y-1">
                  {results.albums.map((album) => (
                    <button key={album.id} type="button" onClick={() => go(`/albums/${album.slug}`)}
                      className="block w-full rounded-xl px-3 py-2.5 text-start text-sm font-medium text-(--theme-text) transition-all hover:-translate-y-px hover:bg-(--theme-surface-muted)">
                        <span className="flex items-center gap-2.5">
                          <SearchThumbnail image={album.image_url} alt={language === 'fa' ? album.title_fa : album.title_en} />
                          <span>{language === 'fa' ? album.title_fa : album.title_en}</span>
                        </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {results.pages?.length > 0 && (
              <div>
                <h4 className="mb-2 flex items-center gap-1.5 rounded-lg border border-(--theme-primary)/20 bg-(--theme-primary)/8 px-2.5 py-2 text-xs font-bold text-(--theme-primary)">
                  <Building2 className="h-3.5 w-3.5" />
                  <span>{language === 'fa' ? 'صفحات سایت' : 'Website pages'}</span>
                </h4>
                <div className="space-y-1">
                  {results.pages.map((page) => (
                    <button key={page.id} type="button" onClick={() => go(`/${page.slug}`)}
                      className="block w-full rounded-xl px-3 py-2.5 text-start text-sm font-medium text-(--theme-text) transition-all hover:-translate-y-px hover:bg-(--theme-surface-muted)">
                        <span className="flex items-center gap-2.5">
                          <SearchThumbnail image={page.image_url} alt={language === 'fa' ? page.title_fa : page.title_en} />
                          <span>{language === 'fa' ? page.title_fa : page.title_en}</span>
                        </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {results.faqs?.length > 0 && (
              <div>
                <h4 className="mb-2 flex items-center gap-1.5 rounded-lg border border-(--theme-primary)/20 bg-(--theme-primary)/8 px-2.5 py-2 text-xs font-bold text-(--theme-primary)">
                  <HelpCircle className="h-3.5 w-3.5" />
                  <span>{language === 'fa' ? 'سوالات متداول' : 'FAQs'}</span>
                </h4>
                <div className="space-y-1">
                  {results.faqs.map((faq) => (
                    <button key={faq.id} type="button" onClick={() => go('/faq')}
                      className="block w-full rounded-xl px-3 py-2.5 text-start text-sm font-medium text-(--theme-text) transition-all hover:-translate-y-px hover:bg-(--theme-surface-muted)">
                        <span className="flex items-center gap-2.5">
                          <SearchThumbnail image={faq.image_url} alt={language === 'fa' ? faq.question_fa : faq.question_en} />
                          <span>{language === 'fa' ? faq.question_fa : faq.question_en}</span>
                        </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {results.articles.length > 0 && (
              <div>
                <h4 className="mb-2 flex items-center gap-1.5 rounded-lg border border-(--theme-primary)/20 bg-(--theme-primary)/8 px-2.5 py-2 text-xs font-bold text-(--theme-primary)">
                  <FileText className="h-3.5 w-3.5" />
                  <span>{language === 'fa' ? 'مقالات فنی و اخبار' : 'Technical Articles & News'}</span>
                </h4>
                <div className="space-y-1">
                  {results.articles.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => go(`/news/${a.slug}`)}
                      className="block w-full rounded-lg px-3 py-2 text-start text-sm font-medium text-(--theme-text) transition-colors hover:bg-(--theme-surface-muted)"
                    >
                      <span className="flex items-center gap-2.5">
                        <SearchThumbnail image={a.image_url} alt={language === 'fa' ? a.title_fa : a.title_en} />
                        <span>{language === 'fa' ? a.title_fa : a.title_en}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {results.projects.length +
              results.products.length +
              results.services.length +
              results.articles.length +
              results.licenses.length +
              (results.contracts?.length || 0) +
              (results.machinery?.length || 0) +
              (results.albums?.length || 0) +
              (results.pages?.length || 0) +
              (results.faqs?.length || 0) ===
              0 && (
              <p className="py-8 text-center text-sm text-(--theme-text-muted)">
                {language === 'fa' ? `نتیجه‌ای برای «${query}» یافت نشد.` : `No results found for "${query}".`}
              </p>
            )}
          </>
        )}
      </div>
    </Modal>
  );
};
