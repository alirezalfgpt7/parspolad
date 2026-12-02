import React from 'react';
import { Sparkles, Trash2 } from 'lucide-react';
import { mediaUrl } from '../../services/api.ts';
import { BUILTIN_BRAND_MEDIA_PRESETS, isAnimatedMediaUrl } from '../../utils/brandingDefaults.ts';
import { FileUploader } from './FileUploader.tsx';

interface MediaUrlFieldProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  folder?: string;
  accept?: string;
  placeholder?: string;
  showAnimatedPresets?: boolean;
  publicOnly?: boolean;
  requiresAuth?: boolean;
  hint?: string;
}

export const MediaUrlField: React.FC<MediaUrlFieldProps> = ({
  label,
  value,
  onChange,
  folder = 'logos',
  accept = '.png,.jpg,.jpeg,.webp,.gif,.mp4,.webm',
  placeholder = '/storage/logos/logo-main.png',
  showAnimatedPresets = false,
  publicOnly = false,
  requiresAuth = false,
  hint,
}) => {
  const isAnimated = isAnimatedMediaUrl(value);
  const acceptedExtensions = accept
    .split(',')
    .map((extension) => extension.trim().replace(/^\./, '').toLowerCase())
    .filter(Boolean);
  const acceptsDocuments = acceptedExtensions.some((extension) =>
    ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'zip', 'dwg'].includes(extension),
  );

  return (
    <div className="space-y-2 rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-(--theme-text)">{label}</span>
        {isAnimated && (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
            <Sparkles className="h-3 w-3" />
            فایل متحرک
          </span>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <input
          type="text"
          dir="ltr"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-2.5 py-1.5 font-mono text-xs text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            title="پاک کردن"
            aria-label={`پاک کردن ${label}`}
            className="rounded-lg border border-(--theme-border) bg-(--theme-surface) p-1.5 text-(--theme-text-muted) hover:bg-red-500/10 hover:text-red-500"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <FileUploader
        folder={folder}
        accept={accept}
        publicOnly={publicOnly}
        requiresAuth={requiresAuth}
        currentUrl={value ? mediaUrl(value) : undefined}
        label={acceptsDocuments ? 'آپلود کاتالوگ یا سند' : 'آپلود تصویر یا ویدئو'}
        presets={BUILTIN_BRAND_MEDIA_PRESETS}
        onUploaded={(url) => onChange(url)}
      />

      {showAnimatedPresets && (
        <div className="flex flex-wrap gap-1.5">
          {BUILTIN_BRAND_MEDIA_PRESETS.slice(0, 3).map((preset) => (
            <button
              key={preset.url}
              type="button"
              onClick={() => onChange(preset.url)}
              className="rounded-lg border border-(--theme-border) bg-(--theme-surface) px-2 py-1 text-[10px] font-medium text-(--theme-text) transition hover:border-(--theme-primary)"
            >
              {preset.label}
            </button>
          ))}
        </div>
      )}
      {hint && <p className="text-[11px] text-(--theme-text-muted)">{hint}</p>}
    </div>
  );
};
