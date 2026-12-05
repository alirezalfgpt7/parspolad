import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, RotateCcw } from 'lucide-react';
import type { Language } from '../../../../../types/index.ts';
import type { HomepageProject } from '../../../../../utils/homepageSections.ts';
import { EffectImage, Reveal } from '../../../../effects/index.ts';
import { HomeSectionHeading } from '../../HomeSectionHeading.tsx';
import { usePrefersReducedMotion } from '../../../../../hooks/usePrefersReducedMotion.ts';
import '../../../../effects/FlipCard.css';

interface HomeProjectCardProps {
  project: HomepageProject;
  index: number;
  language: Language;
  text: (key: string) => string;
}

const HomeProjectCard: React.FC<HomeProjectCardProps> = ({ project, index, language, text }) => {
  const [flipped, setFlipped] = useState(false);
  const shouldMoveFocus = useRef(false);
  const frontToggleRef = useRef<HTMLButtonElement>(null);
  const backToggleRef = useRef<HTMLButtonElement>(null);
  const isPersian = language === 'fa';
  const title = isPersian ? project.title_fa : project.title_en;

  useEffect(() => {
    if (!shouldMoveFocus.current) return;
    (flipped ? backToggleRef : frontToggleRef).current?.focus({ preventScroll: true });
    shouldMoveFocus.current = false;
  }, [flipped]);

  return (
    <div
      className="flip-card-container interactive-flip-card group/flip h-full"
      data-flipped={flipped ? 'true' : 'false'}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') setFlipped(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse') setFlipped(false);
      }}
    >
      <div className="flip-card h-full">
        <div
          aria-hidden={flipped}
          className="flip-card-face flip-card-face--front group flex h-full flex-col border border-(--theme-card-border) bg-(--theme-card-surface) shadow-(--theme-card-shadow)"
        >
          <div className="h-48 overflow-hidden bg-(--theme-surface-muted)">
            <EffectImage
              src={project.cover_image}
              alt={title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover/flip:scale-105"
            />
          </div>
          <div className="flex flex-1 flex-col justify-between p-5">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-(--theme-text-muted) tabular-nums">
                <span>{project.category?.name_fa}</span>
                <span aria-hidden="true">·</span>
                <span>{project.year}</span>
                <span aria-hidden="true">·</span>
                <span>{project.status === 'completed'
                  ? text('project_completed') || (isPersian ? 'تکمیل‌شده' : 'Completed')
                  : text('project_in_progress') || (isPersian ? 'در حال اجرا' : 'In progress')}</span>
              </div>
              <h3 className="mt-2 text-base font-bold leading-snug text-(--theme-text) group-hover/flip:text-(--theme-primary-ink)">
                {title}
              </h3>
              <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-(--theme-text-muted)">
                {isPersian ? project.summary_fa : project.summary_en}
              </p>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-(--theme-border) pt-3 text-xs text-(--theme-text-muted)">
              <span className="truncate">{isPersian ? project.client_name_fa : project.client_name_en}</span>
              <span className="shrink-0 font-mono">{project.contract_number}</span>
            </div>
            <button
              ref={frontToggleRef}
              type="button"
              tabIndex={flipped ? -1 : 0}
              aria-expanded={flipped}
              onClick={() => {
                shouldMoveFocus.current = true;
                setFlipped(true);
              }}
              className="mt-4 inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-(--theme-border) px-3 py-2 text-xs font-semibold text-(--theme-primary-ink) transition-colors hover:bg-(--theme-surface-muted) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--theme-primary-ink)"
            >
              {isPersian ? 'نمایش اطلاعات پروژه' : 'Show project details'}
              <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
            </button>
          </div>
        </div>
        <div
          aria-hidden={!flipped}
          className="flip-card-face flip-card-face--back relative min-h-72 border border-(--theme-card-border) bg-(--theme-surface-muted) p-5 text-start"
        >
          <button
            ref={backToggleRef}
            type="button"
            tabIndex={flipped ? 0 : -1}
            onClick={() => {
              shouldMoveFocus.current = true;
              setFlipped(false);
            }}
            aria-label={isPersian ? 'بازگشت به نمای جلویی پروژه' : 'Return to project card front'}
            className="mb-3 inline-flex min-h-8 items-center gap-1.5 self-start rounded-md px-2 text-[11px] font-semibold text-(--theme-text-muted) transition-colors hover:bg-(--theme-card-surface) hover:text-(--theme-text) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--theme-primary-ink)"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="sr-only">{isPersian ? 'بازگشت به نمای جلویی پروژه' : 'Return to project card front'}</span>
          </button>
          <span className="absolute inset-e-5 top-2 font-mono text-6xl font-black text-(--theme-primary)/10" aria-hidden="true">
            {String(index + 1).padStart(2, '0')}
          </span>
          <div className="relative flex h-full flex-col">
            <span className="mb-4 h-1 w-12 rounded-full bg-(--theme-primary)" />
            <h3 className="text-base font-extrabold leading-7 text-(--theme-text)">
              {title}
            </h3>
            <p className="mt-3 line-clamp-4 text-xs leading-6 text-(--theme-text-muted)">
              {isPersian ? project.summary_fa : project.summary_en}
            </p>
            <dl className="mt-4 space-y-2 border-t border-(--theme-border) pt-3 text-xs">
              <div className="flex justify-between gap-3">
                <dt className="text-(--theme-text-muted)">{text('project_client') || (isPersian ? 'کارفرما' : 'Client')}</dt>
                <dd className="truncate font-semibold text-(--theme-text)">{isPersian ? project.client_name_fa : project.client_name_en}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-(--theme-text-muted)">{text('project_contract') || (isPersian ? 'شماره قرارداد' : 'Contract')}</dt>
                <dd className="font-mono font-semibold text-(--theme-text)">{project.contract_number}</dd>
              </div>
            </dl>
            <Link
              tabIndex={flipped ? 0 : -1}
              to={`/projects/${project.slug}`}
              className="mt-auto inline-flex min-h-10 items-center justify-center rounded-lg bg-(--theme-primary) px-3 py-2 text-xs font-bold text-(--theme-primary-foreground) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--theme-primary-ink)"
            >
              {text('project_details') || (isPersian ? 'مشاهدهٔ جزئیات پروژه' : 'View project details')}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

interface HomeProjectsSectionProps {
  projects: HomepageProject[];
  language: Language;
  text: (key: string) => string;
}

export const HomeProjectsSection: React.FC<HomeProjectsSectionProps> = ({ projects, language, text }) => {
  const reducedMotion = usePrefersReducedMotion();

  return (
    <section id="home-projects" className="home-page-snap-section mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <HomeSectionHeading
        eyebrow={text('projects_eyebrow')}
        title={text('projects_title')}
        actionLabel={text('projects_all')}
        actionTo="/projects"
        language={language}
      />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {projects.map((project, index) => (
          <Reveal key={project.id} delay={reducedMotion ? 0 : index * 0.045} className="h-full">
            <HomeProjectCard project={project} index={index} language={language} text={text} />
          </Reveal>
        ))}
      </div>
    </section>
  );
};
