import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Compass, Factory, ShieldCheck, Wrench } from 'lucide-react';
import type { Language } from '../../../../../types/index.ts';
import type { HomepageSectionData } from '../../../../../utils/homepageSections.ts';
import { usePrefersReducedMotion } from '../../../../../hooks/usePrefersReducedMotion.ts';
import { Reveal } from '../../../../effects/index.ts';
import { ZeroBrokenImage } from '../../../../ui/ZeroBrokenImage.tsx';
import './section.css';

interface HomeCapabilitiesSectionProps {
  services: HomepageSectionData['services'];
  language: Language;
  text: (key: string) => string;
  backgroundUrl: string;
  backgroundColor: string;
  accentColor: string;
  overlayOpacity: number;
}

export const HomeCapabilitiesSection: React.FC<HomeCapabilitiesSectionProps> = ({
  services,
  language,
  text,
  backgroundUrl,
  backgroundColor,
  accentColor,
  overlayOpacity,
}) => {
  const shouldReduceMotion = usePrefersReducedMotion();
  const capabilityStages = [
    {
      slug: 'design-engineering',
      label_fa: 'طراحی و مهندسی',
      label_en: 'Design & Engineering',
      icon: <Compass className="h-5 w-5" />,
    },
    {
      slug: 'precision-manufacturing',
      label_fa: 'ساخت دقیق',
      label_en: 'Precision Manufacturing',
      icon: <Factory className="h-5 w-5" />,
    },
    {
      slug: 'qc-hydrostatic-testing',
      label_fa: 'آزمون و تضمین کیفیت',
      label_en: 'Testing & Quality',
      icon: <ShieldCheck className="h-5 w-5" />,
    },
    {
      slug: 'field-installation',
      label_fa: 'نصب و پشتیبانی',
      label_en: 'Field Installation',
      icon: <Wrench className="h-5 w-5" />,
    },
  ];
  const capabilityServices = services.slice(0, 4);
  const ArrowIcon = language === 'fa' ? ArrowLeft : ArrowRight;

  if (!capabilityServices.length) return null;

  return (
    <section id="home-capabilities" className="home-page-snap-section mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-(--theme-primary-ink)">{text('capabilities_eyebrow')}</p>
          <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-(--theme-text) sm:text-3xl" style={{ textWrap: 'balance' }}>
            {text('capabilities_title')}
          </h2>
        </div>
        <Link
          to="/services"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-(--theme-link) hover:underline whitespace-nowrap"
        >
          <span>{text('services_all')}</span>
          <ArrowIcon className="h-4 w-4" />
        </Link>
      </div>

      <div
        className="home-capability-panel home-engineering-road"
        style={{
          '--home-capabilities-background': backgroundColor,
          '--home-capabilities-accent': accentColor,
          '--home-capabilities-overlay-opacity': overlayOpacity,
        } as React.CSSProperties}
      >
        {backgroundUrl && (
          <ZeroBrokenImage
            src={backgroundUrl}
            alt=""
            aria-hidden="true"
            className="home-capabilities-background"
          />
        )}
        {backgroundUrl && <div className="home-capabilities-overlay" aria-hidden="true" />}
        <div className="home-oilfield-bg" aria-hidden="true">
          <svg viewBox="0 0 1000 500" preserveAspectRatio="xMidYMid slice">
            <g fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M100 420 L165 80 L230 420 M120 320 H210 M135 250 H195 M145 180 H185 M155 120 H175" />
              <path d="M100 420 L230 420 M115 350 L215 350 M125 280 L205 280 M140 210 L190 210 M155 140 L175 140" />
              <path d="M100 420 L215 350 L120 320 L195 280 L135 250 L185 210 L145 180 L175 140" />
              <path d="M230 420 L115 350 L210 320 L125 280 L205 250 L140 210 L190 180 L155 140" />
              <path d="M720 420 L770 170 L820 420 M735 330 H805 M745 260 H795 M755 200 H785" />
              <path d="M720 420 L805 330 L735 330 L795 260 L745 260 L785 200" />
              <path d="M820 420 L735 330 L805 260 L745 200" />
              <path d="M30 440 H360 V400 H520 V440 H970 M40 460 H300 V430 H490 V460 H950" />
              <rect x="360" y="380" width="160" height="60" rx="4" />
              <rect x="400" y="350" width="80" height="30" />
              <circle cx="440" cy="350" r="20" />
              <path d="M440 330 V280 M430 280 H450 M440 280 L460 260" />
            </g>
          </svg>
        </div>

        <div className="home-road-header">
          <div className="home-road-status" dir="ltr">
            <span className="home-road-status-dot" />
            {text('capabilities_status') || 'WELLHEAD ENGINEERING JOURNEY'}
          </div>
          <div className="home-road-legend" dir="ltr">
            <span>{text('capability_stage_design') || 'DESIGN'}</span>
            <span>{text('capability_stage_build') || 'BUILD'}</span>
            <span>{text('capability_stage_test') || 'TEST'}</span>
            <span>{text('capability_stage_deploy') || 'DEPLOY'}</span>
          </div>
        </div>

        <ol
          dir={language === 'fa' ? 'rtl' : 'ltr'}
          aria-label={language === 'fa' ? 'مسیر کامل طراحی، ساخت، آزمون و نصب تجهیزات' : 'Complete engineering and manufacturing journey'}
          className="home-capability-flow home-roadmap relative grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4"
        >
          <svg
            className={`home-road-svg ${language === 'en' ? 'home-road-svg-ltr' : ''}`}
            viewBox="0 0 1200 250"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="roadMainGradient" x1="1200" y1="0" x2="0" y2="0">
                <stop offset="0%" stopColor="#06b6d4" />
                <stop offset="40%" stopColor="#38bdf8" />
                <stop offset="68%" stopColor="#94a3b8" />
                <stop offset="100%" stopColor="#f97316" />
              </linearGradient>
              <filter id="roadNeonGlow">
                <feGaussianBlur stdDeviation="8" />
              </filter>
            </defs>
            <path className="home-road-glow" d="M1120 90 C1030 90 990 150 900 135 S740 45 620 85 S450 155 340 105 S180 40 80 120" stroke="url(#roadMainGradient)" strokeWidth="30" filter="url(#roadNeonGlow)" />
            <path className="home-road-main" d="M1120 90 C1030 90 990 150 900 135 S740 45 620 85 S450 155 340 105 S180 40 80 120" stroke="url(#roadMainGradient)" strokeWidth="18" />
            <path d="M1120 90 C1030 90 990 150 900 135 S740 45 620 85 S450 155 340 105 S180 40 80 120" stroke="#10253b" strokeWidth="12" />
            <path className="home-road-dashes" d="M1120 90 C1030 90 990 150 900 135 S740 45 620 85 S450 155 340 105 S180 40 80 120" stroke="#dbeafe" strokeWidth="1.5" strokeDasharray="8 12" />
            <path
              className="home-road-connectors"
              d="M1050 111.5 V189 M750 91.5 V189 M450 140.1 V189 M150 84.7 V189"
            />
            <circle cx="1120" cy="90" r="8" className="home-road-endpoint" />
            <circle cx="80" cy="120" r="8" className="home-road-endpoint home-road-endpoint-finish" />
          </svg>

          <li className="home-road-start">
            <span className="home-road-start-label">{text('capability_start') || (language === 'fa' ? 'شروع مسیر' : 'START')}</span>
          </li>

          {capabilityServices.map((service, index) => {
            const stageIndex = capabilityStages.findIndex((stage) => stage.slug === service.slug);
            const stage = capabilityStages[stageIndex === -1 ? index : stageIndex];

            return (
              <li key={service.id} className={`home-road-station home-road-station-${index + 1}`}>
                <span className="home-road-node">
                  {stage?.icon || <Factory className="h-5 w-5" />}
                </span>
                <Reveal delay={shouldReduceMotion ? 0 : index * 0.08} className="h-full">
                  <article className="home-road-card">
                    <div className="home-road-card-top">
                      <span className="home-road-stage-label">
                        {text(['capability_stage_design', 'capability_stage_build', 'capability_stage_test', 'capability_stage_deploy'][stageIndex < 0 ? index : stageIndex]) ||
                          (language === 'fa' ? stage?.label_fa || `مرحله ${index + 1}` : stage?.label_en || `Stage ${index + 1}`)}
                      </span>
                      <span dir="ltr" className="home-road-number">
                        {String(index + 1).padStart(2, '0')} / {String(capabilityServices.length).padStart(2, '0')}
                      </span>
                    </div>
                    <h3 className="home-road-title">
                      {language === 'fa' ? service.title_fa : service.title_en}
                    </h3>
                    <div className="home-road-title-line" />
                    <p className="home-road-description">
                      {language === 'fa' ? service.summary_fa : service.summary_en}
                    </p>
                    <Link to="/services" className="home-road-link">
                      <span>{text('service_details')}</span>
                      <ArrowIcon className="h-4 w-4" />
                    </Link>
                  </article>
                </Reveal>
              </li>
            );
          })}

          <li className="home-road-finish">
            <span className="home-road-finish-label">{text('capability_finish') || (language === 'fa' ? 'پایان مسیر' : 'FINISH')}</span>
          </li>
        </ol>
      </div>
    </section>
  );
};
