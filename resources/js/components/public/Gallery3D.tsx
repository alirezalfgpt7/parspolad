import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Pause, Play, X } from 'lucide-react';
import { ZeroBrokenImage } from '../ui/ZeroBrokenImage.tsx';
import type { PhotoAlbumMedia } from '../../types/index.ts';
import type { PhotoAlbumGallery3DSettings } from '../../utils/photoAlbumGallery3d.ts';
import './Gallery3D.css';

interface Gallery3DProps {
  images: PhotoAlbumMedia[];
  settings: PhotoAlbumGallery3DSettings;
  title: string;
  subtitle?: string;
  direction: 'rtl' | 'ltr';
  language: string;
}

export const Gallery3D: React.FC<Gallery3DProps> = ({
  images,
  settings,
  title,
  subtitle,
  direction,
  language,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(settings.autoplay);
  const [isHovered, setIsHovered] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const activeImage = images[activeIndex];
  const isPersian = language === 'fa';

  const visibleCards = useMemo(() => images
    .map((image, index) => {
      let offset = index - activeIndex;
      if (settings.loop && images.length > 1) {
        const half = Math.floor(images.length / 2);
        if (offset > half) offset -= images.length;
        if (offset < -half) offset += images.length;
      }

      return { image, index, offset };
    })
    .filter(({ offset }) => Math.abs(offset) <= settings.visibleSideCards), [
    activeIndex,
    images,
    settings.loop,
    settings.visibleSideCards,
  ]);

  const moveTo = (index: number) => {
    if (settings.loop) {
      setActiveIndex((index + images.length) % images.length);
      return;
    }

    setActiveIndex(Math.max(0, Math.min(images.length - 1, index)));
  };

  const previous = () => moveTo(activeIndex - 1);
  const next = () => moveTo(activeIndex + 1);

  useEffect(() => {
    if (!settings.autoplay || !isPlaying || isHovered || prefersReducedMotion || images.length < 2) return undefined;
    const timer = window.setInterval(() => {
      setActiveIndex((index) => settings.loop
        ? (index + 1) % images.length
        : Math.min(index + 1, images.length - 1));
    }, settings.autoplayInterval);
    return () => window.clearInterval(timer);
  }, [images.length, isHovered, isPlaying, prefersReducedMotion, settings.autoplay, settings.autoplayInterval, settings.loop]);

  useEffect(() => {
    if (!lightboxOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const step = (delta: number) => {
      setActiveIndex((index) => {
        const target = index + delta;
        if (settings.loop) return (target + images.length) % images.length;
        return Math.max(0, Math.min(images.length - 1, target));
      });
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLightboxOpen(false);
      if (event.key === 'ArrowLeft') step(direction === 'rtl' ? -1 : 1);
      if (event.key === 'ArrowRight') step(direction === 'rtl' ? 1 : -1);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [direction, images.length, lightboxOpen, settings.loop]);

  if (!images.length) return null;

  return (
    <section
      className="gallery3d"
      dir={direction}
      aria-label={isPersian ? 'گالری سه‌بعدی تصاویر' : '3D image gallery'}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse' && settings.pauseOnHover) setIsHovered(true);
      }}
      onPointerLeave={() => setIsHovered(false)}
    >
      {(title || subtitle) && (
        <header className="gallery3d__header">
          {title && <h2 className="gallery3d__title">{title}</h2>}
          {subtitle && <p className="gallery3d__subtitle">{subtitle}</p>}
          <span className="gallery3d__underline" aria-hidden="true" />
        </header>
      )}

      <div
        className="gallery3d__stage"
        aria-live={settings.autoplay && isPlaying ? 'off' : 'polite'}
        style={{ perspective: `${settings.perspective}px` }}
      >
        {visibleCards.map(({ image, index, offset }) => {
          const distance = Math.abs(offset);
          const isActive = offset === 0;
          const translateX = `calc(${offset * 72}% + ${offset * settings.gap}px)`;
          const rotateY = offset * (direction === 'rtl' ? -43 : 43);
          const translateZ = isActive ? 0 : -Math.min(distance * 145, 330);
          const translateY = isActive ? 0 : Math.min(distance * settings.curve, 160);
          const scale = isActive ? 1 : Math.max(0.52, settings.sideScale - (distance - 1) * 0.09);
          const opacity = isActive ? 1 : Math.max(0.12, settings.sideOpacity - (distance - 1) * 0.22);
          const blur = isActive ? 0 : Math.max(0, settings.sideBlur * distance);

          return (
            <button
              type="button"
              key={image.id}
              className={`gallery3d__card${isActive ? ' gallery3d__card--active' : ''}`}
              style={{
                transform: `translate(-50%, -50%) translate3d(${translateX}, ${translateY}px, ${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                opacity,
                filter: `blur(${blur}px)`,
                zIndex: 20 - distance,
                pointerEvents: distance > settings.visibleSideCards ? 'none' : 'auto',
                transitionDuration: `${settings.transitionSpeed}ms`,
                '--gallery3d-card-width': `${settings.cardWidth}px`,
              } as React.CSSProperties}
              onClick={() => {
                if (!isActive) {
                  setActiveIndex(index);
                } else if (settings.lightbox) {
                  setLightboxOpen(true);
                }
              }}
              aria-label={image.alt_text || image.name}
              aria-current={isActive ? 'true' : undefined}
              tabIndex={isActive || distance === 1 ? 0 : -1}
            >
              <span className="gallery3d__image-frame">
                <ZeroBrokenImage
                  src={image.thumbnail_url || image.url}
                  fallbackSrc={image.url}
                  alt={image.alt_text || image.name}
                  loading={distance > 1 ? 'lazy' : 'eager'}
                  className="gallery3d__image"
                />
              </span>
              {settings.showCaptions && (image.name || image.description) && (
                <span className="gallery3d__caption">
                  {image.name && <strong>{image.name}</strong>}
                  {image.description && <span>{image.description}</span>}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {settings.showArrows && images.length > 1 && (
        <div className="gallery3d__controls">
          <button type="button" className="gallery3d__arrow" onClick={previous} aria-label={isPersian ? 'تصویر قبلی' : 'Previous image'}>
            <span aria-hidden="true">{direction === 'rtl' ? '›' : '‹'}</span>
          </button>
          <button type="button" className="gallery3d__arrow" onClick={next} aria-label={isPersian ? 'تصویر بعدی' : 'Next image'}>
            <span aria-hidden="true">{direction === 'rtl' ? '‹' : '›'}</span>
          </button>
        </div>
      )}

      <footer className="gallery3d__footer">
        {settings.showDots && images.length > 1 && (
          <div className="gallery3d__dots" role="group" aria-label={isPersian ? 'انتخاب تصویر' : 'Choose image'}>
            {images.map((image, index) => (
              <button
                type="button"
                key={image.id}
                className={`gallery3d__dot${index === activeIndex ? ' gallery3d__dot--active' : ''}`}
                onClick={() => moveTo(index)}
                aria-label={isPersian ? `رفتن به تصویر ${index + 1}` : `Go to image ${index + 1}`}
                aria-current={index === activeIndex ? 'true' : undefined}
              />
            ))}
          </div>
        )}
        {settings.showCounter && (
          <span className="gallery3d__counter" dir="ltr">
            {String(activeIndex + 1).padStart(2, '0')} / {String(images.length).padStart(2, '0')}
          </span>
        )}
        {settings.autoplay && images.length > 1 && (
          <button
            type="button"
            className="gallery3d__play-toggle"
            onClick={() => setIsPlaying((playing) => !playing)}
            aria-pressed={isPlaying}
            aria-label={isPlaying
              ? (isPersian ? 'توقف پخش خودکار' : 'Pause autoplay')
              : (isPersian ? 'ادامه پخش خودکار' : 'Resume autoplay')}
          >
            {isPlaying ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
          </button>
        )}
      </footer>

      {lightboxOpen && activeImage && createPortal(
        <div
          className="gallery3d__lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={activeImage.alt_text || activeImage.name}
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            className="gallery3d__lightbox-close"
            onClick={() => setLightboxOpen(false)}
            aria-label={isPersian ? 'بستن' : 'Close'}
          >
            <X aria-hidden="true" />
          </button>
          <ZeroBrokenImage
            src={activeImage.url}
            alt={activeImage.alt_text || activeImage.name}
            className="gallery3d__lightbox-image"
            loading="eager"
            style={{ maxWidth: 'min(92vw, 1500px)', maxHeight: '82vh' }}
            onClick={(event) => event.stopPropagation()}
          />
          {(activeImage.name || activeImage.description) && (
            <div className="gallery3d__lightbox-title">
              {activeImage.name}{activeImage.description ? ` — ${activeImage.description}` : ''}
            </div>
          )}
        </div>,
        document.body,
      )}
    </section>
  );
};
