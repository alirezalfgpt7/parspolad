import React, { useEffect, useRef, useState } from 'react';
import { Copy, FileText, FolderPlus, Image as ImageIcon, LoaderCircle, Lock, Pencil, Search, Trash2, Unlock } from 'lucide-react';
import { apiBlob, apiMultipartRequest, apiRequest, mediaUrl } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import type { MediaCategory, MediaFile } from '../../types/index.ts';
import { isVideoMediaUrl } from '../../utils/brandingDefaults.ts';
import { getMediaFilenameParts } from '../../utils/mediaFilename.ts';
import { FileUploader } from '../../components/ui/FileUploader.tsx';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog.tsx';
import { Modal } from '../../components/ui/Modal.tsx';
import { Pagination } from '../../components/ui/Pagination.tsx';
import { SearchableSelect } from '../../components/ui/SearchableSelect.tsx';
import { AdminPageHeader } from '../../components/admin/AdminPageHeader.tsx';
import { MediaThumbnail } from '../../components/admin/MediaThumbnail.tsx';
import { TabbedFormModal, TabbedFormPanel } from '../../components/admin/TabbedFormModal.tsx';
import { localizedText } from '../../utils/i18n.ts';
import { useWhiteBackgroundFilter } from '../../components/ui/useWhiteBackgroundFilter.tsx';

type MediaTypeFilter = 'all' | 'images' | 'gifs' | 'videos' | 'documents' | 'other';
type MediaSort = 'newest' | 'largest';

