import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { mediaUrl } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import type { Slide, SlideTextAnimation } from '../../types/index.ts';
import { cn } from '../../utils/i18n.ts';
import {
  DEFAULT_LANDING_HEADER_SETTINGS,
  DEFAULT_SLIDE_TRANSITION_DURATION_MS,
  isVideoMediaUrl,
} from '../../utils/brandingDefaults.ts';
import { ZeroBrokenImage } from '../ui/ZeroBrokenImage.tsx';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion.ts';
import { EffectAction, ParticleHoverNetwork, WaveHeroEffect } from '../effects/index.ts';

const AnimatedHeadline: React.FC<{
  text: string;
  mode: SlideTextAnimation;
  color: string;
  strokeEnabled: boolean;
  strokeColor: string;
  strokeWidth: number;
  active: boolean;
  reducedMotion: boolean;
}> = ({ text, mode, color, strokeEnabled, strokeColor, strokeWidth, active, reducedMotion }) => {
  const [typedCount, setTypedCount] = useState(text.length);
  const textStyle = {
    color,
    textWrap: 'balance' as const,
    WebkitTextStroke: strokeEnabled ? `${Math.min(12, Math.max(1, strokeWidth || 1))}px ${strokeColor}` : undefined,
  };

  useEffect(() => {
    if (!active || mode !== 'typewriter' || reducedMotion) {
      setTypedCount(text.length);
      return;
    }

    setTypedCount(0);
    let index = 0;
    const timer = window.setInterval(() => {
      index += 1;
      setTypedCount(index);
      if (index >= text.length) window.clearInterval(timer);
    }, 28);
    return () => window.clearInterval(timer);
  }, [active, mode, reducedMotion, text]);

  if (mode === 'split-text') {
    return (
      <h1
        key={`${text}-${active}`}
        data-animation={mode}
        style={textStyle}
        className="effect-hero-title flex max-w-3xl flex-wrap gap-x-2.5 gap-y-1 text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-[54px]"
      >
        {text.split(' ').map((word, index) => (
          <span key={`${word}-${index}`} style={{ animationDelay: `${index * 40}ms` }}>
            {word}
          </span>
        ))}
      </h1>
    );
  }

  return (
    <h1
      key={`${text}-${active}`}
      data-animation={mode}
      style={textStyle}
      className="effect-hero-title max-w-3xl text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-[54px]"
    >
      {mode === 'typewriter' ? text.slice(0, typedCount) : text}
    </h1>
  );
};

