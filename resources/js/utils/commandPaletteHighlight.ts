interface HighlightState {
  element: HTMLElement;
  timeout: number;
  indicator: HTMLSpanElement;
  updatePosition: () => void;
  resizeObserver?: ResizeObserver;
}

let activeHighlight: HighlightState | null = null;

const clearHighlight = (highlight: HighlightState): void => {
  window.clearTimeout(highlight.timeout);
  highlight.element.classList.remove('admin-command-palette-highlight');
  highlight.resizeObserver?.disconnect();
  window.removeEventListener('scroll', highlight.updatePosition, true);
  window.removeEventListener('resize', highlight.updatePosition);
  highlight.indicator.remove();
  if (activeHighlight === highlight) activeHighlight = null;
};

export const normalizeCommandPaletteText = (value: string): string => value
  .normalize('NFKC')
  .toLocaleLowerCase()
  .replace(/[\u064B-\u065F\u0670]/g, '')
  .replace(/[يى]/g, 'ی')
  .replace(/ك/g, 'ک')
  .replace(/\u200c/g, '');

export const highlightCommandPaletteSection = (
  root: HTMLElement,
  label: string,
): HTMLElement | null => {
  const normalizedLabel = normalizeCommandPaletteText(label);
  if (!normalizedLabel) return null;

  const target = Array.from(root.querySelectorAll<HTMLElement>(
    '[role="tab"],.modern-tab,summary,h1,h2,h3,h4,h5,h6,legend,label,input:not([type="hidden"]),select,textarea,[role="heading"],[data-command-search]',
  )).find((element) => {
    const text = element.getAttribute('data-command-search')
      || element.getAttribute('aria-label')
      || element.getAttribute('title')
      || element.textContent
      || '';
    return normalizeCommandPaletteText(text).includes(normalizedLabel);
  });
  if (!target) return null;

  if (target.matches('[role="tab"],.modern-tab') && target.getAttribute('aria-selected') !== 'true') {
    target.click();
  } else if (target.matches('summary') && target.parentElement instanceof HTMLDetailsElement && !target.parentElement.open) {
    target.click();
  }
  highlightCommandPaletteTarget(target);
  return target;
};

export const highlightCommandPaletteTarget = (element: HTMLElement): void => {
  if (activeHighlight) clearHighlight(activeHighlight);

  element.classList.remove('admin-command-palette-highlight');
  void element.offsetWidth;
  element.classList.add('admin-command-palette-highlight');
  element.scrollIntoView?.({ behavior: 'smooth', block: 'center' });

  const indicator = document.createElement('span');
  indicator.className = 'admin-command-palette-indicator';
  indicator.setAttribute('aria-hidden', 'true');
  document.body.append(indicator);

  const updatePosition = () => {
    const bounds = element.getBoundingClientRect();
    indicator.style.left = `${bounds.right - 4}px`;
    indicator.style.top = `${bounds.top + 4}px`;
  };
  updatePosition();
  window.addEventListener('scroll', updatePosition, { capture: true, passive: true });
  window.addEventListener('resize', updatePosition);
  const resizeObserver = typeof ResizeObserver === 'undefined'
    ? undefined
    : new ResizeObserver(updatePosition);
  resizeObserver?.observe(element);

  const highlight: HighlightState = {
    element,
    timeout: 0,
    indicator,
    updatePosition,
    resizeObserver,
  };
  activeHighlight = highlight;
  highlight.timeout = window.setTimeout(() => clearHighlight(highlight), 15_000);
};
