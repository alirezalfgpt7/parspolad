import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Download, Images, LayoutGrid, Maximize2, Pause, Play, SlidersHorizontal, X } from 'lucide-react';
import { CmsPageIntro } from '../../components/common/CmsPageIntro.tsx';
import { AnimatedBackground } from '../../components/effects/AnimatedBackground.tsx';
import { SeoHead } from '../../components/common/SeoHead.tsx';
import { Modal } from '../../components/ui/Modal.tsx';
import { Pagination } from '../../components/ui/Pagination.tsx';
import { SearchableSelect } from '../../components/ui/SearchableSelect.tsx';
import { ZeroBrokenImage } from '../../components/ui/ZeroBrokenImage.tsx';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion.ts';
import { Gallery3D } from '../../components/public/Gallery3D.tsx';
import { ApiError, apiRequest, mediaUrl } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import type { PhotoAlbum, PhotoAlbumMedia, PhotoAlbumSummary } from '../../types/index.ts';
import { DEFAULT_PHOTO_ALBUM_GALLERY3D_SETTINGS } from '../../utils/photoAlbumGallery3d.ts';
import { getMediaFilenameParts } from '../../utils/mediaFilename.ts';
import { acquireBodyScrollLock } from '../../utils/bodyScrollLock.ts';
import { usePublicListingLimit } from '../../hooks/usePublicListingLimit.ts';
import './PhotoAlbumsPage.css';

interface AlbumListResponse {
  data: PhotoAlbumSummary[];
  meta: { current_page: number; last_page: number; total: number };
}

const localized = (fa: string | null | undefined, en: string | null | undefined, language: string): string =>
  language === 'fa' ? fa || en || '' : en || fa || '';

const localizedImageAlt = (image: PhotoAlbumMedia, language: string): string =>
  localized(image.alt_text, image.alt_text_en, language) || image.name;

const AlbumCard: React.FC<{ album: PhotoAlbumSummary; language: string }> = ({ album, language }) => {
  const title = localized(album.title_fa, album.title_en, language);
  const description = localized(album.description_fa, album.description_en, language);

  return (
    <article className="photo-album-card group overflow-hidden rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) shadow-(--theme-card-shadow)">
      <Link to={`/albums/${album.slug}`} className="block">
        <div className="photo-album-card-cover relative overflow-hidden bg-(--theme-surface-muted)">
          <ZeroBrokenImage
            src={album.cover_thumbnail_url || album.cover_url || undefined}
            fallbackSrc={album.cover_url || undefined}
            alt={title}
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
          <span className="absolute bottom-3 end-3 rounded-full border border-white/30 bg-black/55 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">
            {album.media_count.toLocaleString(language === 'fa' ? 'fa-IR' : 'en-US')} {language === 'fa' ? 'تصویر' : 'photos'}
          </span>
        </div>
        <div className="photo-album-card-content">
          <h2 className="photo-album-card-title font-black text-(--theme-text) transition-colors group-hover:text-(--theme-primary-ink)">{title}</h2>
          {description && <p className="mt-2 line-clamp-2 text-sm leading-7 text-(--theme-text-muted)">{description}</p>}
          <span className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-(--theme-primary-ink)">
            {language === 'fa' ? 'مشاهدهٔ آلبوم' : 'View album'}
            <ChevronLeft className="h-4 w-4 rtl:rotate-0 ltr:rotate-180" aria-hidden="true" />
          </span>
        </div>
      </Link>
    </article>
  );
};

const ImageFilenameLabel: React.FC<{ image: PhotoAlbumMedia; surface?: boolean }> = ({ image, surface = false }) => {
  const filename = getMediaFilenameParts(image.name, image.extension);

  return (
    <span className={`photo-album-image-caption${surface ? ' photo-album-image-caption--surface' : ''}`} title={filename.filename} dir="ltr">
      <span className="photo-album-image-caption-name">{filename.name}</span>
      {filename.extension && <span className="photo-album-image-caption-extension">{filename.extension}</span>}
    </span>
  );
};

