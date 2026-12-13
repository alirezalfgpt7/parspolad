import React, { useEffect, useState } from 'react';
import { ChevronDown, GripVertical, PanelBottom, PanelTop, Plus, Save, Smartphone, Trash2 } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import type { Menu, MenuItem } from '../../types/index.ts';
import { FileUploader } from '../../components/ui/FileUploader.tsx';
import { SearchableSelect } from '../../components/ui/SearchableSelect.tsx';
import { DynamicLucideIcon, LUCIDE_ICON_REGISTRY } from '../../components/ui/LucideIconMap.tsx';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog.tsx';
import { AdminPageHeader } from '../../components/admin/AdminPageHeader.tsx';
import { AnimatedTabsEffect } from '../../components/effects/index.ts';
import { MobileQuickNavSettings } from '../../components/admin/MobileQuickNavSettings.tsx';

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

type DraggedMenuItem =
  | { type: 'root'; menuId: number; index: number }
  | { type: 'child'; menuId: number; parentIndex: number; index: number };

const reorderItems = (items: MenuItem[], fromIndex: number, toIndex: number): MenuItem[] => {
  const reordered = [...items];
  const [moved] = reordered.splice(fromIndex, 1);
  if (!moved) return items;
  reordered.splice(toIndex, 0, moved);

  return reordered.map((item, index) => ({ ...item, sort_order: index + 1 }));
};

