import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Compass, GripVertical, Plus, Save, Smartphone, Trash2 } from 'lucide-react';
import { apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import type { Menu, MenuItem, MobileQuickNavItem } from '../../types/index.ts';
import { DEFAULT_MOBILE_QUICK_NAV } from '../../utils/mobileQuickNav.ts';
import { SearchableSelect, type SelectOption } from '../ui/SearchableSelect.tsx';
import { DynamicLucideIcon, LUCIDE_ICON_REGISTRY } from '../ui/LucideIconMap.tsx';
import { ConfirmDialog } from '../ui/ConfirmDialog.tsx';

const menuItemAccents = [
  {
    border: 'border-sky-500',
    header: 'border-sky-200 bg-sky-50/80 dark:border-sky-900 dark:bg-sky-950/30',
    badge: 'bg-sky-100 text-sky-700 dark:bg-sky-900/70 dark:text-sky-300',
  },
  {
    border: 'border-emerald-500',
    header: 'border-emerald-200 bg-emerald-50/80 dark:border-emerald-900 dark:bg-emerald-950/30',
    badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/70 dark:text-emerald-300',
  },
  {
    border: 'border-amber-500',
    header: 'border-amber-200 bg-amber-50/80 dark:border-amber-900 dark:bg-amber-950/30',
    badge: 'bg-amber-100 text-amber-700 dark:bg-amber-900/70 dark:text-amber-300',
  },
  {
    border: 'border-violet-500',
    header: 'border-violet-200 bg-violet-50/80 dark:border-violet-900 dark:bg-violet-950/30',
    badge: 'bg-violet-100 text-violet-700 dark:bg-violet-900/70 dark:text-violet-300',
  },
];

const isInternalHref = (href: string): boolean => (
  href.startsWith('/') && !href.startsWith('//')
) || href.startsWith('#');

const homeSectionLinks = [
  { id: 'home-slider', labelFa: 'خانه', labelEn: 'Home' },
  { id: 'home-performance', labelFa: 'شاخص‌ها', labelEn: 'Performance' },
  { id: 'home-capabilities', labelFa: 'توانمندی‌ها', labelEn: 'Capabilities' },
  { id: 'home-products', labelFa: 'تجهیزات', labelEn: 'Products' },
  { id: 'home-spotlight', labelFa: 'معرفی', labelEn: 'Overview' },
  { id: 'home-projects', labelFa: 'پروژه‌ها', labelEn: 'Projects' },
  { id: 'home-partners', labelFa: 'همکاران', labelEn: 'Partners' },
  { id: 'home-news', labelFa: 'اخبار', labelEn: 'News' },
];

const addMenuLinks = (
  items: MenuItem[],
  menuTitle: string,
  optionsByHref: Map<string, SelectOption>,
  isEnglish: boolean,
): void => {
  for (const item of items) {
    if (isInternalHref(item.url) && !optionsByHref.has(item.url)) {
      optionsByHref.set(item.url, {
        value: item.url,
        label: isEnglish
          ? item.title_en.trim() || item.title_fa.trim() || item.url
          : item.title_fa.trim() || item.title_en.trim() || item.url,
        sublabel: `${menuTitle} · ${item.url}`,
      });
    }

    if (item.children?.length) addMenuLinks(item.children, menuTitle, optionsByHref, isEnglish);
  }
};

interface MobileQuickNavSettingsProps {
  menus: Menu[];
  initialItems?: MobileQuickNavItem[];
}

export const MobileQuickNavSettings: React.FC<MobileQuickNavSettingsProps> = ({ menus, initialItems }) => {
  const { addToast, fetchBootstrap, language } = useAppStore();
  const isEnglish = language === 'en';
  const text = (persian: string, english: string) => isEnglish ? english : persian;
  const [items, setItems] = useState<MobileQuickNavItem[]>(() => (
    initialItems?.length
      ? [...initialItems].sort((a, b) => a.sort_order - b.sort_order)
      : []
  ));
  const [loading, setLoading] = useState(!initialItems?.length);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [expandedItems, setExpandedItems] = useState<Set<string>>(() => new Set());
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [draggedItemId, setDraggedItemId] = useState<string | null>(null);
  const initialLoadComplete = useRef(Boolean(initialItems?.length));

  useEffect(() => {
    if (initialItems?.length && !initialLoadComplete.current) {
      setItems([...initialItems].sort((a, b) => a.sort_order - b.sort_order));
      setLoading(false);
      setLoadError('');
      initialLoadComplete.current = true;
      return;
    }
    if (initialLoadComplete.current) return;

    const controller = new AbortController();
    let active = true;
    setLoading(true);
    setLoadError('');

    apiRequest<{ data: MobileQuickNavItem[] | null }>('/admin/mobile-quick-nav', {
      signal: controller.signal,
    })
      .then(({ data }) => {
        if (!active) return;
        const savedItems = Array.isArray(data) && data.length > 0
          ? [...data].sort((a, b) => a.sort_order - b.sort_order)
          : DEFAULT_MOBILE_QUICK_NAV.map((item) => ({ ...item }));
        setItems(savedItems);
        initialLoadComplete.current = true;
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message = error instanceof Error ? error.message : text('دریافت منوی فوری ناموفق بود.', 'Failed to load quick navigation.');
        setLoadError(message);
        addToast('error', message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [addToast, initialItems, loadAttempt]);

  const linkOptions = useMemo(() => {
    const optionsByHref = new Map<string, SelectOption>();
    for (const menu of menus) {
      const menuTitle = isEnglish
        ? menu.key === 'header' ? 'Header menu' : 'Footer menu'
        : menu.title_fa || menu.key;
      addMenuLinks(menu.items, menuTitle, optionsByHref, isEnglish);
    }
    for (const section of homeSectionLinks) {
      const href = `/#${section.id}`;
      if (!optionsByHref.has(href)) {
        optionsByHref.set(href, {
          value: href,
          label: isEnglish ? section.labelEn : section.labelFa,
          sublabel: `${isEnglish ? 'Homepage section' : 'بخش صفحه اصلی'} · ${href}`,
        });
      }
    }
    return [...optionsByHref.values()];
  }, [isEnglish, menus]);

  const activeCount = items.filter((item) => item.is_active).length;
  const hasOverflowItems = activeCount > 5;

  const updateItem = (index: number, patch: Partial<MobileQuickNavItem>) => {
    setItems((current) => current.map((item, itemIndex) => (
      itemIndex === index ? { ...item, ...patch } : item
    )));
  };

  const reorderItems = (fromIndex: number, toIndex: number) => {
    setItems((current) => {
      if (fromIndex < 0 || fromIndex >= current.length || toIndex < 0 || toIndex >= current.length) {
        return current;
      }
      const next = [...current];
      const [moved] = next.splice(fromIndex, 1);
      if (!moved) return current;
      next.splice(toIndex, 0, moved);
      return next.map((item, index) => ({ ...item, sort_order: index }));
    });
  };

  const moveItem = (index: number, offset: -1 | 1) => reorderItems(index, index + offset);

  const toggleItemCollapsed = (itemId: string) => {
    setExpandedItems((current) => {
      const next = new Set(current);
      if (next.has(itemId)) next.delete(itemId);
      else next.add(itemId);
      return next;
    });
  };

  const dropItem = (event: React.DragEvent<HTMLElement>, targetIndex: number) => {
    event.preventDefault();
    event.stopPropagation();
    const sourceIndex = items.findIndex((item) => item.id === draggedItemId);
    if (sourceIndex >= 0 && sourceIndex !== targetIndex) reorderItems(sourceIndex, targetIndex);
    setDraggedItemId(null);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    setItems((current) => current.filter((item) => item.id !== deleteTarget));
    setExpandedItems((current) => {
      const next = new Set(current);
      next.delete(deleteTarget);
      return next;
    });
    setDeleteTarget(null);
  };

  const saveItems = async () => {
    const orderedItems = items.map((item, index) => ({ ...item, sort_order: index }));
    setSaving(true);
    try {
      const response = await apiRequest<{ data: MobileQuickNavItem[] }>('/admin/mobile-quick-nav', {
        method: 'PUT',
        body: JSON.stringify({ items: orderedItems }),
      });
      setItems(response.data);
      initialLoadComplete.current = true;
      await fetchBootstrap();
      addToast('success', text('تنظیمات منوی فوری موبایل ذخیره شد.', 'Mobile quick navigation settings saved.'));
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('ذخیره منوی فوری ناموفق بود.', 'Failed to save quick navigation.'));
    } finally {
      setSaving(false);
    }
  };

  const addItem = () => {
    if (items.length >= 12) return;
    const itemId = `item-${Date.now()}`;
    setItems((current) => [
      ...current,
      {
        id: itemId,
        label_fa: '',
        label_en: '',
        icon: 'Compass',
        href: linkOptions[0]?.value ?? '/',
        is_active: true,
        sort_order: current.length,
      },
    ]);
    setExpandedItems((current) => new Set(current).add(itemId));
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-6 text-center text-sm text-(--theme-text-muted)">
        {text('در حال دریافت تنظیمات منوی فوری...', 'Loading quick navigation settings...')}
      </div>
    );
  }

  if (loadError) {
    return (
      <div role="alert" className="rounded-2xl border border-red-300 bg-red-50/70 p-5 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200">
        <p>{loadError}</p>
        <p className="mt-2 text-xs">{text('تنظیمات بارگذاری نشد؛ برای جلوگیری از بازنویسی ناخواسته، ویرایش ذخیره‌شده غیرفعال است.', 'Settings could not be loaded. Editing is disabled to prevent overwriting saved configuration.')}</p>
        <button
          type="button"
          onClick={() => setLoadAttempt((attempt) => attempt + 1)}
          className="mt-3 rounded-lg border border-current px-3 py-1.5 text-xs font-semibold transition hover:bg-white/40"
        >
          {text('تلاش دوباره', 'Try again')}
        </button>
      </div>
    );
  }

  return (
    <section className="space-y-4 rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-4 shadow-(--theme-card-shadow) sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-(--theme-primary)/12 text-(--theme-primary-ink)">
            <Smartphone className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-(--theme-text)">{text('منوی فوری موبایل', 'Mobile quick navigation')}</h2>
            <p className="mt-1 text-xs leading-5 text-(--theme-text-muted)">
              {text('چهار آیتم نخست در نوار اصلی می‌مانند؛ آیتم‌های بعدی در «بیشتر» نمایش داده می‌شوند.', 'The first four items stay in the main bar; remaining items appear under “More.”')}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={saveItems}
          disabled={saving || activeCount === 0}
          className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          {saving ? text('در حال ذخیره...', 'Saving...') : text('ذخیره منوی فوری', 'Save quick navigation')}
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-3">
          <p className="text-[11px] font-medium text-(--theme-text-muted)">{text('آیتم‌های فعال', 'Active items')}</p>
          <p className="mt-1 text-lg font-bold text-(--theme-text)">{activeCount.toLocaleString(isEnglish ? 'en-US' : 'fa-IR')} <span className="text-xs font-medium">{text('از', 'of')} {items.length.toLocaleString(isEnglish ? 'en-US' : 'fa-IR')}</span></p>
        </div>
        <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3 dark:border-sky-900 dark:bg-sky-950/20">
          <p className="text-[11px] font-medium text-sky-700 dark:text-sky-300">{text('نوار اصلی', 'Main bar')}</p>
          <p className="mt-1 text-sm font-bold text-sky-900 dark:text-sky-100">{hasOverflowItems ? text('چهار آیتم نخست', 'First four items') : text('همهٔ آیتم‌های فعال', 'All active items')}</p>
        </div>
        <div className="rounded-xl border border-violet-200 bg-violet-50/70 p-3 dark:border-violet-900 dark:bg-violet-950/20">
          <p className="text-[11px] font-medium text-violet-700 dark:text-violet-300">{text('منوی بیشتر', 'More menu')}</p>
          <p className="mt-1 text-sm font-bold text-violet-900 dark:text-violet-100">{hasOverflowItems
            ? `${(activeCount - 4).toLocaleString(isEnglish ? 'en-US' : 'fa-IR')} ${text('آیتم', 'items')}`
            : text('با افزودن بیش از ۵ آیتم فعال می‌شود', 'Shown when more than 5 items are active')}</p>
        </div>
      </div>

      <p className="rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) px-3 py-2 text-xs leading-6 text-(--theme-text-muted)">
        {text('مقصد را از منوهای سایت یا بخش‌های صفحه اصلی انتخاب کنید. نام فارسی و انگلیسی اختیاری است؛ اگر نام خالی بماند، در سایت فقط آیکن نمایش داده می‌شود.', 'Choose a destination from the site menus or homepage sections. Persian and English labels are optional; if both are empty, only the icon appears on the site.')}
      </p>

      <div className="space-y-3">
        {items.map((item, index) => {
          const accent = menuItemAccents[index % menuItemAccents.length];
          const isCollapsed = !expandedItems.has(item.id);
          const activePosition = item.is_active
            ? items.slice(0, index + 1).filter((entry) => entry.is_active).length - 1
            : -1;
          const isMoreItem = hasOverflowItems && activePosition >= 4;
          const itemLabel = isEnglish
            ? item.label_en?.trim() || item.label_fa?.trim() || `Item ${index + 1}`
            : item.label_fa?.trim() || item.label_en?.trim() || `آیتم ${index + 1}`;
          const itemLinkOptions = linkOptions.some((option) => option.value === item.href)
            ? linkOptions
            : [...linkOptions, {
              value: item.href,
              label: text('لینک ذخیره‌شده', 'Saved link'),
              sublabel: item.href,
            }];

          return (
            <article
              key={item.id}
              onDragOver={(event) => {
                if (draggedItemId && draggedItemId !== item.id) event.preventDefault();
              }}
              onDrop={(event) => dropItem(event, index)}
              className={`overflow-hidden rounded-2xl border border-(--theme-card-border) border-s-4 ${accent.border} bg-(--theme-card-surface) shadow-(--theme-card-shadow) transition-opacity ${
                draggedItemId === item.id ? 'opacity-50' : ''
              } ${item.is_active ? '' : 'opacity-70'}`}
            >
              <div className={`flex flex-wrap items-center border-b ${accent.header}`}>
                <button
                  type="button"
                  aria-label={`${isCollapsed ? text('بازکردن', 'Expand') : text('بستن', 'Collapse')} ${itemLabel}`}
                  aria-expanded={!isCollapsed}
                  onClick={() => toggleItemCollapsed(item.id)}
                  className="flex min-w-0 flex-1 items-center gap-3 px-3 py-3 text-start sm:px-5"
                >
                  <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg text-xs font-extrabold ${accent.badge}`}>
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <DynamicLucideIcon name={item.icon} fallback="Compass" className="h-4 w-4 shrink-0 text-(--theme-primary-ink)" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-bold text-(--theme-text)">{itemLabel}</span>
                    <span dir="ltr" className="mt-0.5 block truncate text-[10px] font-normal text-(--theme-text-muted)">{item.href}</span>
                  </span>
                  <span className={`hidden shrink-0 rounded-full px-2 py-1 text-[10px] font-semibold sm:inline-flex ${
                    !item.is_active
                      ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      : isMoreItem
                        ? 'bg-violet-100 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300'
                        : 'bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300'
                  }`}>
                    {!item.is_active
                      ? text('غیرفعال', 'Inactive')
                      : isMoreItem ? text('داخل «بیشتر»', 'In “More”') : text('نوار اصلی', 'Main bar')}
                  </span>
                  <ChevronDown className={`h-4 w-4 shrink-0 text-(--theme-text-muted) transition-transform duration-200 ${isCollapsed ? '-rotate-90' : ''}`} />
                </button>
                <div className="flex shrink-0 items-center gap-0.5 pe-2 sm:gap-1 sm:pe-3">
                  <label className="inline-flex items-center gap-1.5 px-1 text-[10px] font-medium text-(--theme-text-muted) sm:px-2 sm:text-xs">
                    <input
                      type="checkbox"
                      checked={item.is_active}
                      disabled={item.is_active && activeCount <= 1}
                      onChange={(event) => updateItem(index, { is_active: event.target.checked })}
                      className="h-4 w-4 accent-(--theme-primary)"
                      aria-label={`${text('فعال بودن', 'Active')}: ${itemLabel}`}
                    />
                      {text('فعال', 'Active')}
                  </label>
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => moveItem(index, -1)}
                    className="rounded-lg p-1.5 text-(--theme-text-muted) transition hover:bg-(--theme-surface-muted) disabled:opacity-30 sm:p-2"
                    aria-label={`${text('بالا بردن', 'Move up')} ${itemLabel}`}
                  >
                    <ChevronUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={index === items.length - 1}
                    onClick={() => moveItem(index, 1)}
                    className="rounded-lg p-1.5 text-(--theme-text-muted) transition hover:bg-(--theme-surface-muted) disabled:opacity-30 sm:p-2"
                    aria-label={`${text('پایین آوردن', 'Move down')} ${itemLabel}`}
                  >
                    <ChevronDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    draggable
                    aria-label={`${text('جابجایی', 'Reorder')} ${itemLabel}`}
                    title={text('برای تغییر ترتیب بکشید', 'Drag to reorder')}
                    onDragStart={(event) => {
                      event.dataTransfer.effectAllowed = 'move';
                      event.dataTransfer.setData('text/plain', item.id);
                      setDraggedItemId(item.id);
                    }}
                    onDragEnd={() => setDraggedItemId(null)}
                    className="hidden cursor-grab rounded-lg p-2 text-(--theme-text-muted) transition hover:bg-(--theme-surface-muted) active:cursor-grabbing sm:inline-flex"
                  >
                    <GripVertical className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={items.length <= 1 || (item.is_active && activeCount <= 1)}
                    onClick={() => setDeleteTarget(item.id)}
                    className="rounded-lg p-1.5 text-red-600 transition hover:bg-red-50 disabled:opacity-30 dark:text-red-400 dark:hover:bg-red-950/30 sm:p-2"
                    aria-label={`${text('حذف', 'Delete')} ${itemLabel}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div hidden={isCollapsed} className={isCollapsed ? 'hidden' : 'grid gap-3 bg-(--theme-surface-muted)/50 p-3 sm:grid-cols-2 sm:p-5'}>
                <label className="space-y-1 text-xs font-medium text-(--theme-text)">
                  <span className="block">{text('نام فارسی', 'Persian label')} <span className="font-normal text-(--theme-text-muted)">{text('اختیاری', 'optional')}</span></span>
                  <input
                    value={item.label_fa ?? ''}
                    onChange={(event) => updateItem(index, { label_fa: event.target.value })}
                    placeholder={text('برای نمایش آیکن تنها، خالی بگذارید', 'Leave empty to show only the icon')}
                    maxLength={60}
                    className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)"
                  />
                </label>
                <label className="space-y-1 text-xs font-medium text-(--theme-text)">
                  <span className="block">English name <span className="font-normal text-(--theme-text-muted)">optional</span></span>
                  <input
                    dir="ltr"
                    value={item.label_en ?? ''}
                    onChange={(event) => updateItem(index, { label_en: event.target.value })}
                    placeholder="Leave empty to show only the icon"
                    maxLength={60}
                    className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)"
                  />
                </label>
                <div className="space-y-1 text-xs font-medium text-(--theme-text)">
                  <span className="block">{text('آیکن', 'Icon')}</span>
                  <SearchableSelect
                    ariaLabel={`${text('آیکن', 'Icon')} ${itemLabel}`}
                    value={item.icon}
                    onChange={(icon) => updateItem(index, { icon })}
                    options={[
                      ...(!LUCIDE_ICON_REGISTRY[item.icon] ? [{ value: item.icon, label: `${text('آیکن فعلی', 'Current icon')} (${item.icon})` }] : []),
                      ...Object.entries(LUCIDE_ICON_REGISTRY).map(([name, entry]) => ({
                        value: name,
                        label: entry.label,
                      })),
                    ]}
                    compact
                    portal
                    startAdornment={<DynamicLucideIcon name={item.icon} fallback="Compass" className="h-4 w-4" />}
                  />
                </div>
                <div className="space-y-1 text-xs font-medium text-(--theme-text)">
                  <span className="block">{text('مقصد', 'Destination')}</span>
                  <SearchableSelect
                    ariaLabel={`${text('لینک', 'Link')} ${itemLabel}`}
                    value={item.href}
                    onChange={(href) => updateItem(index, { href })}
                    options={itemLinkOptions}
                    placeholder={text('یک صفحه یا بخش از صفحه اصلی انتخاب کنید', 'Select a page or homepage section')}
                    compact
                    portal
                    startAdornment={<Compass className="h-4 w-4 text-(--theme-text-muted)" aria-hidden="true" />}
                  />
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        message={text('این آیتم از منوی فوری موبایل حذف می‌شود. ادامه می‌دهید؟', 'This item will be removed from mobile quick navigation. Continue?')}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-(--theme-text-muted)">{text('حداکثر ۱۲ آیتم قابل تعریف است؛ دست‌کم یک آیتم باید فعال بماند.', 'You can define up to 12 items; at least one item must remain active.')}</p>
        <button
          type="button"
          disabled={items.length >= 12}
          onClick={addItem}
          className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-(--theme-border) bg-(--theme-surface) px-4 py-2 text-xs font-semibold text-(--theme-primary-ink) transition hover:bg-(--theme-surface-muted) disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {text('افزودن آیتم', 'Add item')}
        </button>
      </div>
    </section>
  );
};
