import React, { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowRight, Download, Lock } from 'lucide-react';
import { ApiError, apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import type { Product } from '../../types/index.ts';
import { SeoHead } from '../../components/common/SeoHead.tsx';
import { Breadcrumb } from '../../components/ui/Breadcrumb.tsx';
import { PagePreloader } from '../../components/common/PagePreloader.tsx';
import { MediaGallery } from '../../components/common/MediaGallery.tsx';
import { localizedText, specLabel } from '../../utils/i18n.ts';

export const ProductDetailPage: React.FC = () => {
  const { slug } = useParams();
  const { bootstrap, language, user } = useAppStore();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    setProduct(null);
    setLoadError('');
    setNotFound(false);
    setLoading(true);

    if (!slug) {
      setLoadError(language === 'fa' ? 'شناسه محصول معتبر نیست.' : 'Invalid product identifier.');
      setLoading(false);
      return () => {
        active = false;
      };
    }

    apiRequest<{ data: Product }>(`/products/${encodeURIComponent(slug)}`)
      .then(({ data }) => {
        if (active) setProduct(data);
      })
      .catch((error: unknown) => {
        if (!active) return;
        console.error('Could not load product details:', error);
        if (error instanceof ApiError && error.status === 404) {
          setNotFound(true);
          return;
        }
        setLoadError(
          language === 'fa' ? 'دریافت اطلاعات محصول ناموفق بود.' : 'Could not load product details.',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, language]);

  if (loading) {
    return <PagePreloader label={language === 'fa' ? 'در حال دریافت اطلاعات محصول...' : 'Loading product details...'} />;
  }

  if (notFound) return <Navigate to="/404" replace />;

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <div className="rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-8 shadow-(--theme-card-shadow)">
          <h1 className="text-xl font-extrabold text-(--theme-text)">
            {loadError || (language === 'fa' ? 'محصول در دسترس نیست.' : 'Product unavailable.')}
          </h1>
          <Link
            to="/products"
            className="mt-6 inline-flex items-center gap-2 rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) px-4 py-2.5 text-sm font-semibold text-(--theme-text) transition-colors hover:border-(--theme-primary-ink) hover:text-(--theme-primary-ink)"
          >
            <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            {language === 'fa' ? 'بازگشت به محصولات' : 'Back to products'}
          </Link>
        </div>
      </div>
    );
  }

  const name = localizedText(language, product.name_fa, product.name_en);
  const summary = localizedText(language, product.summary_fa, product.summary_en);
  const specs = language === 'fa' ? product.specs || {} : product.specs_en || product.specs || {};
  const direction = language === 'fa' ? 'rtl' : 'ltr';
  const brandName = localizedText(language, bootstrap?.company?.name_fa, bootstrap?.company?.name_en)
    || (language === 'fa' ? 'پارس پولاد آقایی' : 'Pars Poolad Aghaee');

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <SeoHead
        title={name}
        description={summary}
        image={product.image_url}
        canonicalUrl={`/products/${product.slug}`}
        language={language}
        openGraphType="product"
        structuredData={{
          '@type': 'Product',
          name,
          description: summary,
          image: product.image_url,
          sku: product.model_code || undefined,
          category: localizedText(language, product.category_fa, product.category_en),
          brand: { '@type': 'Brand', name: brandName },
        }}
      />
      <Breadcrumb
        items={[
          { label: language === 'fa' ? 'محصولات' : 'Products', to: '/products' },
          { label: name },
        ]}
      />

      <article
        dir={direction}
        className="grid gap-8 rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-5 shadow-(--theme-card-shadow) md:grid-cols-2 md:p-8"
      >
        <MediaGallery
          coverImage={product.image_url}
          images={product.images}
          videos={product.videos}
          alt={name}
          frameClassName="flex min-h-72 items-center justify-center rounded-xl bg-(--theme-surface-muted) p-5 md:min-h-[28rem]"
          imageClassName="max-h-[28rem] w-full object-contain"
        />
        <div className="flex flex-col">
          <p className="text-sm font-semibold text-(--theme-primary-ink)">
            {localizedText(language, product.category_fa, product.category_en)}
          </p>
          <h1 className="mt-2 text-2xl font-extrabold leading-relaxed text-(--theme-text) sm:text-3xl">
            {name}
          </h1>
          <div className="mt-3 flex flex-wrap gap-3 text-xs text-(--theme-text-muted)">
            {product.model_code && <span>{language === 'fa' ? 'مدل' : 'Model'}: {product.model_code}</span>}
            {product.standard && <span>{language === 'fa' ? 'استاندارد' : 'Standard'}: {product.standard}</span>}
            {product.pressure_rating && <span>{language === 'fa' ? 'فشار کاری' : 'Pressure rating'}: {product.pressure_rating}</span>}
          </div>
          {summary && (
            <p className="mt-6 text-justify text-sm leading-8 text-(--theme-text-muted)">
              {summary}
            </p>
          )}

          {Object.keys(specs).length > 0 && (
            <dl className="mt-6 space-y-2 border-t border-(--theme-border) pt-4 text-sm">
              {Object.entries(specs).map(([label, value]) => (
                <div key={label} className="flex items-start justify-between gap-4">
                  <dt className="text-start text-(--theme-text-muted)">{specLabel(language, label)}</dt>
                  <dd className="min-w-0 flex-1 text-justify font-semibold text-(--theme-text)">{value}</dd>
                </div>
              ))}
            </dl>
          )}

          {(product.documents?.length ?? 0) > 0 && (
            <section className="mt-6 border-t border-(--theme-border) pt-4">
              <h2 className="text-sm font-bold text-(--theme-text)">
                {language === 'fa' ? 'مستندات محصول' : 'Product documents'}
              </h2>
              <div className="mt-3 space-y-2">
                {product.documents?.map((document, index) => {
                  const label = localizedText(language, document.title_fa, document.title_en);
                  if (document.requires_auth && !user) {
                    return (
                      <Link
                        key={document.id ?? `${document.file_url}-${index}`}
                        to="/login"
                        className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs font-semibold text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
                      >
                        <span>{label} · {language === 'fa' ? 'فقط کاربران واردشده' : 'Registered users only'}</span>
                        <Lock className="h-4 w-4 shrink-0" />
                      </Link>
                    );
                  }
                  if (!document.file_url) {
                    return (
                      <span
                        key={document.id ?? `${label}-${index}`}
                        className="flex items-center justify-between rounded-xl border border-(--theme-border) px-4 py-3 text-xs text-(--theme-text-muted)"
                      >
                        <span>{label} · {language === 'fa' ? 'فایل در دسترس نیست' : 'File unavailable'}</span>
                        <Lock className="h-4 w-4 shrink-0" />
                      </span>
                    );
                  }
                  return (
                    <a
                      key={document.id ?? `${document.file_url}-${index}`}
                      href={document.file_url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) px-4 py-3 text-xs font-semibold text-(--theme-text) transition hover:border-(--theme-primary-ink) hover:text-(--theme-primary-ink)"
                    >
                      <span>{label} · {document.file_type}</span>
                      <Download className="h-4 w-4 shrink-0 text-(--theme-primary-ink)" />
                    </a>
                  );
                })}
              </div>
            </section>
          )}

          <div className="mt-auto flex flex-wrap gap-3 pt-8">
            <Link
              to="/products"
              className="inline-flex items-center gap-2 rounded-xl border border-(--theme-border) px-4 py-2.5 text-sm font-semibold text-(--theme-text) transition-colors hover:border-(--theme-primary-ink) hover:text-(--theme-primary-ink)"
            >
              <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              {language === 'fa' ? 'همه محصولات' : 'All products'}
            </Link>
            {product.catalog_url && (
              <a
                href={product.catalog_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-(--theme-primary) px-4 py-2.5 text-sm font-semibold text-(--theme-primary-foreground) transition-colors hover:bg-(--theme-primary-hover)"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                {language === 'fa' ? 'دریافت کاتالوگ فنی' : 'Download technical catalog'}
              </a>
            )}
          </div>
        </div>
      </article>
    </main>
  );
};
