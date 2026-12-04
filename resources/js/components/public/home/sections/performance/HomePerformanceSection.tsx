import React from 'react';
import type { KPI, Language } from '../../../../../types/index.ts';
import { usePrefersReducedMotion } from '../../../../../hooks/usePrefersReducedMotion.ts';
import { Reveal } from '../../../../effects/index.ts';
import { StatCounter } from '../../../../ui/StatCounter.tsx';
import { ZeroBrokenImage } from '../../../../ui/ZeroBrokenImage.tsx';
import './section.css';

export interface HomePerformanceText {
  eyebrow: string | undefined;
  title: string | undefined;
  titleAccent: string | undefined;
  subtitle: string | undefined;
  footer: string | undefined;
}

interface HomePerformanceSectionProps {
  kpis: KPI[];
  language: Language;
  text: HomePerformanceText;
  backgroundUrl: string;
  backgroundColor: string;
  overlayColor: string;
  overlayOpacity: number;
}

export const HomePerformanceSection: React.FC<HomePerformanceSectionProps> = ({
  kpis,
  language,
  text,
  backgroundUrl,
  backgroundColor,
  overlayColor,
  overlayOpacity,
}) => {
  const shouldReduceMotion = usePrefersReducedMotion();
  if (!kpis.length) return null;

  return (
    <section
      id="home-performance"
      className={`industrial-performance home-page-snap-section${backgroundColor ? ' industrial-performance--custom-background' : ''}`}
      dir={language === 'fa' ? 'rtl' : 'ltr'}
      style={{
        '--industrial-overlay-color': overlayColor,
        '--industrial-overlay-opacity': overlayOpacity,
        '--industrial-background-color': backgroundColor || undefined,
      } as React.CSSProperties}
    >
      {backgroundUrl && (
        <ZeroBrokenImage
          src={backgroundUrl}
          alt=""
          aria-hidden="true"
          className="industrial-performance-background-image"
        />
      )}
      <div className="industrial-performance-overlay" aria-hidden="true" />
      <div className="industrial-performance-scene" aria-hidden="true">
        <svg
          viewBox="0 0 1440 520"
          preserveAspectRatio="xMidYMid slice"
          className="industrial-scene-svg"
        >
          <defs>
            <linearGradient id="industrialSteel" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#64748b" />
              <stop offset=".5" stopColor="#1e293b" />
              <stop offset="1" stopColor="#0f172a" />
            </linearGradient>
            <linearGradient id="industrialRed" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#991b1b" />
              <stop offset=".5" stopColor="#ef4444" />
              <stop offset="1" stopColor="#991b1b" />
            </linearGradient>
          </defs>

          <g fill="none" stroke="url(#industrialSteel)" strokeWidth="3" opacity=".55">
            <path d="M90 450 L190 80 L290 450 Z" />
            <path d="M115 350 H265 M130 290 H250 M145 230 H235 M160 170 H220" />
            <path d="M90 450 L265 350 L115 350 L250 290 L130 290 L235 230 L145 230 L220 170 L160 170 L190 80" />
            <path d="M290 450 L115 350 L265 290 L130 230 L235 170 L160 80" />
            <path d="M190 80 V40 M165 40 H215 M175 25 H205" />
          </g>

          <g fill="none" stroke="#64748b" strokeWidth="3" opacity=".5">
            <path d="M400 450 V280 H470 V450 M430 280 V210 H490 V280" />
            <path d="M460 450 V330 H530 V450 M480 330 V260 H510 V330" />
            <path d="M550 450 V200 H610 V450 M570 200 V130 H590 V200" />
            <path d="M650 450 V310 H720 V450 M680 310 V230 H700 V310" />
            <path d="M780 450 V270 H840 V450 M800 270 V180 H820 V270" />
            <path d="M900 450 V300 H980 V450 M930 300 V220 H950 V300" />
            <path d="M1040 450 V250 H1100 V450 M1060 250 V140 H1080 V250" />
            <path d="M1180 450 V320 H1260 V450 M1200 320 V250 H1240 V320" />
            <path d="M360 370 H1280 M390 400 H1250 M430 430 H1230" />
          </g>

          <g fill="none" stroke="url(#industrialRed)" strokeWidth="6" opacity=".85">
            <path d="M0 470 H180 Q220 470 220 430 V400 H400 V440 H640 V400 H820 V460 H1040 V420 H1440" />
            <path d="M0 495 H300 V460 H550 V485 H950 V455 H1300 V485 H1440" />
          </g>

          <g stroke="#94a3b8" strokeWidth="4" fill="none" opacity=".6">
            <path d="M1300 450 L1350 150 L1400 450 Z" />
            <path d="M1320 330 H1380 M1330 270 H1370 M1340 210 H1360" />
            <path d="M1300 450 L1380 330 L1320 330 L1370 270 L1330 270 L1360 210" />
          </g>
          <path
            d="M1350 145 C1325 120 1345 90 1365 70 C1360 105 1395 110 1370 145 Z"
            fill="#ef4444"
            opacity=".7"
          />
          <path
            d="M1358 145 C1350 120 1367 108 1368 95 C1382 118 1375 135 1358 145 Z"
            fill="#fbbf24"
          />
          <path
            d="M0 510 Q350 450 650 500 T1440 470"
            fill="none"
            stroke="#dc2626"
            strokeWidth="2"
            opacity=".65"
          />
        </svg>
      </div>

      <div className="industrial-performance-grid" aria-hidden="true" />
      <div className="industrial-performance-glow" aria-hidden="true" />

      <div className="industrial-performance-header">
        <div className="industrial-performance-heading">
          <span className="industrial-eyebrow">
            <span className="industrial-eyebrow-line" />
            {text.eyebrow}
          </span>
          <h2>
            {text.title}
            {text.titleAccent && <> <span>{text.titleAccent}</span></>}
          </h2>
          <p>{text.subtitle}</p>
        </div>
      </div>

      <div className="industrial-performance-content">
        <div className="industrial-performance-rail" aria-hidden="true">
          <span />
        </div>
        <div className="industrial-performance-stats">
          {kpis.map((kpi, index) => (
            <Reveal key={kpi.id} delay={shouldReduceMotion ? 0 : index * 0.12}>
              <StatCounter
                target={kpi.value}
                suffix={language === 'fa' ? kpi.suffix_fa : kpi.suffix_en}
                label={language === 'fa' ? kpi.label_fa : kpi.label_en}
                lang={language}
                index={index}
                icon={kpi.icon}
                backgroundColor={kpi.background_color}
              />
            </Reveal>
          ))}
        </div>
      </div>

      <div className="industrial-performance-footer">
        <span className="industrial-footer-status">
          <span className="industrial-footer-dot" />
          {text.footer}
        </span>
        <span className="industrial-footer-coordinates" dir="ltr">
          35° / 51° — ENGINEERING
        </span>
      </div>
    </section>
  );
};
