import React, { useState } from 'react';
import { ChevronDown, type LucideIcon } from 'lucide-react';

interface CollapsibleThemeCardProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  children: React.ReactNode;
  defaultOpen?: boolean;
  lazyContent?: boolean;
  className?: string;
}

export const CollapsibleThemeCard: React.FC<CollapsibleThemeCardProps> = ({
  title,
  description,
  icon: Icon,
  children,
  defaultOpen = false,
  lazyContent = false,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <details className={`theme-editor-section group ${className}`} open={isOpen}>
      <summary
        onClick={(event) => {
          event.preventDefault();
          setIsOpen((open) => !open);
        }}
        className="flex cursor-pointer list-none items-start justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--theme-primary) [&::-webkit-details-marker]:hidden"
      >
        <span className="flex min-w-0 items-start gap-2.5">
          {Icon && (
            <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-(--theme-primary)/10 text-(--theme-primary-ink)">
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
          )}
          <span className="min-w-0">
            <span className="block text-sm font-bold text-(--theme-text)">{title}</span>
            {description && (
              <span className="mt-1 block text-xs leading-5 text-(--theme-text-muted)">{description}</span>
            )}
          </span>
        </span>
        <ChevronDown
          className="mt-1 h-4 w-4 shrink-0 text-(--theme-text-muted) transition-transform group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>
      {(!lazyContent || isOpen) && <div className="mt-5">{children}</div>}
    </details>
  );
};
