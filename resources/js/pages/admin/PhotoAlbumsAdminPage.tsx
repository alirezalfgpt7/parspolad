import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, FileText, Images, LayoutGrid, LoaderCircle, Pencil, Plus, Trash2 } from 'lucide-react';
import { AdminPageHeader } from '../../components/admin/AdminPageHeader.tsx';
import { TabbedFormModal, TabbedFormPanel } from '../../components/admin/TabbedFormModal.tsx';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog.tsx';
import { MediaThumbnail } from '../../components/admin/MediaThumbnail.tsx';
import { Pagination } from '../../components/ui/Pagination.tsx';
import { SearchableSelect } from '../../components/ui/SearchableSelect.tsx';
import { apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import type { MediaFile, PhotoAlbum, PhotoAlbumMedia } from '../../types/index.ts';
import {
  DEFAULT_PHOTO_ALBUM_GALLERY3D_SETTINGS,
  type PhotoAlbumGallery3DSettings,
} from '../../utils/photoAlbumGallery3d.ts';

interface AlbumForm {
  title_fa: string;
  title_en: string;
  slug: string;
  description_fa: string;
  description_en: string;
  cover_media_id: number | null;
  layout: PhotoAlbum['layout'];
  gallery3d_settings: PhotoAlbumGallery3DSettings;
  columns: number;
  rows: number;
  transition: PhotoAlbum['transition'];
  interval_ms: number;
  image_effect: PhotoAlbum['image_effect'];
  card_effect: PhotoAlbum['card_effect'];
  sort_order: number;
  is_active: boolean;
}

interface AlbumListResponse {
  data: PhotoAlbum[];
  meta: { current_page: number; last_page: number; total: number };
}

interface MediaListResponse {
  data: MediaFile[];
  meta: { last_page: number; total: number };
}

const emptyForm = (): AlbumForm => ({
  title_fa: '',
  title_en: '',
  slug: '',
  description_fa: '',
  description_en: '',
  cover_media_id: null,
  layout: 'gallery3d',
  gallery3d_settings: { ...DEFAULT_PHOTO_ALBUM_GALLERY3D_SETTINGS },
  columns: 3,
  rows: 2,
  transition: 'fade',
  interval_ms: 5000,
  image_effect: 'zoom',
  card_effect: 'lift',
  sort_order: 0,
  is_active: true,
});

const toAlbumMedia = (media: MediaFile | PhotoAlbumMedia): PhotoAlbumMedia => ({
  id: media.id,
  name: media.name,
  url: media.url,
  alt_text: media.alt_text,
  description: media.description,
});

const createSlug = (value: string): string => value
  .toLowerCase()
  .trim()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '')
  .slice(0, 100);

const fieldClass = 'w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2.5 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)';

