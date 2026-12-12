import React, { useId } from 'react';

export function useWhiteBackgroundFilter(enabled: boolean): {
  filterDefinition: React.ReactNode;
  filterStyle: React.CSSProperties | undefined;
} {
  const filterId = useId().replace(/:/g, '');

  return {
    filterDefinition: enabled ? (
      <svg aria-hidden="true" className="absolute h-0 w-0 overflow-hidden">
        <defs>
          <filter id={filterId} colorInterpolationFilters="sRGB">
            <feColorMatrix
              type="matrix"
              values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 -0.5 -0.5 1 0"
            />
          </filter>
        </defs>
      </svg>
    ) : null,
    filterStyle: enabled ? { filter: `url(#${filterId})` } : undefined,
  };
}
