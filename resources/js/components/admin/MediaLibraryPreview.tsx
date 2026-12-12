import React, { useEffect, useState } from 'react';
import { Film } from 'lucide-react';
import { mediaUrl } from '../../services/api.ts';
import type { MediaFile } from '../../types/index.ts';
import { isVideoMediaUrl } from '../../utils/brandingDefaults.ts';
import { localizedText } from '../../utils/i18n.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import { MediaThumbnail } from './MediaThumbnail.tsx';
import { ZeroBrokenImage } from '../ui/ZeroBrokenImage.tsx';
import { useWhiteBackgroundFilter } from '../ui/useWhiteBackgroundFilter.tsx';

interface MediaLibraryPreviewProps {
  item: MediaFile;
}

export const MediaLibraryPreview: React.FC<MediaLibraryPreviewProps> = ({ item }) => {
  const language = useAppStore((state) => state.language);
  const isEnglish = language === 'en';
  const [videoFailed, setVideoFailed] = useState(false);
  const [thumbnailFailed, setThumbnailFailed] = useState(false);
  const video = item.mime_type.startsWith('video/') || isVideoMediaUrl(item.url);
  const gif = item.mime_type === 'image/gif' || item.extension.toLowerCase() === 'gif';
  const originalUrl = mediaUrl(item.preview_url || item.url);
  const thumbnailUrl = item.thumbnail_url ? mediaUrl(item.thumbnail_url) : undefined;
  const imageUrl = gif ? originalUrl : thumbnailUrl || originalUrl;
  const { filterDefinition, filterStyle } = useWhiteBackgroundFilter(
    item.remove_white_background === true,
  );
  useEffect(() => {
    setVideoFailed(false);
    setThumbnailFailed(false);
  }, [item.id, item.preview_url, item.url]);

  if (video) {
    if (!videoFailed) {
      return (
        <video
          src={originalUrl}
          poster={thumbnailUrl}
          controls
          muted
          loop
          playsInline
          preload="metadata"
          onError={() => setVideoFailed(true)}
          className="h-full w-full object-contain"
        />
      );
    }

    if (thumbnailUrl && !thumbnailFailed) {
      return (
        <img
          src={thumbnailUrl}
          alt={localizedText(language, item.alt_text, item.alt_text_en) || item.name}
          onError={() => setThumbnailFailed(true)}
          className="h-full w-full object-contain"
        />
      );
    }

    return (
      <div className="flex flex-col items-center gap-1 text-(--theme-text-muted)" aria-label={isEnglish ? 'Video preview unavailable' : 'پیش‌نمایش ویدئو موجود نیست'}>
        <Film className="h-7 w-7" aria-hidden="true" />
        <span className="text-[10px]">{isEnglish ? 'Video preview unavailable' : 'پیش‌نمایش ویدئو در دسترس نیست'}</span>
      </div>
    );
  }

  if (!video && !gif) {
    return (
      <MediaThumbnail
        mediaId={item.id}
        alt={localizedText(language, item.alt_text, item.alt_text_en) || item.name}
        isVideo={false}
        originalUrl={originalUrl}
        thumbnailUrl={item.thumbnail_url}
      />
    );
  }

  return (
    <>
      {filterDefinition}
      <ZeroBrokenImage
        src={imageUrl}
        alt={localizedText(language, item.alt_text, item.alt_text_en) || item.name}
        className="h-full w-full object-contain"
        style={filterStyle}
        loading="eager"
      />
    </>
  );
};
