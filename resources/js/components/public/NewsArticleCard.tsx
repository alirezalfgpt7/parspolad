import React, { useEffect, useRef, useState } from 'react';
import { Clock3, RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Article, Language } from '../../types/index.ts';
import { ZeroBrokenImage } from '../ui/ZeroBrokenImage.tsx';
import { getArticleImageObjectFit } from '../../utils/articleImageFit.ts';
import { localizedText } from '../../utils/i18n.ts';
import '../effects/FlipCard.css';

interface NewsArticleCardProps {
  article: Article;
  language: Language;
}

export const NewsArticleCard: React.FC<NewsArticleCardProps> = ({ article, language }) => {
  const [flipped, setFlipped] = useState(false);
  const previousFlipped = useRef(false);
  const frontToggleRef = useRef<HTMLButtonElement>(null);
  const backToggleRef = useRef<HTMLButtonElement>(null);
  const isPersian = language === 'fa';
  const title = localizedText(language, article.title_fa, article.title_en);
  const excerpt = localizedText(language, article.excerpt_fa, article.excerpt_en);
  const category = localizedText(language, article.category_fa, article.category_en);

  useEffect(() => {
    if (previousFlipped.current === flipped) return;
    (flipped ? backToggleRef : frontToggleRef).current?.focus({ preventScroll: true });
    previousFlipped.current = flipped;
  }, [flipped]);

  return (
    <article className="h-full">
      <div
        className="flip-card-container interactive-flip-card news-article-card-flip group/flip h-full"
        data-flipped={flipped ? 'true' : 'false'}
        onPointerEnter={(event) => {
          if (event.pointerType === 'mouse') setFlipped(true);
        }}
        onPointerLeave={(event) => {
          if (event.pointerType === 'mouse') setFlipped(false);
        }}
      >
        <div className="flip-card h-full min-h-[25rem]">
          <div className="flip-card-face flip-card-face--front border border-(--theme-card-border) bg-(--theme-card-surface) shadow-(--theme-card-shadow)">
            <div className="h-48 overflow-hidden bg-(--theme-surface-muted)">
              <ZeroBrokenImage
                src={article.cover_image}
                alt={title}
                className="h-full w-full transition-transform duration-500 group-hover/flip:scale-105"
                style={{ objectFit: getArticleImageObjectFit(article.image_fit), objectPosition: 'center' }}
              />
            </div>
            <div className="flex flex-1 flex-col p-5">
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-(--theme-text-muted) tabular-nums">
                <span className="truncate">{category}</span>
                <span aria-hidden="true">·</span>
                <time>{article.published_at}</time>
              </div>
              <h2 className="mt-2 line-clamp-2 text-base font-bold leading-7 text-(--theme-text)">
                {title}
              </h2>
              <p className="mt-2 line-clamp-2 text-xs leading-5 text-(--theme-text-muted)">
                {excerpt}
              </p>
              <button
                ref={frontToggleRef}
                type="button"
                aria-expanded={flipped}
                onClick={() => setFlipped(true)}
                className="mt-auto inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border border-(--theme-border) px-3 py-2 text-xs font-semibold text-(--theme-primary-ink) transition-colors hover:bg-(--theme-surface-muted) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--theme-primary-ink)"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                {isPersian ? 'مشاهدهٔ جزئیات مقاله' : 'Read article details'}
              </button>
            </div>
          </div>

          <div className="flip-card-face flip-card-face--back border border-(--theme-card-border) bg-(--theme-surface-muted) p-5">
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-(--theme-text-muted)">
              {category && (
                <span className="rounded-full bg-(--theme-card-surface) px-2.5 py-1">{category}</span>
              )}
              <span className="inline-flex items-center gap-1 rounded-full bg-(--theme-card-surface) px-2.5 py-1">
                <Clock3 className="h-3 w-3" aria-hidden="true" />
                {isPersian ? `${article.read_minutes} دقیقه مطالعه` : `${article.read_minutes} min read`}
              </span>
            </div>

            <h2 className="mt-3 line-clamp-3 text-sm font-bold leading-6 text-(--theme-text)">
              {title}
            </h2>
            <p className="mt-2 line-clamp-4 text-xs leading-6 text-(--theme-text-muted)">
              {excerpt}
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-(--theme-border) pt-3 text-[11px] text-(--theme-text-muted)">
              {localizedText(language, article.author_fa, article.author_en) && (
                <span>{isPersian ? 'نویسنده' : 'Author'}: {localizedText(language, article.author_fa, article.author_en)}</span>
              )}
              <time>{article.published_at}</time>
            </div>
            <div className="mt-auto flex gap-2 pt-3">
              <button
                ref={backToggleRef}
                type="button"
                onClick={() => setFlipped(false)}
                aria-label={isPersian ? 'بازگشت به تصویر' : 'Back to image'}
                className="inline-flex min-h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-(--theme-border) text-(--theme-text-muted) transition-colors hover:bg-(--theme-card-surface) hover:text-(--theme-text) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--theme-primary-ink)"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
              <Link
                to={`/news/${article.slug}`}
                className="inline-flex min-h-10 flex-1 items-center justify-center rounded-lg bg-(--theme-primary) px-3 py-2 text-xs font-semibold text-(--theme-primary-foreground) transition-colors hover:bg-(--theme-primary-hover) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--theme-primary-ink)"
              >
                {isPersian ? 'خواندن مقاله' : 'Read article'}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
};