const ImageDownloadLink: React.FC<{ image: PhotoAlbumMedia; language: string; compact?: boolean }> = ({
  image,
  language,
  compact = false,
}) => {
  const filename = getMediaFilenameParts(image.name, image.extension).filename;
  const isPersian = language === 'fa';

  return (
    <a
      href={mediaUrl(image.url)}
      download={filename}
      aria-label={isPersian ? `دانلود تصویر ${filename}` : `Download image ${filename}`}
      title={isPersian ? 'دانلود تصویر اصلی' : 'Download original image'}
      className={`photo-album-download-link${compact ? ' photo-album-download-link--compact' : ''}`}
    >
      <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{isPersian ? 'دانلود' : 'Download'}</span>
    </a>
  );
};

const GalleryImageButton: React.FC<{
  image: PhotoAlbumMedia;
  index: number;
  effect: PhotoAlbum['image_effect'];
  cardEffect: PhotoAlbum['card_effect'];
  language: string;
  onOpen: () => void;
}> = ({ image, index, effect, cardEffect, language, onOpen }) => (
  <div className={`photo-album-image photo-album-image--${effect} photo-album-card-effect--${cardEffect}`}>
    <button
      type="button"
      onClick={onOpen}
      aria-label={language === 'fa'
        ? `${localizedImageAlt(image, language)}، تصویر ${index + 1}`
        : `${localizedImageAlt(image, language)}, image ${index + 1}`}
      className="photo-album-image-trigger group"
    >
      <span className="photo-album-image-visual">
        <ZeroBrokenImage
          src={image.thumbnail_url || image.url}
          fallbackSrc={image.url}
          alt={localizedImageAlt(image, language)}
          loading="lazy"
          className="photo-album-image-media"
        />
        <span className="photo-album-image-open">
          <Maximize2 className="h-6 w-6 drop-shadow" aria-hidden="true" />
        </span>
      </span>
    </button>
    <div className="photo-album-image-details">
      <ImageFilenameLabel image={image} />
      <ImageDownloadLink image={image} language={language} compact />
    </div>
  </div>
);

