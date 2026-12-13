import React, { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { ArrowDown, ArrowUp, CornerDownLeft, Focus, Search, Sparkles, X, type LucideIcon } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { Language, User } from '../../types/index.ts';
import { acquireBodyScrollLock } from '../../utils/bodyScrollLock.ts';
import {
  highlightCommandPaletteTarget,
  normalizeCommandPaletteText,
} from '../../utils/commandPaletteHighlight.ts';
import { getAdminNavGroupsForUser } from './AdminSidebar.tsx';
import {
  adminDeepCommands,
  getAdminSearchableControlVersion,
  getRegisteredAdminSearchableControl,
  scoreAdminCommand,
  selectRegisteredAdminOption,
  subscribeAdminSearchableControls,
  type AdminCommandAction,
} from './adminCommandCatalog.ts';
import './AdminCommandPalette.css';

interface AdminCommandPaletteProps {
  open: boolean;
  user: User | null;
  language: Language;
  onOpen: () => void;
  onClose: () => void;
}

interface PaletteCommand {
  id: string;
  label: string;
  secondary: string;
  icon: LucideIcon;
  to?: string;
  highlightLabel?: string;
  target?: HTMLElement;
  targetAction?: 'focus' | 'activate' | 'select-option';
  optionControl?: HTMLElement;
  optionValue?: string;
  score?: number;
  action?: AdminCommandAction;
  targetId?: string;
}

interface PaletteGroup {
  id: string;
  label: string;
  icon: LucideIcon;
  items: PaletteCommand[];
}

const isVisibleCommandTarget = (element: HTMLElement, palette: HTMLElement | null): boolean => {
  if (palette?.contains(element) || element.matches(':disabled,[type="hidden"],[hidden]')) return false;
  let current: HTMLElement | null = element;
  while (current && current !== document.body) {
    if (
      current.hidden
      || current.getAttribute('aria-hidden') === 'true'
      || current.classList.contains('hidden')
      || current.classList.contains('invisible')
    ) return false;
    current = current.parentElement;
  }
  return true;
};

const getCommandTargetLabel = (element: HTMLElement): string => {
  const nativeLabels = 'labels' in element
    ? Array.from((element as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement).labels ?? [])
      .map((label) => label.textContent?.trim() ?? '')
    : [];
  const wrappingLabel = element.closest('label')?.textContent?.trim() ?? '';
  return [
    element.getAttribute('aria-label'),
    element.getAttribute('data-command-search'),
    ...nativeLabels,
    wrappingLabel,
    element.getAttribute('placeholder'),
    element.getAttribute('title'),
    element.textContent,
    element.getAttribute('name'),
    element.id,
  ]
    .map((value) => value?.trim().replace(/\s+/g, ' '))
    .filter((value): value is string => Boolean(value))
    .filter((value, index, values) => values.indexOf(value) === index)
    .join(' · ');
};

const getFocusableLabelTarget = (element: HTMLElement): HTMLElement => {
  if (!(element instanceof HTMLLabelElement)) return element;

  const nestedControl = element.querySelector<HTMLElement>(
    'input:not([type="hidden"]),select,textarea,[contenteditable="true"],[role="combobox"],[role="textbox"]',
  );
  const associatedControl = element.control instanceof HTMLElement ? element.control : null;
  return associatedControl ?? nestedControl ?? element;
};

const openCollapsedDetails = (element: HTMLElement): void => {
  const collapsedDetails: HTMLDetailsElement[] = [];
  let current = element.parentElement;
  while (current) {
    if (current instanceof HTMLDetailsElement && !current.open) collapsedDetails.unshift(current);
    current = current.parentElement;
  }
  collapsedDetails.forEach((details) => {
    details.querySelector<HTMLElement>(':scope > summary')?.click();
  });
};

export const AdminCommandPalette: React.FC<AdminCommandPaletteProps> = ({
  open,
  user,
  language,
  onOpen,
  onClose,
}) => {
  const isPersian = language === 'fa';
  const location = useLocation();
  const navigate = useNavigate();
  const searchableControlVersion = useSyncExternalStore(
    subscribeAdminSearchableControls,
    getAdminSearchableControlVersion,
    getAdminSearchableControlVersion,
  );
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const dialogId = useId();
  const searchId = useId();
  const listId = useId();
  const searchRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const focusAfterCloseRef = useRef<HTMLElement | null>(null);

  const navigationGroups = useMemo<PaletteGroup[]>(() => {
    const searchQuery = query.trim();
    const accessibleGroups = getAdminNavGroupsForUser(user);
    const routeDetails = new Map<string, {
      groupId: string;
      groupLabel: string;
      groupIcon: LucideIcon;
      routeLabel: string;
      routeIcon: LucideIcon;
    }>();
    const groups = new Map<string, PaletteGroup>();

    accessibleGroups.forEach((group) => {
      const groupLabel = isPersian ? group.label_fa : group.label_en;
      group.items.forEach((item) => {
        routeDetails.set(item.to, {
          groupId: group.id,
          groupLabel,
          groupIcon: group.icon,
          routeLabel: isPersian ? item.label_fa : item.label_en,
          routeIcon: item.icon,
        });
        const groupScore = scoreAdminCommand(searchQuery, [group.label_fa, group.label_en]);
        const routeScore = scoreAdminCommand(searchQuery, [item.label_fa, item.label_en, item.to]);
        if (routeScore === null && (groupScore === null || !searchQuery)) return;

        const paletteGroup = groups.get(group.id) ?? {
          id: group.id,
          label: groupLabel,
          icon: group.icon,
          items: [],
        };
        paletteGroup.items.push({
          id: item.to,
          label: isPersian ? item.label_fa : item.label_en,
          secondary: item.to,
          icon: item.icon,
          to: item.to,
          score: routeScore ?? (groupScore ?? 0) - 10,
        });
        groups.set(group.id, paletteGroup);
      });
    });

    adminDeepCommands.forEach((command) => {
      const route = routeDetails.get(command.route);
      if (
        !route
        || (command.requiredPermission && !user?.permissions.includes(command.requiredPermission))
      ) return;
      const score = scoreAdminCommand(searchQuery, [
        command.label_fa,
        command.label_en,
        command.targetLabel_fa ?? '',
        command.targetLabel_en ?? '',
        ...(command.aliases_fa ?? []),
        ...(command.aliases_en ?? []),
      ]);
      if (score === null) return;

      const paletteGroup = groups.get(route.groupId) ?? {
        id: route.groupId,
        label: route.groupLabel,
        icon: route.groupIcon,
        items: [],
      };
      paletteGroup.items.push({
        id: command.id,
        label: isPersian ? command.label_fa : command.label_en,
        secondary: isPersian ? `در ${route.routeLabel}` : `In ${route.routeLabel}`,
        icon: route.routeIcon,
        to: command.route,
        highlightLabel: isPersian
          ? command.targetLabel_fa ?? command.label_fa
          : command.targetLabel_en ?? command.label_en,
        score,
        action: command.action,
        targetId: command.targetId,
      });
      groups.set(route.groupId, paletteGroup);
    });

    return Array.from(groups.values())
      .map((group) => ({
        ...group,
        items: searchQuery
          ? [...group.items].sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
          : group.items,
      }))
      .filter((group) => group.items.length > 0);
  }, [isPersian, query, user]);

  const contextualCommands = useMemo<PaletteCommand[]>(() => {
    const normalizedQuery = normalizeCommandPaletteText(query.trim());
    if (!open || !normalizedQuery) return [];

    const activeDialogs = Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"]'))
      .filter((element) => isVisibleCommandTarget(element, dialogRef.current));
    const main = document.querySelector<HTMLElement>('.admin-shell main');
    const roots = activeDialogs.length > 0 ? activeDialogs : main ? [main] : [];
    const candidates = roots.flatMap((root) => Array.from(root.querySelectorAll<HTMLElement>(
      'label,button,summary,h1,h2,h3,h4,h5,h6,legend,[role="heading"],[role="tab"],[role="combobox"],[role="textbox"],input:not([type="hidden"]),select,textarea,[contenteditable="true"],[aria-expanded="true"],[aria-expanded="false"],[aria-controls],a[href^="/admin"],[data-command-search],[data-command-search-select],.modern-tab[aria-selected]',
    )));
    const seen = new Set<HTMLElement>();

    return candidates.flatMap<PaletteCommand>((element) => {
      if (!isVisibleCommandTarget(element, dialogRef.current)) return [];
      const ariaLabel = element.getAttribute('aria-label')?.trim() ?? '';
      if (
        element instanceof HTMLButtonElement
        && element.hasAttribute('aria-expanded')
        && /^(بازکردن|جمع کردن|expand|collapse)\s/iu.test(ariaLabel)
        && element.parentElement?.querySelector('h1,h2,h3,h4,h5,h6,[role="heading"]')
      ) return [];
      const target = getFocusableLabelTarget(element);
      if (seen.has(target) || !isVisibleCommandTarget(target, dialogRef.current)) return [];
      const searchableControl = getRegisteredAdminSearchableControl(element);
      if (searchableControl) {
        const options = searchableControl.options.flatMap((option) => {
          const optionTerms = [option.label, option.sublabel ?? ''];
          const hasOptionMatch = normalizedQuery
            .split(/[\s،,./\\:؛()[\]_-]+/u)
            .filter(Boolean)
            .some((token) => scoreAdminCommand(token, optionTerms) !== null);
          const score = scoreAdminCommand(normalizedQuery, [
            searchableControl.label,
            ...optionTerms,
          ]);
          if (!hasOptionMatch || score === null) return [];
          return [{
            id: `page-select-${searchableControl.id}-${encodeURIComponent(option.value)}`,
            label: option.label,
            secondary: searchableControl.label,
            icon: Focus,
            target: searchableControl.trigger,
            targetAction: 'select-option' as const,
            optionControl: element,
            optionValue: option.value,
            score,
          }];
        });
        if (options.length > 0) {
          seen.add(target);
          return options;
        }
      }
      if (element instanceof HTMLSelectElement) {
        const selectLabel = getCommandTargetLabel(element);
        const options = Array.from(element.options).flatMap((option) => {
          if (option.disabled || !option.textContent?.trim()) return [];
          const hasOptionMatch = normalizedQuery
            .split(/[\s،,./\\:؛()[\]_-]+/u)
            .filter(Boolean)
            .some((token) => scoreAdminCommand(token, [option.textContent ?? '']) !== null);
          const score = scoreAdminCommand(normalizedQuery, [selectLabel, option.textContent]);
          if (!hasOptionMatch || score === null) return [];
          return [{
            id: `page-native-select-${element.id || element.name}-${encodeURIComponent(option.value)}`,
            label: option.textContent.trim(),
            secondary: selectLabel,
            icon: Focus,
            target: element,
            targetAction: 'select-option' as const,
            optionValue: option.value,
            score,
          }];
        });
        if (options.length > 0) {
          seen.add(target);
          return options;
        }
      }
      const label = getCommandTargetLabel(element);
      const score = label ? scoreAdminCommand(normalizedQuery, label.split(' · ')) : null;
      if (score === null) return [];
      if (element.dataset.commandSearchId && adminDeepCommands.some(
        (command) => command.targetId === element.dataset.commandSearchId,
      )) return [];
      seen.add(target);

      const isTab = element.matches('[role="tab"],.modern-tab[aria-selected]');
      const isExpandable = element.tagName === 'SUMMARY'
        || element.hasAttribute('aria-expanded')
        || (element.tagName === 'BUTTON' && element.hasAttribute('aria-controls'));
      const isAdminLink = element.matches('a[href^="/admin"]');
      const secondary = isAdminLink
        ? (element.getAttribute('href') ?? '')
        : isTab
          ? (isPersian ? 'زبانه در صفحهٔ فعلی' : 'Tab on the current page')
          : isExpandable
            ? (isPersian ? 'بازکردن زیربخش' : 'Expand subsection')
            : element.hasAttribute('data-command-search')
              ? (element.getAttribute('data-command-search') ?? '')
              : (isPersian ? 'فیلد یا بخش در صفحهٔ فعلی' : 'Field or section on the current page');
      return [{
        id: `page-target-${element.id || element.getAttribute('name') || candidates.indexOf(element)}`,
        label,
        secondary,
        icon: Focus,
        score,
        target,
        targetAction: isTab || isExpandable || isAdminLink ? 'activate' as const : 'focus' as const,
      }];
    });
  }, [isPersian, open, query, location.pathname, searchableControlVersion]);

  const commandGroups = useMemo<PaletteGroup[]>(() => {
    const localCommands = contextualCommands.length > 0
      ? [{
        id: 'current-page',
        label: isPersian ? 'در صفحه و فرم فعلی' : 'On this page and in its forms',
        icon: Focus,
        items: contextualCommands,
      }]
      : [];
    const uniqueNavigationGroups = navigationGroups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => {
          if (item.targetId || item.action) return true;
          if (!item.to || item.to !== location.pathname || !item.highlightLabel) return true;
          const targetLabel = normalizeCommandPaletteText(item.highlightLabel);
          return !contextualCommands.some((localCommand) => (
            normalizeCommandPaletteText(localCommand.label).includes(targetLabel)
          ));
        }),
      }))
      .filter((group) => group.items.length > 0);

    const targetedCommands = uniqueNavigationGroups
      .flatMap((group) => group.items)
      .filter((item) => item.to === location.pathname && (item.targetId || item.action));
    const uniqueLocalCommands = localCommands.map((group) => ({
      ...group,
      items: group.items.filter((localCommand) => !targetedCommands.some((targetedCommand) => (
        normalizeCommandPaletteText(localCommand.label)
          .includes(normalizeCommandPaletteText(targetedCommand.highlightLabel ?? targetedCommand.label))
      ))),
    })).filter((group) => group.items.length > 0);
    const groups = [...uniqueNavigationGroups, ...uniqueLocalCommands];
    if (!query.trim()) return groups;

    const exactMatches = groups.flatMap((group) => group.items)
      .filter((item) => (item.score ?? 0) >= 0)
      .sort((left, right) => (right.score ?? 0) - (left.score ?? 0));
    const similarMatches = groups.flatMap((group) => group.items)
      .filter((item) => (item.score ?? 0) < 0)
      .sort((left, right) => (right.score ?? 0) - (left.score ?? 0));

    return [
      ...(exactMatches.length > 0 ? [{
        id: 'exact-matches',
        label: isPersian ? 'مطابقت‌های دقیق' : 'Exact matches',
        icon: Search,
        items: exactMatches,
      }] : []),
      ...(similarMatches.length > 0 ? [{
        id: 'similar-matches',
        label: isPersian ? 'واژه‌های نزدیک' : 'Similar spelling',
        icon: Sparkles,
        items: similarMatches,
      }] : []),
    ];
  }, [contextualCommands, isPersian, location.pathname, navigationGroups, query]);

  const results = useMemo(() => commandGroups.flatMap((group) => group.items), [commandGroups]);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if (
        (!(event.ctrlKey || event.metaKey))
        || event.altKey
        || event.shiftKey
        || event.key.toLocaleLowerCase() !== 'k'
      ) return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      onOpen();
    };
    window.addEventListener('keydown', handleShortcut, true);
    return () => window.removeEventListener('keydown', handleShortcut, true);
  }, [onOpen]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setActiveIndex(0);
      return undefined;
    }

    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const releaseScrollLock = acquireBodyScrollLock();
    searchRef.current?.focus();
    return () => {
      releaseScrollLock();
      const focusTarget = focusAfterCloseRef.current ?? previousFocus;
      focusAfterCloseRef.current = null;
      if (focusTarget?.isConnected) focusTarget.focus();
    };
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    optionRefs.current[activeIndex]?.scrollIntoView?.({ block: 'nearest' });
  }, [activeIndex]);

  if (!open) return null;

  const selectResult = (command: PaletteCommand) => {
    if (command.to) {
      navigate(command.to, {
        state: {
          adminCommandPaletteHighlight: command.highlightLabel ?? true,
          adminCommandPaletteTarget: command.action,
          adminCommandPaletteTargetId: command.targetId,
        },
      });
    } else if (command.target?.matches('a[href^="/admin"]')) {
      const destination = command.target.getAttribute('href');
      if (destination) {
        navigate(destination, { state: { adminCommandPaletteHighlight: true } });
      }
    } else if (command.target) {
      focusAfterCloseRef.current = command.target;
      if (
        command.targetAction === 'select-option'
        && command.optionValue !== undefined
      ) {
        if (command.optionControl) {
          if (!selectRegisteredAdminOption(command.optionControl, command.optionValue)) return;
        } else if (command.target instanceof HTMLSelectElement) {
          command.target.value = command.optionValue;
          command.target.dispatchEvent(new Event('change', { bubbles: true }));
        } else {
          return;
        }
        highlightCommandPaletteTarget(command.target);
      } else if (command.targetAction === 'activate') {
        command.target.click();
        highlightCommandPaletteTarget(command.target);
      } else {
        openCollapsedDetails(command.target);
        command.target.focus({ preventScroll: true });
        highlightCommandPaletteTarget(command.target);
      }
    }
    onClose();
  };

  const handleDialogKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key === 'ArrowDown' && results.length > 0) {
      event.preventDefault();
      setActiveIndex((index) => (index + 1) % results.length);
      return;
    }
    if (event.key === 'ArrowUp' && results.length > 0) {
      event.preventDefault();
      setActiveIndex((index) => (index - 1 + results.length) % results.length);
      return;
    }
    if (event.key === 'Enter' && results[activeIndex]) {
      event.preventDefault();
      selectResult(results[activeIndex]);
      return;
    }
    if (event.key === 'Tab') {
      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
        'input:not([disabled]), button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-slate-950/45 px-3 pb-6 pt-[min(12vh,6rem)] backdrop-blur-sm sm:px-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        id={dialogId}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${dialogId}-title`}
        className="theme-solid-surface w-full max-w-2xl overflow-hidden rounded-2xl border border-(--theme-border) bg-(--theme-surface) text-(--theme-text) shadow-2xl"
        onKeyDown={handleDialogKeyDown}
      >
        <div className="flex items-center gap-3 border-b border-(--theme-border) px-4 py-4 sm:px-5">
          <Search className="h-5 w-5 shrink-0 text-(--theme-primary)" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <h2 id={`${dialogId}-title`} className="text-sm font-bold">
              {isPersian ? 'جستجوی بخش‌های پنل' : 'Search admin sections'}
            </h2>
            <p className="mt-0.5 text-xs text-(--theme-text-muted)">
              {isPersian ? 'نام یک بخش را بنویسید یا از فهرست انتخاب کنید' : 'Type a section name or choose from the list'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isPersian ? 'بستن جستجوی پنل' : 'Close admin search'}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-(--theme-text-muted) transition hover:bg-(--theme-surface-muted) hover:text-(--theme-text) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--theme-primary)"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="border-b border-(--theme-border) p-3 sm:p-4">
          <label htmlFor={searchId} className="sr-only">
            {isPersian ? 'جستجوی بخش‌ها' : 'Search sections'}
          </label>
          <input
            ref={searchRef}
            id={searchId}
            type="search"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={results[activeIndex] ? `${listId}-${activeIndex}` : undefined}
            autoComplete="off"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={isPersian ? 'مثلاً پروژه‌ها، تنظیمات، کاربران...' : 'Try projects, settings, users...'}
            className="h-12 w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-4 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary) focus:ring-2 focus:ring-(--theme-primary)/15"
          />
        </div>

        <div
          id={listId}
          role="listbox"
          aria-label={isPersian ? 'بخش‌های پنل مدیریت' : 'Admin sections'}
          className="max-h-[min(60vh,31rem)] overflow-y-auto p-2 sm:p-3"
        >
          {commandGroups.length > 0 ? commandGroups.map((group) => {
            const groupLabel = group.label;
            const GroupIcon = group.icon;
            let resultOffset = 0;
            for (const previousGroup of commandGroups) {
              if (previousGroup.id === group.id) break;
              resultOffset += previousGroup.items.length;
            }

            return (
              <div key={group.id} role="group" aria-label={groupLabel} className="mb-2 last:mb-0">
                <div className="flex items-center gap-2 px-3 pb-1.5 pt-2 text-[11px] font-semibold text-(--theme-text-muted)">
                  <GroupIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{groupLabel}</span>
                </div>
                {group.items.map((item, itemIndex) => {
                  const resultIndex = resultOffset + itemIndex;
                  const Icon = item.icon;
                  const label = item.label;
                  const active = resultIndex === activeIndex;
                  const current = Boolean(item.to && location.pathname === item.to);
                  return (
                    <button
                      ref={(element) => {
                        optionRefs.current[resultIndex] = element;
                      }}
                      key={item.id}
                      id={`${listId}-${resultIndex}`}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onMouseMove={() => setActiveIndex(resultIndex)}
                      onClick={() => selectResult(item)}
                      className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-3 py-2 text-start transition ${
                        active
                          ? 'bg-(--theme-primary)/10 text-(--theme-text)'
                          : 'text-(--theme-text) hover:bg-(--theme-surface-muted)'
                      }`}
                    >
                      <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${
                        active ? 'bg-(--theme-primary) text-(--theme-primary-foreground)' : 'bg-(--theme-surface-muted) text-(--theme-primary)'
                      }`}>
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{label}</span>
                        <span className="mt-0.5 block truncate text-[10px] text-(--theme-text-muted)">{item.secondary}</span>
                      </span>
                      {current && (
                        <span className="shrink-0 rounded-full bg-(--theme-primary)/10 px-2 py-1 text-[10px] font-semibold text-(--theme-primary-ink)">
                          {isPersian ? 'صفحهٔ فعلی' : 'Current'}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          }) : (
            <p role="status" className="px-4 py-12 text-center text-sm text-(--theme-text-muted)">
              {isPersian ? 'بخشی با این عبارت پیدا نشد.' : 'No matching admin sections found.'}
            </p>
          )}
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-(--theme-border) px-4 py-3 text-[10px] text-(--theme-text-muted) sm:px-5">
          <span>{isPersian ? `${results.length.toLocaleString('fa-IR')} بخش` : `${results.length} sections`}</span>
          <span className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1"><ArrowUp className="h-3 w-3" /><ArrowDown className="h-3 w-3" /> {isPersian ? 'حرکت' : 'Navigate'}</span>
            <span className="inline-flex items-center gap-1"><CornerDownLeft className="h-3 w-3" /> {isPersian ? 'بازکردن' : 'Open'}</span>
            <kbd className="rounded border border-(--theme-border) px-1.5 py-0.5">Esc</kbd>
          </span>
        </footer>
      </div>
    </div>,
    document.body,
  );
};
