import React, { useEffect, useRef, useState } from 'react';
import { Camera, Check, FileCheck2, FileText, Film, FolderOpen, Image as ImageIcon, Upload } from 'lucide-react';
import { apiMultipartRequest, apiRequest, fileToBase64, mediaUrl } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import type { MediaFile } from '../../types/index.ts';
import { isVideoMediaUrl } from '../../utils/brandingDefaults.ts';
import { getMediaFilenameParts } from '../../utils/mediaFilename.ts';
import { InlineLoader } from '../common/InlineLoader.tsx';
import { MediaLibraryPreview } from '../admin/MediaLibraryPreview.tsx';
import { Modal } from './Modal.tsx';
import { Pagination } from './Pagination.tsx';
import { SearchableSelect } from './SearchableSelect.tsx';
import { ZeroBrokenImage } from './ZeroBrokenImage.tsx';

interface FileUploaderProps {
  folder?: string;
  accept?: string;
  label?: string;
  currentUrl?: string;
  variant?: 'dropzone' | 'icon-button';
  showLibraryButton?: boolean;
  publicOnly?: boolean;
  requiresAuth?: boolean;
  presets?: readonly { label: string; url: string }[];
  onUploaded: (url: string, media?: MediaFile) => void;
}

const isImagePreview = (url: string): boolean =>
  /\.(png|jpe?g|webp|gif|svg|ico)(\?.*)?$/i.test(url) || url.startsWith('data:image/');

