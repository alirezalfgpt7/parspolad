import React, { useRef, useState } from 'react';
import { Camera, FileCheck2, FileText, Film, FolderOpen, Image as ImageIcon, Upload } from 'lucide-react';
import { apiMultipartRequest, apiRequest, fileToBase64, mediaUrl } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import type { MediaFile } from '../../types/index.ts';
import { isVideoMediaUrl } from '../../utils/brandingDefaults.ts';
import { InlineLoader } from '../common/InlineLoader.tsx';
import { MediaLibraryPreview } from '../admin/MediaLibraryPreview.tsx';
import { Modal } from './Modal.tsx';
import { Pagination } from './Pagination.tsx';
import { ZeroBrokenImage } from './ZeroBrokenImage.tsx';

interface FileUploaderProps {
  folder?: string;
  accept?: string;
  label?: string;
  currentUrl?: string;
  variant?: 'dropzone' | 'icon-button';
  showLibraryButton?: boolean;
  presets?: readonly { label: string; url: string }[];
  onUploaded: (url: string, media?: MediaFile) => void;
}

const isImagePreview = (url: string): boolean =>
  /\.(png|jpe?g|webp|gif|svg|ico)(\?.*)?$/i.test(url) || url.startsWith('data:image/');

const MAX_MEDIA_UPLOAD_BYTES = 25 * 1024 * 1024;
const DIRECT_UPLOAD_MAX_BYTES = 5 * 1024 * 1024;
const UPLOAD_CHUNK_BYTES = 1024 * 1024;

