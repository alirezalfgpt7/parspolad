import React, { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowRight, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ApiError, apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import type { Article } from '../../types/index.ts';
import { SeoHead } from '../../components/common/SeoHead.tsx';
import { Breadcrumb } from '../../components/ui/Breadcrumb.tsx';
import { Pagination } from '../../components/ui/Pagination.tsx';
import { ZeroBrokenImage } from '../../components/ui/ZeroBrokenImage.tsx';
import { SelfHostedCaptcha } from '../../components/forms/SelfHostedCaptcha.tsx';
import { PublicHoneypotField } from '../../components/forms/PublicHoneypotField.tsx';
import { sanitizeHtml } from '../../utils/sanitizeHtml.ts';
import { InlineLoader } from '../../components/common/InlineLoader.tsx';
import { CmsPageIntro } from '../../components/common/CmsPageIntro.tsx';
import { getArticleImageObjectFit } from '../../utils/articleImageFit.ts';
import { SearchableSelect } from '../../components/ui/SearchableSelect.tsx';
import { NewsArticleCard } from '../../components/public/NewsArticleCard.tsx';
import { usePublicListingLimit } from '../../hooks/usePublicListingLimit.ts';
import { localizedText } from '../../utils/i18n.ts';

interface ArticleCategoryOption {
  id: number;
  slug: string;
  name_fa: string;
  name_en: string;
}

interface ArticleComment {
  id: number;
  parent_id?: number | null;
  author_name: string;
  body: string;
  created_at: string;
  replies?: ArticleComment[];
}

interface CommentFormValues {
  author_name: string;
  body: string;
  captcha: string;
  website?: string;
}

export const NewsPage: React.FC = () => {
  const { slug } = useParams();
  const { language, bootstrap } = useAppStore();
  const text = (fa: string, en: string) => language === 'fa' ? fa : en;
  const addToast = useAppStore((s) => s.addToast);
  const perPage = usePublicListingLimit('articles');
  const [articles, setArticles] = useState<Article[]>([]);
  const [articleCategories, setArticleCategories] = useState<ArticleCategoryOption[]>([]);
  const [category, setCategory] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [articlesLoading, setArticlesLoading] = useState(true);
  const [articlesError, setArticlesError] = useState('');
  const [articlePage, setArticlePage] = useState(1);
  const [articleLastPage, setArticleLastPage] = useState(1);
  const [single, setSingle] = useState<Article | null>(null);
  const [singleLoading, setSingleLoading] = useState(false);
  const [singleNotFound, setSingleNotFound] = useState(false);
  const [singleLoadError, setSingleLoadError] = useState('');
  const [comments, setComments] = useState<ArticleComment[]>([]);
  const [replyTo, setReplyTo] = useState<ArticleComment | null>(null);
  const [commentsPage, setCommentsPage] = useState(1);
  const [commentsLastPage, setCommentsLastPage] = useState(1);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsError, setCommentsError] = useState('');
  const [captchaKey, setCaptchaKey] = useState('');
  const [captchaRefreshToken, setCaptchaRefreshToken] = useState(0);
  const commentSchema = useMemo(() => z.object({
    author_name: z.string().min(2, text('نام خود را وارد کنید', 'Enter your name')).max(120),
    body: z.string()
      .max(1000, text('متن دیدگاه حداکثر ۱۰۰۰ کاراکتر باشد', 'Comments must be 1,000 characters or fewer'))
      .refine((value) => value.trim().length > 0, text('متن دیدگاه را وارد کنید', 'Enter your comment')),
    captcha: z.string().min(1, text('کد امنیتی را وارد کنید', 'Enter the security code')),
    website: z.string().optional(),
  }), [language]);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CommentFormValues>({
    resolver: zodResolver(commentSchema),
    defaultValues: { captcha: '', website: '' },
  });

  const refreshCaptcha = () => {
    setCaptchaKey('');
    setCaptchaRefreshToken((token) => token + 1);
    setValue('captcha', '', { shouldValidate: false });
  };

  useEffect(() => {
    if (slug) return;
    let active = true;
    apiRequest<{ data: ArticleCategoryOption[] }>('/articles/filters')
      .then((response) => {
        if (active) setArticleCategories(response.data);
      })
      .catch((error: unknown) => {
        if (active) {
          addToast('error', error instanceof Error ? error.message : 'دریافت دسته‌های اخبار ناموفق بود.');
        }
      });

    return () => {
      active = false;
    };
  }, [slug, addToast]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setArticlePage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;

    if (slug) {
      setSingle(null);
      setSingleLoading(true);
      setSingleNotFound(false);
      setSingleLoadError('');
      setComments([]);
      setReplyTo(null);
      setCommentsError('');
      setCommentsPage(1);
      reset();
      apiRequest<{ data: Article }>(`/articles/${slug}`)
        .then((r) => {
          if (active) setSingle(r.data);
        })
        .catch((error: unknown) => {
          if (!active) return;
          if (error instanceof ApiError && error.status === 404) {
            setSingleNotFound(true);
            return;
          }
          const message = error instanceof Error ? error.message : 'دریافت مقاله ناموفق بود.';
          setSingleLoadError(message);
          addToast('error', message);
        })
        .finally(() => {
          if (active) setSingleLoading(false);
        });
    } else {
      setSingle(null);
      setSingleLoading(false);
      setSingleNotFound(false);
      setSingleLoadError('');
      setCommentsLoading(false);
    }

    return () => {
      active = false;
    };
  }, [slug, reset, addToast]);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setCommentsLoading(true);
    setCommentsError('');
    apiRequest<{ data: ArticleComment[]; meta: { last_page: number } }>(
      `/articles/${slug}/comments?page=${commentsPage}&per_page=20`,
    )
      .then((response) => {
        if (active) {
          setComments(response.data);
          setCommentsLastPage(response.meta.last_page);
        }
      })
      .catch(() => {
        if (active) setCommentsError(text('دریافت دیدگاه‌ها با خطا روبه‌رو شد.', 'Could not load comments.'));
      })
      .finally(() => {
        if (active) setCommentsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, commentsPage]);

  useEffect(() => {
    if (slug) return;
    let active = true;
    const query = new URLSearchParams({ page: String(articlePage), per_page: String(perPage) });
    if (search) query.set('q', search);
    if (category) query.set('category', category);
    setArticlesLoading(true);
    setArticlesError('');
    const timer = window.setTimeout(() => {
      apiRequest<{ data: Article[]; meta: { last_page: number } }>(`/articles?${query.toString()}`)
        .then((response) => {
          if (active) {
            setArticles(response.data);
            setArticleLastPage(response.meta.last_page);
          }
        })
        .catch((error: unknown) => {
          if (active) {
            const message = error instanceof Error ? error.message : 'دریافت فهرست مقالات ناموفق بود.';
            setArticlesError(message);
            addToast('error', message);
          }
        })
        .finally(() => {
          if (active) setArticlesLoading(false);
        });
    }, 200);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [slug, articlePage, category, search, perPage, addToast]);

  const categoryOptions = useMemo(
    () => [
      { value: '', label: language === 'fa' ? 'همهٔ دسته‌ها' : 'All categories' },
      ...articleCategories.map((item) => ({
        value: item.slug,
        label: localizedText(language, item.name_fa, item.name_en),
      })),
    ],
    [articleCategories, language],
  );

  const hasActiveFilters = Boolean(searchInput.trim() || category);
  const resetArticleFilters = () => {
    setSearchInput('');
    setSearch('');
    setCategory('');
    setArticlePage(1);
  };

  const submitComment = async (data: CommentFormValues) => {
    if (!slug) return;

    try {
      await apiRequest(`/articles/${slug}/comments`, {
        method: 'POST',
        body: JSON.stringify({ ...data, parent_id: replyTo?.id ?? null, captcha_key: captchaKey }),
      });
      reset();
      setReplyTo(null);
      refreshCaptcha();
      addToast('success', replyTo
        ? 'پاسخ شما پس از بررسی مدیر منتشر خواهد شد.'
        : 'دیدگاه شما پس از بررسی مدیر منتشر خواهد شد.');
    } catch (error) {
      refreshCaptcha();
      addToast('error', error instanceof Error ? error.message : 'ارسال دیدگاه ناموفق بود.');
    }
  };

  if (slug && singleNotFound) return <Navigate to="/404" replace />;
  if (slug && (singleLoading || !single)) {
    return <div className="mx-auto max-w-4xl px-4 py-16 text-center"><InlineLoader label={language === 'fa' ? 'در حال دریافت مقاله...' : 'Loading article...'} /></div>;
  }
  if (slug && singleLoadError) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p role="alert" className="text-sm text-red-600">{singleLoadError}</p>
        <Link to="/news" className="mt-5 inline-flex rounded-xl border border-(--theme-border) px-4 py-2 text-sm font-semibold text-(--theme-link)">
          {language === 'fa' ? 'بازگشت به اخبار و مقالات' : 'Back to news'}
        </Link>
      </main>
    );
  }
  if (slug && single) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <SeoHead
          title={localizedText(language, single.title_fa, single.title_en)}
          description={localizedText(language, single.excerpt_fa, single.excerpt_en)}
          image={single.cover_image}
          language={language}
          openGraphType="article"
          structuredData={{
            '@type': 'Article',
            headline: localizedText(language, single.title_fa, single.title_en),
            description: localizedText(language, single.excerpt_fa, single.excerpt_en),
            image: single.cover_image,
            datePublished: single.published_at,
            author: { '@type': 'Organization', name: bootstrap?.company?.name_fa || 'پارس پولاد آقایی' },
          }}
        />
        <Breadcrumb items={[{ label: text('اخبار و مقالات', 'News & articles'), to: '/news' }, { label: localizedText(language, single.title_fa, single.title_en) }]} />
        <article className="overflow-hidden rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) shadow-(--theme-card-shadow)">
          <div className="h-72 bg-(--theme-surface-muted)">
            <ZeroBrokenImage
              src={single.cover_image}
              alt={localizedText(language, single.title_fa, single.title_en)}
              className="h-full w-full"
              style={{ objectFit: getArticleImageObjectFit(single.image_fit), objectPosition: 'center' }}
            />
          </div>
          <div className="p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2 text-xs text-(--theme-text-muted) tabular-nums">
              <span>{localizedText(language, single.category_fa, single.category_en)}</span>
              <span>·</span>
              <span>{single.published_at}</span>
              <span>·</span>
              <span>{localizedText(language, single.author_fa, single.author_en)}</span>
              <span>·</span>
              <span>زمان مطالعه: {single.read_minutes} دقیقه</span>
            </div>
            <h1 className="mt-3 text-2xl font-extrabold text-(--theme-text)">
              {localizedText(language, single.title_fa, single.title_en)}
            </h1>
            <div
              className="cms-rich-content mt-6 max-w-none text-sm text-(--theme-text-muted)"
              dangerouslySetInnerHTML={{ __html: sanitizeHtml(localizedText(language, single.content_fa, single.content_en)) }}
            />
            <section className="mt-10 border-t border-(--theme-border) pt-8">
              <h2 className="text-lg font-bold text-(--theme-text)">دیدگاه‌ها</h2>
              <p className="mt-1 text-xs text-(--theme-text-muted)">دیدگاه‌ها پس از بررسی مدیر نمایش داده می‌شوند.</p>
              {commentsLoading ? (
                <div className="mt-5 text-sm text-(--theme-text-muted)"><InlineLoader label="در حال بارگذاری دیدگاه‌ها..." /></div>
              ) : commentsError ? (
                <p role="alert" className="mt-5 text-sm text-red-600">{commentsError}</p>
              ) : comments.length === 0 ? (
                <p className="mt-5 text-sm text-(--theme-text-muted)">هنوز دیدگاهی برای این مقاله ثبت نشده است.</p>
              ) : (
                <div className="relative mt-6 space-y-5 before:absolute before:inset-y-4 before:right-3 before:w-px before:bg-(--theme-border)">
                  {comments.map((comment) => (
                    <div key={comment.id} className="relative pe-10">
                      <span aria-hidden="true" className="absolute right-0 top-5 z-10 h-6 w-6 rounded-full border-4 border-(--theme-surface) bg-(--theme-primary) shadow-sm" />
                      <article className="rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-4 shadow-(--theme-card-shadow) sm:p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-sm font-bold text-(--theme-text)">{comment.author_name}</h3>
                          <time className="text-[11px] text-(--theme-text-muted)">
                            {new Date(comment.created_at).toLocaleDateString(language === 'fa' ? 'fa-IR' : 'en-US')}
                          </time>
                        </div>
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-(--theme-text-muted)">
                          {comment.body}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setReplyTo(comment);
                            document.getElementById('comment-body')?.focus();
                          }}
                          className="mt-3 text-xs font-bold text-(--theme-primary-ink) hover:underline"
                        >
                          پاسخ به این دیدگاه
                        </button>
                      </article>
                      {comment.replies?.map((reply) => (
                        <article key={reply.id} className="ms-5 mt-3 rounded-2xl border border-(--theme-primary)/20 bg-(--theme-primary)/8 p-4 sm:ms-8">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="text-xs font-bold text-(--theme-text)">{reply.author_name}</h4>
                            <time className="text-[11px] text-(--theme-text-muted)">
                              {new Date(reply.created_at).toLocaleDateString(language === 'fa' ? 'fa-IR' : 'en-US')}
                            </time>
                          </div>
                          <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-(--theme-text-muted)">
                            {reply.body}
                          </p>
                        </article>
                      ))}
                    </div>
                  ))}
                </div>
              )}
              {comments.length > 0 && (
                <Pagination page={commentsPage} lastPage={commentsLastPage} onChange={setCommentsPage} />
              )}

              <form onSubmit={handleSubmit(submitComment)} className="relative mt-8 space-y-4 rounded-2xl border border-(--theme-border) bg-(--theme-surface-muted) p-4 sm:p-5">
                <PublicHoneypotField registration={register('website')} />
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-(--theme-text)">{replyTo ? text(`پاسخ به ${replyTo.author_name}`, `Reply to ${replyTo.author_name}`) : text('ثبت دیدگاه', 'Leave a comment')}</h3>
                    <p className="mt-1 text-[11px] text-(--theme-text-muted)">{text('دیدگاه یا پاسخ شما پس از تأیید مدیر نمایش داده می‌شود.', 'Your comment or reply will appear after moderator approval.')}</p>
                  </div>
                  {replyTo && (
                    <button type="button" onClick={() => setReplyTo(null)} className="text-xs font-semibold text-(--theme-text-muted) hover:text-(--theme-primary-ink)">
                      {text('لغو پاسخ', 'Cancel reply')}
                    </button>
                  )}
                </div>
                <div>
                  <label htmlFor="comment-author" className="mb-1 block text-xs font-medium text-(--theme-text)">{text('نام شما', 'Your name')}</label>
                  <input
                    {...register('author_name')}
                    id="comment-author"
                    maxLength={120}
                    className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)"
                  />
                  {errors.author_name && <p className="mt-1 text-xs text-red-600">{errors.author_name.message}</p>}
                </div>
                <div>
                  <label htmlFor="comment-body" className="mb-1 block text-xs font-medium text-(--theme-text)">{text('متن دیدگاه', 'Comment')}</label>
                  <textarea
                    {...register('body')}
                    id="comment-body"
                    rows={4}
                    maxLength={1000}
                    className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)"
                  />
                  {errors.body && <p className="mt-1 text-xs text-red-600">{errors.body.message}</p>}
                </div>
                <SelfHostedCaptcha
                  registration={register('captcha')}
                  refreshToken={captchaRefreshToken}
                  onKeyChange={setCaptchaKey}
                  onRefresh={refreshCaptcha}
                  error={errors.captcha?.message}
                />
                <button
                  type="submit"
                  disabled={isSubmitting || !captchaKey}
                  className="rounded-xl bg-(--theme-btn-bg) px-5 py-2.5 text-sm font-semibold text-(--theme-btn-text) transition hover:bg-(--theme-btn-hover) disabled:opacity-60"
                >
                  {isSubmitting
                    ? text('در حال ارسال...', 'Submitting...')
                    : replyTo ? text('ارسال پاسخ', 'Send reply') : text('ارسال دیدگاه', 'Post comment')}
                </button>
              </form>
            </section>
            <Link to="/news" className="mt-8 inline-flex items-center gap-1.5 text-xs font-semibold text-(--theme-link) hover:underline">
              <ArrowRight className="h-3.5 w-3.5" />
              <span>{text('بازگشت به فهرست مقالات', 'Back to articles')}</span>
            </Link>
          </div>
        </article>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <CmsPageIntro slug="news" className="mb-8" />
      <div
        id="news-list"
        className="grid items-start gap-5 lg:grid-cols-[17rem_minmax(0,1fr)]"
        dir={language === 'fa' ? 'rtl' : 'ltr'}
      >
        <aside className="min-w-0 lg:sticky lg:top-6 lg:self-start">
          <section className="rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-4 shadow-(--theme-card-shadow) sm:p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-sm font-bold text-(--theme-text)">
                <SlidersHorizontal className="h-4 w-4 text-(--theme-primary-ink)" aria-hidden="true" />
                {language === 'fa' ? 'جستجو و فیلتر اخبار' : 'News search & filters'}
              </h2>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetArticleFilters}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-(--theme-primary-ink) transition hover:bg-(--theme-surface-muted)"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  {language === 'fa' ? 'پاک‌کردن' : 'Clear'}
                </button>
              )}
            </div>
            <div className="space-y-3">
              <div>
                <label htmlFor="news-search" className="mb-1.5 block text-xs font-medium text-(--theme-text-muted)">
                  {language === 'fa' ? 'جستجوی عنوان یا متن مقاله' : 'Search title or article text'}
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute inset-s-3 top-1/2 h-4 w-4 -translate-y-1/2 text-(--theme-placeholder)" aria-hidden="true" />
                  <input
                    id="news-search"
                    type="search"
                    value={searchInput}
                    onChange={(event) => {
                      setSearchInput(event.target.value);
                      setArticlePage(1);
                    }}
                    placeholder={language === 'fa' ? 'جستجو...' : 'Search...'}
                    className="h-10.5 w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) pe-3 ps-9 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) focus:border-(--theme-primary) focus:outline-none"
                  />
                </div>
              </div>
              <SearchableSelect
                label={language === 'fa' ? 'دسته‌بندی' : 'Category'}
                options={categoryOptions}
                value={category}
                onChange={(value) => {
                  setCategory(value);
                  setArticlePage(1);
                }}
                placeholder={language === 'fa' ? 'همهٔ دسته‌ها' : 'All categories'}
                allowClear
              />
            </div>
          </section>
        </aside>

        <section className="min-w-0" aria-busy={articlesLoading}>
          {articlesLoading ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: perPage }, (_, index) => (
                <div key={index} className="h-[25rem] animate-pulse rounded-2xl bg-(--theme-surface-muted)" />
              ))}
            </div>
          ) : articlesError ? (
            <div role="alert" className="rounded-2xl border border-red-500/20 bg-(--theme-card-surface) p-6 text-sm text-red-600">
              {articlesError}
            </div>
          ) : articles.length === 0 ? (
            <div className="rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-12 text-center text-sm text-(--theme-text-muted) shadow-(--theme-card-shadow)">
              {language === 'fa' ? 'مقاله‌ای با این جستجو و فیلترها پیدا نشد.' : 'No articles match these search and filter options.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-2 xl:grid-cols-3">
              {articles.map((article) => (
                <NewsArticleCard key={article.id} article={article} language={language} />
              ))}
            </div>
          )}
          {!articlesLoading && !articlesError && (
            <Pagination page={articlePage} lastPage={articleLastPage} onChange={setArticlePage} />
          )}
        </section>
      </div>
    </div>
  );
};
