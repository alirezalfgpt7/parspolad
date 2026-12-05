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
              <stop offset="0" stopColor="#94a3b8" />
              <stop offset=".52" stopColor="#64748b" />
              <stop offset="1" stopColor="#334155" />
            </linearGradient>
            <linearGradient id="industrialTrace" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#38bdf8" stopOpacity="0" />
              <stop offset=".48" stopColor="#38bdf8" />
              <stop offset=".78" stopColor="#f87171" />
              <stop offset="1" stopColor="#ef4444" stopOpacity="0" />
            </linearGradient>
          </defs>

          <g fill="none" stroke="url(#industrialSteel)" strokeWidth="2" opacity=".36">
            <path d="M68 486 158 142 248 486Z" />
            <path d="M91 414h134M106 354h104M122 294h72M137 234h42M150 182h16" />
            <path d="M68 486 L225 414 H91 L225 354 H106 L210 294 H122 L194 234 H137 L179 182 L158 142" />
            <path d="M248 486 L91 414 L225 354 L106 294 L210 234 L122 174 L184 122" />
            <path d="M158 142V90m-21 0h42m-31-16h20" />
          </g>

          <g fill="none" stroke="url(#industrialSteel)" strokeWidth="2" opacity=".3">
            <path d="M330 488V366h72v122m16 0V318h72v170m-58-170v-58h44v58" />
            <path d="M506 488V398h82v90m18 0V286h76v202m-58-202V220h40v66" />
            <path d="M706 488V354h82v134m16 0V318h88v170m-66-170v-80h44v80" />
            <path d="M920 488V378h76v110m20 0V270h82v218m-62-218v-72h42v72" />
            <path d="M1128 488V350h94v138m22 0V396h86v92m-66-92v-70h46v70" />
            <path d="M350 366h32v-26h34m127 58h32v-28h47m144-16h34v-34h47m141 28h36v-28h35" />
            <path d="M330 488h1000M362 464h940M420 438h820" />
            <path d="M460 318h24m190-32h24m202 32h24m190-48h24" />
          </g>

          <g fill="none" stroke="url(#industrialTrace)" strokeWidth="3" opacity=".58">
            <path d="M0 462h230q24 0 24-24v-20h192v34h185v-22h168v30h224v-28h417" />
            <path d="M0 493c250-34 430-14 630 0s442 12 810-22" strokeWidth="1.5" />
          </g>

          <g fill="#7dd3fc" opacity=".62">
            <circle cx="254" cy="418" r="3" />
            <circle cx="612" cy="452" r="3" />
            <circle cx="799" cy="430" r="3" />
            <circle cx="1023" cy="452" r="3" />
          </g>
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