export const HeroSlider: React.FC<{ slides: Slide[]; pauseOnHover?: boolean }> = ({
  slides,
  pauseOnHover = true,
}) => {
  const language = useAppStore((state) => state.language);
  const theme = useAppStore((state) => state.previewTheme || state.bootstrap?.theme);
  const landingHeaderSettings = {
    ...DEFAULT_LANDING_HEADER_SETTINGS,
    ...theme?.landing_header_settings,
  };
  const shouldReduceMotion = usePrefersReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [videoPlaybackFailures, setVideoPlaybackFailures] = useState<Set<number>>(() => new Set());
  const videoRefs = useRef(new Map<number, HTMLVideoElement>());
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 768,
  );
  const [headerHeight, setHeaderHeight] = useState(92);
  const [isPaused, setIsPaused] = useState(false);
  const activeSlides = useMemo(
    () => slides.filter((slide) => slide.is_active).sort((a, b) => a.sort_order - b.sort_order),
    [slides],
  );
  const selectedSlide = activeSlides[activeIndex];
  const ArrowIcon = language === 'fa' ? ArrowLeft : ArrowRight;
  const PreviousSlideIcon = language === 'fa' ? ChevronRight : ChevronLeft;
  const NextSlideIcon = language === 'fa' ? ChevronLeft : ChevronRight;

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    const header = document.querySelector<HTMLElement>('.public-header-shell');
    const updateHeaderHeight = () => {
      setHeaderHeight(Math.ceil(header?.getBoundingClientRect().height || 92));
    };
    const observer = header && typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(updateHeaderHeight)
      : null;

    updateHeaderHeight();
    window.addEventListener('resize', updateHeaderHeight);
    if (header) observer?.observe(header);

    return () => {
      window.removeEventListener('resize', updateHeaderHeight);
      observer?.disconnect();
    };
  }, []);

  useEffect(() => {
    if (activeSlides.length < 2 || shouldReduceMotion || isPaused) return;
    const duration = Math.max(3000, selectedSlide?.duration_ms || 6000);
    const timer = window.setTimeout(
      () => setActiveIndex((index) => (index + 1) % activeSlides.length),
      duration,
    );
    return () => window.clearTimeout(timer);
  }, [activeIndex, activeSlides, isPaused, selectedSlide?.duration_ms, shouldReduceMotion]);

  useEffect(() => {
    let effectIsCurrent = true;
    videoRefs.current.forEach((video, slideId) => {
      if (slideId !== selectedSlide?.id) {
        video.pause();
        return;
      }

      video.muted = true;
      if (!(selectedSlide?.media_loop ?? true) && video.ended) {
        video.currentTime = 0;
      }
      try {
        void video.play().catch(() => {
          if (effectIsCurrent) {
            setVideoPlaybackFailures((current) => new Set(current).add(slideId));
          }
        });
      } catch {
        setVideoPlaybackFailures((current) => new Set(current).add(slideId));
      }
    });
    return () => {
      effectIsCurrent = false;
    };
  }, [isMobile, selectedSlide?.desktop_media, selectedSlide?.id, selectedSlide?.media_loop, selectedSlide?.mobile_media]);

  useEffect(() => {
    if (activeIndex >= activeSlides.length) setActiveIndex(0);
  }, [activeIndex, activeSlides.length]);

  if (!activeSlides.length) return null;

  const moveSlide = (direction: -1 | 1) => {
    setActiveIndex((index) => (index + direction + activeSlides.length) % activeSlides.length);
  };

  return (
    <section
      className="relative w-full overflow-hidden bg-slate-950"
      style={{ height: `calc(100dvh - ${headerHeight}px)` }}
      aria-roledescription="carousel"
      aria-label={language === 'fa' ? 'اسلایدر صفحه' : 'Page slider'}
      onPointerEnter={() => setIsPaused(pauseOnHover)}
      onPointerLeave={() => setIsPaused(false)}
      onFocusCapture={(event) => {
        if (pauseOnHover || !event.currentTarget.matches(':hover')) setIsPaused(true);
      }}
      onBlurCapture={(event) => {
        if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
          if (!pauseOnHover || !event.currentTarget.matches(':hover')) setIsPaused(false);
        }
      }}
    >
      {activeSlides.map((slide, index) => {
        const active = activeIndex === index;
        const transitionDuration = slide.transition_duration_ms || DEFAULT_SLIDE_TRANSITION_DURATION_MS;
        const mobileMedia = slide.mobile_media || '';
        const hasMobileMedia = isMobile && mobileMedia !== '';
        const selectedMedia = hasMobileMedia ? mobileMedia : slide.desktop_media;
        const mediaSrc = mediaUrl(selectedMedia);
        const selectedMediaType = hasMobileMedia
          ? slide.mobile_media_type || (isVideoMediaUrl(selectedMedia) ? 'video' : 'image')
          : slide.media_type;
        const showVideo = selectedMediaType === 'video' || isVideoMediaUrl(selectedMedia);
        const mediaFit = hasMobileMedia ? slide.mobile_media_fit || slide.media_fit : slide.media_fit;
        const mediaPosition = hasMobileMedia
          ? slide.mobile_media_position || slide.media_position
          : slide.media_position;
        const title = language === 'fa' ? slide.title_fa : slide.title_en;
        const subtitle = language === 'fa' ? slide.subtitle_fa : slide.subtitle_en;
        const cta = language === 'fa' ? slide.cta_text_fa : slide.cta_text_en;
        const alignClass = slide.text_position === 'center'
          ? 'items-center text-center mx-auto'
          : slide.text_position === 'left'
            ? 'items-end text-end ms-auto'
            : 'items-start text-start me-auto';

        return (
          <div
            key={slide.id}
            className="effect-hero-slide"
            data-active={active}
            data-transition={slide.effect}
            style={{ transitionDuration: `${transitionDuration}ms` }}
            aria-hidden={!active}
          >
            {showVideo ? (
              <video
                src={mediaSrc}
                ref={(element) => {
                  if (element) videoRefs.current.set(slide.id, element);
                  else videoRefs.current.delete(slide.id);
                }}
                autoPlay={active}
                muted
                loop={slide.media_loop ?? true}
                playsInline
                preload={active ? 'auto' : 'none'}
                controls={videoPlaybackFailures.has(slide.id)}
                aria-hidden={!videoPlaybackFailures.has(slide.id)}
                className="effect-hero-media absolute inset-0 z-0 h-full w-full"
                onPlay={() => {
                  setVideoPlaybackFailures((current) => {
                    if (!current.has(slide.id)) return current;
                    const next = new Set(current);
                    next.delete(slide.id);
                    return next;
                  });
                }}
                onError={() => {
                  if (active) {
                    setVideoPlaybackFailures((current) => new Set(current).add(slide.id));
                  }
                }}
                onEnded={(event) => {
                  if (!(slide.media_loop ?? true)) event.currentTarget.pause();
                }}
                style={{
                  objectFit: mediaFit || 'cover',
                  objectPosition: mediaPosition || 'center',
                  transitionDuration: `${transitionDuration}ms`,
                }}
              />
            ) : (
              <ZeroBrokenImage
                src={mediaSrc}
                alt=""
                loading={index === 0 ? 'eager' : 'lazy'}
                className="effect-hero-media absolute inset-0 z-0 h-full w-full"
                style={{
                  objectFit: mediaFit || 'cover',
                  objectPosition: mediaPosition || 'center',
                  transitionDuration: `${transitionDuration}ms`,
                }}
              />
            )}

            <div
              className="absolute inset-0 z-10"
              style={{ background: slide.particles_enabled ? slide.overlay_gradient || undefined : undefined }}
            />
            <ParticleHoverNetwork
              enabled={active && slide.particles_enabled && !shouldReduceMotion}
              className={slide.particles_position === 'under' ? 'z-[-1]' : 'z-10'}
            />

            <div className="relative z-20 mx-auto flex h-full max-w-7xl items-center px-6 sm:px-10">
              <div
                className={cn('effect-hero-copy flex max-w-3xl flex-col gap-5', alignClass)}
              >
                <AnimatedHeadline
                  text={title}
                  mode={slide.text_animation}
                  color={slide.text_color}
                  strokeEnabled={Boolean(slide.text_border_enabled)}
                  strokeColor={slide.text_border_color || '#FFFFFF'}
                  strokeWidth={slide.text_border_width || 1}
                  active={active}
                  reducedMotion={shouldReduceMotion}
                />
                <p
                  style={{ color: slide.subtitle_color || slide.text_color, animationDelay: '80ms' }}
                  className="max-w-2xl text-sm leading-relaxed sm:text-base lg:text-lg"
                >
                  {subtitle}
                </p>
                {cta && (
                  <EffectAction
                    as={Link}
                    to={slide.cta_link || '/projects'}
                    style={{
                      backgroundColor: slide.button_color || 'var(--theme-btn-bg)',
                      color: slide.button_text_color || 'var(--theme-btn-text)',
                    }}
                    effects={['shimmer']}
                    className="inline-flex items-center gap-2.5 rounded-lg px-6 py-3 text-sm font-semibold shadow-md transition-transform hover:-translate-y-0.5 whitespace-nowrap"
                  >
                    <span>{cta}</span>
                    <ArrowIcon className="h-4 w-4" />
                  </EffectAction>
                )}
              </div>
            </div>
          </div>
        );
      })}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20">
        <WaveHeroEffect
          waveColors={landingHeaderSettings.wave_colors}
          waveBottomColor={landingHeaderSettings.wave_bottom_color}
        />
      </div>

      {activeSlides.length > 1 && (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-1/2 z-30 mx-auto flex max-w-7xl -translate-y-1/2 justify-between px-4">
            <button
              type="button"
              onClick={() => moveSlide(-1)}
              className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/35 text-white backdrop-blur-xs transition-colors hover:bg-black/60"
              aria-label={language === 'fa' ? 'اسلاید قبل' : 'Previous slide'}
            >
              <PreviousSlideIcon className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => moveSlide(1)}
              className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/35 text-white backdrop-blur-xs transition-colors hover:bg-black/60"
              aria-label={language === 'fa' ? 'اسلاید بعد' : 'Next slide'}
            >
              <NextSlideIcon className="h-5 w-5" />
            </button>
          </div>
          <div className="absolute inset-x-0 bottom-5 z-30 flex justify-center gap-2" role="group" aria-label={language === 'fa' ? 'انتخاب اسلاید' : 'Choose slide'}>
            {activeSlides.map((slide, index) => (
              <button
                key={slide.id}
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={language === 'fa' ? `اسلاید ${index + 1}` : `Slide ${index + 1}`}
                aria-current={activeIndex === index ? 'true' : undefined}
                className={cn(
                  'h-1.5 rounded-full transition-all duration-300',
                  activeIndex === index ? 'w-8' : 'w-3',
                )}
                style={{
                  backgroundColor: activeIndex === index
                    ? 'var(--theme-primary)'
                    : 'color-mix(in srgb, var(--theme-primary) 45%, transparent)',
                }}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
};
