import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Compass, Plus, Save, Smartphone, Trash2 } from 'lucide-react';
import { apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import type { Menu, MenuItem, MobileQuickNavItem } from '../../types/index.ts';
import { DEFAULT_MOBILE_QUICK_NAV } from '../../utils/mobileQuickNav.ts';
import { SearchableSelect, type SelectOption } from '../ui/SearchableSelect.tsx';
import { DynamicLucideIcon, LUCIDE_ICON_REGISTRY } from '../ui/LucideIconMap.tsx';

const isInternalHref = (href: string): boolean => (
  href.startsWith('/') && !href.startsWith('//')
) || href.startsWith('#');

const addMenuLinks = (
  items: MenuItem[],
  menuTitle: string,
  optionsByHref: Map<string, SelectOption>,
): void => {
  for (const item of items) {
    if (isInternalHref(item.url) && !optionsByHref.has(item.url)) {
      optionsByHref.set(item.url, {
        value: item.url,
        label: item.title_fa.trim() || item.title_en.trim() || item.url,
        sublabel: `${menuTitle} · ${item.url}`,
      });
    }

    if (item.children?.length) addMenuLinks(item.children, menuTitle, optionsByHref);
  }
};

interface MobileQuickNavSettingsProps {
  menus: Menu[];
}

export const MobileQuickNavSettings: React.FC<MobileQuickNavSettingsProps> = ({ menus }) => {
  const { addToast, fetchBootstrap } = useAppStore();
  const [items, setItems] = useState<MobileQuickNavItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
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
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message = error instanceof Error ? error.message : 'دریافت منوی فوری ناموفق بود.';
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
  }, [addToast, loadAttempt]);

  const linkOptions = useMemo(() => {
    const optionsByHref = new Map<string, SelectOption>();
    for (const menu of menus) {
      addMenuLinks(menu.items, menu.title_fa || menu.key, optionsByHref);
    }
    return [...optionsByHref.values()];
  }, [menus]);

  const activeCount = items.filter((item) => item.is_active).length;
  const hasOverflowItems = activeCount > 5;

  const updateItem = (index: number, patch: Partial<MobileQuickNavItem>) => {
    setItems((current) => current.map((item, itemIndex) => (
      itemIndex === index ? { ...item, ...patch } : item
    )));
  };

  const moveItem = (index: number, offset: -1 | 1) => {
    setItems((current) => {
      const targetIndex = index + offset;
      if (targetIndex < 0 || targetIndex >= current.length) return current;
      const next = [...current];
      [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
      return next;
    });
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
      await fetchBootstrap();
      addToast('success', 'تنظیمات منوی فوری موبایل ذخیره شد.');
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : 'ذخیره منوی فوری ناموفق بود.');
    } finally {
      setSaving(false);
    }
  };

  const addItem = () => {
    if (items.length >= 12) return;
    setItems((current) => [
      ...current,
      {
        id: `item-${Date.now()}`,
        label_fa: '',
        label_en: '',
        icon: 'Compass',
        href: linkOptions[0]?.value ?? '/',
        is_active: true,
        sort_order: current.length,
      },
    ]);
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-6 text-center text-sm text-(--theme-text-muted)">
        در حال دریافت تنظیمات منوی فوری...
      </div>
    );
  }

  if (loadError) {
    return (
      <div role="alert" className="rounded-2xl border border-red-300 bg-red-50/70 p-5 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200">
        <p>{loadError}</p>
        <p className="mt-2 text-xs">تنظیمات بارگذاری نشد؛ برای جلوگیری از بازنویسی ناخواسته، ویرایش ذخیره‌شده غیرفعال است.</p>
        <button
          type="button"
          onClick={() => setLoadAttempt((attempt) => attempt + 1)}
          className="mt-3 rounded-lg border border-current px-3 py-1.5 text-xs font-semibold transition hover:bg-white/40"
        >
          تلاش دوباره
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
            <h2 className="text-sm font-bold text-(--theme-text)">منوی فوری موبایل</h2>
            <p className="mt-1 text-xs leading-5 text-(--theme-text-muted)">
              چهار آیتم نخست در نوار اصلی می‌مانند؛ آیتم‌های بعدی در «بیشتر» نمایش داده می‌شوند.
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
          {saving ? 'در حال ذخیره...' : 'ذخیره منوی فوری'}
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-3">
          <p className="text-[11px] font-medium text-(--theme-text-muted)">آیتم‌های فعال</p>
          <p className="mt-1 text-lg font-bold text-(--theme-text)">{activeCount} <span className="text-xs font-medium">از {items.length}</span></p>
        </div>
        <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3 dark:border-sky-900 dark:bg-sky-950/20">
          <p className="text-[11px] font-medium text-sky-700 dark:text-sky-300">نوار اصلی</p>
          <p className="mt-1 text-sm font-bold text-sky-900 dark:text-sky-100">{hasOverflowItems ? 'چهار آیتم نخست' : 'همهٔ آیتم‌های فعال'}</p>
        </div>
        <div className="rounded-xl border border-violet-200 bg-violet-50/70 p-3 dark:border-violet-900 dark:bg-violet-950/20">
          <p className="text-[11px] font-medium text-violet-700 dark:text-violet-300">منوی بیشتر</p>
          <p className="mt-1 text-sm font-bold text-violet-900 dark:text-violet-100">{hasOverflowItems ? `${activeCount - 4} آیتم` : 'با افزودن بیش از ۵ آیتم فعال می‌شود'}</p>
        </div>
      </div>

      <p className="rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) px-3 py-2 text-xs leading-6 text-(--theme-text-muted)">
        انتخاب آیکن و لینک از فهرست منوهای سایت انجام می‌شود. نام فارسی و انگلیسی اختیاری است؛ اگر نام خالی بماند، در سایت فقط آیکن نمایش داده می‌شود.
      </p>

      <div className="space-y-3">
        {items.map((item, index) => {
          const activePosition = item.is_active
            ? items.slice(0, index + 1).filter((entry) => entry.is_active).length - 1
            : -1;
          const isMoreItem = hasOverflowItems && activePosition >= 4;
          const itemLabel = item.label_fa?.trim() || item.label_en?.trim() || `آیتم ${index + 1}`;
          const itemLinkOptions = linkOptions.some((option) => option.value === item.href)
            ? linkOptions
            : [...linkOptions, {
              value: item.href,
              label: 'لینک ذخیره‌شده',
              sublabel: item.href,
            }];

          return (
            <article
              key={item.id}
              className={`overflow-hidden rounded-2xl border ${
                item.is_active
                  ? isMoreItem
                    ? 'border-violet-200 dark:border-violet-900'
                    : 'border-sky-200 dark:border-sky-900'
                  : 'border-(--theme-border) opacity-70'
              } bg-(--theme-surface)`}
            >
              <div className="flex flex-wrap items-center gap-3 p-3 sm:p-4">
                <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                  isMoreItem ? 'bg-violet-100 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300' : 'bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300'
                }`}>
                  <DynamicLucideIcon name={item.icon} fallback="Compass" className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate text-sm font-bold text-(--theme-text)">{itemLabel}</h3>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      !item.is_active
                        ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        : isMoreItem
                          ? 'bg-violet-100 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300'
                          : 'bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300'
                    }`}>
                      {!item.is_active ? 'غیرفعال' : isMoreItem ? 'داخل «بیشتر»' : 'نوار اصلی'}
                    </span>
                  </div>
                  <p dir="ltr" className="mt-1 truncate text-xs text-(--theme-text-muted)">{item.href}</p>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-(--theme-text)">
                  <input
                    type="checkbox"
                    checked={item.is_active}
                    disabled={item.is_active && activeCount <= 1}
                    onChange={(event) => updateItem(index, { is_active: event.target.checked })}
                    className="h-4 w-4 accent-(--theme-primary)"
                    aria-label={`فعال بودن ${itemLabel}`}
                  />
                  فعال
                </label>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => moveItem(index, -1)}
                    className="rounded-lg p-2 text-(--theme-text-muted) transition hover:bg-(--theme-surface-muted) disabled:opacity-30"
                    aria-label={`بالا بردن ${itemLabel}`}
                  >
                    <ChevronUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={index === items.length - 1}
                    onClick={() => moveItem(index, 1)}
                    className="rounded-lg p-2 text-(--theme-text-muted) transition hover:bg-(--theme-surface-muted) disabled:opacity-30"
                    aria-label={`پایین آوردن ${itemLabel}`}
                  >
                    <ChevronDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={items.length <= 1 || (item.is_active && activeCount <= 1)}
                    onClick={() => setItems((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                    className="rounded-lg p-2 text-red-600 transition hover:bg-red-50 disabled:opacity-30 dark:text-red-400 dark:hover:bg-red-950/30"
                    aria-label={`حذف ${itemLabel}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid gap-3 border-t border-(--theme-border) bg-(--theme-surface-muted)/50 p-3 sm:grid-cols-2 sm:p-4">
                <label className="space-y-1 text-xs font-medium text-(--theme-text)">
                  <span className="block">نام فارسی <span className="font-normal text-(--theme-text-muted)">اختیاری</span></span>
                  <input
                    value={item.label_fa ?? ''}
                    onChange={(event) => updateItem(index, { label_fa: event.target.value })}
                    placeholder="برای نمایش آیکن تنها، خالی بگذارید"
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
                  <span className="block">آیکن</span>
                  <SearchableSelect
                    ariaLabel={`آیکن ${itemLabel}`}
                    value={item.icon}
                    onChange={(icon) => updateItem(index, { icon })}
                    options={Object.entries(LUCIDE_ICON_REGISTRY).map(([name, entry]) => ({
                      value: name,
                      label: entry.label,
                    }))}
                    compact
                    portal
                    startAdornment={<DynamicLucideIcon name={item.icon} fallback="Compass" className="h-4 w-4" />}
                  />
                </div>
                <div className="space-y-1 text-xs font-medium text-(--theme-text)">
                  <span className="block">لینک منو</span>
                  <SearchableSelect
                    ariaLabel={`لینک ${itemLabel}`}
                    value={item.href}
                    onChange={(href) => updateItem(index, { href })}
                    options={itemLinkOptions}
                    placeholder="یک صفحه از منو انتخاب کنید"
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

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-(--theme-text-muted)">حداکثر ۱۲ آیتم قابل تعریف است؛ دست‌کم یک آیتم باید فعال بماند.</p>
        <button
          type="button"
          disabled={items.length >= 12}
          onClick={addItem}
          className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-(--theme-border) bg-(--theme-surface) px-4 py-2 text-xs font-semibold text-(--theme-primary-ink) transition hover:bg-(--theme-surface-muted) disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          افزودن آیتم
        </button>
      </div>
    </section>
  );
};
