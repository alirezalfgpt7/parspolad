import React, { useEffect, useState } from 'react';
import { ZeroBrokenImage } from '../ui/ZeroBrokenImage.tsx';

interface MagnifierPosition {
  left: number;
  top: number;
  size: number;
  imageLeft: number;
  imageTop: number;
  imageWidth: number;
  imageHeight: number;
}

interface MediaGalleryProps {
  coverImage: string;
  images?: string[];
  videos?: string[];
  alt: string;
  frameClassName?: string;
  imageClassName?: string;
}

export const MediaGallery: React.FC<MediaGalleryProps> = ({
  coverImage,
  images = [],
  videos = [],
  alt,
  frameClassName = 'h-[380px] rounded-2xl border border-(--theme-card-border) bg-(--theme-surface-muted) shadow-(--theme-card-shadow)',
  imageClassName = 'h-full w-full object-cover',
}) => {
  const [activeImage, setActiveImage] = useState(coverImage);
  const [magnifier, setMagnifier] = useState<MagnifierPosition | null>(null);

  useEffect(() => {
    setActiveImage(coverImage);
    setMagnifier(null);
  }, [coverImage]);

  const moveMagnifier = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') {
      setMagnifier(null);
      return;
    }

    const frame = event.currentTarget;
    const image = frame.querySelector('img');
    if (!image?.naturalWidth || !image.naturalHeight) {
      setMagnifier(null);
      return;
    }

    const frameRect = frame.getBoundingClientRect();
    const imageRect = image.getBoundingClientRect();
    const fit = window.getComputedStyle(image).objectFit || 'cover';
    const scale = fit === 'contain'
      ? Math.min(imageRect.width / image.naturalWidth, imageRect.height / image.naturalHeight)
      : Math.max(imageRect.width / image.naturalWidth, imageRect.height / image.naturalHeight);
    const renderedWidth = image.naturalWidth * scale;
    const renderedHeight = image.naturalHeight * scale;
    const imageBoxLeft = imageRect.left - frameRect.left;
    const imageBoxTop = imageRect.top - frameRect.top;
    const objectLeft = imageBoxLeft + (imageRect.width - renderedWidth) / 2;
    const objectTop = imageBoxTop + (imageRect.height - renderedHeight) / 2;
    const visibleLeft = Math.max(imageBoxLeft, objectLeft, 0);
    const visibleTop = Math.max(imageBoxTop, objectTop, 0);
    const visibleRight = Math.min(imageBoxLeft + imageRect.width, objectLeft + renderedWidth, frameRect.width);
    const visibleBottom = Math.min(imageBoxTop + imageRect.height, objectTop + renderedHeight, frameRect.height);
    const size = Math.min(140, visibleRight - visibleLeft, visibleBottom - visibleTop);
    const pointerX = event.clientX - frameRect.left;
    const pointerY = event.clientY - frameRect.top;

    if (
      size <= 0
      || pointerX < visibleLeft
      || pointerX > visibleRight
      || pointerY < visibleTop
      || pointerY > visibleBottom
    ) {
      setMagnifier(null);
      return;
    }

    const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
    const left = clamp(pointerX - size / 2, visibleLeft, visibleRight - size);
    const top = clamp(pointerY - size / 2, visibleTop, visibleBottom - size);
    const zoom = 2.5;
    const centerX = left + size / 2;
    const centerY = top + size / 2;

    setMagnifier({
      left,
      top,
      size,
      imageLeft: size / 2 - (centerX - objectLeft) * zoom,
      imageTop: size / 2 - (centerY - objectTop) * zoom,
      imageWidth: renderedWidth * zoom,
      imageHeight: renderedHeight * zoom,
    });
  };

  return (
    <div className="space-y-4">
      <div
        className={`relative cursor-crosshair overflow-hidden ${frameClassName}`}
        onPointerMove={moveMagnifier}
        onPointerLeave={() => setMagnifier(null)}
      >
        <ZeroBrokenImage
          src={activeImage || coverImage}
          alt={alt}
          className={imageClassName}
        />
        {magnifier && (
          <div
            aria-hidden="true"
            className="image-magnifier-lens pointer-events-none absolute z-10 overflow-hidden rounded-md border-2 border-white shadow-[0_8px_24px_rgba(0,0,0,0.35)] ring-1 ring-black/20"
            style={{
              left: magnifier.left,
              top: magnifier.top,
              width: magnifier.size,
              height: magnifier.size,
            }}
          >
            <ZeroBrokenImage
              src={activeImage || coverImage}
              alt=""
              draggable={false}
              className="pointer-events-none absolute max-w-none select-none"
              loading="eager"
              style={{
                left: magnifier.imageLeft,
                top: magnifier.imageTop,
                width: magnifier.imageWidth,
                height: magnifier.imageHeight,
              }}
            />
          </div>
        )}
      </div>

      {images.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {images.map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              onClick={() => setActiveImage(image)}
              aria-label={`${alt} · تصویر ${index + 1}`}
              aria-pressed={activeImage === image}
              className={`h-20 w-28 overflow-hidden rounded-lg border-2 transition-colors ${
                activeImage === image ? 'border-(--theme-primary)' : 'border-transparent'
              }`}
            >
              <ZeroBrokenImage src={image} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}

      {videos.map((video, index) => (
        <div key={`${video}-${index}`} className="rounded-2xl border border-(--theme-card-border) bg-slate-950 p-3 shadow-(--theme-card-shadow)">
          <video src={video} controls preload="metadata" className="max-h-80 w-full rounded-xl" />
        </div>
      ))}
    </div>
  );
};