export const MegaMenuAdminPage: React.FC = () => {
  const location = useLocation();
  const { fetchBootstrap, addToast, bootstrap, language } = useAppStore();
  const isEnglish = language === 'en';
  const text = (persian: string, english: string) => isEnglish ? english : persian;
  const paletteAction = typeof location.state === 'object' && location.state !== null
    ? location.state.adminCommandPaletteTarget
    : null;
  const requestedMenuKey = typeof paletteAction === 'object' && paletteAction !== null
    && paletteAction.kind === 'menu'
    && (paletteAction.key === 'header' || paletteAction.key === 'footer')
    ? paletteAction.key
    : null;
  const [activeTab, setActiveTab] = useState('1');
  const [menus, setMenus] = useState<Menu[]>([]);
  const [expandedItems, setExpandedItems] = useState<Set<number>>(() => new Set());
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'root'; index: number } | { type: 'child'; parentIndex: number; childIndex: number } | null>(null);
  const [draggedItem, setDraggedItem] = useState<DraggedMenuItem | null>(null);

  useEffect(() => {
    apiRequest<{ data: Menu[] }>('/admin/menus')
      .then((r) => {
        setMenus(r.data);
        setActiveTab((current) => {
          const requestedMenu = requestedMenuKey
            ? r.data.find((menu) => menu.key === requestedMenuKey)
            : undefined;
          if (requestedMenu) return String(requestedMenu.id);
          return current === 'mobile_quick_nav' || r.data.some((menu) => String(menu.id) === current)
            ? current
            : String(r.data[0]?.id ?? 'mobile_quick_nav');
        });
      })
      .catch((error: unknown) => addToast('error', error instanceof Error ? error.message : text('دریافت منو ناموفق بود.', 'Failed to load menus.')));
  }, [addToast, requestedMenuKey]);

  const currentMenu = menus.find((menu) => String(menu.id) === activeTab);

  const toggleItemCollapsed = (itemId: number) => {
    setExpandedItems((current) => {
      const next = new Set(current);
      if (next.has(itemId)) {
        next.delete(itemId);
      } else {
        next.add(itemId);
      }
      return next;
    });
  };

  const updateItem = (idx: number, patch: Partial<MenuItem>) => {
    if (!currentMenu) return;
    const nextItems = currentMenu.items.map((item, i) => (i === idx ? { ...item, ...patch } : item));
    setMenus((prev) => prev.map((m) => (m.id === currentMenu.id ? { ...m, items: nextItems } : m)));
  };

  const startDragging = (event: React.DragEvent<HTMLButtonElement>, item: DraggedMenuItem) => {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', `${item.type}:${item.index}`);
    setDraggedItem(item);
  };

  const dropRootItem = (event: React.DragEvent<HTMLDivElement>, targetIndex: number) => {
    event.preventDefault();
    event.stopPropagation();
    if (
      !currentMenu
      || draggedItem?.type !== 'root'
      || draggedItem.menuId !== currentMenu.id
      || draggedItem.index === targetIndex
    ) {
      setDraggedItem(null);
      return;
    }

    setMenus((previous) => previous.map((menu) => (
      menu.id === currentMenu.id
        ? { ...menu, items: reorderItems(menu.items, draggedItem.index, targetIndex) }
        : menu
    )));
    setDraggedItem(null);
  };

  const dropChildItem = (
    event: React.DragEvent<HTMLDivElement>,
    parentIndex: number,
    targetIndex: number,
  ) => {
    event.preventDefault();
    event.stopPropagation();
    if (
      !currentMenu
      || draggedItem?.type !== 'child'
      || draggedItem.menuId !== currentMenu.id
      || draggedItem.parentIndex !== parentIndex
      || draggedItem.index === targetIndex
    ) {
      setDraggedItem(null);
      return;
    }

    setMenus((previous) => previous.map((menu) => {
      if (menu.id !== currentMenu.id) return menu;
      const parent = menu.items[parentIndex];
      if (!parent?.children) return menu;

      const items = [...menu.items];
      items[parentIndex] = {
        ...parent,
        children: reorderItems(parent.children, draggedItem.index, targetIndex),
      };
      return { ...menu, items };
    }));
    setDraggedItem(null);
  };

  const addChild = (idx: number) => {
    if (!currentMenu) return;
    const parent = currentMenu.items[idx];
    const child: MenuItem = {
      id: Date.now(),
      menu_id: currentMenu.id,
      parent_id: parent.id,
      title_fa: 'زیرمنو جدید',
      title_en: 'New Submenu',
      url: '/products',
      image: '',
      description_fa: 'توضیح کوتاه مگا منو',
      sort_order: (parent.children?.length || 0) + 1,
      is_active: true,
    };
    updateItem(idx, { children: [...(parent.children || []), child] });
  };

  const addRootItem = () => {
    if (!currentMenu) return;
    const item: MenuItem = {
      id: Date.now(),
      menu_id: currentMenu.id,
      parent_id: null,
      title_fa: 'آیتم منوی جدید',
      title_en: 'New Menu Item',
      url: '/',
      icon: 'Layers',
      image: '',
      description_fa: '',
      sort_order: currentMenu.items.length + 1,
      is_active: true,
    };
    setMenus((prev) => prev.map((menu) => (
      menu.id === currentMenu.id ? { ...menu, items: [...menu.items, item] } : menu
    )));
  };

  const removeRootItem = (idx: number) => {
    if (!currentMenu) return;
    setMenus((prev) => prev.map((menu) => (
      menu.id === currentMenu.id
        ? { ...menu, items: menu.items.filter((_, itemIndex) => itemIndex !== idx) }
        : menu
    )));
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    if (deleteTarget.type === 'root') {
      removeRootItem(deleteTarget.index);
    } else {
      const parent = currentMenu?.items[deleteTarget.parentIndex];
      if (parent) {
        updateItem(deleteTarget.parentIndex, {
          children: (parent.children || []).filter((_, idx) => idx !== deleteTarget.childIndex),
        });
      }
    }
    setDeleteTarget(null);
  };

  const saveMenu = async () => {
    if (!currentMenu) return;
    try {
      await apiRequest(`/admin/menus/${currentMenu.id}`, {
        method: 'PUT',
        body: JSON.stringify({ items: currentMenu.items }),
      });
      await fetchBootstrap();
      addToast('success', text('منو و مگا منو با موفقیت بروزرسانی شد.', 'Menu and mega menu saved.'));
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('ذخیره منو ناموفق بود.', 'Failed to save menu.'));
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={PanelTop}
        eyebrow="Navigation & mega menu"
        title={text('مدیریت منوهای سایت', 'Site navigation')}
        description={text('منوهای هدر و فوتر، مگا منو و نوار فوری موبایل را از این بخش مدیریت کنید.', 'Manage header and footer menus, the mega menu, and the mobile quick navigation here.')}
        actions={activeTab !== 'mobile_quick_nav' && currentMenu ? (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={addRootItem}
              className="inline-flex items-center gap-1.5 rounded-xl border border-(--theme-border) bg-(--theme-surface) px-3 py-2 text-xs font-semibold text-(--theme-text) transition-colors hover:bg-(--theme-surface-muted)"
            >
              <Plus className="h-4 w-4" />
              <span>{text('آیتم اصلی جدید', 'New menu item')}</span>
            </button>
            <button
              type="button"
              onClick={saveMenu}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700"
            >
              <Save className="h-4 w-4" />
              <span>{text('ذخیره منو', 'Save menu')}</span>
            </button>
          </div>
        ) : undefined}
      />

      <AnimatedTabsEffect
        ariaLabel={text('بخش‌های مدیریت منو', 'Menu sections')}
        className="theme-aligned-tabs"
        activeId={activeTab}
        onChange={setActiveTab}
        items={[
          ...menus.map((menu) => ({
            id: String(menu.id),
            commandSearchId: `menu-tab-${menu.key}`,
            label: isEnglish
              ? (menu.key === 'header' ? 'Header menu' : 'Footer menu')
              : menu.title_fa,
            description: menu.key === 'header' ? text('منوی سربرگ و مگا منو', 'Header & mega menu') : text('منوی پایین صفحه', 'Footer menu'),
            icon: menu.key === 'header'
              ? <PanelTop className="h-4 w-4" />
              : <PanelBottom className="h-4 w-4" />,
          })),
          {
            id: 'mobile_quick_nav',
            commandSearchId: 'menu-tab-mobile_quick_nav',
            label: text('منوی فوری موبایل', 'Mobile quick navigation'),
            description: text('آیکن‌ها و لینک‌های نوار موبایل', 'Mobile navigation icons and links'),
            icon: <Smartphone className="h-4 w-4" />,
          },
        ]}
      />

      <div hidden={activeTab !== 'mobile_quick_nav'}>
        <MobileQuickNavSettings menus={menus} initialItems={bootstrap?.site?.mobile_quick_nav} />
      </div>

      <div hidden={activeTab === 'mobile_quick_nav' || !currentMenu}>
      {currentMenu && (
        <div className="space-y-4">
          {currentMenu.items.map((item, idx) => {
            const accent = menuItemAccents[idx % menuItemAccents.length];
            const isCollapsed = !expandedItems.has(item.id);
            return (
            <div
              key={item.id}
              onDragOver={(event) => {
                if (draggedItem?.type === 'root') event.preventDefault();
              }}
              onDrop={(event) => dropRootItem(event, idx)}
              className={`overflow-hidden rounded-2xl border border-(--theme-card-border) border-s-4 ${accent.border} bg-(--theme-card-surface) shadow-(--theme-card-shadow) ${draggedItem?.type === 'root' && draggedItem.index === idx ? 'opacity-50' : ''}`}
            >
              <div className={`flex items-center border-b ${accent.header}`}>
                <button
                  type="button"
                  aria-label={`${isCollapsed ? text('بازکردن', 'Expand') : text('بستن', 'Collapse')} ${(isEnglish ? item.title_en : item.title_fa) || `${text('آیتم اصلی', 'Main item')} ${idx + 1}`}`}
                  aria-expanded={!isCollapsed}
                  onClick={() => toggleItemCollapsed(item.id)}
                  className="flex min-w-0 flex-1 items-center gap-3 px-5 py-2.5 text-start"
                >
                  <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg text-xs font-extrabold ${accent.badge}`}>
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <DynamicLucideIcon name={item.icon || undefined} fallback="Layers" className="h-4 w-4 shrink-0 text-(--theme-primary-ink)" />
                  <span className="truncate text-xs font-bold text-(--theme-text)">
                    {(isEnglish ? item.title_en : item.title_fa) || `${text('آیتم اصلی', 'Main item')} ${idx + 1}`}
                  </span>
                  <span className="ms-auto shrink-0 text-[10px] font-medium text-(--theme-text-muted)">{text('آیتم منوی اصلی', 'Main menu item')}</span>
                  <ChevronDown className={`h-4 w-4 shrink-0 text-(--theme-text-muted) transition-transform duration-200 ${isCollapsed ? '-rotate-90' : ''}`} />
                </button>
                <button
                  type="button"
                  draggable
                  aria-label={`${text('جابجایی آیتم اصلی', 'Reorder main menu item')} ${isEnglish ? item.title_en : item.title_fa}`}
                  title={text('برای تغییر ترتیب بکشید', 'Drag to reorder')}
                  onDragStart={(event) => startDragging(event, { type: 'root', menuId: currentMenu.id, index: idx })}
                  onDragEnd={() => setDraggedItem(null)}
                  className="cursor-grab px-3 py-3 text-(--theme-text-muted) active:cursor-grabbing"
                >
                  <GripVertical className="h-4 w-4" />
                </button>
              </div>
              <div hidden={isCollapsed} className={isCollapsed ? 'hidden' : 'space-y-4 p-5'}>
                <div className="grid gap-3 sm:grid-cols-5">
                <label className="block space-y-1 text-xs font-medium text-(--theme-text)">
                  <span className="block">{text('عنوان فارسی *', 'Title (Persian) *')}</span>
                  <input value={item.title_fa} onChange={(e) => updateItem(idx, { title_fa: e.target.value })} placeholder={text('عنوان فارسی', 'Persian title')} className="w-full min-w-0 rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)" />
                </label>
                <label className="block space-y-1 text-xs font-medium text-(--theme-text)">
                  <span className="block">{text('عنوان انگلیسی *', 'Title (English) *')}</span>
                  <input dir="ltr" value={item.title_en} onChange={(e) => updateItem(idx, { title_en: e.target.value })} placeholder="English Title" className="w-full min-w-0 rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)" />
                </label>
                <label className="block space-y-1 text-xs font-medium text-(--theme-text)">
                  <span className="block">{text('نشانی لینک *', 'Link URL *')}</span>
                  <input dir="ltr" value={item.url} onChange={(e) => updateItem(idx, { url: e.target.value })} placeholder="/url" className="w-full min-w-0 rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder)" />
                </label>
                <div className="block min-w-0 space-y-1 text-xs font-medium text-(--theme-text)">
                  <span className="block">{text('آیکن', 'Icon')}</span>
                  <SearchableSelect
                    ariaLabel={`${text('آیکن', 'Icon')} ${isEnglish ? item.title_en : item.title_fa}`}
                    value={item.icon || ''}
                    onChange={(value) => updateItem(idx, { icon: value || null })}
                    options={[
                      { value: '', label: text('بدون آیکن', 'No icon') },
                      ...Object.entries(LUCIDE_ICON_REGISTRY).map(([name, entry]) => ({ value: name, label: entry.label })),
                    ]}
                    compact
                    portal
                    className="min-w-0 flex-1"
                    startAdornment={(
                      <DynamicLucideIcon
                        name={item.icon || undefined}
                        fallback="Layers"
                        className="h-4 w-4 shrink-0 text-(--theme-primary-ink)"
                      />
                    )}
                  />
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button type="button" onClick={() => setDeleteTarget({ type: 'root', index: idx })} aria-label={text('حذف آیتم اصلی', 'Delete main item')} className="rounded-xl p-2 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30">
                    <Trash2 className="h-4 w-4" />
                  </button>
                  {currentMenu.key === 'header' && (
                    <button type="button" onClick={() => addChild(idx)} className="inline-flex items-center gap-1 rounded-xl border border-(--theme-border) bg-(--theme-surface) px-3 py-2 text-xs font-semibold text-(--theme-text) hover:bg-(--theme-surface-muted)">
                      <Plus className="h-3.5 w-3.5" />
                      <span>{text('زیرمنو تصویری', 'Image submenu')}</span>
                    </button>
                  )}
                </div>
              </div>

                {item.children && item.children.length > 0 && (
                  <div className="grid gap-3 border-t border-(--theme-border) pt-4 sm:grid-cols-2">
                    {item.children.map((ch, cIdx) => (
                    <div
                      key={ch.id}
                      onDragOver={(event) => {
                        if (
                          draggedItem?.type === 'root'
                          || (draggedItem?.type === 'child' && draggedItem.parentIndex === idx)
                        ) {
                          event.preventDefault();
                        }
                      }}
                      onDrop={(event) => draggedItem?.type === 'root'
                        ? dropRootItem(event, idx)
                        : dropChildItem(event, idx, cIdx)}
                      className={`space-y-2 rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-3 ${draggedItem?.type === 'child' && draggedItem.parentIndex === idx && draggedItem.index === cIdx ? 'opacity-50' : ''}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          draggable
                          aria-label={`${text('جابجایی زیرمنوی', 'Reorder submenu')} ${isEnglish ? ch.title_en : ch.title_fa}`}
                          title={text('برای تغییر ترتیب بکشید', 'Drag to reorder')}
                          onDragStart={(event) => startDragging(event, {
                            type: 'child',
                            menuId: currentMenu.id,
                            parentIndex: idx,
                            index: cIdx,
                          })}
                          onDragEnd={() => setDraggedItem(null)}
                          className="cursor-grab p-1 text-(--theme-text-muted) active:cursor-grabbing"
                        >
                          <GripVertical className="h-4 w-4" />
                        </button>
                        <label className="min-w-0 flex-1 space-y-1 text-xs font-medium text-(--theme-text)">
                          <span className="block">{text('عنوان فارسی *', 'Title (Persian) *')}</span>
                          <input
                            value={ch.title_fa}
                            onChange={(e) => {
                              const nextChildren = item.children!.map((c, j) => (j === cIdx ? { ...c, title_fa: e.target.value } : c));
                              updateItem(idx, { children: nextChildren });
                            }}
                            className="w-full min-w-0 rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-2.5 py-1.5 text-xs text-(--theme-input-text)"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ type: 'child', parentIndex: idx, childIndex: cIdx })}
                          aria-label={`${text('حذف زیرمنوی', 'Delete submenu')} ${isEnglish ? ch.title_en : ch.title_fa}`}
                          className="p-1 text-red-600 dark:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <label className="block space-y-1 text-xs font-medium text-(--theme-text)">
                        <span className="block">{text('نشانی لینک *', 'Link URL *')}</span>
                        <input
                          dir="ltr"
                          aria-label={`${text('لینک', 'Link')} ${isEnglish ? ch.title_en : ch.title_fa}`}
                          value={ch.url}
                          onChange={(e) => {
                            const nextChildren = item.children!.map((c, j) => (j === cIdx ? { ...c, url: e.target.value } : c));
                            updateItem(idx, { children: nextChildren });
                          }}
                          placeholder="/projects?category=slug"
                          className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-2.5 py-1.5 text-xs text-(--theme-input-text) placeholder:text-(--theme-placeholder)"
                        />
                      </label>
                      <p dir="ltr" className="text-[11px] text-(--theme-text-muted)">{text('برای نمایش پروژه‌های یک دسته:', 'To show projects in a category:')} /projects?category=slug</p>
                      <label className="block space-y-1 text-xs font-medium text-(--theme-text)">
                        <span className="block">{text('عنوان انگلیسی *', 'Title (English) *')}</span>
                        <input
                          dir="ltr"
                          aria-label={`${text('عنوان انگلیسی', 'English title')} ${isEnglish ? ch.title_en : ch.title_fa}`}
                          value={ch.title_en}
                          onChange={(e) => {
                            const nextChildren = item.children!.map((c, j) => (j === cIdx ? { ...c, title_en: e.target.value } : c));
                            updateItem(idx, { children: nextChildren });
                          }}
                          placeholder="English title"
                          className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-2.5 py-1.5 text-xs text-(--theme-input-text) placeholder:text-(--theme-placeholder)"
                        />
                      </label>
                      <label className="block space-y-1 text-xs font-medium text-(--theme-text)">
                        <span className="block">{text('توضیح کوتاه فارسی', 'Short description (Persian)')}</span>
                        <textarea
                          aria-label={`${text('توضیح کوتاه فارسی', 'Short description (Persian)')} ${isEnglish ? ch.title_en : ch.title_fa}`}
                          value={ch.description_fa || ''}
                          onChange={(e) => {
                            const nextChildren = item.children!.map((c, j) => (j === cIdx ? { ...c, description_fa: e.target.value } : c));
                            updateItem(idx, { children: nextChildren });
                          }}
                          placeholder={text('توضیح کوتاه فارسی', 'Short description (Persian)')}
                          rows={2}
                          className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-2.5 py-1.5 text-xs text-(--theme-input-text) placeholder:text-(--theme-placeholder)"
                        />
                      </label>
                      <label className="block space-y-1 text-xs font-medium text-(--theme-text)">
                        <span className="block">{text('توضیح کوتاه انگلیسی', 'Short description (English)')}</span>
                        <textarea
                          aria-label={`${text('توضیح کوتاه انگلیسی', 'Short description (English)')} ${isEnglish ? ch.title_en : ch.title_fa}`}
                          value={ch.description_en || ''}
                          onChange={(e) => {
                            const nextChildren = item.children!.map((c, j) => (j === cIdx ? { ...c, description_en: e.target.value } : c));
                            updateItem(idx, { children: nextChildren });
                          }}
                          placeholder="Short English description"
                          rows={2}
                          className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-2.5 py-1.5 text-xs text-(--theme-input-text) placeholder:text-(--theme-placeholder)"
                        />
                      </label>
                      <p className="text-[11px] leading-5 text-(--theme-text-muted)">{text('این تصویر هنگام انتخاب یا رفتن نشانگر روی زیرمنو در پیش‌نمایش سایت نمایش داده می‌شود.', 'This image appears in the site preview when the submenu is selected or hovered.')}</p>
                      <FileUploader
                        folder="menus"
                        currentUrl={ch.image}
                        label={ch.image ? text('تغییر تصویر آیتم مگامنو', 'Change mega menu image') : text('آپلود تصویر مگامنو', 'Upload mega menu image')}
                        onUploaded={(url) => {
                          const nextChildren = item.children!.map((c, j) => (j === cIdx ? { ...c, image: url } : c));
                          updateItem(idx, { children: nextChildren });
                        }}
                      />
                    </div>
                    ))}
                  </div>
                )}
              </div>
              <ConfirmDialog
                open={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                onConfirm={confirmDelete}
                message={text('این آیتم و زیرمنوهای وابسته از منو حذف خواهند شد. ادامه می‌دهید؟', 'This item and its submenus will be removed. Continue?')}
              />
            </div>
            );
          })}
        </div>
      )}
      </div>
    </div>
  );
};
