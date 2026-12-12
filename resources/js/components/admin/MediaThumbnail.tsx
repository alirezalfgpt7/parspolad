import React, { useEffect, useRef, useState } from 'react';
import { Film, Image as ImageIcon } from 'lucide-react';
import { apiBlob, mediaUrl } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import { useWhiteBackgroundFilter } from '../ui/useWhiteBackgroundFilter.tsx';

interface MediaThumbnailProps {
  mediaId: number;
  alt: string;
  isVideo: boolean;
  originalUrl?: string;
  thumbnailUrl?: string | null;
  sourceAvailable?: boolean;
  removeWhiteBackground?: boolean;
}

export const MediaThumbnail: React.FC<MediaThumbnailProps> = ({
  mediaId,
  alt,
  isVideo,
  originalUrl,
  thumbnailUrl,
  sourceAvailable,
  removeWhiteBackground = false,
}) => {
  const language = useAppStore((state) => state.language);
  const isEnglish = language === 'en';
  const containerRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [source, setSource] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [usingOriginal, setUsingOriginal] = useState(false);
  const { filterDefinition, filterStyle } = useWhiteBackgroundFilter(
    removeWhiteBackground && !isVideo,
  );

  useEffect(() => {
    const element = containerRef.current;
    if (!element || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    }, { rootMargin: '200px' });
    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return undefined;

    let active = true;
    let objectUrl: string | null = null;
    setFailed(false);
    setUsingOriginal(false);
    if (thumbnailUrl) {
      setSource(mediaUrl(thumbnailUrl));
    } else if (mediaId) {
      void apiBlob(`/admin/media/${mediaId}/thumbnail`)
        .then((blob) => {
          objectUrl = URL.createObjectURL(blob);
          if (active) setSource(objectUrl);
          else URL.revokeObjectURL(objectUrl);
        })
        .catch(() => {
          if (active && originalUrl) {
            setUsingOriginal(true);
            setSource(mediaUrl(originalUrl));
          } else if (active) {
            setFailed(true);
          }
        });
    } else if (originalUrl) {
      setUsingOriginal(true);
      setSource(mediaUrl(originalUrl));
    } else {
      setFailed(true);
      setSource(null);
    }

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [mediaId, originalUrl, thumbnailUrl, visible]);

  const handlePreviewError = () => {
    if (originalUrl && !usingOriginal) {
      setUsingOriginal(true);
      setSource(mediaUrl(originalUrl));
      return;
    }

    setFailed(true);
    setSource(null);
  };

  return (
    <div ref={containerRef} className="flex h-full w-full items-center justify-center overflow-hidden">
      {filterDefinition}
      {source ? (
        isVideo && usingOriginal ? (
          <video
            src={source}
            aria-label={alt}
            controls
            preload="metadata"
            muted
            playsInline
            onError={handlePreviewError}
            style={filterStyle}
            className="h-full w-full object-cover"
          />
        ) : (
          <img
            src={source}
            alt={alt}
            loading="lazy"
            decoding="async"
            onError={handlePreviewError}
            style={filterStyle}
            className="h-full w-full object-contain"
          />
        )
      ) : (
        <div
          className="flex flex-col items-center gap-1 text-(--theme-text-muted)"
          aria-label={failed
            ? sourceAvailable === false
              ? isEnglish ? 'Original file not found on the server' : 'فایل اصلی روی هاست پیدا نشد'
              : isEnglish ? 'Preview unavailable' : 'پیش‌نمایش موجود نیست'
            : isEnglish ? 'Loading thumbnail' : 'در حال بارگیری بندانگشتی'}
        >
          {isVideo ? <Film className="h-8 w-8" /> : <ImageIcon className="h-8 w-8" />}
          {failed && (
            <span className="px-1 text-center text-[10px]">
              {sourceAvailable === false
                ? isEnglish ? 'Original file not found on the server' : 'فایل اصلی روی هاست پیدا نشد'
                : isVideo
                  ? isEnglish ? 'Video codec cannot be previewed' : 'کدک ویدئو قابل پیش‌نمایش نیست'
                  : isEnglish ? 'Preview unavailable' : 'پیش‌نمایش موجود نیست'}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