const videoMimeType = (url: string): string | undefined => {
  const path = url.split(/[?#]/, 1)[0].toLowerCase();
  if (path.endsWith('.webm')) return 'video/webm';
  if (path.endsWith('.mp4')) return 'video/mp4';
  return undefined;
};

const comparableMediaUrl = (url: string): string => mediaUrl(url.replace(/#video$/i, ''));

const MAX_MEDIA_UPLOAD_BYTES = 25 * 1024 * 1024;
const DIRECT_UPLOAD_MAX_BYTES = 5 * 1024 * 1024;
const UPLOAD_CHUNK_BYTES = 1024 * 1024;
const englishVideoThumbnailMessages: Record<string, string> = {
  'در حال بارگیری مبدل مرورگر (فقط بار اول)...': 'Loading the browser converter (first use only)...',
  'در حال بررسی امکان ساخت پیش‌نمایش با مرورگر...': 'Checking whether the browser can create a preview...',
  'این کدک در مرورگر قابل‌پخش نیست؛ در حال آماده‌سازی مبدل جایگزین...': 'This codec cannot play in the browser; preparing an alternative converter...',
  'در حال ساخت تصویر پیش‌نمایش ویدئو...': 'Creating video preview...',
  'مرورگر فعلی از ساخت پیش‌نمایش ویدئو پشتیبانی نمی‌کند.': 'This browser cannot create a video preview.',
  'ساخت تصویر پیش‌نمایش ناموفق بود؛ احتمالاً کدک داخلی MP4/WebM پشتیبانی نمی‌شود.': 'Could not create the video preview; the MP4/WebM codec may not be supported.',
  'خروجی تصویر پیش‌نمایش معتبر نیست.': 'The generated preview image is invalid.',
};
const IMAGE_FILE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg', '.ico']);
const VIDEO_FILE_EXTENSIONS = new Set(['.mp4', '.webm', '.ogg', '.mov']);

type MediaLibraryFilter = 'all' | 'images' | 'videos';

const initialMediaLibraryFilter = (accept: string): MediaLibraryFilter => {
  const types = accept.split(',').map((item) => item.trim().toLowerCase());
  const supportsImages = types.includes('image/*') || types.some((type) => IMAGE_FILE_EXTENSIONS.has(type));
  const supportsVideos = types.includes('video/*') || types.some((type) => VIDEO_FILE_EXTENSIONS.has(type));
  if (supportsImages && supportsVideos) return 'all';
  if (supportsImages) return 'images';
  if (supportsVideos) return 'videos';
  return 'all';
};

export const FileUploader: React.FC<FileUploaderProps> = ({
  folder = 'uploads',
  accept = '.pdf,.docx,.xlsx,.dwg,.zip,.mp4,.webm,.jpg,.jpeg,.png,.webp,.gif',
  label,
  currentUrl,
  variant = 'dropzone',
  showLibraryButton = true,
  publicOnly = false,
  requiresAuth = false,
  presets = [],
  onUploaded,
}) => {
  const language = useAppStore((state) => state.language);
  const isEnglish = language === 'en';
  const text = (persian: string, english: string) => isEnglish ? english : persian;
  const uploadLabel = label
    ? isEnglish && label === 'تغییر تصویر پروفایل' ? 'Change profile picture' : label
    : text(
      'انتخاب یا رها کردن فایل (JPG, PNG, WEBP, GIF, MP4, WEBM, PDF, DOCX, ZIP)',
      'Choose or drop a file (JPG, PNG, WEBP, GIF, MP4, WEBM, PDF, DOCX, ZIP)',
    );
  const inputRef = useRef<HTMLInputElement>(null);
  const uploadLock = useRef(false);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState(text('در حال آپلود و اعتبارسنجی فایل...', 'Uploading and validating file...'));
  const [uploadedName, setUploadedName] = useState<string | null>(null);
  const [localPreview, setLocalPreview] = useState<string>('');
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [mediaItems, setMediaItems] = useState<MediaFile[]>([]);
  const [selectedMedia, setSelectedMedia] = useState<MediaFile | null>(null);
  const [pendingLibraryMedia, setPendingLibraryMedia] = useState<MediaFile | null>(null);
  const [libraryPage, setLibraryPage] = useState(1);
  const [libraryLastPage, setLibraryLastPage] = useState(1);
  const [libraryFilter, setLibraryFilter] = useState<MediaLibraryFilter>(() => initialMediaLibraryFilter(accept));
  const [videoPreviewFailed, setVideoPreviewFailed] = useState(false);
  const addToast = useAppStore((s) => s.addToast);
  const targetRequiresAuth = publicOnly ? false : requiresAuth;

  const previewUrl = localPreview || currentUrl || '';
  useEffect(() => {
    setVideoPreviewFailed(false);
  }, [previewUrl]);
  const selectedMediaMatchesPreview = selectedMedia !== null
    && [selectedMedia.url, selectedMedia.preview_url]
      .some((url) => Boolean(url && comparableMediaUrl(url) === comparableMediaUrl(previewUrl)));
  const clearLocalPreview = () => {
    setLocalPreview((url) => {
      if (url.startsWith('blob:')) URL.revokeObjectURL(url);
      return '';
    });
  };
  const acceptedTypes = accept
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  const supportsImages = acceptedTypes.includes('*')
    || acceptedTypes.includes('image/*')
    || acceptedTypes.some((type) => IMAGE_FILE_EXTENSIONS.has(type));
  const supportsVideos = acceptedTypes.includes('*')
    || acceptedTypes.includes('video/*')
    || acceptedTypes.some((type) => VIDEO_FILE_EXTENSIONS.has(type));
  const libraryFilterOptions: Array<{ value: MediaLibraryFilter; label: string }> = [
    { value: 'all', label: text('همه فایل‌های سازگار', 'All compatible files') },
  ];
  if (supportsImages) libraryFilterOptions.push({ value: 'images', label: text('تصاویر', 'Images') });
  if (supportsVideos) libraryFilterOptions.push({ value: 'videos', label: text('ویدئوها', 'Videos') });
  const matchesAccept = (item: Pick<MediaFile, 'url' | 'extension' | 'mime_type'>): boolean => {
    if (acceptedTypes.length === 0 || acceptedTypes.includes('*')) return true;
    const extension = (item.extension || item.url.split(/[?#]/, 1)[0].split('.').pop() || '')
      .replace(/^\./, '')
      .toLowerCase();
    return acceptedTypes.some((type) => {
      if (type.startsWith('.')) return extension === type.slice(1);
      if (type.endsWith('/*')) return item.mime_type.toLowerCase().startsWith(type.slice(0, -1));
      return type === item.mime_type.toLowerCase();
    });
  };

  const loadLibraryPage = async (page: number, type: MediaLibraryFilter = libraryFilter) => {
    setLibraryLoading(true);
    try {
      const response = await apiRequest<{ data: MediaFile[]; meta: { last_page: number } }>(
        `/admin/media?page=${page}&per_page=40&type=${type}`,
      );
      setMediaItems(response.data);
      setLibraryPage(page);
      setLibraryLastPage(response.meta.last_page);
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('دریافت کتابخانهٔ رسانه ناموفق بود.', 'Failed to load the media library.'));
    } finally {
      setLibraryLoading(false);
    }
  };

  const openLibrary = () => {
    setPendingLibraryMedia(null);
    setLibraryOpen(true);
    void loadLibraryPage(1);
  };

  const confirmLibrarySelection = async () => {
    if (!pendingLibraryMedia) return;
    let media = pendingLibraryMedia;
    if (media.requires_auth !== targetRequiresAuth) {
      setLibraryLoading(true);
      try {
        const response = await apiRequest<{ data: MediaFile }>(`/admin/media/${media.id}`, {
          method: 'PUT',
          body: JSON.stringify({ requires_auth: targetRequiresAuth }),
        });
        media = {
          ...media,
          ...response.data,
          requires_auth: targetRequiresAuth,
          preview_url: response.data.url,
          thumbnail_url: undefined,
        };
      } catch (error) {
        addToast('error', error instanceof Error ? error.message : text('به‌روزرسانی دسترسی رسانه ناموفق بود.', 'Failed to update media access.'));
        return;
      } finally {
        setLibraryLoading(false);
      }
    }

    const isVideo = media.mime_type.startsWith('video/') || isVideoMediaUrl(media.url);
    const isImage = media.mime_type.startsWith('image/') || isImagePreview(media.url);
    const selectedUrl = isVideo
      ? media.preview_url || media.url
      : isImage
        ? media.preview_url || media.url
        : media.url;
    onUploaded(isVideo && !isVideoMediaUrl(selectedUrl) ? `${selectedUrl}#video` : selectedUrl, media);
    setSelectedMedia(media);
    setUploadedName(media.name);
    clearLocalPreview();
    setPendingLibraryMedia(null);
    setLibraryOpen(false);
  };

  const confirmLibraryButton = (
    <button
      type="button"
      disabled={!pendingLibraryMedia || libraryLoading}
      onClick={() => void confirmLibrarySelection()}
      className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg bg-(--theme-btn-bg) px-4 py-2 text-xs font-bold text-(--theme-btn-text) transition hover:bg-(--theme-btn-hover) disabled:cursor-not-allowed disabled:opacity-50"
    >
      {text('استفاده از فایل انتخاب‌شده', 'Use selected file')}
    </button>
  );

  const libraryDialog = showLibraryButton && (
    <Modal
      open={libraryOpen}
      onClose={() => setLibraryOpen(false)}
      title={text('انتخاب فایل از کتابخانه رسانه', 'Select a file from the media library')}
      size="lg"
    >
      <div className="space-y-4">
        <p className="rounded-lg border border-(--theme-primary)/20 bg-(--theme-surface-muted) px-3 py-2 text-xs leading-6 text-(--theme-text-muted)">
          {text('دکمهٔ «انتخاب این فایل» را زیر پیش‌نمایش بزنید؛ سپس با دکمهٔ تأیید بالا یا پایین، فایل را در این بخش قرار دهید.', 'Choose a file below its preview, then confirm above or below to use it here.')}
        </p>
        <div className="flex justify-end">{confirmLibraryButton}</div>
        {(publicOnly || requiresAuth) && (
          <p className="rounded-lg bg-(--theme-surface-muted) px-3 py-2 text-xs leading-5 text-(--theme-text-muted)">
            {text('پس از انتخاب، دسترسی رسانه مطابق نوع این بخش تنظیم می‌شود.', 'After selection, media access will match this section’s requirements.')}
          </p>
        )}
        {libraryFilterOptions.length > 1 && (
          <div className="flex min-w-0 items-center gap-3 text-xs font-semibold text-(--theme-text-muted)">
            <span>{text('نمایش', 'Show')}</span>
            <SearchableSelect
              ariaLabel={text('نوع فایل‌های کتابخانه', 'Media library file type')}
              value={libraryFilter}
              onChange={(value) => {
                const nextFilter = value as MediaLibraryFilter;
                setLibraryFilter(nextFilter);
                void loadLibraryPage(1, nextFilter);
              }}
              options={libraryFilterOptions}
              compact
              className="min-w-40 flex-1"
            />
          </div>
        )}
        {presets.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {presets.map((preset) => (
              <button
                key={`${preset.url}:${preset.label}`}
                type="button"
                onClick={() => {
                  onUploaded(preset.url);
                  setSelectedMedia(null);
                  clearLocalPreview();
                  setUploadedName(preset.label);
                  setLibraryOpen(false);
                }}
                style={{ backgroundColor: 'color-mix(in srgb, var(--theme-primary) 8%, transparent)' }}
                className="rounded-lg border border-(--theme-primary)/30 px-3 py-1.5 text-xs font-semibold text-(--theme-primary-ink) transition hover:opacity-85"
              >
                {preset.label}
              </button>
            ))}
          </div>
        )}
        {libraryLoading ? (
          <p role="status" className="py-8 text-center text-xs text-(--theme-text-muted)">{text('در حال بارگذاری رسانه...', 'Loading media...')}</p>
        ) : (
          <>
            {mediaItems.filter(matchesAccept).length === 0 ? (
              <p className="py-8 text-center text-xs text-(--theme-text-muted)">
                {text('فایل سازگاری در این صفحه پیدا نشد؛ صفحه‌های دیگر را بررسی یا فایل را آپلود کنید.', 'No compatible files on this page. Check other pages or upload a file.')}
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {mediaItems.filter(matchesAccept).map((item) => {
                  const filename = getMediaFilenameParts(item.name, item.extension).filename;
                  return (
                    <div
                      key={item.id}
                      className={`overflow-hidden rounded-xl border bg-(--theme-surface-muted) p-2 text-start transition ${
                        pendingLibraryMedia?.id === item.id
                          ? 'border-(--theme-primary) ring-2 ring-(--theme-primary)/25'
                          : 'border-(--theme-border)'
                      }`}
                    >
                      <div className="flex h-24 w-full items-center justify-center overflow-hidden rounded-lg bg-(--theme-surface)">
                        {item.mime_type.startsWith('image/') || item.mime_type.startsWith('video/') ? (
                          <MediaLibraryPreview item={item} />
                        ) : (
                          <FileText className="h-7 w-7 text-(--theme-text-muted)" aria-hidden="true" />
                        )}
                      </div>
                      <div className="mt-1.5 truncate text-[11px] font-semibold text-(--theme-text)">
                        {filename}
                      </div>
                      <button
                        type="button"
                        aria-label={`${text('انتخاب فایل', 'Select file')} ${filename}`}
                        aria-pressed={pendingLibraryMedia?.id === item.id}
                        onClick={() => setPendingLibraryMedia(item)}
                        className={`mt-2 inline-flex min-h-9 w-full items-center justify-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold transition ${
                          pendingLibraryMedia?.id === item.id
                            ? 'border-(--theme-primary) bg-(--theme-primary)/10 text-(--theme-primary-ink)'
                            : 'border-(--theme-border) bg-(--theme-surface) text-(--theme-text) hover:border-(--theme-primary)'
                        }`}
                      >
                        {pendingLibraryMedia?.id === item.id && <Check className="h-3 w-3" aria-hidden="true" />}
                        {pendingLibraryMedia?.id === item.id ? text('انتخاب‌شده', 'Selected') : text('انتخاب این فایل', 'Select this file')}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
            <Pagination
              page={libraryPage}
              lastPage={libraryLastPage}
              onChange={(page) => void loadLibraryPage(page, libraryFilter)}
            />
            <div className="flex flex-col gap-3 rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-3 sm:flex-row sm:items-center sm:justify-between">
              {pendingLibraryMedia ? (
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-14 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-(--theme-border) bg-(--theme-surface)">
                    {pendingLibraryMedia.mime_type.startsWith('image/') || pendingLibraryMedia.mime_type.startsWith('video/') ? (
                      <MediaLibraryPreview item={pendingLibraryMedia} />
                    ) : (
                      <FileText className="h-6 w-6 text-(--theme-text-muted)" aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold text-(--theme-text-muted)">{text('فایل انتخاب‌شده', 'Selected file')}</p>
                    <p className="truncate text-xs font-bold text-(--theme-text)" title={pendingLibraryMedia.name}>
                      {pendingLibraryMedia.name}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-(--theme-text-muted)">{text('هنوز فایلی انتخاب نشده است.', 'No file selected yet.')}</p>
              )}
              {confirmLibraryButton}
            </div>
          </>
        )}
      </div>
    </Modal>
  );

  const uploadFile = async (file: File): Promise<MediaFile> => {
    if (file.size <= DIRECT_UPLOAD_MAX_BYTES) {
      const b64 = await fileToBase64(file);
      const response = await apiRequest<{ data: MediaFile }>('/admin/media/upload', {
        method: 'POST',
        body: JSON.stringify({
          filename: file.name,
          content_base64: b64,
          folder,
          requires_auth: targetRequiresAuth,
        }),
      });

      return response.data;
    }

    const uploadId = crypto.randomUUID();
    const chunkCount = Math.ceil(file.size / UPLOAD_CHUNK_BYTES);
    let uploadedMedia: MediaFile | undefined;

    for (let chunkIndex = 0; chunkIndex < chunkCount; chunkIndex += 1) {
      const start = chunkIndex * UPLOAD_CHUNK_BYTES;
      const chunk = file.slice(start, Math.min(start + UPLOAD_CHUNK_BYTES, file.size));
      const form = new FormData();
      form.append('file', chunk, 'chunk.bin');
      form.append('upload_id', uploadId);
      form.append('chunk_index', String(chunkIndex));
      form.append('chunk_count', String(chunkCount));
      form.append('filename', file.name);
      form.append('folder', folder);
      form.append('total_bytes', String(file.size));
      form.append('requires_auth', String(targetRequiresAuth));
      setUploadStatus(isEnglish
        ? `Uploading chunk ${chunkIndex + 1} of ${chunkCount}...`
        : `در حال بارگذاری بخش ${chunkIndex + 1} از ${chunkCount}...`);

      const response = await apiMultipartRequest<{ data?: MediaFile }>(
        '/admin/media/upload-chunk',
        form,
      );
      if (chunkIndex === chunkCount - 1) uploadedMedia = response.data;
    }

    if (!uploadedMedia) {
      throw new Error(text('پاسخ نهایی بارگذاری فایل ناقص است؛ فایل را دوباره بارگذاری کنید.', 'The file upload did not complete. Please upload the file again.'));
    }

    return uploadedMedia;
  };

  const handleFile = async (file?: File) => {
    if (!file || uploadLock.current) return;
    if (file.size > MAX_MEDIA_UPLOAD_BYTES) {
      addToast('error', text('حداکثر حجم مجاز فایل ۲۵ مگابایت است.', 'The maximum allowed file size is 25 MB.'));
      return;
    }
    uploadLock.current = true;
    if (file.type.startsWith('image/') || file.type.startsWith('video/')) {
      try {
        setLocalPreview(URL.createObjectURL(file));
      } catch {
        // ignore object URL failure
      }
    }
    setUploading(true);
    try {
      setUploadStatus(text('در حال آپلود و اعتبارسنجی فایل...', 'Uploading and validating file...'));
      let media = await uploadFile(file);
      let previewWarning: string | null = null;
      if (media.mime_type === 'video/mp4' || media.mime_type === 'video/webm') {
        media = { ...media, thumbnail_url: `/api/v1/media/${media.id}/thumbnail` };
        try {
          const { createVideoPosterInBrowser } = await import('../../services/browserVideoThumbnail.ts');
          const poster = await createVideoPosterInBrowser(file, (status) => {
            setUploadStatus(isEnglish ? englishVideoThumbnailMessages[status] || status : status);
          });
          const form = new FormData();
          form.append('file', poster);
          form.append('variant', 'poster');
          await apiMultipartRequest(`/admin/media/${media.id}/thumbnail`, form);
        } catch (error) {
          previewWarning = error instanceof Error
            ? isEnglish ? englishVideoThumbnailMessages[error.message] || error.message : error.message
            : text('ساخت تصویر پیش‌نمایش ویدئو در این مرورگر ناموفق بود.', 'Could not create a video preview in this browser.');
        }
      } else if (['image/jpeg', 'image/png', 'image/webp'].includes(media.mime_type)) {
        media = { ...media, thumbnail_url: `/api/v1/media/${media.id}/thumbnail` };
        try {
          setUploadStatus(text('در حال ساخت تصویر بندانگشتی...', 'Creating thumbnail...'));
          const { createImageThumbnailInBrowser } = await import('../../services/browserImageThumbnail.ts');
          const thumbnail = await createImageThumbnailInBrowser(file);
          const form = new FormData();
          form.append('file', thumbnail);
          form.append('variant', 'thumbnail');
          await apiMultipartRequest(`/admin/media/${media.id}/thumbnail`, form);
        } catch (error) {
          previewWarning = error instanceof Error
            ? error.message
            : text('ساخت تصویر بندانگشتی در این مرورگر ناموفق بود.', 'Could not create a thumbnail in this browser.');
        }
      }
      setUploadedName(file.name);
      addToast('success', isEnglish ? `File “${file.name}” uploaded successfully.` : `فایل «${file.name}» با موفقیت آپلود شد.`);
      if (previewWarning) {
        addToast('info', isEnglish ? `File saved, but its thumbnail could not be created: ${previewWarning}` : `فایل ذخیره شد اما پیش‌نمایش کوچک ساخته نشد: ${previewWarning}`);
      }
      onUploaded(media.url, media);
      setSelectedMedia(media);
      clearLocalPreview();
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : text('خطا در آپلود فایل', 'File upload failed.'));
    } finally {
      uploadLock.current = false;
      setUploading(false);
    }
  };

  if (variant === 'icon-button') {
    return (
      <>
        <div className="absolute -bottom-1 -right-1 z-10 flex gap-1">
          <input
            ref={inputRef}
            type="file"
            accept={accept}
            className="hidden"
            disabled={uploading}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.currentTarget.value = '';
              void handleFile(file);
            }}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            aria-label={uploading ? text('در حال آپلود تصویر پروفایل', 'Uploading profile picture') : uploadLabel}
            aria-busy={uploading}
            title={uploadLabel}
            className="grid h-8 w-8 place-items-center rounded-full border-2 border-(--theme-card-surface) bg-(--theme-primary) text-(--theme-primary-foreground) shadow-md transition hover:bg-(--theme-primary-hover) disabled:cursor-wait disabled:opacity-70"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
          </button>
          {showLibraryButton && (
            <button
              type="button"
              disabled={uploading}
              onClick={openLibrary}
              aria-label={text('انتخاب از کتابخانه رسانه', 'Choose from media library')}
              title={text('انتخاب از کتابخانه رسانه', 'Choose from media library')}
              className="grid h-8 w-8 place-items-center rounded-full border-2 border-(--theme-card-surface) bg-(--theme-surface) text-(--theme-accent-ink) shadow-md transition hover:opacity-85 disabled:opacity-50"
            >
              <FolderOpen className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
        {libraryDialog}
      </>
    );
  }

  return (
    <>
      <div className="space-y-2">
        {previewUrl && (
          <div className="flex items-center gap-3 rounded-xl border border-(--theme-border) bg-(--theme-surface) p-2.5">
            <div className="flex h-14 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-(--theme-border) bg-(--theme-surface-muted)">
              {selectedMediaMatchesPreview && selectedMedia ? (
                <MediaLibraryPreview item={selectedMedia} />
              ) : isVideoMediaUrl(previewUrl) ? (
                videoPreviewFailed ? (
                  <div className="flex flex-col items-center gap-1 px-1 text-center text-(--theme-text-muted)" aria-label={text('پیش‌نمایش ویدئو موجود نیست', 'Video preview unavailable')}>
                    <Film className="h-5 w-5" aria-hidden="true" />
                    <span className="text-[9px]">{text('فایل ویدئو قابل پخش نیست', 'Video cannot be played')}</span>
                  </div>
                ) : (
                  <video
                    controls
                    muted
                    loop
                    autoPlay
                    playsInline
                    preload="auto"
                    onError={() => setVideoPreviewFailed(true)}
                    className="h-full w-full object-contain"
                  >
                    <source src={previewUrl} type={videoMimeType(previewUrl)} />
                  </video>
                )
              ) : isImagePreview(previewUrl) ? (
                <ZeroBrokenImage src={previewUrl} alt={text('پیش‌نمایش', 'Preview')} className="h-full w-full object-cover" />
              ) : (
                <FileText className="h-5 w-5 text-(--theme-text-muted)" />
              )}
            </div>
            <div className="min-w-0 flex-1 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-(--theme-text)">
                {isVideoMediaUrl(previewUrl) ? (
                  <Film className="h-3.5 w-3.5 text-(--theme-primary-ink)" />
                ) : (
                  <ImageIcon className="h-3.5 w-3.5 text-(--theme-primary-ink)" />
                )}
                <span>{text('پیش‌نمایش فایل فعلی', 'Current file preview')}</span>
              </div>
              <div dir="ltr" className="mt-0.5 truncate font-mono text-[11px] text-(--theme-text-muted)">
                {previewUrl}
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (!uploadLock.current) void handleFile(e.dataTransfer.files[0]);
            }}
            onClick={() => {
              if (!uploading) inputRef.current?.click();
            }}
            aria-busy={uploading}
            className="flex min-h-20 flex-1 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-(--theme-border-strong) bg-(--theme-surface-muted) p-4 text-center transition-colors hover:border-(--theme-primary)"
          >
            <input
              ref={inputRef}
              type="file"
              accept={accept}
              className="hidden"
              disabled={uploading}
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.currentTarget.value = '';
                void handleFile(file);
              }}
            />
            {uploadedName ? (
              <FileCheck2 className="h-5 w-5 text-emerald-500" />
            ) : (
              <Upload className="h-5 w-5 text-(--theme-text-muted)" />
            )}
            <p className="text-xs font-medium text-(--theme-text)">
              {uploading ? <InlineLoader label={uploadStatus} /> : uploadedName || uploadLabel}
            </p>
          </div>
          {showLibraryButton && (
            <button
              type="button"
              disabled={uploading}
              onClick={openLibrary}
              aria-label={text('انتخاب از کتابخانه رسانه', 'Choose from media library')}
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-(--theme-border) bg-(--theme-surface) px-3 py-1.5 text-xs font-semibold text-(--theme-text) transition hover:border-(--theme-primary) hover:text-(--theme-primary-ink) disabled:cursor-not-allowed disabled:opacity-50 sm:self-stretch"
            >
              <FolderOpen className="h-3.5 w-3.5 text-(--theme-accent-ink)" aria-hidden="true" />
              {text('انتخاب از کتابخانه رسانه', 'Choose from media library')}
            </button>
          )}
        </div>
      </div>
      {libraryDialog}
    </>
  );
};