export const MediaLibraryPage: React.FC = () => {
  const { addToast, language } = useAppStore();
  const isEnglish = language === 'en';
  const text = (persian: string, english: string) => isEnglish ? english : persian;
  const [files, setFiles] = useState<MediaFile[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [typeFilter, setTypeFilter] = useState<MediaTypeFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sort, setSort] = useState<MediaSort>('newest');
  const [categories, setCategories] = useState<MediaCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteFile, setDeleteFile] = useState<MediaFile | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [editingFile, setEditingFile] = useState<MediaFile | null>(null);
  const [previewFile, setPreviewFile] = useState<MediaFile | null>(null);
  const [videoPreviewFailed, setVideoPreviewFailed] = useState(false);
  const [editForm, setEditForm] = useState<{
    name: string;
    alt_text: string;
    alt_text_en: string;
    description: string;
    category_id: number | null;
    remove_white_background: boolean;
  }>({
    name: '',
    alt_text: '',
    alt_text_en: '',
    description: '',
    category_id: null,
    remove_white_background: false,
  });
  const [savingMetadata, setSavingMetadata] = useState(false);
  const [manageCategories, setManageCategories] = useState(false);
  const [categoryName, setCategoryName] = useState('');
  const [categoryNameEn, setCategoryNameEn] = useState('');
  const [editingCategory, setEditingCategory] = useState<MediaCategory | null>(null);
  const [savingCategory, setSavingCategory] = useState(false);
  const [deleteCategory, setDeleteCategory] = useState<MediaCategory | null>(null);
  const [deletingCategory, setDeletingCategory] = useState(false);
  const [thumbnailRepair, setThumbnailRepair] = useState({
    running: false,
    repaired: 0,
    failed: 0,
    missingSource: 0,
  });
  const [thumbnailRefreshVersion, setThumbnailRefreshVersion] = useState(0);
  const loadSequence = useRef(0);
  const { filterDefinition: previewFilterDefinition, filterStyle: previewFilterStyle } =
    useWhiteBackgroundFilter(
      previewFile?.remove_white_background === true
        && previewFile.mime_type.startsWith('image/'),
    );
  const load = async (targetPage = page) => {
    const sequence = ++loadSequence.current;
    setLoading(true);
    try {
      const params = new URLSearchParams({
        type: typeFilter,
        sort,
        page: String(targetPage),
        per_page: '12',
        source_only: '1',
      });
      if (categoryFilter === 'unassigned') params.set('unassigned', '1');
      else if (categoryFilter !== 'all') params.set('category_id', categoryFilter);
      const response = await apiRequest<{ data: MediaFile[]; meta: { last_page: number; total: number } }>(
        `/admin/media?${params.toString()}`,
      );
      if (targetPage > response.meta.last_page) {
        if (sequence !== loadSequence.current) return;
        setPage(Math.max(1, response.meta.last_page));
        return;
      }
      if (sequence !== loadSequence.current) return;
      setFiles(response.data);
      setLastPage(response.meta.last_page);
      setTotal(response.meta.total);
    } catch (error) {
      if (sequence === loadSequence.current) {
        addToast('error', error instanceof Error ? error.message : text('بارگذاری رسانه‌ها ناموفق بود.', 'Failed to load media files.'));
      }
    } finally {
      if (sequence === loadSequence.current) setLoading(false);
    }
  };

  const loadCategories = async () => {
    const response = await apiRequest<{ data: MediaCategory[] }>('/admin/media/categories');
    setCategories(response.data);
  };

  useEffect(() => {
    void load(page);
  }, [page, typeFilter, categoryFilter, sort]);

  useEffect(() => {
    loadCategories().catch((error: unknown) => {
      addToast('error', error instanceof Error ? error.message : text('بارگذاری گروه‌های رسانه ناموفق بود.', 'Failed to load media categories.'));
    });
  }, []);

  useEffect(() => {
    let active = true;
    let repaired = 0;
    let failed = 0;
    let missingSource = 0;
    let firstError = '';

    const updateProgress = () => {
      if (active) setThumbnailRepair({ running: true, repaired, failed, missingSource });
    };

    const createThumbnail = async (media: MediaFile) => {
      if (!active) return;
      if (media.source_available !== true) {
        missingSource += 1;
        updateProgress();
        return;
      }

      try {
        const source = await apiBlob(media.preview_url || media.url);
        if (!active) return;
        const { createImageThumbnailInBrowser } = await import('../../services/browserImageThumbnail.ts');
        const thumbnail = await createImageThumbnailInBrowser(source);
        if (!active) return;
        const form = new FormData();
        form.append('file', thumbnail);
        form.append('variant', 'thumbnail');
        await apiMultipartRequest(`/admin/media/${media.id}/thumbnail`, form);
        repaired += 1;
        setFiles((current) => current.map((file) => (
          file.id === media.id ? { ...file, thumbnail_available: true } : file
        )));
        updateProgress();
      } catch (error) {
        if (!active) return;
        failed += 1;
        if (!firstError) firstError = error instanceof Error ? error.message : text('خطای نامشخص', 'Unknown error');
        updateProgress();
      }
    };

    const repairMissingThumbnails = async () => {
      setThumbnailRepair({ running: true, repaired: 0, failed: 0, missingSource: 0 });
      let page = 1;
      let lastPage = 1;

      try {
        do {
          const params = new URLSearchParams({
            type: 'images',
            sort: 'newest',
            page: String(page),
            per_page: '100',
            source_only: '1',
            thumbnail_scan: '1',
          });
          const response = await apiRequest<{
            data: MediaFile[];
            meta: { last_page: number };
          }>(`/admin/media?${params.toString()}`);
          if (!active) return;
          lastPage = response.meta.last_page;
          const missing = response.data.filter((media) => (
            media.thumbnail_available === false
            && ['image/jpeg', 'image/png', 'image/webp'].includes(media.mime_type)
          ));

          for (let index = 0; index < missing.length; index += 2) {
            await Promise.all(missing.slice(index, index + 2).map(createThumbnail));
            if (!active) return;
          }
          page += 1;
        } while (active && page <= lastPage);
      } catch (error) {
        if (!active) return;
        failed += 1;
        if (!firstError) firstError = error instanceof Error ? error.message : text('خطای نامشخص', 'Unknown error');
      } finally {
        if (!active) return;
        setThumbnailRepair({ running: false, repaired, failed, missingSource });
        if (repaired > 0) setThumbnailRefreshVersion((current) => current + 1);
        const errors = [];
        if (failed > 0) {
          errors.push(isEnglish
            ? `Failed to create previews for ${failed.toLocaleString('en-US')} images${firstError ? `: ${firstError}` : '.'}`
            : `ساخت پیش‌نمایش برای ${failed.toLocaleString('fa-IR')} تصویر ناموفق بود${firstError ? `: ${firstError}` : '.'}`);
        }
        if (missingSource > 0) {
          errors.push(isEnglish
            ? `Could not find the original files for ${missingSource.toLocaleString('en-US')} images in storage.`
            : `فایل اصلی ${missingSource.toLocaleString('fa-IR')} تصویر در فضای ذخیره‌سازی پیدا نشد.`);
        }
        if (errors.length > 0) addToast('error', errors.join(' '));
      }
    };

    void repairMissingThumbnails();
    return () => {
      active = false;
    };
  }, [addToast]);

  const confirmDelete = async () => {
    if (!deleteFile) return;

    setDeleting(true);
    try {
      await apiRequest(`/admin/media/${deleteFile.id}`, { method: 'DELETE' });
      setDeleteFile(null);
      load();
      addToast('success', text('فایل از کتابخانه رسانه حذف شد.', 'File removed from the media library.'));
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('حذف فایل ناموفق بود.', 'Failed to delete file.'));
    } finally {
      setDeleting(false);
    }
  };

  const openEdit = (file: MediaFile) => {
    setEditingFile(file);
    setEditForm({
      name: file.name,
      alt_text: file.alt_text || '',
      alt_text_en: file.alt_text_en || '',
      description: file.description || '',
      category_id: file.category_id ?? null,
      remove_white_background: file.remove_white_background === true,
    });
  };

  const openPreview = (file: MediaFile) => {
    setVideoPreviewFailed(false);
    setPreviewFile(file);
  };

  const copyMediaUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      addToast('success', text('آدرس فایل کپی شد.', 'File URL copied.'));
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('کپی آدرس فایل ناموفق بود.', 'Failed to copy file URL.'));
    }
  };

  const saveMetadata = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingFile) return;
    if (
      !editForm.name.trim()
      || editForm.name.length > 255
      || editForm.alt_text.length > 255
      || editForm.alt_text_en.length > 255
      || editForm.description.length > 5000
    ) {
      addToast('error', text('نام فایل الزامی است و طول نام یا توضیحات از حد مجاز بیشتر است.', 'A file name is required and the name or description exceeds the allowed length.'));
      return;
    }
    setSavingMetadata(true);
    try {
      await apiRequest(`/admin/media/${editingFile.id}`, {
        method: 'PUT',
        body: JSON.stringify(editForm),
      });
      setEditingFile(null);
      await load();
      addToast('success', text('مشخصات و اطلاعات سئوی فایل ذخیره شد.', 'File details and SEO information saved.'));
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('ذخیره مشخصات فایل ناموفق بود.', 'Failed to save file details.'));
    } finally {
      setSavingMetadata(false);
    }
  };

  const saveCategory = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = categoryName.trim();
    if (!name || name.length > 100) {
      addToast('error', text('نام گروه الزامی است و نباید بیشتر از ۱۰۰ نویسه باشد.', 'A category name is required and must be 100 characters or fewer.'));
      return;
    }

    setSavingCategory(true);
    try {
      if (editingCategory) {
        await apiRequest(`/admin/media/categories/${editingCategory.id}`, {
          method: 'PUT',
          body: JSON.stringify({ name_fa: name, name_en: categoryNameEn.trim() || null }),
        });
        addToast('success', text('نام گروه رسانه تغییر کرد.', 'Media category updated.'));
      } else {
        await apiRequest('/admin/media/categories', {
          method: 'POST',
          body: JSON.stringify({ name_fa: name, name_en: categoryNameEn.trim() || null, sort_order: categories.length + 1 }),
        });
        addToast('success', text('گروه رسانه ایجاد شد.', 'Media category created.'));
      }
      setCategoryName('');
      setCategoryNameEn('');
      setEditingCategory(null);
      await loadCategories();
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('ذخیره گروه رسانه ناموفق بود.', 'Failed to save media category.'));
    } finally {
      setSavingCategory(false);
    }
  };

  const confirmDeleteCategory = async () => {
    if (!deleteCategory) return;
    setDeletingCategory(true);
    try {
      await apiRequest(`/admin/media/categories/${deleteCategory.id}`, { method: 'DELETE' });
      setDeleteCategory(null);
      await loadCategories();
      if (categoryFilter === String(deleteCategory.id)) {
        setCategoryFilter('all');
        setPage(1);
      }
      addToast('success', text('گروه رسانه حذف شد.', 'Media category deleted.'));
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('حذف گروه رسانه ناموفق بود.', 'Failed to delete media category.'));
    } finally {
      setDeletingCategory(false);
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={ImageIcon}
        eyebrow="Media library"
        title={text('کتابخانه رسانه', 'Media library')}
        description={text('مدیریت متمرکز فایل‌های بارگذاری‌شده در فضای ذخیره‌سازی سایت.', 'Manage files uploaded to the website storage.')}
      />
      <div id="media-library-panel" role="tabpanel" className="space-y-6">
      <div className="rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-5 shadow-(--theme-card-shadow)">
        <FileUploader
          folder="uploads"
          label={text(
            'انتخاب یا رها کردن فایل (JPG, PNG, WEBP, GIF, MP4, WEBM, PDF, DOCX, ZIP)',
            'Choose or drop a file (JPG, PNG, WEBP, GIF, MP4, WEBM, PDF, DOCX, ZIP)',
          )}
          onUploaded={() => load()}
        />
      </div>

      {(thumbnailRepair.running || thumbnailRepair.repaired > 0 || thumbnailRepair.failed > 0 || thumbnailRepair.missingSource > 0) && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) px-4 py-3 text-xs text-(--theme-text-muted)">
          {thumbnailRepair.running && <LoaderCircle className="h-4 w-4 shrink-0 animate-spin" />}
          <span>
            {thumbnailRepair.running
              ? (isEnglish
                ? `Checking images and creating previews; ${thumbnailRepair.repaired.toLocaleString('en-US')} created.`
                : `در حال بررسی و ساخت پیش‌نمایش تصاویر؛ ${thumbnailRepair.repaired.toLocaleString('fa-IR')} ساخته شد.`)
              : isEnglish
                ? `${thumbnailRepair.repaired.toLocaleString('en-US')} previews created${thumbnailRepair.failed ? `, ${thumbnailRepair.failed.toLocaleString('en-US')} failed` : ''}${thumbnailRepair.missingSource ? `, original files missing for ${thumbnailRepair.missingSource.toLocaleString('en-US')} images` : ''}.`
                : `${thumbnailRepair.repaired.toLocaleString('fa-IR')} پیش‌نمایش ساخته شد${thumbnailRepair.failed ? `، ${thumbnailRepair.failed.toLocaleString('fa-IR')} مورد ناموفق` : ''}${thumbnailRepair.missingSource ? `، فایل اصلی ${thumbnailRepair.missingSource.toLocaleString('fa-IR')} تصویر پیدا نشد` : ''}.`}
          </span>
        </div>
      )}

      <div className="grid items-end gap-3 xl:grid-cols-[minmax(0,1fr)_auto]">
        <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <SearchableSelect
              label={text('نوع فایل', 'File type')}
              value={typeFilter}
              onChange={(value) => {
                setTypeFilter(value as MediaTypeFilter);
                setPage(1);
              }}
              options={[
                { value: 'all', label: text('همهٔ فایل‌ها', 'All files') },
                { value: 'images', label: text('تصاویر', 'Images') },
                { value: 'gifs', label: text('GIF متحرک', 'Animated GIFs') },
                { value: 'videos', label: text('ویدئوها', 'Videos') },
                { value: 'documents', label: text('اسناد و آرشیوها', 'Documents and archives') },
                { value: 'other', label: text('سایر فایل‌ها', 'Other files') },
              ]}
              compact
          />
          <SearchableSelect
              label={text('گروه رسانه', 'Media category')}
              value={categoryFilter}
              onChange={(value) => {
                setCategoryFilter(value);
                setPage(1);
              }}
              options={[
                { value: 'all', label: text('همهٔ گروه‌ها', 'All categories') },
                { value: 'unassigned', label: text('بدون گروه', 'Unassigned') },
                ...categories.map((category) => ({
                  value: String(category.id),
                  label: localizedText(language, category.name_fa, category.name_en),
                })),
              ]}
              compact
          />
          <SearchableSelect
              label={text('مرتب‌سازی', 'Sort by')}
              value={sort}
              onChange={(value) => {
                setSort(value as MediaSort);
                setPage(1);
              }}
              options={[
                { value: 'newest', label: text('جدیدترین ابتدا', 'Newest first') },
                { value: 'largest', label: text('بزرگ‌ترین ابتدا', 'Largest first') },
              ]}
              compact
          />
        </div>
        <div className="flex flex-wrap items-center gap-3 xl:justify-end">
          <span className="text-xs text-(--theme-text-muted)">{total.toLocaleString(isEnglish ? 'en-US' : 'fa-IR')} {text('فایل', 'files')}</span>
          <button
            type="button"
            onClick={() => setManageCategories(true)}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-(--theme-border) px-3 py-2 text-xs font-semibold text-(--theme-text) transition hover:bg-(--theme-surface-muted)"
          >
            <FolderPlus className="h-4 w-4" aria-hidden="true" />
            {text('مدیریت گروه‌ها', 'Manage categories')}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-(--theme-card-border) p-10 text-sm text-(--theme-text-muted)">
          <LoaderCircle className="h-4 w-4 animate-spin" />
          {text('در حال بارگذاری صفحهٔ رسانه‌ها...', 'Loading media...')}
        </div>
      ) : files.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-(--theme-card-border) p-10 text-center text-sm text-(--theme-text-muted)">
          {text('فایلی در این دسته‌بندی پیدا نشد.', 'No files found in this category.')}
        </div>
      ) : (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {files.map((f) => {
          const extension = f.extension.toLowerCase();
          const filename = getMediaFilenameParts(f.name, f.extension).filename;
          const isImage = f.mime_type.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(extension);
          const isVideo = f.mime_type.startsWith('video/') || isVideoMediaUrl(f.url) || ['mp4', 'webm'].includes(extension);

          return (
            <div key={f.id} className="flex flex-col justify-between rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-3 shadow-(--theme-card-shadow) transition-shadow hover:shadow-(--theme-card-shadow-hover)">
              <div>
                <div className="mb-2 flex h-28 w-full items-center justify-center overflow-hidden rounded-lg border border-(--theme-border) bg-(--theme-surface-muted)">
                  {isVideo || isImage ? (
                    <button
                      type="button"
                      onClick={() => openPreview(f)}
                      aria-label={`${text('نمایش فایل اصلی', 'View original file')} ${f.name}`}
                      className="h-full w-full"
                    >
                      <MediaThumbnail
                        key={`${f.id}-${thumbnailRefreshVersion}`}
                        mediaId={f.id}
                        alt={f.alt_text || f.name}
                        isVideo={isVideo}
                        originalUrl={f.preview_url || f.url}
                        thumbnailUrl={f.thumbnail_url}
                        sourceAvailable={f.source_available}
                        removeWhiteBackground={f.remove_white_background}
                      />
                    </button>
                  ) : (
                    <div className="flex flex-col items-center gap-1 text-(--theme-text-muted)">
                      <FileText className="h-8 w-8" />
                      <span className="font-mono text-[11px] uppercase">{f.extension}</span>
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-between gap-2 text-xs text-(--theme-text-muted)">
                  <span className="font-mono uppercase">{f.extension}</span>
                  <span className="tabular-nums">{Math.round(f.size_bytes / 1024)} KB</span>
                </div>
                <div className="mt-2 truncate text-sm font-bold text-(--theme-text)" title={filename} dir="ltr">{filename}</div>
                {f.category && (
                  <span className="mt-1 inline-flex rounded-full bg-(--theme-primary)/10 px-2 py-0.5 text-[10px] font-semibold text-(--theme-primary-ink)">
                    {localizedText(language, f.category.name_fa, f.category.name_en)}
                  </span>
                )}
                <div className="mt-1 truncate font-mono text-[11px] text-(--theme-text-muted)" dir="ltr">{f.url}</div>
                {(f.alt_text || f.description) && (
                  <div className="mt-2 space-y-1 text-[11px] text-(--theme-text-muted)">
                    {f.alt_text && <p className="truncate">Alt: {localizedText(language, f.alt_text, f.alt_text_en)}</p>}
                    {f.description && <p className="line-clamp-2">{f.description}</p>}
                  </div>
                )}
              </div>

            <div className="mt-4 flex items-center justify-between border-t border-(--theme-border) pt-3">
              <button
                type="button"
                onClick={async () => {
                  await apiRequest(`/admin/media/${f.id}`, {
                    method: 'PUT',
                    body: JSON.stringify({ requires_auth: !f.requires_auth }),
                  });
                  load();
                  addToast('info', text('سطح دسترسی دانلود فایل تغییر کرد.', 'File download access updated.'));
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-(--theme-text-muted) hover:text-(--theme-text)"
              >
                {f.requires_auth ? <Lock className="h-3.5 w-3.5 text-amber-600" /> : <Unlock className="h-3.5 w-3.5 text-emerald-600" />}
                <span>{f.requires_auth ? text('نیازمند ورود', 'Login required') : text('دانلود عمومی', 'Public download')}</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(f)}
                  className="rounded-lg p-1.5 text-(--theme-text-muted) hover:bg-(--theme-surface-muted) hover:text-(--theme-primary-ink)"
                  aria-label={`${text('ویرایش مشخصات', 'Edit details for')} ${f.name}`}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void copyMediaUrl(f.preview_url || f.url);
                  }}
                  className="rounded-lg p-1.5 text-(--theme-text-muted) hover:bg-(--theme-surface-muted) hover:text-(--theme-text)"
                  title={text('کپی آدرس', 'Copy URL')}
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteFile(f)}
                  className="rounded-lg p-1.5 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                  aria-label={`${text('حذف', 'Delete')} ${f.name}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
          );
        })}
      </div>
      )}
      <ConfirmDialog
        open={Boolean(deleteFile)}
        onClose={() => setDeleteFile(null)}
        onConfirm={confirmDelete}
        title={text('حذف فایل از کتابخانه', 'Delete media file')}
        message={text('این فایل از کتابخانه پنهان می‌شود و فایل ذخیره‌شده برای حذف فیزیکی پاک نمی‌شود. ادامه می‌دهید؟', 'This file will be hidden from the library but will remain in storage. Continue?')}
        loading={deleting}
      />
      {!loading && <Pagination page={page} lastPage={lastPage} onChange={setPage} />}
      <TabbedFormModal
        open={Boolean(editingFile)}
        onClose={() => setEditingFile(null)}
        title={text('ویرایش مشخصات رسانه و سئو', 'Edit media details and SEO')}
        tabs={[
          { id: 'file', label: text('اطلاعات فایل', 'File details'), icon: <FileText className="h-4 w-4" /> },
          { id: 'seo', label: text('دسترس‌پذیری و توضیحات', 'Accessibility and description'), icon: <Search className="h-4 w-4" /> },
        ]}
        onSubmit={saveMetadata}
        submitLabel={text('ذخیره مشخصات', 'Save details')}
        saving={savingMetadata}
      >
        <TabbedFormPanel id="file">
          <div className="space-y-4">
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-(--theme-text)">{text('پیوند فایل در کتابخانه', 'File URL in library')}</span>
            <div className="flex items-center gap-2">
              <input
                readOnly
                dir="ltr"
                value={editingFile?.url || ''}
                className="min-w-0 flex-1 rounded-xl border border-(--theme-input-border) bg-(--theme-surface-muted) px-3 py-2 font-mono text-xs text-(--theme-text)"
              />
              {editingFile?.url && (
                <>
                  <a
                    href={editingFile.url}
                    target="_blank"
                    rel="noreferrer"
                    className="shrink-0 rounded-xl border border-(--theme-border) px-3 py-2 text-xs font-semibold text-(--theme-link) hover:bg-(--theme-surface-muted)"
                  >
                    {text('باز کردن', 'Open')}
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard.writeText(editingFile.url).then(
                        () => addToast('success', text('پیوند فایل کپی شد.', 'File URL copied.')),
                        (error: unknown) => addToast('error', error instanceof Error ? error.message : text('کپی پیوند فایل ناموفق بود.', 'Failed to copy file URL.')),
                      );
                    }}
                    className="shrink-0 rounded-xl border border-(--theme-border) p-2 text-(--theme-text) hover:bg-(--theme-surface-muted)"
                    aria-label={text('کپی پیوند فایل', 'Copy file URL')}
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                </>
              )}
            </div>
          </label>
          {editingFile?.mime_type.startsWith('image/') && (
            <div className="space-y-2 rounded-xl border border-(--theme-border) p-3">
              <label className="flex items-center gap-2 text-xs font-semibold text-(--theme-text)">
                <input
                  type="checkbox"
                  checked={editForm.remove_white_background}
                  onChange={(event) => setEditForm({
                    ...editForm,
                    remove_white_background: event.target.checked,
                  })}
                  className="h-4 w-4 accent-(--theme-primary)"
                />
                {text('حذف بکگراند سفید', 'Remove white background')}
              </label>
              <p className="text-[11px] leading-5 text-(--theme-text-muted)">
                {text(
                  'تصاویر ثابت پردازش می‌شوند؛ GIF متحرک به تصویر ثابت تبدیل نمی‌شود و حذف پس‌زمینه در نمایش متحرک باقی می‌ماند. فایل اصلی همیشه تغییر نمی‌کند.',
                  'Static images are processed; animated GIFs remain animated and white-background treatment stays in rendering. The original file is never changed.',
                )}
              </p>
            </div>
          )}
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-(--theme-text)">{text('نام فایل در کتابخانه', 'File name in library')}</span>
            <input
              required
              maxLength={255}
              value={editForm.name}
              onChange={(event) => setEditForm({ ...editForm, name: event.target.value })}
              className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-(--theme-text)">{text('گروه رسانه', 'Media category')}</span>
            <select
              value={editForm.category_id ?? ''}
              onChange={(event) => setEditForm({
                ...editForm,
                category_id: event.target.value ? Number(event.target.value) : null,
              })}
              className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)"
            >
              <option value="">{text('بدون گروه', 'Unassigned')}</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>{localizedText(language, category.name_fa, category.name_en)}</option>
              ))}
            </select>
          </label>
          </div>
        </TabbedFormPanel>
        <TabbedFormPanel id="seo">
          <div className="space-y-4">
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-(--theme-text)">{text('متن جایگزین تصویر (Alt)', 'Image alt text')}</span>
            <input
              maxLength={255}
              value={editForm.alt_text}
              onChange={(event) => setEditForm({ ...editForm, alt_text: event.target.value })}
              placeholder={text('توصیف کوتاه و دقیق تصویر برای دسترس‌پذیری و موتورهای جستجو', 'A concise, accurate image description for accessibility and search engines')}
              className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-(--theme-text)">{text('English image alt text', 'English image alt text')}</span>
            <input
              maxLength={255}
              dir="ltr"
              value={editForm.alt_text_en}
              onChange={(event) => setEditForm({ ...editForm, alt_text_en: event.target.value })}
              placeholder="A short, accurate description of the image"
              className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-(--theme-text)">{text('توضیحات تصویر', 'Image description')}</span>
            <textarea
              maxLength={5000}
              rows={4}
              value={editForm.description}
              onChange={(event) => setEditForm({ ...editForm, description: event.target.value })}
              placeholder={text('شرح تصویر یا اطلاعات تکمیلی برای استفاده در محتوای سایت', 'Image details or additional information for website content')}
              className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)"
            />
          </label>
          </div>
        </TabbedFormPanel>
      </TabbedFormModal>
      <Modal
        open={manageCategories}
        onClose={() => {
          setManageCategories(false);
          setEditingCategory(null);
          setCategoryName('');
          setCategoryNameEn('');
        }}
        title={text('مدیریت گروه‌های رسانه', 'Manage media categories')}
        size="md"
      >
        <div className="space-y-5">
          <form onSubmit={saveCategory} className="flex flex-col gap-3 sm:flex-row">
            <label className="min-w-0 flex-1 space-y-1">
              <span className="text-xs font-semibold text-(--theme-text)">
                {editingCategory ? text('نام جدید گروه', 'New category name') : text('نام گروه جدید', 'New category name')}
              </span>
              <input
                required
                maxLength={100}
                value={categoryName}
                onChange={(event) => setCategoryName(event.target.value)}
                placeholder={text('برای نمونه: کاتالوگ‌ها', 'For example: Catalogs')}
                className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)"
              />
            </label>
            <label className="min-w-0 flex-1 space-y-1">
              <span className="text-xs font-semibold text-(--theme-text)">{text('نام انگلیسی (اختیاری)', 'English name (optional)')}</span>
              <input
                maxLength={100}
                dir="ltr"
                value={categoryNameEn}
                onChange={(event) => setCategoryNameEn(event.target.value)}
                placeholder="English name"
                className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)"
              />
            </label>
            <button
              type="submit"
              disabled={savingCategory}
              className="min-h-10 self-end rounded-xl bg-(--theme-btn-bg) px-4 py-2 text-sm font-semibold text-(--theme-btn-text) disabled:opacity-60"
            >
              {savingCategory ? text('در حال ذخیره...', 'Saving...') : editingCategory ? text('ذخیره تغییر', 'Save changes') : text('افزودن گروه', 'Add category')}
            </button>
          </form>
          {editingCategory && (
            <button
              type="button"
              onClick={() => {
                setEditingCategory(null);
                setCategoryName('');
                setCategoryNameEn('');
              }}
              className="text-xs font-semibold text-(--theme-link) underline"
            >
              {text('لغو ویرایش', 'Cancel editing')}
            </button>
          )}
          <div className="max-h-72 space-y-2 overflow-y-auto">
            {categories.map((category) => (
              <div key={category.id} className="flex items-center gap-3 rounded-xl border border-(--theme-border) p-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-(--theme-text)">{localizedText(language, category.name_fa, category.name_en)}</p>
                  <p className="mt-1 text-[11px] text-(--theme-text-muted)">
                    {Number(category.media_files_count ?? 0).toLocaleString(isEnglish ? 'en-US' : 'fa-IR')} {text('فایل', 'files')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingCategory(category);
                    setCategoryName(category.name_fa);
                    setCategoryNameEn(category.name_en || '');
                  }}
                  className="rounded-lg p-2 text-(--theme-text-muted) hover:bg-(--theme-surface-muted) hover:text-(--theme-primary-ink)"
                  aria-label={`${text('ویرایش گروه', 'Edit category')} ${localizedText(language, category.name_fa, category.name_en)}`}
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteCategory(category)}
                  className="rounded-lg p-2 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                  aria-label={`${text('حذف گروه', 'Delete category')} ${localizedText(language, category.name_fa, category.name_en)}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </Modal>
      <ConfirmDialog
        open={Boolean(deleteCategory)}
        onClose={() => setDeleteCategory(null)}
        onConfirm={confirmDeleteCategory}
        message={text('گروه رسانه حذف شود؟ گروهی که به فایل‌ها اختصاص داده شده باشد حذف نخواهد شد.', 'Delete this category? Categories assigned to files cannot be deleted.')}
        loading={deletingCategory}
      />
      <Modal
        open={Boolean(previewFile)}
        onClose={() => {
          setPreviewFile(null);
          setVideoPreviewFailed(false);
        }}
        title={previewFile ? getMediaFilenameParts(previewFile.name, previewFile.extension).filename : text('پیش‌نمایش رسانه', 'Media preview')}
        size="xl"
      >
        {previewFile && (
          previewFile.mime_type.startsWith('video/')
            || isVideoMediaUrl(previewFile.url)
            || ['mp4', 'webm'].includes(previewFile.extension.toLowerCase())
            ? videoPreviewFailed
              ? (
                <div className="mx-auto max-w-3xl space-y-4">
                  <div className="mx-auto h-64 max-w-lg overflow-hidden rounded-xl bg-(--theme-surface-muted)">
                    <MediaThumbnail
                      mediaId={previewFile.id}
                      alt={previewFile.alt_text || previewFile.name}
                      isVideo
                      originalUrl={previewFile.preview_url || previewFile.url}
                      thumbnailUrl={previewFile.thumbnail_url}
                    />
                  </div>
                  <div className="rounded-xl bg-amber-50 p-4 text-sm leading-6 text-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
                    {text('مرورگر کُدک این ویدئو را پخش نمی‌کند. فایل اصلی و پسوند آن بدون تغییر نگهداری شده است.', 'Your browser cannot play this video codec. The original file and extension have been preserved.')}
                  </div>
                </div>
              )
              : <video
                key={previewFile.preview_url || previewFile.url}
                src={mediaUrl(previewFile.preview_url || previewFile.url)}
                controls
                playsInline
                preload="metadata"
                onError={() => setVideoPreviewFailed(true)}
                className="mx-auto max-h-[75vh] max-w-full"
              />
            : (
              <>
                {previewFilterDefinition}
                <img
                  src={mediaUrl(previewFile.preview_url || previewFile.url)}
                  alt={localizedText(language, previewFile.alt_text, previewFile.alt_text_en) || previewFile.name}
                  onError={() => addToast('error', text('فایل اصلی تصویر در فضای ذخیره‌سازی پیدا نشد.', 'The original image could not be found in storage.'))}
                  className="mx-auto max-h-[75vh] max-w-full object-contain"
                  style={previewFilterStyle}
                />
              </>
            )
        )}
      </Modal>
      </div>
    </div>
  );
};
