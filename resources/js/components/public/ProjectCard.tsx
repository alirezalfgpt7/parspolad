import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Language, Project } from '../../types/index.ts';
import { ZeroBrokenImage } from '../ui/ZeroBrokenImage.tsx';
import { localizedText } from '../../utils/i18n.ts';
import '../effects/FlipCard.css';

interface ProjectCardProps {
  project: Project;
  language: Language;
}

const PROJECT_STATUS_LABELS: Record<Project['status'], { fa: string; en: string }> = {
  completed: { fa: 'تکمیل‌شده', en: 'Completed' },
  in_progress: { fa: 'در حال اجرا', en: 'In progress' },
  planned: { fa: 'در برنامه‌ریزی', en: 'Planned' },
  contracted: { fa: 'قراردادشده', en: 'Contracted' },
};

export const ProjectCard: React.FC<ProjectCardProps> = ({ project, language }) => {
  const [flipped, setFlipped] = useState(false);
  const previousFlipped = useRef(false);
  const frontToggleRef = useRef<HTMLButtonElement>(null);
  const backToggleRef = useRef<HTMLButtonElement>(null);
  const isPersian = language === 'fa';
  const title = localizedText(language, project.title_fa, project.title_en);
  const summary = localizedText(language, project.summary_fa, project.summary_en);
  const category = localizedText(language, project.category?.name_fa, project.category?.name_en);
  const client = localizedText(language, project.client_name_fa, project.client_name_en);
  const location = localizedText(language, project.location_fa, project.location_en);
  const contractType = localizedText(language, project.contract_type_fa, project.contract_type_en);

  useEffect(() => {
    if (previousFlipped.current === flipped) return;
    (flipped ? backToggleRef : frontToggleRef).current?.focus({ preventScroll: true });
    previousFlipped.current = flipped;
  }, [flipped]);

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) shadow-(--theme-card-shadow) transition-shadow hover:shadow-(--theme-card-shadow-hover)">
      <div
        className="flip-card-container interactive-flip-card project-card-flip h-[25rem]"
        data-flipped={flipped ? 'true' : 'false'}
        onPointerEnter={(event) => {
          if (event.pointerType === 'mouse') setFlipped(true);
        }}
        onPointerLeave={(event) => {
          if (event.pointerType === 'mouse') setFlipped(false);
        }}
      >
        <div className="flip-card h-full min-h-[25rem]">
          <div className="flip-card-face flip-card-face--front bg-(--theme-card-surface)">
            <div className="h-52 overflow-hidden bg-(--theme-surface-muted)">
              <ZeroBrokenImage
                src={project.cover_image}
                alt={title}
                className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
              />
            </div>
            <div className="flex flex-1 flex-col p-5">
              <div className="flex items-center justify-between gap-2 text-[11px] text-(--theme-text-muted)">
                <span className="truncate">{category}</span>
                <span className="shrink-0 rounded-full bg-(--theme-surface-muted) px-2.5 py-1 font-semibold">
                  {project.year}
                </span>
              </div>
              <h2 className="mt-3 line-clamp-2 text-base font-bold leading-7 text-(--theme-text)">
                {title}
              </h2>
              <button
                ref={frontToggleRef}
                type="button"
                aria-expanded={flipped}
                onClick={() => setFlipped(true)}
                className="mt-auto inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border border-(--theme-border) px-3 py-2 text-xs font-semibold text-(--theme-primary-ink) transition-colors hover:bg-(--theme-surface-muted) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--theme-primary-ink)"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                {isPersian ? 'مشاهدهٔ اطلاعات پروژه' : 'View project details'}
              </button>
            </div>
          </div>

          <div className="flip-card-face flip-card-face--back bg-(--theme-surface-muted) p-5">
            <div className="flex flex-wrap gap-1.5 text-[10px]">
              {category && <span className="rounded-full bg-(--theme-card-surface) px-2.5 py-1 text-(--theme-text-muted)">{category}</span>}
              <span className="rounded-full bg-(--theme-card-surface) px-2.5 py-1 text-(--theme-text-muted)">{project.year}</span>
              <span className="rounded-full bg-(--theme-card-surface) px-2.5 py-1 font-semibold text-(--theme-primary-ink)">
                {PROJECT_STATUS_LABELS[project.status][isPersian ? 'fa' : 'en']}
              </span>
            </div>

            <h2 className="mt-3 line-clamp-3 text-sm font-bold leading-6 text-(--theme-text)">
              {title}
            </h2>
            {summary && (
              <p className="mt-2 line-clamp-3 text-xs leading-5 text-(--theme-text-muted)">
                {summary}
              </p>
            )}

            <dl className="mt-3 space-y-2 border-t border-(--theme-border) pt-3 text-[11px]">
              {client && (
                <div className="flex justify-between gap-3">
                  <dt className="shrink-0 text-(--theme-text-muted)">{isPersian ? 'کارفرما' : 'Client'}</dt>
                  <dd className="line-clamp-1 text-end font-semibold text-(--theme-text)">{client}</dd>
                </div>
              )}
              {location && (
                <div className="flex justify-between gap-3">
                  <dt className="shrink-0 text-(--theme-text-muted)">{isPersian ? 'موقعیت' : 'Location'}</dt>
                  <dd className="line-clamp-1 text-end font-semibold text-(--theme-text)">{location}</dd>
                </div>
              )}
              {contractType && (
                <div className="flex justify-between gap-3">
                  <dt className="shrink-0 text-(--theme-text-muted)">{isPersian ? 'نوع قرارداد' : 'Contract type'}</dt>
                  <dd className="line-clamp-1 text-end font-semibold text-(--theme-text)">{contractType}</dd>
                </div>
              )}
              {project.contract_number && (
                <div className="flex justify-between gap-3">
                  <dt className="shrink-0 text-(--theme-text-muted)">{isPersian ? 'شماره قرارداد' : 'Contract no.'}</dt>
                  <dd className="font-mono text-end font-semibold text-(--theme-text)" dir="ltr">{project.contract_number}</dd>
                </div>
              )}
            </dl>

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
                to={`/projects/${project.slug}`}
                className="inline-flex min-h-10 flex-1 items-center justify-center rounded-lg bg-(--theme-primary) px-3 py-2 text-xs font-semibold text-(--theme-primary-foreground) transition-colors hover:bg-(--theme-primary-hover)"
              >
                {isPersian ? 'مشاهدهٔ صفحهٔ پروژه' : 'Open project'}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
};
