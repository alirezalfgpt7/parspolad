import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, MapPin, RotateCcw, Wrench } from 'lucide-react';
import type { Language } from '../../types/index.ts';
import { ZeroBrokenImage } from '../ui/ZeroBrokenImage.tsx';
import '../effects/FlipCard.css';

export interface MachineryAssetRecord {
  id: number;
  name_fa: string | null;
  name_en: string | null;
  image_url: string | null;
  asset_code: string | null;
  model: string | null;
  year: string | null;
  location_fa: string | null;
  location_en: string | null;
  manufacturer_fa: string | null;
  manufacturer_en: string | null;
  serial_number: string | null;
  notes_fa: string | null;
  notes_en: string | null;
}

interface MachineryCardProps {
  asset: MachineryAssetRecord;
  language: Language;
}

const printable = (value: string | null): string => value?.trim() || '—';

export const MachineryCard: React.FC<MachineryCardProps> = ({ asset, language }) => {
  const [flipped, setFlipped] = useState(false);
  const previousFlipped = useRef(false);
  const frontToggleRef = useRef<HTMLButtonElement>(null);
  const backToggleRef = useRef<HTMLButtonElement>(null);
  const isPersian = language === 'fa';
  const name = (isPersian ? asset.name_fa?.trim() || asset.name_en?.trim() : asset.name_en?.trim() || asset.name_fa?.trim())
    || '—';
  const labels = isPersian
    ? {
        details: 'مشخصات دستگاه',
        model: 'مدل و مشخصات',
        year: 'سال ساخت / خرید',
        location: 'محل استقرار',
        manufacturer: 'سازنده',
        serial: 'شماره سریال',
        notes: 'یادداشت',
      }
    : {
        details: 'Equipment details',
        model: 'Model & specifications',
        year: 'Built / purchased',
        location: 'Location',
        manufacturer: 'Manufacturer',
        serial: 'Serial number',
        notes: 'Notes',
      };
  const location = printable(isPersian ? asset.location_fa : asset.location_en);
  const manufacturer = printable(isPersian ? asset.manufacturer_fa : asset.manufacturer_en);
  const notes = printable(isPersian ? asset.notes_fa : asset.notes_en);

  useEffect(() => {
    if (previousFlipped.current === flipped) return;
    (flipped ? backToggleRef : frontToggleRef).current?.focus({ preventScroll: true });
    previousFlipped.current = flipped;
  }, [flipped]);

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) shadow-(--theme-card-shadow) transition-shadow hover:shadow-(--theme-card-shadow-hover)">
      <div
        className="flip-card-container interactive-flip-card h-full"
        data-flipped={flipped ? 'true' : 'false'}
        onPointerEnter={(event) => {
          if (event.pointerType === 'mouse') setFlipped(true);
        }}
        onPointerLeave={(event) => {
          if (event.pointerType === 'mouse') setFlipped(false);
        }}
      >
        <div className="flip-card h-[25rem]">
          <div className="flip-card-face flip-card-face--front bg-(--theme-card-surface)">
            <div className="aspect-[16/10] overflow-hidden bg-(--theme-surface-muted) p-3">
              <ZeroBrokenImage
                src={asset.image_url ?? undefined}
                alt={name}
                className="h-full w-full rounded-xl object-cover"
              />
            </div>
            <div className="flex flex-1 flex-col p-4">
              <p className="flex items-center gap-1.5 text-[11px] text-(--theme-text-muted)">
                <Wrench className="h-3.5 w-3.5 text-(--theme-primary-ink)" aria-hidden="true" />
                {isPersian ? 'تجهیزات تولیدی' : 'Manufacturing equipment'}
              </p>
              <h2 className="mt-1.5 line-clamp-2 text-sm font-bold leading-6 text-(--theme-text)">
                {name}
              </h2>
              <p className="mt-1 font-mono text-xs text-(--theme-text-muted)" dir="ltr">
                {printable(asset.asset_code)}
              </p>
              <button
                ref={frontToggleRef}
                type="button"
                aria-expanded={flipped}
                onClick={() => setFlipped(true)}
                className="mt-auto inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border border-(--theme-border) px-3 py-2 text-xs font-semibold text-(--theme-primary-ink) transition-colors hover:bg-(--theme-surface-muted) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--theme-primary-ink)"
              >
                {labels.details}
                <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="flip-card-face flip-card-face--back bg-(--theme-surface-muted) p-4">
            <button
              ref={backToggleRef}
              type="button"
              onClick={() => setFlipped(false)}
              aria-label={isPersian ? 'بازگشت به تصویر' : 'Back to image'}
              className="mb-2 inline-flex min-h-8 items-center gap-1.5 self-start rounded-md px-2 text-[11px] font-semibold text-(--theme-text-muted) transition-colors hover:bg-(--theme-card-surface) hover:text-(--theme-text) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--theme-primary-ink)"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="sr-only">{isPersian ? 'بازگشت به تصویر' : 'Back to image'}</span>
            </button>

            <h2 className="line-clamp-2 text-sm font-bold leading-6 text-(--theme-text)">{name}</h2>
            <p className="mt-1 font-mono text-xs text-(--theme-text-muted)" dir="ltr">
              {printable(asset.asset_code)}
            </p>
            <dl className="mt-3 space-y-2 border-t border-(--theme-border) pt-3 text-xs">
              {([
                [labels.model, printable(asset.model)],
                [labels.year, printable(asset.year)],
                [labels.manufacturer, manufacturer],
                [labels.serial, printable(asset.serial_number)],
              ] as const).map(([label, value]) => (
                <div key={label} className="flex justify-between gap-3">
                  <dt className="shrink-0 text-(--theme-text-muted)">{label}</dt>
                  <dd className="text-end font-semibold text-(--theme-text)">{value}</dd>
                </div>
              ))}
              <div>
                <dt className="flex items-center gap-1 text-(--theme-text-muted)">
                  <MapPin className="h-3 w-3" aria-hidden="true" />
                  {labels.location}
                </dt>
                <dd className="mt-0.5 font-semibold text-(--theme-text)">{location}</dd>
              </div>
              {notes !== '—' && (
                <div>
                  <dt className="text-(--theme-text-muted)">{labels.notes}</dt>
                  <dd className="mt-0.5 line-clamp-3 leading-5 text-(--theme-text)">{notes}</dd>
                </div>
              )}
            </dl>
          </div>
        </div>
      </div>
    </article>
  );
};