export const FileUploader: React.FC<FileUploaderProps> = ({
  folder = 'uploads',
  accept = '.pdf,.docx,.xlsx,.dwg,.zip,.mp4,.webm,.jpg,.jpeg,.png,.webp,.gif',
  label = 'انتخاب یا رها کردن فایل (JPG, PNG, WEBP, GIF, MP4, WEBM, PDF, DOCX, ZIP)',
  currentUrl,
  variant = 'dropzone',
  showLibraryButton = true,
  presets = [],
  onUploaded,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const uploadLock = useRef(false);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('در حال آپلود و اعتبارسنجی فایل...');
  const [uploadedName, setUploadedName] = useState<string | null>(null);
  const [localPreview, setLocalPreview] = useState<string>('');
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [mediaItems, setMediaItems] = useState<MediaFile[]>([]);
  const [selectedMedia, setSelectedMedia] = useState<MediaFile | null>(null);
  const [libraryPage, setLibraryPage] = useState(1);
  const [libraryLastPage, setLibraryLastPage] = useState(1);
  const addToast = useAppStore((s) => s.addToast);

  const previewUrl = localPreview || currentUrl || '';
  const selectedMediaMatchesPreview = selectedMedia !== null
    && [selectedMedia.url, selectedMedia.preview_url, selectedMedia.optimized_preview_url]
      .some((url) => Boolean(url && (url === previewUrl || mediaUrl(url) === previewUrl)));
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

  const loadLibraryPage = async (page: number) => {
    setLibraryLoading(true);
    try {
      const response = await apiRequest<{ data: MediaFile[]; meta: { last_page: number } }>(
        `/admin/media?page=${page}&per_page=40`,
      );
      setMediaItems(response.data);
      setLibraryPage(page);
      setLibraryLastPage(response.meta.last_page);
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : 'دریافت کتابخانهٔ رسانه ناموفق بود.');
    } finally {
      setLibraryLoading(false);
    }
  };

  const openLibrary = () => {
    setLibraryOpen(true);
    void loadLibraryPage(1);
  };

  const selectLibraryMedia = (media: MediaFile) => {
    const isVideo = media.mime_type.startsWith('video/') || isVideoMediaUrl(media.url);
    const isImage = media.mime_type.startsWith('image/') || isImagePreview(media.url);
    const selectedUrl = isVideo
      ? media.optimized_preview_url || media.preview_url || media.url
      : isImage
        ? media.preview_url || media.url
        : media.url;
    onUploaded(isVideo && !isVideoMediaUrl(selectedUrl) ? `${selectedUrl}#video` : selectedUrl, media);
    setSelectedMedia(media);
    setUploadedName(media.name);
    clearLocalPreview();
    setLibraryOpen(false);
  };

  const libraryDialog = showLibraryButton && (
    <Modal
      open={libraryOpen}
      onClose={() => setLibraryOpen(false)}
      title="انتخاب فایل از کتابخانه رسانه"
      size="lg"
    >
      <div className="space-y-4">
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
          <p role="status" className="py-8 text-center text-xs text-(--theme-text-muted)">در حال بارگذاری رسانه...</p>
        ) : (
          <>
            {mediaItems.filter(matchesAccept).length === 0 ? (
              <p className="py-8 text-center text-xs text-(--theme-text-muted)">
                فایل سازگاری در این صفحه پیدا نشد؛ صفحه‌های دیگر را بررسی یا فایل را آپلود کنید.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {mediaItems.filter(matchesAccept).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectLibraryMedia(item)}
                    className="group overflow-hidden rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-2 text-start transition hover:border-(--theme-primary)"
                  >
                    <div className="flex h-24 w-full items-center justify-center overflow-hidden rounded-lg bg-(--theme-surface)">
                      {item.mime_type.startsWith('image/') || item.mime_type.startsWith('video/') ? (
                        <MediaLibraryPreview item={item} />
                      ) : (
                        <FileText className="h-7 w-7 text-(--theme-text-muted)" aria-hidden="true" />
                      )}
                    </div>
                    <div className="mt-1.5 truncate text-[11px] font-semibold text-(--theme-text)">
                      {item.name}
                    </div>
                  </button>
                ))}
              </div>
            )}
            <Pagination
              page={libraryPage}
              lastPage={libraryLastPage}
              onChange={(page) => void loadLibraryPage(page)}
            />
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
      setUploadStatus(`در حال بارگذاری بخش ${chunkIndex + 1} از ${chunkCount}...`);

      const response = await apiMultipartRequest<{ data?: MediaFile }>(
        '/admin/media/upload-chunk',
        form,
      );
      if (chunkIndex === chunkCount - 1) uploadedMedia = response.data;
    }

    if (!uploadedMedia) {
      throw new Error('پاسخ نهایی بارگذاری فایل ناقص است؛ فایل را دوباره بارگذاری کنید.');
    }

    return uploadedMedia;
  };

  const handleFile = async (file?: File) => {
    if (!file || uploadLock.current) return;
    if (file.size > MAX_MEDIA_UPLOAD_BYTES) {
      addToast('error', 'حداکثر حجم مجاز فایل ۲۵ مگابایت است.');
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
      setUploadStatus('در حال آپلود و اعتبارسنجی فایل...');
      const media = await uploadFile(file);
      let previewWarning: string | null = null;
      if (media.mime_type === 'video/mp4' || media.mime_type === 'video/webm') {
        try {
          const { createVideoPosterInBrowser } = await import('../../services/browserVideoOptimizer.ts');
          const poster = await createVideoPosterInBrowser(file, setUploadStatus);
          const form = new FormData();
          form.append('file', poster);
          form.append('variant', 'poster');
          await apiMultipartRequest(`/admin/media/${media.id}/optimizer-variant`, form);
        } catch (error) {
          previewWarning = error instanceof Error
            ? error.message
            : 'ساخت تصویر پیش‌نمایش ویدئو در این مرورگر ناموفق بود.';
        }
      } else if (['image/jpeg', 'image/png', 'image/webp'].includes(media.mime_type)) {
        try {
          setUploadStatus('در حال ساخت تصویر بندانگشتی...');
          const { createImageThumbnailInBrowser } = await import('../../services/browserImageOptimizer.ts');
          const thumbnail = await createImageThumbnailInBrowser(file);
          const form = new FormData();
          form.append('file', thumbnail);
          form.append('variant', 'thumbnail');
          await apiMultipartRequest(`/admin/media/${media.id}/optimizer-variant`, form);
        } catch (error) {
          previewWarning = error instanceof Error
            ? error.message
            : 'ساخت تصویر بندانگشتی در این مرورگر ناموفق بود.';
        }
      }
      setUploadedName(file.name);
      addToast('success', `فایل «${file.name}» با موفقیت آپلود شد.`);
      if (previewWarning) {
        addToast('info', `فایل ذخیره شد اما پیش‌نمایش کوچک ساخته نشد: ${previewWarning}`);
      }
      onUploaded(media.url, media);
      setSelectedMedia(media);
      clearLocalPreview();
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'خطا در آپلود فایل');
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
            aria-label={uploading ? 'در حال آپلود تصویر پروفایل' : label}
            aria-busy={uploading}
            title={label}
            className="grid h-8 w-8 place-items-center rounded-full border-2 border-(--theme-card-surface) bg-(--theme-primary) text-(--theme-primary-foreground) shadow-md transition hover:bg-(--theme-primary-hover) disabled:cursor-wait disabled:opacity-70"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
          </button>
          {showLibraryButton && (
            <button
              type="button"
              disabled={uploading}
              onClick={openLibrary}
              aria-label="انتخاب از کتابخانه رسانه"
              title="انتخاب از کتابخانه رسانه"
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
                <video
                  src={previewUrl}
                  muted
                  loop
                  autoPlay
                  playsInline
                  className="h-full w-full object-cover"
                />
              ) : isImagePreview(previewUrl) ? (
                <ZeroBrokenImage src={previewUrl} alt="پیش‌نمایش" className="h-full w-full object-cover" />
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
                <span>پیش‌نمایش فایل فعلی</span>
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
              {uploading ? <InlineLoader label={uploadStatus} /> : uploadedName || label}
            </p>
          </div>
          {showLibraryButton && (
            <button
              type="button"
              disabled={uploading}
              onClick={openLibrary}
              aria-label="انتخاب از کتابخانه رسانه"
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-(--theme-border) bg-(--theme-surface) px-3 py-1.5 text-xs font-semibold text-(--theme-text) transition hover:border-(--theme-primary) hover:text-(--theme-primary-ink) disabled:cursor-not-allowed disabled:opacity-50 sm:self-stretch"
            >
              <FolderOpen className="h-3.5 w-3.5 text-(--theme-accent-ink)" aria-hidden="true" />
              انتخاب از کتابخانه رسانه
            </button>
          )}
        </div>
      </div>
      {libraryDialog}
    </>
  );
};
