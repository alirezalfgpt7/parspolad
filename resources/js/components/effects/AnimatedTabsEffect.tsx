import React, { useEffect, useId, useRef, useState } from 'react';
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

const WING_WIDTH = 24;

interface TabShapeProps {
  buttonRef: React.RefObject<HTMLButtonElement | null>;
  gradientId: string;
}

/**
 * Renders a single continuous SVG path spanning the entire tab (leading rounded shoulder + body + trailing S-curve)
 * so there is zero seam or corner gap while flexing/animating smoothly across ResizeObserver frames.
 */
const TabSingleShapeSvg: React.FC<TabShapeProps> = ({ buttonRef, gradientId }) => {
  const [size, setSize] = useState<{ width: number; height: number }>({ width: 170, height: 52 });

  useEffect(() => {
    const element = buttonRef.current;
    if (!element) return;

    let frameId: number | null = null;
    const measure = () => {
      const width = Math.max(48, Math.round(element.offsetWidth));
      const height = Math.max(36, Math.round(element.offsetHeight));
      setSize((prev) => (prev.width === width && prev.height === height ? prev : { width, height }));
    };

    measure();

    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      if (frameId !== null) cancelAnimationFrame(frameId);
      frameId = requestAnimationFrame(measure);
    });
    observer.observe(element);
    return () => {
      if (frameId !== null) cancelAnimationFrame(frameId);
      observer.disconnect();
    };
  }, [buttonRef]);

  const w = size.width;
  const h = size.height;
  const totalWidth = w + WING_WIDTH;
  const radius = Math.min(14, Math.floor(h / 2), Math.floor(w / 3));

  const pathData = [
    `M 0.75,${h - 0.5}`,
    `L 0.75,${radius}`,
    `Q 0.75,0.75 ${radius},0.75`,
    `L ${w},0.75`,
    `C ${w + WING_WIDTH * 0.42},0.75 ${w + WING_WIDTH * 0.48},${h * 0.3} ${w + WING_WIDTH * 0.6},${h * 0.56}`,
    `S ${w + WING_WIDTH * 0.8},${h - 0.5} ${w + WING_WIDTH - 0.75},${h - 0.5}`,
    `L 0.75,${h - 0.5} Z`,
  ].join(' ');

  return (
    <svg
      className="modern-tab-shape"
      viewBox={`0 0 ${totalWidth} ${h}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" className="modern-tab-stop-top" />
          <stop offset="100%" className="modern-tab-stop-bottom" />
        </linearGradient>
      </defs>
      <path
        d={pathData}
        fill={`url(#${gradientId})`}
        stroke="var(--tab-stroke)"
        strokeWidth="1"
        strokeLinejoin="round"
      />
    </svg>
  );
};

interface TabItemButtonProps {
  item: AnimatedTabOption;
  index: number;
  gradientId: string;
  isActive: boolean;
  isHighlighted: boolean;
  isFanned: boolean;
  orientation: 'horizontal' | 'vertical';
  registerButton: (id: string, el: HTMLButtonElement | null) => void;
  onSelect: () => void;
  onHighlight: () => void;
  onKeyDown: (event: React.KeyboardEvent<HTMLButtonElement>) => void;
}

const TabItemButton: React.FC<TabItemButtonProps> = ({
  item,
  index,
  gradientId,
  isActive,
  isHighlighted,
  isFanned,
  orientation,
  registerButton,
  onSelect,
  onHighlight,
  onKeyDown,
}) => {
  const localRef = useRef<HTMLButtonElement | null>(null);

  return (
    <button
      ref={(element) => {
        localRef.current = element;
        registerButton(item.id, element);
      }}
      type="button"
      role="tab"
      aria-selected={isActive}
      aria-label={item.label}
      tabIndex={isActive ? 0 : -1}
      data-active={isActive}
      data-highlighted={isHighlighted}
      data-tone={index % 5}
      onClick={() => {
        onSelect();
        localRef.current?.scrollIntoView?.({ inline: 'nearest', block: 'nearest', behavior: 'smooth' });
      }}
      onMouseEnter={onHighlight}
      onFocus={onHighlight}
      onKeyDown={onKeyDown}
      title={isFanned && !isActive && !isHighlighted ? item.label : undefined}
      className="modern-tab"
    >
      {orientation === 'horizontal' && (
        <TabSingleShapeSvg buttonRef={localRef} gradientId={gradientId} />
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
};

/**
 * Overlapping curved folder-style tabs (horizontal) with fanned playing-card deck behavior when > 5 tabs
 * so all tabs fit cleanly on a single row and expand smoothly on hover/click, plus vertical sidebar mode.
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
  const isFanned = orientation === 'horizontal' && items.length > 5;

  const registerButton = (id: string, element: HTMLButtonElement | null) => {
    buttonRefs.current[id] = element;
  };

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
      data-fanned={isFanned}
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
        {items.map((item, index) => (
          <TabItemButton
            key={item.id}
            item={item}
            index={index}
            gradientId={`${baseGradientId}-shape-${index}`}
            isActive={item.id === activeId}
            isHighlighted={item.id === highlightedId}
            isFanned={isFanned}
            orientation={orientation}
            registerButton={registerButton}
            onSelect={() => onChange(item.id)}
            onHighlight={() => setHoveredId(item.id)}
            onKeyDown={handleKeyDown}
          />
        ))}
      </div>
    </nav>
  );
};

export default AnimatedTabsEffect;