export const PhotoAlbumsAdminPage: React.FC = () => {
  const { addToast, language } = useAppStore();
  const isEnglish = language === 'en';
  const text = (persian: string, english: string) => isEnglish ? english : persian;
  const [albums, setAlbums] = useState<PhotoAlbum[]>([]);
  const [albumPage, setAlbumPage] = useState(1);
  const [albumLastPage, setAlbumLastPage] = useState(1);
  const [albumsLoading, setAlbumsLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loadingAlbum, setLoadingAlbum] = useState(false);
  const [form, setForm] = useState<AlbumForm>(emptyForm);
  const [selectedMedia, setSelectedMedia] = useState<PhotoAlbumMedia[]>([]);
  const [selectedMediaExpanded, setSelectedMediaExpanded] = useState(false);
  const [images, setImages] = useState<MediaFile[]>([]);
  const [mediaPage, setMediaPage] = useState(1);
  const [mediaLastPage, setMediaLastPage] = useState(1);
  const [mediaTotal, setMediaTotal] = useState(0);
  const [mediaLoading, setMediaLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [slugEdited, setSlugEdited] = useState(false);
  const [deleteAlbum, setDeleteAlbum] = useState<PhotoAlbum | null>(null);
  const [deleting, setDeleting] = useState(false);
  const requestSequence = useRef(0);

  const loadAlbums = async (targetPage = albumPage) => {
    setAlbumsLoading(true);
    try {
      const response = await apiRequest<AlbumListResponse>(`/admin/albums?per_page=20&page=${targetPage}`);
      if (targetPage > response.meta.last_page) {
        setAlbumPage(Math.max(1, response.meta.last_page));
        return;
      }
      setAlbums(response.data);
      setAlbumLastPage(response.meta.last_page);
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('بارگذاری آلبوم‌ها ناموفق بود.', 'Failed to load albums.'));
    } finally {
      setAlbumsLoading(false);
    }
  };

  useEffect(() => {
    void loadAlbums(albumPage);
  }, [albumPage]);

  useEffect(() => {
    if (!formOpen) return;
    const sequence = ++requestSequence.current;
    setMediaLoading(true);
    apiRequest<MediaListResponse>(
      `/admin/media?type=images&source_only=1&public_only=1&sort=newest&page=${mediaPage}&per_page=18`,
    )
      .then((response) => {
        if (sequence !== requestSequence.current) return;
        setImages(response.data);
        setMediaLastPage(response.meta.last_page);
        setMediaTotal(response.meta.total);
      })
      .catch((error: unknown) => {
        if (sequence === requestSequence.current) {
          addToast('error', error instanceof Error ? error.message : text('بارگذاری تصاویر کتابخانه ناموفق بود.', 'Failed to load library images.'));
        }
      })
      .finally(() => {
        if (sequence === requestSequence.current) setMediaLoading(false);
      });
  }, [addToast, formOpen, mediaPage]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm());
    setSelectedMedia([]);
    setSelectedMediaExpanded(false);
    setMediaPage(1);
    setSlugEdited(false);
    setFormOpen(true);
  };

  const openEdit = async (albumId: number) => {
    setLoadingAlbum(true);
    try {
      const response = await apiRequest<{ data: PhotoAlbum }>(`/admin/albums/${albumId}`);
      const album = response.data;
      setEditingId(album.id);
      setForm({
        title_fa: album.title_fa,
        title_en: album.title_en,
        slug: album.slug,
        description_fa: album.description_fa || '',
        description_en: album.description_en || '',
        cover_media_id: album.cover_media_id,
        layout: album.layout,
        gallery3d_settings: {
          ...DEFAULT_PHOTO_ALBUM_GALLERY3D_SETTINGS,
          ...album.gallery3d_settings,
        },
        columns: album.columns,
        rows: album.rows,
        transition: album.transition,
        interval_ms: album.interval_ms,
        image_effect: album.image_effect,
        card_effect: album.card_effect,
        sort_order: album.sort_order,
        is_active: album.is_active,
      });
      setSelectedMedia(album.media.map(toAlbumMedia));
      setSelectedMediaExpanded(false);
      setMediaPage(1);
      setSlugEdited(true);
      setFormOpen(true);
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('دریافت اطلاعات آلبوم ناموفق بود.', 'Failed to load album details.'));
    } finally {
      setLoadingAlbum(false);
    }
  };

  const updateForm = <K extends keyof AlbumForm>(key: K, value: AlbumForm[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const updateGallery3DSetting = <K extends keyof PhotoAlbumGallery3DSettings>(
    key: K,
    value: PhotoAlbumGallery3DSettings[K],
  ) => {
    setForm((current) => ({
      ...current,
      gallery3d_settings: { ...current.gallery3d_settings, [key]: value },
    }));
  };

  const toggleMedia = (media: MediaFile) => {
    setSelectedMedia((current) => {
      const exists = current.some((item) => item.id === media.id);
      if (exists) {
        const next = current.filter((item) => item.id !== media.id);
        if (form.cover_media_id === media.id) {
          setForm((previous) => ({ ...previous, cover_media_id: next[0]?.id ?? null }));
        }
        return next;
      }
      if (current.length >= 60) {
        addToast('info', text('هر آلبوم حداکثر می‌تواند ۶۰ تصویر داشته باشد.', 'An album can contain up to 60 images.'));
        return current;
      }
      const next = [...current, toAlbumMedia(media)];
      if (!form.cover_media_id) {
        setForm((previous) => ({ ...previous, cover_media_id: media.id }));
      }
      return next;
    });
  };

  const removeSelected = (mediaId: number) => {
    setSelectedMedia((current) => {
      const next = current.filter((item) => item.id !== mediaId);
      if (form.cover_media_id === mediaId) {
        setForm((previous) => ({ ...previous, cover_media_id: next[0]?.id ?? null }));
      }
      return next;
    });
  };

  const saveAlbum = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const settings = form.gallery3d_settings;
    const matchesStep = (value: number, min: number, step: number) =>
      Math.abs((value - min) / step - Math.round((value - min) / step)) < 1e-6;
    if (
      !form.title_fa.trim()
      || form.title_fa.length > 160
      || !form.title_en.trim()
      || form.title_en.length > 160
      || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug)
      || form.slug.length > 100
      || form.description_fa.length > 2000
      || form.description_en.length > 2000
    ) {
      addToast('error', text('عنوان‌ها، آدرس کوتاه یا توضیحات آلبوم معتبر نیستند.', 'Album titles, slug, or descriptions are invalid.'));
      return;
    }
    if (
      !Number.isInteger(form.sort_order) || form.sort_order < 0 || form.sort_order > 100000
      || !Number.isInteger(form.columns) || form.columns < 2 || form.columns > 8
      || !Number.isInteger(form.rows) || form.rows < 1 || form.rows > 10
      || !Number.isInteger(form.interval_ms) || form.interval_ms < 2500 || form.interval_ms > 15000 || form.interval_ms % 500 !== 0
      || settings.autoplayInterval < 1000 || settings.autoplayInterval > 15000 || !matchesStep(settings.autoplayInterval, 1000, 500)
      || settings.transitionSpeed < 100 || settings.transitionSpeed > 2500 || !matchesStep(settings.transitionSpeed, 100, 50)
      || !Number.isInteger(settings.visibleSideCards) || settings.visibleSideCards < 1 || settings.visibleSideCards > 3
      || settings.cardWidth < 220 || settings.cardWidth > 700 || !matchesStep(settings.cardWidth, 220, 20)
      || settings.gap < 0 || settings.gap > 100 || !matchesStep(settings.gap, 0, 4)
      || settings.perspective < 500 || settings.perspective > 2000 || !matchesStep(settings.perspective, 500, 100)
      || settings.sideScale < 0.4 || settings.sideScale > 1 || !matchesStep(settings.sideScale, 0.4, 0.05)
      || settings.sideOpacity < 0 || settings.sideOpacity > 1 || !matchesStep(settings.sideOpacity, 0, 0.05)
      || !Number.isInteger(settings.sideBlur) || settings.sideBlur < 0 || settings.sideBlur > 10
      || settings.curve < 0 || settings.curve > 100 || !matchesStep(settings.curve, 0, 5)
    ) {
      addToast('error', text('مقادیر ترتیب و تنظیمات نمایش آلبوم باید در بازهٔ مجاز باشند.', 'Album order and display settings must be within the allowed ranges.'));
      return;
    }
    if (!selectedMedia.length) {
      addToast('error', text('حداقل یک تصویر از کتابخانه برای آلبوم انتخاب کنید.', 'Select at least one library image for the album.'));
      return;
    }

    setSaving(true);
    const payload = {
      ...form,
      cover_media_id: form.cover_media_id || selectedMedia[0].id,
      media_ids: selectedMedia.map((media) => media.id),
    };
    try {
      await apiRequest(editingId ? `/admin/albums/${editingId}` : '/admin/albums', {
        method: editingId ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      });
      setFormOpen(false);
      await loadAlbums();
      addToast('success', editingId ? text('تنظیمات آلبوم ذخیره شد.', 'Album settings saved.') : text('آلبوم تصاویر ساخته شد.', 'Photo album created.'));
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('ذخیره آلبوم ناموفق بود.', 'Failed to save album.'));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteAlbum) return;
    setDeleting(true);
    try {
      await apiRequest(`/admin/albums/${deleteAlbum.id}`, { method: 'DELETE' });
      setDeleteAlbum(null);
      await loadAlbums();
      addToast('success', text('آلبوم حذف شد؛ فایل‌های کتابخانه دست‌نخورده باقی ماندند.', 'Album deleted; library files were not affected.'));
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('حذف آلبوم ناموفق بود.', 'Failed to delete album.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={Images}
        eyebrow="Photo gallery"
        title={text('مدیریت آلبوم تصاویر', 'Photo albums')}
        description={text('آلبوم‌های عمومی را با تصاویر کتابخانه بسازید و چیدمان، تعداد ردیف و ستون و افکت نمایش آن‌ها را تنظیم کنید.', 'Create public albums from library images and configure their layout, dimensions, and effects.')}
        actions={(
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-(--theme-btn-bg) px-4 py-2.5 text-sm font-bold text-(--theme-btn-text) transition hover:bg-(--theme-btn-hover)"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {text('آلبوم جدید', 'New album')}
          </button>
        )}
      />

      {albumsLoading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-(--theme-card-border) p-12 text-sm text-(--theme-text-muted)">
          <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
          {text('در حال دریافت آلبوم‌ها...', 'Loading albums...')}
        </div>
      ) : albums.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {albums.map((album) => (
            <article key={album.id} className="overflow-hidden rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) shadow-(--theme-card-shadow)">
              <div className="flex gap-4 p-4">
                <div className="h-24 w-32 shrink-0 overflow-hidden rounded-xl bg-(--theme-surface-muted)">
                  {album.cover_media_id ? (
                    <MediaThumbnail mediaId={album.cover_media_id} alt={isEnglish ? album.title_en || album.title_fa : album.title_fa} isVideo={false} originalUrl={album.cover_url || undefined} />
                  ) : <Images className="m-auto h-8 w-8 text-(--theme-text-muted)" aria-hidden="true" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="truncate text-sm font-black text-(--theme-text)">{isEnglish ? album.title_en || album.title_fa : album.title_fa}</h2>
                    <span className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-bold ${album.is_active ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-(--theme-surface-muted) text-(--theme-text-muted)'}`}>
                      {album.is_active ? text('منتشرشده', 'Published') : text('پیش‌نویس', 'Draft')}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs text-(--theme-text-muted)" dir="ltr">/albums/{album.slug}</p>
                  <p className="mt-2 text-xs text-(--theme-text-muted)">
                    {(album.media_count ?? album.media.length).toLocaleString(isEnglish ? 'en-US' : 'fa-IR')} {text('تصویر', 'images')} · {album.layout}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-(--theme-border) px-4 py-3">
                <a href={`/albums/${album.slug}`} target="_blank" rel="noreferrer" className="text-xs font-semibold text-(--theme-link) hover:underline">
                  {text('مشاهدهٔ صفحه', 'View page')}
                </a>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void openEdit(album.id)}
                    disabled={loadingAlbum}
                    className="inline-flex items-center gap-1 rounded-lg border border-(--theme-border) px-2.5 py-1.5 text-xs font-semibold text-(--theme-text) hover:bg-(--theme-surface-muted) disabled:opacity-50"
                  >
                    {loadingAlbum ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Pencil className="h-3.5 w-3.5" />}
                    {text('ویرایش', 'Edit')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteAlbum(album)}
                    className="rounded-lg p-1.5 text-red-600 hover:bg-red-500/10 dark:text-red-400"
                    aria-label={`${text('حذف آلبوم', 'Delete album')} ${isEnglish ? album.title_en || album.title_fa : album.title_fa}`}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-(--theme-border-strong) bg-(--theme-card-surface) p-12 text-center">
          <Images className="mx-auto h-10 w-10 text-(--theme-text-muted)" aria-hidden="true" />
          <h2 className="mt-3 text-base font-bold text-(--theme-text)">{text('هنوز آلبومی ساخته نشده است', 'No albums have been created yet')}</h2>
          <p className="mt-1 text-sm text-(--theme-text-muted)">{text('برای شروع، تصاویر عمومی کتابخانه را در یک آلبوم مرتب کنید.', 'Start by arranging public library images into an album.')}</p>
        </div>
      )}
      {!albumsLoading && albums.length > 0 && (
        <Pagination page={albumPage} lastPage={albumLastPage} onChange={setAlbumPage} />
      )}

      <TabbedFormModal
        open={formOpen}
        onClose={() => {
          if (!saving) setFormOpen(false);
        }}
        title={editingId ? text('ویرایش آلبوم تصاویر', 'Edit photo album') : text('ساخت آلبوم تصاویر', 'Create photo album')}
        tabs={[
          { id: 'details', label: text('اطلاعات آلبوم', 'Album details'), icon: <FileText className="h-4 w-4" /> },
          { id: 'images', label: text('انتخاب تصاویر', 'Select images'), icon: <Images className="h-4 w-4" /> },
          { id: 'layout', label: text('چیدمان و نمایش', 'Layout & display'), icon: <LayoutGrid className="h-4 w-4" /> },
        ]}
        onSubmit={saveAlbum}
        submitLabel={text('ذخیره آلبوم', 'Save album')}
        saving={saving}
        disabled={selectedMedia.length === 0}
      >
        <TabbedFormPanel id="details">
          <section className="grid gap-4 md:grid-cols-2">
            <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
              <span>{text('عنوان فارسی', 'Title (Persian)')}</span>
              <input required maxLength={160} value={form.title_fa} onChange={(event) => updateForm('title_fa', event.target.value)} className={fieldClass} />
            </label>
            <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
              <span>{text('عنوان انگلیسی', 'Title (English)')}</span>
              <input
                required
                maxLength={160}
                value={form.title_en}
                onChange={(event) => {
                  updateForm('title_en', event.target.value);
                  if (!slugEdited) updateForm('slug', createSlug(event.target.value));
                }}
                className={fieldClass}
              />
            </label>
            <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
              <span>{text('آدرس کوتاه صفحه', 'Page slug')}</span>
              <input
                required
                pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                maxLength={100}
                dir="ltr"
                value={form.slug}
                onChange={(event) => {
                  setSlugEdited(true);
                  updateForm('slug', createSlug(event.target.value));
                }}
                className={`${fieldClass} font-mono`}
              />
            </label>
            <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
              <span>{text('ترتیب نمایش', 'Display order')}</span>
              <input type="number" min={0} max={100000} value={form.sort_order} onChange={(event) => updateForm('sort_order', Number(event.target.value))} className={fieldClass} />
            </label>
            <label className="space-y-1.5 text-xs font-semibold text-(--theme-text) md:col-span-2">
              <span>{text('توضیحات فارسی', 'Description (Persian)')}</span>
              <textarea rows={2} maxLength={2000} value={form.description_fa} onChange={(event) => updateForm('description_fa', event.target.value)} className={fieldClass} />
            </label>
            <label className="space-y-1.5 text-xs font-semibold text-(--theme-text) md:col-span-2">
              <span>{text('توضیحات انگلیسی', 'Description (English)')}</span>
              <textarea rows={2} maxLength={2000} value={form.description_en} onChange={(event) => updateForm('description_en', event.target.value)} className={fieldClass} />
            </label>
          </section>
        </TabbedFormPanel>

        <TabbedFormPanel id="images">
          <section className="space-y-3 rounded-2xl border border-(--theme-border) bg-(--theme-surface-muted)/50 p-4">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h3 className="text-sm font-black text-(--theme-text)">{text('انتخاب تصاویر از کتابخانه', 'Select images from the library')}</h3>
                <p className="mt-1 text-xs text-(--theme-text-muted)">{text('فقط تصاویر اصلی و عمومی کتابخانه قابل انتخاب‌اند؛ فایل‌های در دسترس‌نبودنی غیرفعال هستند. حداکثر ۶۰ تصویر.', 'Only original, public library images can be selected. Unavailable files are disabled. Up to 60 images.')}</p>
              </div>
              <span className="text-xs font-bold text-(--theme-primary-ink)">{selectedMedia.length} / 60 {text('انتخاب‌شده', 'selected')}</span>
            </div>

            {selectedMedia.length > 0 && (
              <div className="overflow-hidden rounded-xl border border-(--theme-border) bg-(--theme-card-surface)">
                <button
                  type="button"
                  aria-expanded={selectedMediaExpanded}
                  aria-controls="selected-album-media"
                  onClick={() => setSelectedMediaExpanded((expanded) => !expanded)}
                  className="flex min-h-12 w-full min-w-0 items-center justify-between gap-3 px-3 py-2 text-start hover:bg-(--theme-surface-muted)"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-bold text-(--theme-text)">
                      {text('مدیریت تصاویر انتخاب‌شده', 'Manage selected images')} ({selectedMedia.length})
                    </span>
                    <span className="mt-0.5 block truncate text-[11px] text-(--theme-text-muted)">
                      {text('کاور:', 'Cover:')} {selectedMedia.find((media) => media.id === form.cover_media_id)?.name || text('انتخاب نشده', 'None selected')}
                    </span>
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-(--theme-text-muted) transition-transform ${selectedMediaExpanded ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </button>
                <div
                  id="selected-album-media"
                  hidden={!selectedMediaExpanded}
                  className="max-h-36 overflow-y-auto overscroll-contain border-t border-(--theme-border) p-2"
                >
                  <div className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-2">
                    {selectedMedia.map((media, index) => (
                      <div key={media.id} className="flex min-w-0 items-center gap-2 rounded-lg border border-(--theme-border) px-2 py-1.5">
                        <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 text-[11px] text-(--theme-text)" title={media.name}>
                          <input
                            type="radio"
                            name="album-cover"
                            checked={form.cover_media_id === media.id}
                            onChange={() => updateForm('cover_media_id', media.id)}
                            aria-label={text(`انتخاب ${media.name} به‌عنوان کاور`, `Select ${media.name} as cover`)}
                          />
                          <span className="truncate">
                            {index + 1}. {media.name}
                          </span>
                        </label>
                        <button
                          type="button"
                          onClick={() => removeSelected(media.id)}
                          className="shrink-0 rounded p-1 text-red-600 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/30"
                          aria-label={text(`حذف ${media.name} از آلبوم`, `Remove ${media.name} from album`)}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {mediaLoading ? (
              <div className="flex items-center justify-center gap-2 p-8 text-sm text-(--theme-text-muted)">
                <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                {text('در حال دریافت تصاویر...', 'Loading images...')}
              </div>
            ) : images.length ? (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-6">
                {images.map((image) => {
                  const selected = selectedMedia.some((item) => item.id === image.id);
                  const unavailable = image.source_available === false;
                  return (
                    <button
                      type="button"
                      key={image.id}
                      disabled={unavailable || (!selected && selectedMedia.length >= 60)}
                      onClick={() => toggleMedia(image)}
                      className={`relative overflow-hidden rounded-xl border text-start transition ${selected ? 'border-(--theme-primary) ring-2 ring-(--theme-primary)/30' : 'border-(--theme-border)'} disabled:cursor-not-allowed disabled:opacity-45`}
                      title={unavailable ? text('فایل اصلی در فضای ذخیره‌سازی پیدا نشد.', 'Original file not found in storage.') : image.name}
                    >
                      <div className="aspect-square bg-(--theme-surface-muted)">
                        <MediaThumbnail mediaId={image.id} alt={image.alt_text || image.name} isVideo={false} originalUrl={image.url} />
                      </div>
                      <span className="block truncate px-2 py-1.5 text-[10px] text-(--theme-text-muted)">{image.name}</span>
                      {selected && <span className="absolute end-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-(--theme-primary) text-(--theme-primary-foreground)"><Check className="h-4 w-4" aria-hidden="true" /></span>}
                      {unavailable && <span className="absolute inset-0 grid place-items-center bg-black/55 px-2 text-center text-[10px] font-bold text-white">{text('فایل اصلی در دسترس نیست', 'Original file unavailable')}</span>}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-(--theme-border-strong) p-8 text-center text-xs text-(--theme-text-muted)">
                {text('در کتابخانه تصویر عمومی و قابل استفاده‌ای وجود ندارد.', 'No public, usable images are available in the library.')}
              </div>
            )}
            <div className="flex items-center justify-between text-[11px] text-(--theme-text-muted)">
              <span>{mediaTotal.toLocaleString(isEnglish ? 'en-US' : 'fa-IR')} {text('تصویر قابل استفاده در کتابخانه', 'usable library images')}</span>
              <Pagination page={mediaPage} lastPage={mediaLastPage} onChange={setMediaPage} />
            </div>
          </section>
        </TabbedFormPanel>

        <TabbedFormPanel id="layout">
          <section className="grid gap-4 rounded-2xl border border-(--theme-border) p-4 sm:grid-cols-2 lg:grid-cols-4">
            <SearchableSelect
              label={text('حالت نمایش', 'Display layout')}
              value={form.layout}
              onChange={(value) => updateForm('layout', value as AlbumForm['layout'])}
              options={[
                { value: 'grid', label: text('شبکه‌ای', 'Grid') },
                { value: 'masonry', label: 'Masonry' },
                { value: 'mosaic', label: text('موزاییکی', 'Mosaic') },
                { value: 'slider', label: 'Slider' },
                { value: 'gallery3d', label: text('گالری سه‌بعدی', '3D gallery') },
              ]}
            />
            <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
              <span>{text('تعداد ستون‌ها', 'Columns')}</span>
              <input type="number" min={2} max={8} value={form.columns} onChange={(event) => updateForm('columns', Number(event.target.value))} className={fieldClass} />
            </label>
            <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
              <span>{text('تعداد ردیف‌های اولیه', 'Initial rows')}</span>
              <input type="number" min={1} max={10} value={form.rows} onChange={(event) => updateForm('rows', Number(event.target.value))} className={fieldClass} />
            </label>
            <SearchableSelect
              label={text('افکت تغییر اسلاید', 'Slide transition')}
              value={form.transition}
              onChange={(value) => updateForm('transition', value as AlbumForm['transition'])}
              options={[
                { value: 'fade', label: text('محو شدن', 'Fade') },
                { value: 'slide', label: text('حرکت', 'Slide') },
                { value: 'zoom', label: text('بزرگ‌نمایی', 'Zoom') },
              ]}
            />
            <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
              <span>{text('زمان اسلاید (ثانیه)', 'Slide interval (seconds)')}</span>
              <input type="number" min={2.5} max={15} step={0.5} value={form.interval_ms / 1000} onChange={(event) => updateForm('interval_ms', Number(event.target.value) * 1000)} className={fieldClass} />
            </label>
            <SearchableSelect
              label={text('افکت تصویر', 'Image effect')}
              value={form.image_effect}
              onChange={(value) => updateForm('image_effect', value as AlbumForm['image_effect'])}
              options={[
                { value: 'none', label: text('بدون افکت', 'None') },
                { value: 'zoom', label: text('بزرگ‌نمایی', 'Zoom') },
                { value: 'pan', label: text('حرکت آرام', 'Slow pan') },
              ]}
            />
            <SearchableSelect
              label={text('افکت کارت', 'Card effect')}
              value={form.card_effect}
              onChange={(value) => updateForm('card_effect', value as AlbumForm['card_effect'])}
              options={[
                { value: 'none', label: text('بدون افکت', 'None') },
                { value: 'lift', label: text('برجسته‌شدن', 'Lift') },
                { value: 'glow', label: text('درخشش', 'Glow') },
              ]}
            />
            <label className="flex items-center gap-2 self-end rounded-xl border border-(--theme-border) px-3 py-3 text-xs font-semibold text-(--theme-text)">
              <input type="checkbox" checked={form.is_active} onChange={(event) => updateForm('is_active', event.target.checked)} />
              {text('انتشار عمومی', 'Publish publicly')}
            </label>
          </section>

          {form.layout === 'gallery3d' && (
            <section className="space-y-4 rounded-2xl border border-(--theme-primary)/25 bg-(--theme-primary)/[0.035] p-4">
              <div>
                <h3 className="text-sm font-black text-(--theme-text)">{text('تنظیم گالری سه‌بعدی', '3D gallery settings')}</h3>
                <p className="mt-1 text-xs leading-6 text-(--theme-text-muted)">
                  {text('سرعت جابه‌جایی، پخش خودکار و عمق کارت‌ها را برای همین آلبوم تنظیم کنید.', 'Configure transition speed, autoplay, and card depth for this album.')}
                </p>
              </div>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {([
                  ['autoplay', text('پخش خودکار', 'Autoplay')],
                  ['pauseOnHover', text('توقف هنگام رفتن ماوس روی گالری', 'Pause on hover')],
                  ['loop', text('چرخش بی‌نهایت', 'Infinite loop')],
                  ['showArrows', text('نمایش دکمه‌های قبلی و بعدی', 'Show previous/next buttons')],
                  ['showDots', text('نمایش نشانگر تصاویر', 'Show image indicators')],
                  ['showCounter', text('نمایش شمارنده', 'Show counter')],
                  ['showCaptions', text('نمایش عنوان و توضیح تصاویر', 'Show image captions')],
                  ['lightbox', text('بازکردن تصویر در اندازه بزرگ', 'Open images in lightbox')],
                ] as const).map(([key, label]) => (
                  <label key={key} className="flex min-h-11 items-center gap-2 rounded-xl border border-(--theme-border) bg-(--theme-card-surface) px-3 py-2 text-xs font-semibold text-(--theme-text)">
                    <input
                      type="checkbox"
                      checked={form.gallery3d_settings[key]}
                      onChange={(event) => updateGallery3DSetting(key, event.target.checked)}
                    />
                    {label}
                  </label>
                ))}
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
                  <span>{text('فاصلهٔ پخش خودکار (ثانیه)', 'Autoplay interval (seconds)')}</span>
                  <input
                    type="number"
                    min={1}
                    max={15}
                    step={0.5}
                    value={form.gallery3d_settings.autoplayInterval / 1000}
                    onChange={(event) => updateGallery3DSetting('autoplayInterval', Math.round(Number(event.target.value) * 1000))}
                    className={fieldClass}
                  />
                </label>
                <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
                  <span>{text('مدت حرکت سه‌بعدی (میلی‌ثانیه)', '3D transition duration (ms)')}</span>
                  <input
                    type="number"
                    min={100}
                    max={2500}
                    step={50}
                    value={form.gallery3d_settings.transitionSpeed}
                    onChange={(event) => updateGallery3DSetting('transitionSpeed', Number(event.target.value))}
                    className={fieldClass}
                  />
                </label>
                <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
                  <span>{text('تعداد کارت‌های کناری', 'Visible side cards')}</span>
                  <input
                    type="number"
                    min={1}
                    max={3}
                    value={form.gallery3d_settings.visibleSideCards}
                    onChange={(event) => updateGallery3DSetting('visibleSideCards', Number(event.target.value))}
                    className={fieldClass}
                  />
                </label>
              </div>
              <details className="rounded-xl border border-(--theme-border) bg-(--theme-card-surface) p-3">
                <summary className="cursor-pointer text-xs font-bold text-(--theme-text)">{text('تنظیم اندازه و عمق کارت‌ها', 'Card size & depth')}</summary>
                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
                    <span>{text('عرض کارت (پیکسل)', 'Card width (px)')}</span>
                    <input type="number" min={220} max={700} step={20} value={form.gallery3d_settings.cardWidth} onChange={(event) => updateGallery3DSetting('cardWidth', Number(event.target.value))} className={fieldClass} />
                  </label>
                  <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
                    <span>{text('فاصلهٔ کارت‌ها (پیکسل)', 'Card gap (px)')}</span>
                    <input type="number" min={0} max={100} step={4} value={form.gallery3d_settings.gap} onChange={(event) => updateGallery3DSetting('gap', Number(event.target.value))} className={fieldClass} />
                  </label>
                  <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
                    <span>{text('پرسپکتیو', 'Perspective')} ({form.gallery3d_settings.perspective}px)</span>
                    <input type="range" min={500} max={2000} step={100} value={form.gallery3d_settings.perspective} onChange={(event) => updateGallery3DSetting('perspective', Number(event.target.value))} className="w-full accent-(--theme-primary)" />
                  </label>
                  <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
                    <span>{text('مقیاس کارت‌های کناری', 'Side card scale')} ({form.gallery3d_settings.sideScale.toFixed(2)})</span>
                    <input type="range" min={0.4} max={1} step={0.05} value={form.gallery3d_settings.sideScale} onChange={(event) => updateGallery3DSetting('sideScale', Number(event.target.value))} className="w-full accent-(--theme-primary)" />
                  </label>
                  <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
                    <span>{text('شفافیت کارت‌های کناری', 'Side card opacity')} ({form.gallery3d_settings.sideOpacity.toFixed(2)})</span>
                    <input type="range" min={0} max={1} step={0.05} value={form.gallery3d_settings.sideOpacity} onChange={(event) => updateGallery3DSetting('sideOpacity', Number(event.target.value))} className="w-full accent-(--theme-primary)" />
                  </label>
                  <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
                    <span>{text('محو‌شدگی کارت‌های کناری', 'Side card blur')} ({form.gallery3d_settings.sideBlur}px)</span>
                    <input type="range" min={0} max={10} step={1} value={form.gallery3d_settings.sideBlur} onChange={(event) => updateGallery3DSetting('sideBlur', Number(event.target.value))} className="w-full accent-(--theme-primary)" />
                  </label>
                  <label className="space-y-1.5 text-xs font-semibold text-(--theme-text)">
                    <span>{text('انحنای چیدمان', 'Layout curve')} ({form.gallery3d_settings.curve}px)</span>
                    <input type="range" min={0} max={100} step={5} value={form.gallery3d_settings.curve} onChange={(event) => updateGallery3DSetting('curve', Number(event.target.value))} className="w-full accent-(--theme-primary)" />
                  </label>
                </div>
              </details>
            </section>
          )}
        </TabbedFormPanel>
      </TabbedFormModal>

      <ConfirmDialog
        open={Boolean(deleteAlbum)}
        onClose={() => setDeleteAlbum(null)}
        onConfirm={confirmDelete}
        message={text(
          `آلبوم «${deleteAlbum?.title_fa || ''}» حذف می‌شود؛ فایل‌های اصلی کتابخانه حذف نخواهند شد.`,
          `Album “${deleteAlbum?.title_en || deleteAlbum?.title_fa || ''}” will be deleted; original library files will remain.`,
        )}
        loading={deleting}
      />
    </div>
  );
};