const AlbumGallery: React.FC<{
  album: PhotoAlbum;
  language: string;
  isImageOpen: boolean;
  onOpenImage: (image: PhotoAlbumMedia) => void;
}> = ({ album, language, isImageOpen, onOpenImage }) => {
  const prefersReducedMotion = usePrefersReducedMotion();
  const navigate = useNavigate();
  const gallery3dSettings = {
    ...DEFAULT_PHOTO_ALBUM_GALLERY3D_SETTINGS,
    ...album.gallery3d_settings,
  };
  const [viewMode, setViewMode] = useState<PhotoAlbum['layout']>(album.layout);
  const [activeIndex, setActiveIndex] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const activeImage = album.media[activeIndex];
  const columns = viewMode === 'grid'
    ? 10
    : viewMode === 'masonry'
      ? 6
      : viewMode === 'mosaic'
        ? 6
        : Math.max(2, Math.min(8, album.columns));
  const visibleImages = showAll ? album.media : album.media.slice(0, columns * Math.max(1, album.rows));
  const slider = viewMode === 'slider';
  const modeLabel = (mode: PhotoAlbum['layout']) => {
    if (mode === 'grid') return language === 'fa' ? 'شبکه‌ای' : 'Grid';
    if (mode === 'masonry') return language === 'fa' ? 'نامنظم' : 'Masonry';
    if (mode === 'mosaic') return language === 'fa' ? 'مترو' : 'Metro';
    if (mode === 'gallery3d') return language === 'fa' ? 'سه‌بعدی' : '3D Gallery';
    return language === 'fa' ? 'اسلایدر' : 'Slideshow';
  };
  const displayModes: PhotoAlbum['layout'][] = ['grid', 'masonry', 'mosaic', 'gallery3d', 'slider'];
  const changeActiveIndex = (index: number) => setActiveIndex((index + album.media.length) % album.media.length);

  useEffect(() => {
    if (!slider || !isPlaying || isHovered || prefersReducedMotion || album.media.length < 2) return;
    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % album.media.length);
    }, album.interval_ms);
    return () => window.clearInterval(timer);
  }, [album.interval_ms, album.media.length, isHovered, isPlaying, prefersReducedMotion, slider]);

  useEffect(() => {
    const releaseScrollLock = acquireBodyScrollLock();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (!isImageOpen && !document.querySelector('.gallery3d__lightbox')) navigate('/albums');
        return;
      }
      if (!slider) return;
      if (event.key === 'ArrowLeft') {
        setActiveIndex((index) => (index + (language === 'fa' ? 1 : album.media.length - 1)) % album.media.length);
      }
      if (event.key === 'ArrowRight') {
        setActiveIndex((index) => (index + (language === 'fa' ? album.media.length - 1 : 1)) % album.media.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      releaseScrollLock();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [album.media.length, isImageOpen, language, navigate, slider]);

  if (!activeImage) return null;

  const renderModeSelect = () => (
    <div className="photo-album-mode-select">
      <Images className="h-4 w-4 shrink-0" aria-hidden="true" />
      <SearchableSelect
        ariaLabel={language === 'fa' ? 'حالت نمایش آلبوم' : 'Album display mode'}
        value={viewMode}
        onChange={(value) => setViewMode(value as PhotoAlbum['layout'])}
        options={displayModes.map((mode) => ({ value: mode, label: modeLabel(mode) }))}
        compact
        portal
        className="photo-album-mode-select-control"
        buttonClassName="photo-album-mode-select-trigger"
        buttonStyle={{ color: 'var(--theme-text)' }}
      />
    </div>
  );

  return createPortal(
    <div
      className="photo-album-fullscreen"
      role="dialog"
      aria-modal="true"
      aria-label={language === 'fa' ? 'نمایش تمام‌صفحهٔ آلبوم' : 'Full-screen album slideshow'}
      dir={language === 'fa' ? 'rtl' : 'ltr'}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <AnimatedBackground particles />
      <header className="photo-album-fullscreen-header">
        <h1 className="photo-album-fullscreen-title">{localized(album.title_fa, album.title_en, language)}</h1>
        <div className="photo-album-fullscreen-info">
          <span className="photo-album-image-count photo-album-image-count--fullscreen" dir="ltr">
            {String(activeIndex + 1).padStart(2, '0')} / {String(album.media.length).padStart(2, '0')}
          </span>
        </div>
        {renderModeSelect()}
        <div className="photo-album-fullscreen-actions">
          {slider && (
            <button
              type="button"
              onClick={() => setIsPlaying((playing) => !playing)}
              aria-pressed={isPlaying}
              className="photo-album-icon-button photo-album-icon-button--fullscreen"
              aria-label={isPlaying ? (language === 'fa' ? 'توقف پخش خودکار' : 'Pause slideshow') : (language === 'fa' ? 'ادامه پخش خودکار' : 'Resume slideshow')}
              title={isPlaying ? (language === 'fa' ? 'توقف پخش' : 'Pause') : (language === 'fa' ? 'ادامه پخش' : 'Play')}
            >
              {isPlaying ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
            </button>
          )}
          <Link
            to="/albums"
            className="photo-album-icon-button photo-album-icon-button--fullscreen"
            aria-label={language === 'fa' ? 'خروج از آلبوم' : 'Exit album'}
            title={language === 'fa' ? 'خروج' : 'Exit'}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </header>
      <main className={`photo-album-fullscreen-content ${slider ? 'photo-album-fullscreen-content--slider' : ''}`}>
        {slider ? (
          <div className="photo-album-fullscreen-stage" aria-live={isPlaying ? 'off' : 'polite'}>
            {album.media.length > 1 && (
              <button
                type="button"
                onClick={() => changeActiveIndex(activeIndex - 1)}
                className="photo-album-fullscreen-nav photo-album-fullscreen-nav--previous"
                aria-label={language === 'fa' ? 'تصویر قبلی' : 'Previous image'}
              >
                {language === 'fa' ? <ChevronRight className="h-6 w-6" /> : <ChevronLeft className="h-6 w-6" />}
              </button>
            )}
            <div className="photo-album-fullscreen-image-wrap">
              <ZeroBrokenImage
                key={activeImage.id}
                src={activeImage.url}
                alt={localizedImageAlt(activeImage, language)}
                className={`photo-album-fullscreen-image photo-album-fullscreen-image--${album.transition}`}
                loading="eager"
              />
            </div>
            {album.media.length > 1 && (
              <button
                type="button"
                onClick={() => changeActiveIndex(activeIndex + 1)}
                className="photo-album-fullscreen-nav photo-album-fullscreen-nav--next"
                aria-label={language === 'fa' ? 'تصویر بعدی' : 'Next image'}
              >
                {language === 'fa' ? <ChevronLeft className="h-6 w-6" /> : <ChevronRight className="h-6 w-6" />}
              </button>
            )}
          </div>
        ) : viewMode === 'gallery3d' ? (
          <div className="photo-album-fullscreen-3d">
            <Gallery3D
              images={album.media}
              settings={gallery3dSettings}
              title=""
              direction={language === 'fa' ? 'rtl' : 'ltr'}
              language={language}
              activeIndex={activeIndex}
              onActiveIndexChange={setActiveIndex}
            />
          </div>
        ) : (
          <div className="photo-album-fullscreen-gallery">
            <section
              className={`photo-album-gallery photo-album-gallery--${viewMode}`}
              style={{ '--album-columns': columns } as React.CSSProperties}
              aria-label={language === 'fa' ? 'تصاویر آلبوم' : 'Album images'}
            >
              {visibleImages.map((image, index) => (
                <GalleryImageButton
                  key={image.id}
                  image={image}
                  index={index}
                  effect={album.image_effect}
                  cardEffect={album.card_effect}
                  language={language}
                  onOpen={() => onOpenImage(image)}
                />
              ))}
            </section>
            {visibleImages.length < album.media.length && (
              <button
                type="button"
                onClick={() => setShowAll(true)}
                className="photo-album-fullscreen-show-all"
              >
                {language === 'fa' ? `نمایش همهٔ ${album.media.length} تصویر` : `Show all ${album.media.length} photos`}
              </button>
            )}
          </div>
        )}
      </main>
      {slider && (
        <footer className="photo-album-fullscreen-footer">
          <div className="photo-album-fullscreen-caption-row flex items-center justify-between gap-3">
            <ImageFilenameLabel image={activeImage} />
            <ImageDownloadLink image={activeImage} language={language} compact />
            <span className="shrink-0 text-[11px] text-white/55">{language === 'fa' ? 'تصاویر آلبوم' : 'Album frames'}</span>
          </div>
          <div className="photo-album-filmstrip" aria-label={language === 'fa' ? 'انتخاب تصویر' : 'Select image'}>
            {album.media.map((item, index) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={language === 'fa' ? `رفتن به تصویر ${index + 1}` : `Go to image ${index + 1}`}
                aria-current={index === activeIndex ? 'true' : undefined}
                className={`photo-album-film-frame ${index === activeIndex ? 'is-active' : ''}`}
              >
                <ZeroBrokenImage src={item.thumbnail_url || item.url} fallbackSrc={item.url} alt="" loading="lazy" />
              </button>
            ))}
          </div>
        </footer>
      )}
    </div>,
    document.body,
  );
};

export const PhotoAlbumsPage: React.FC = () => {
  const { language, addToast } = useAppStore();
  const perPage = usePublicListingLimit('albums');
  const { slug } = useParams<{ slug: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const [albums, setAlbums] = useState<PhotoAlbumSummary[]>([]);
  const [album, setAlbum] = useState<PhotoAlbum | null>(null);
  const [loadedSlug, setLoadedSlug] = useState<string | null>(null);
  const [errorSlug, setErrorSlug] = useState<string | null>(null);
  const [albumNotFound, setAlbumNotFound] = useState(false);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState<PhotoAlbumMedia | null>(null);
  const isPersian = language === 'fa';
  const pageTitle = slug
    ? localized(album?.title_fa, album?.title_en, language) || (isPersian ? 'آلبوم تصاویر' : 'Photo Album')
    : isPersian ? 'آلبوم تصاویر' : 'Photo Albums';
  const seoImage = album?.media[0]?.thumbnail_url || album?.media[0]?.url;

  useEffect(() => {
    let active = true;
    setLoading(true);
    setAlbum(null);
    setLoadedSlug(null);
    setErrorSlug(null);
    setAlbumNotFound(false);

    const request = slug
      ? apiRequest<{ data: PhotoAlbum }>(`/albums/${encodeURIComponent(slug)}`)
          .then((response) => {
            if (active) {
              setAlbum(response.data);
              setLoadedSlug(slug);
            }
          })
      : apiRequest<AlbumListResponse>(`/albums?page=${page}&per_page=${perPage}`)
          .then((response) => {
            if (active) {
              setAlbums(response.data);
              setLastPage(response.meta.last_page);
            }
          });

    request
      .catch((error: unknown) => {
        if (active) {
          if (slug && error instanceof ApiError && error.status === 404) {
            setAlbumNotFound(true);
            return;
          }
          if (slug) setErrorSlug(slug);
          addToast('error', error instanceof Error
            ? error.message
            : isPersian ? 'دریافت آلبوم‌های تصاویر ناموفق بود.' : 'Photo albums could not be loaded.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [addToast, page, perPage, slug]);

  if (slug && albumNotFound) return <Navigate to="/404" replace />;

  if (slug && (loading || (loadedSlug !== slug && errorSlug !== slug))) {
    return createPortal(
      <div className="photo-album-fullscreen photo-album-loading" role="status" aria-label={isPersian ? 'در حال بارگذاری آلبوم' : 'Loading album'}>
        <AnimatedBackground particles />
      </div>,
      document.body,
    );
  }

  if (slug) {
    if (!album) {
      return (
        <main className="mx-auto min-h-[65vh] max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-dashed border-(--theme-border-strong) p-12 text-center text-sm text-(--theme-text-muted)">
            {isPersian ? 'این آلبوم پیدا نشد یا منتشر نشده است.' : 'This album was not found or is unpublished.'}
          </div>
        </main>
      );
    }

    if (!album.media.length) {
      return (
        <main className="mx-auto min-h-[65vh] max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-dashed border-(--theme-border-strong) p-12 text-center text-sm text-(--theme-text-muted)">
            {isPersian ? 'تصویری برای نمایش در این آلبوم موجود نیست.' : 'There are no images in this album yet.'}
          </div>
        </main>
      );
    }

    return (
      <>
        <SeoHead
          title={localized(album.title_fa, album.title_en, language)}
          description={localized(album.description_fa, album.description_en, language)
            || (isPersian ? 'آلبوم تصاویر شرکت پارس پولاد آقایی' : 'Pars Poolad Aghaee photo album')}
          image={seoImage ? mediaUrl(seoImage) : undefined}
          language={language}
        />
        <AlbumGallery
          album={album}
          language={language}
          isImageOpen={Boolean(selectedImage)}
          onOpenImage={setSelectedImage}
        />
        <Modal
          open={Boolean(selectedImage)}
          onClose={() => setSelectedImage(null)}
          title={selectedImage ? localizedImageAlt(selectedImage, language) : (isPersian ? 'تصویر' : 'Photo')}
          size="xl"
        >
          {selectedImage && (
            <>
              <ZeroBrokenImage
                src={selectedImage.url}
                alt={localizedImageAlt(selectedImage, language)}
                className="mx-auto max-h-[68vh] max-w-full object-contain"
                loading="eager"
              />
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-(--theme-border) pt-3">
                <ImageFilenameLabel image={selectedImage} surface />
                <ImageDownloadLink image={selectedImage} language={language} />
              </div>
            </>
          )}
        </Modal>
      </>
    );
  }

  return (
    <main className="mx-auto min-h-[65vh] max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <SeoHead
        title={pageTitle}
        description={isPersian
          ? 'مجموعهٔ تصاویر پروژه‌ها و فعالیت‌های پارس پولاد آقایی را در آلبوم‌های تصویری ببینید.'
          : 'Browse project and company photos in the Pars Poolad Aghaee image albums.'}
        image={seoImage ? mediaUrl(seoImage) : undefined}
        language={language}
      />
      <CmsPageIntro
        slug="albums"
        className="mb-8"
        showContent={false}
        showSeo={false}
        titleOverride={slug ? pageTitle : undefined}
        subtitleOverride={slug
          ? localized(album?.description_fa, album?.description_en, language)
            || (isPersian ? `${album?.media.length || 0} تصویر` : `${album?.media.length || 0} photos`)
          : undefined}
        badgeOverride={slug ? 'PHOTO ALBUM' : undefined}
      />
      {slug ? (
        <div className="space-y-7">
          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }, (_, index) => <div key={index} className="aspect-4/3 animate-pulse rounded-2xl bg-(--theme-surface-muted)" />)}
            </div>
          ) : album ? (
            <>
              {album.media.length ? (
                <AlbumGallery
                  album={album}
                  language={language}
                  isImageOpen={Boolean(selectedImage)}
                  onOpenImage={setSelectedImage}
                />
              ) : (
                <div className="rounded-2xl border border-dashed border-(--theme-border-strong) p-12 text-center text-sm text-(--theme-text-muted)">
                  {isPersian ? 'تصویری برای نمایش در این آلبوم موجود نیست.' : 'There are no images in this album yet.'}
                </div>
              )}
            </>
          ) : (
            <div className="rounded-2xl border border-dashed border-(--theme-border-strong) p-12 text-center text-sm text-(--theme-text-muted)">
              {isPersian ? 'این آلبوم پیدا نشد یا منتشر نشده است.' : 'This album was not found or is unpublished.'}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-7">
          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 6 }, (_, index) => <div key={index} className="aspect-4/3 animate-pulse rounded-2xl bg-(--theme-surface-muted)" />)}
            </div>
          ) : albums.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {albums.map((item) => <AlbumCard key={item.id} album={item} language={language} />)}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-(--theme-border-strong) p-12 text-center text-sm text-(--theme-text-muted)">
              {isPersian ? 'هنوز آلبوم تصویری منتشر نشده است.' : 'No photo albums have been published yet.'}
            </div>
          )}
          {!loading && (
            <Pagination
              page={page}
              lastPage={lastPage}
              onChange={(nextPage) => setSearchParams(nextPage === 1 ? {} : { page: String(nextPage) })}
            />
          )}
        </div>
      )}
      <Modal
        open={Boolean(selectedImage)}
        onClose={() => setSelectedImage(null)}
        title={selectedImage ? localizedImageAlt(selectedImage, language) : (isPersian ? 'تصویر' : 'Photo')}
        size="xl"
      >
        {selectedImage && (
          <>
            <ZeroBrokenImage
              src={selectedImage.url}
              alt={localizedImageAlt(selectedImage, language)}
              className="mx-auto max-h-[68vh] max-w-full object-contain"
              loading="eager"
            />
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-(--theme-border) pt-3">
              <ImageFilenameLabel image={selectedImage} surface />
              <ImageDownloadLink image={selectedImage} language={language} />
            </div>
          </>
        )}
      </Modal>
    </main>
  );
};
