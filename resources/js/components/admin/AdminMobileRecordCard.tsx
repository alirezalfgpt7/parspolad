import React, { type ReactNode } from 'react';

export interface AdminMobileRecordField {
  key: string;
  label: ReactNode;
  value: ReactNode;
  valueClassName?: string;
}

interface AdminMobileRecordCardProps {
  title?: ReactNode;
  subtitle?: ReactNode;
  image?: ReactNode;
  badge?: ReactNode;
  actions?: ReactNode;
  fields?: AdminMobileRecordField[];
}

export const AdminMobileRecordCard: React.FC<AdminMobileRecordCardProps> = ({
  title,
  subtitle,
  image,
  badge,
  actions,
  fields = [],
}) => (
  <article className="space-y-3 rounded-xl border border-(--theme-border) bg-(--theme-card-surface) p-3 shadow-sm">
    <div className="flex min-w-0 items-start gap-3">
      {image !== undefined && image !== null && image !== false && (
        <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl border border-(--theme-border) bg-(--theme-surface-muted)">
          {image}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            {title !== undefined && title !== null && (
              <h3 className="line-clamp-2 text-sm font-bold text-(--theme-text)">{title}</h3>
            )}
            {subtitle !== undefined && subtitle !== null && (
              <div className="mt-1 min-w-0 text-[11px] text-(--theme-text-muted)">{subtitle}</div>
            )}
          </div>
          {actions !== undefined && actions !== null && actions !== false && (
            <div className="flex shrink-0 items-center gap-1">{actions}</div>
          )}
        </div>
        {badge !== undefined && badge !== null && badge !== false && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">{badge}</div>
        )}
      </div>
    </div>
    {fields.length > 0 && (
      <dl className="grid grid-cols-2 gap-x-3 gap-y-2 border-t border-(--theme-border) pt-3 text-xs">
        {fields.map((field) => (
          <div key={field.key} className="min-w-0">
            <dt className="truncate text-[10px] text-(--theme-text-muted)">{field.label}</dt>
            <dd className={field.valueClassName ?? 'mt-1 truncate font-medium text-(--theme-text)'}>
              {field.value}
            </dd>
          </div>
        ))}
      </dl>
    )}
  </article>
);
