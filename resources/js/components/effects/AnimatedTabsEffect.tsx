import React, { useId, useRef, useState } from 'react';
import { cn } from '../../utils/i18n.ts';
import './AnimatedTabsEffect.css';

export interface AnimatedTabOption {
  id: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  badge?: string | number;
}

interface AnimatedTabsEffectProps {
  items: AnimatedTabOption[];
  activeId: string;
  onChange: (id: string) => void;
  className?: string;
  ariaLabel?: string;
  dir?: 'ltr' | 'rtl';
  orientation?: 'horizontal' | 'vertical';
}

/**
 * Overlapping curved folder-style tabs (horizontal) with compact vertical list fallback.
 * Horizontal tabs render an S-curve trailing SVG wing sharing each tab's vertical gradient
 * so curves stay crisp regardless of label width, while preserving full RTL/LTR keyboard nav.
 */
export const AnimatedTabsEffect: React.FC<AnimatedTabsEffectProps> = ({
  items,
  activeId,
  onChange,
  className,
  ariaLabel = 'Tabs',
  dir = 'rtl',
  orientation = 'horizontal',
}) => {
  const baseGradientId = useId();
  const buttonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const highlightedId = hoveredId && items.some((item) => item.id === hoveredId)
    ? hoveredId
    : activeId;

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    const currentIndex = items.findIndex((item) => item.id === activeId);
    if (currentIndex === -1 || items.length === 0) return;

    let nextIndex = currentIndex;
    const isRtlHorizontal = orientation === 'horizontal' && dir === 'rtl';

    switch (event.key) {
      case 'ArrowRight':
        nextIndex = isRtlHorizontal
          ? (currentIndex - 1 + items.length) % items.length
          : (currentIndex + 1) % items.length;
        break;

      case 'ArrowLeft':
        nextIndex = isRtlHorizontal
          ? (currentIndex + 1) % items.length
          : (currentIndex - 1 + items.length) % items.length;
        break;

      case 'ArrowDown':
        if (orientation !== 'vertical') return;
        nextIndex = (currentIndex + 1) % items.length;
        break;

      case 'ArrowUp':
        if (orientation !== 'vertical') return;
        nextIndex = (currentIndex - 1 + items.length) % items.length;
        break;

      case 'Home':
        nextIndex = 0;
        break;

      case 'End':
        nextIndex = items.length - 1;
        break;

      default:
        return;
    }

    event.preventDefault();

    const nextItem = items[nextIndex];
    onChange(nextItem.id);
    buttonRefs.current[nextItem.id]?.focus();
  };

  return (
    <nav
      className={cn('modern-tabs-shell', className)}
      aria-label={ariaLabel}
      data-orientation={orientation}
      dir={dir}
      onMouseLeave={() => setHoveredId(null)}
      onBlur={(event) => {
        const nextTarget = event.relatedTarget;
        if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) {
          setHoveredId(null);
        }
      }}
    >
      <div
        className="modern-tabs-track"
        role="tablist"
        aria-orientation={orientation}
      >
        {items.map((item, index) => {
          const isActive = item.id === activeId;
          const gradientId = `${baseGradientId}-wing-${index}`;

          return (
            <button
              key={item.id}
              ref={(element) => {
                buttonRefs.current[item.id] = element;
              }}
              type="button"
              role="tab"
              aria-selected={isActive}
              tabIndex={isActive ? 0 : -1}
              data-active={isActive}
              data-highlighted={item.id === highlightedId}
              data-tone={index % 5}
              onClick={() => onChange(item.id)}
              onMouseEnter={() => setHoveredId(item.id)}
              onFocus={() => setHoveredId(item.id)}
              onKeyDown={handleKeyDown}
              title={item.label}
              className="modern-tab"
            >
              {orientation === 'horizontal' && (
                <svg
                  className="modern-tab-wing"
                  viewBox="0 0 36 56"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--tab-bg-top)" />
                      <stop offset="100%" stopColor="var(--tab-bg-bottom)" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M 0,0 L 4,0 C 14,0 17,13 21,28 S 29,56 36,56 L 0,56 Z"
                    fill={`url(#${gradientId})`}
                  />
                </svg>
              )}

              <span className="modern-tab-content">
                {item.icon && (
                  <span className="modern-tab-icon">
                    {item.icon}
                  </span>
                )}

                <span className="modern-tab-copy">
                  <span className="modern-tab-text">{item.label}</span>
                  {item.description && (
                    <span className="modern-tab-description">{item.description}</span>
                  )}
                </span>

                {item.badge !== undefined && (
                  <span
                    className="modern-tab-badge"
                    aria-label={`${item.badge}`}
                  >
                    {item.badge}
                  </span>
                )}
              </span>

              <span className="modern-tab-indicator" aria-hidden="true" />
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default AnimatedTabsEffect;
