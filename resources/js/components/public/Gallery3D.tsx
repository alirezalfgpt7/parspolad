import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Pause, Play, X } from 'lucide-react';
import { ZeroBrokenImage } from '../ui/ZeroBrokenImage.tsx';
import { mediaUrl } from '../../services/api.ts';
import type { PhotoAlbumMedia } from '../../types/index.ts';
import type { PhotoAlbumGallery3DSettings } from '../../utils/photoAlbumGallery3d.ts';
import { acquireBodyScrollLock } from '../../utils/bodyScrollLock.ts';
import { getMediaFilenameParts } from '../../utils/mediaFilename.ts';
import './Gallery3D.css';

interface Gallery3DProps {
  images: PhotoAlbumMedia[];
  settings: PhotoAlbumGallery3DSettings;
  title: string;
  subtitle?: string;
  direction: 'rtl' | 'ltr';
  language: string;
  activeIndex?: number;
  onActiveIndexChange?: (index: number) => void;
}

export const Gallery3D: React.FC<Gallery3DProps> = ({
  images,
  settings,
  title,
  subtitle,
  direction,
  language,
  activeIndex: controlledActiveIndex,
  onActiveIndexChange,
}) => {
  const [internalActiveIndex, setInternalActiveIndex] = useState(0);
  const activeIndex = Math.max(0, Math.min(images.length - 1, controlledActiveIndex ?? internalActiveIndex));
  const [isPlaying, setIsPlaying] = useState(settings.autoplay);
  const [isHovered, setIsHovered] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const activeImage = images[activeIndex];
  const isPersian = language === 'fa';
  const imageAlt = (image: PhotoAlbumMedia) =>
    (isPersian ? image.alt_text : image.alt_text_en) || image.alt_text || image.name;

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

  const moveTo = useCallback((index: number) => {
    let nextIndex = index;
    if (settings.loop) {
      nextIndex = (index + images.length) % images.length;
    } else {
      nextIndex = Math.max(0, Math.min(images.length - 1, index));
    }

    if (controlledActiveIndex === undefined) setInternalActiveIndex(nextIndex);
    onActiveIndexChange?.(nextIndex);
  }, [controlledActiveIndex, images.length, onActiveIndexChange, settings.loop]);

  const previous = () => moveTo(activeIndex - 1);
  const next = () => moveTo(activeIndex + 1);

  useEffect(() => {
    if (!settings.autoplay || !isPlaying || isHovered || prefersReducedMotion || images.length < 2) return undefined;
    const timer = window.setInterval(() => {
      moveTo(activeIndex + 1);
    }, settings.autoplayInterval);
    return () => window.clearInterval(timer);
  }, [activeIndex, images.length, isHovered, isPlaying, moveTo, prefersReducedMotion, settings.autoplay, settings.autoplayInterval]);

  useEffect(() => {
    if (!lightboxOpen) return undefined;

    const releaseScrollLock = acquireBodyScrollLock();
    const step = (delta: number) => moveTo(activeIndex + delta);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLightboxOpen(false);
      if (event.key === 'ArrowLeft') step(direction === 'rtl' ? -1 : 1);
      if (event.key === 'ArrowRight') step(direction === 'rtl' ? 1 : -1);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      releaseScrollLock();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeIndex, direction, lightboxOpen, moveTo]);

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

          const filename = getMediaFilenameParts(image.name, image.extension);

          return (
            <div
              key={image.id}
              className={`gallery3d__card-wrapper${isActive ? ' gallery3d__card-wrapper--active' : ''}`}
              style={{
                transform: `translate(-50%, -50%) translate3d(${translateX}, ${translateY}px, ${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                opacity,
                filter: `blur(${blur}px)`,
                zIndex: 20 - distance,
                pointerEvents: distance > settings.visibleSideCards ? 'none' : 'auto',
                transitionDuration: `${settings.transitionSpeed}ms`,
                '--gallery3d-card-width': `${settings.cardWidth}px`,
              } as React.CSSProperties}
            >
              <button
                type="button"
                className={`gallery3d__card${isActive ? ' gallery3d__card--active' : ''}`}
                onClick={() => {
                  if (!isActive) {
                    moveTo(index);
                  } else if (settings.lightbox) {
                    setLightboxOpen(true);
                  }
                }}
                aria-label={imageAlt(image)}
                aria-current={isActive ? 'true' : undefined}
                tabIndex={isActive || distance === 1 ? 0 : -1}
              >
                <span className="gallery3d__image-frame">
                  <ZeroBrokenImage
                    src={image.thumbnail_url || image.url}
                    fallbackSrc={image.url}
                    alt={imageAlt(image)}
                    loading={distance > 1 ? 'lazy' : 'eager'}
                    className="gallery3d__image"
                  />
                </span>
                <span className="gallery3d__caption">
                  <strong className="gallery3d__filename" title={filename.filename} dir="ltr">
                    <span className="gallery3d__filename-name">{filename.name}</span>
                    <span className="gallery3d__filename-extension">{filename.extension}</span>
                  </strong>
                  {settings.showCaptions && image.description && <span>{image.description}</span>}
                </span>
              </button>
              <a
                href={mediaUrl(image.url)}
                download={filename.filename}
                className="gallery3d__card-download"
                aria-label={isPersian ? `دانلود تصویر ${filename.filename}` : `Download image ${filename.filename}`}
                onClick={(event) => event.stopPropagation()}
              >
                <Download aria-hidden="true" />
                <span>{isPersian ? 'دانلود' : 'Download'}</span>
              </a>
            </div>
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

      {(settings.showDots || settings.showCounter || (settings.autoplay && images.length > 1)) && (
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
      )}

      {lightboxOpen && activeImage && createPortal(
        <div
          className="gallery3d__lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={imageAlt(activeImage)}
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
            alt={imageAlt(activeImage)}
            className="gallery3d__lightbox-image"
            loading="eager"
            style={{ maxWidth: 'min(92vw, 1500px)', maxHeight: '82vh' }}
            onClick={(event) => event.stopPropagation()}
          />
          {(activeImage.name || activeImage.description) && (
            <div className="gallery3d__lightbox-title">
              <strong dir="ltr">{getMediaFilenameParts(activeImage.name, activeImage.extension).filename}</strong>
              {activeImage.description && <span>{activeImage.description}</span>}
              <a
                href={mediaUrl(activeImage.url)}
                download={getMediaFilenameParts(activeImage.name, activeImage.extension).filename}
                className="gallery3d__lightbox-download"
                onClick={(event) => event.stopPropagation()}
              >
                <Download aria-hidden="true" />
                {isPersian ? 'دانلود تصویر' : 'Download image'}
              </a>
            </div>
          )}
        </div>,
        document.body,
      )}
    </section>
  );
};
