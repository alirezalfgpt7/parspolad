import React, { useState } from 'react';
import { Factory } from 'lucide-react';
import { cn } from '../../utils/i18n.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import { DEFAULT_SITE_IMAGE_URL } from '../../utils/brandingDefaults.ts';
import { mediaUrl } from '../../services/api.ts';
import { useWhiteBackgroundFilter } from './useWhiteBackgroundFilter.tsx';

interface ZeroBrokenImageProps {
  src?: string;
  fallbackSrc?: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
  loading?: 'lazy' | 'eager';
  draggable?: boolean;
  onClick?: React.MouseEventHandler<HTMLImageElement>;
}

export const ZeroBrokenImage: React.FC<ZeroBrokenImageProps> = ({
  src,
  fallbackSrc: alternateSrc,
  alt,
  className,
  style,
  loading = 'lazy',
  draggable,
  onClick,
}) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [failedAlternateSrc, setFailedAlternateSrc] = useState<string | null>(null);
  const [failedFallbackSrc, setFailedFallbackSrc] = useState<string | null>(null);
  const removeWhiteBackground =
    typeof src === 'string'
    && /[?&]remove_white_background=1(?:&|$)/.test(src);
  const { filterDefinition, filterStyle } = useWhiteBackgroundFilter(removeWhiteBackground);
  const configuredFallbackValue = useAppStore((state) => state.bootstrap?.media?.default_image_url);
  const configuredFallback = typeof configuredFallbackValue === 'string' ? configuredFallbackValue : undefined;
  const siteFallback = configuredFallback || DEFAULT_SITE_IMAGE_URL;
  const primaryFailed = !src || failedSrc === src;
  const useAlternateFallback = Boolean(
    primaryFailed
      && alternateSrc
      && alternateSrc !== src
      && alternateSrc !== siteFallback
      && failedAlternateSrc !== alternateSrc,
  );
  const useSiteFallback = primaryFailed && !useAlternateFallback;
  const imageSrc = primaryFailed
    ? useAlternateFallback ? alternateSrc : siteFallback
    : src;

  if (!imageSrc || (useSiteFallback && (
    failedFallbackSrc === imageSrc
    || failedSrc === imageSrc
    || failedAlternateSrc === imageSrc
  ))) {
    return (
      <div
        className={cn(
          'zero-broken-image-fallback bg-linear-to-br from-slate-100 to-slate-200 text-slate-500 dark:from-slate-800 dark:to-slate-900 dark:text-slate-400',
          className
        )}
        style={style}
      >
        <Factory className="h-8 w-8 opacity-50" />
        {alt && <span>{alt}</span>}
      </div>
    );
  }

  const resolvedImageSrc = imageSrc.startsWith('/storage/') || imageSrc.startsWith('/albums/')
    ? mediaUrl(imageSrc)
    : imageSrc;

  return (
    <>
      {filterDefinition}
      <img
        src={resolvedImageSrc}
        alt={alt}
        loading={loading}
        referrerPolicy="no-referrer"
        draggable={draggable}
        onError={() => {
          if (useAlternateFallback) {
            setFailedAlternateSrc(imageSrc);
          } else if (useSiteFallback) {
            setFailedFallbackSrc(imageSrc);
          } else {
            setFailedSrc(src || null);
          }
        }}
        onClick={onClick}
        className={className}
        style={{ ...style, ...filterStyle }}
      />
    </>
  );
};
