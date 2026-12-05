import React, { useEffect, useState } from 'react';
import { ChevronDown, Clock3, GripVertical, Image, PanelTop, Pencil, Plus, Save, SlidersHorizontal, Trash2, Type } from 'lucide-react';
import { z } from 'zod';
import { apiRequest, mediaUrl } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import type { Slide, SlideEffect, Slider, SlideTextAnimation } from '../../types/index.ts';
import { ColorPicker } from '../../components/ui/ColorPicker.tsx';
import { MediaUrlField } from '../../components/ui/MediaUrlField.tsx';
import { Modal } from '../../components/ui/Modal.tsx';
import { SearchableSelect } from '../../components/ui/SearchableSelect.tsx';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog.tsx';
import { ZeroBrokenImage } from '../../components/ui/ZeroBrokenImage.tsx';
import {
  DEFAULT_SLIDE_TRANSITION_DURATION_MS,
  isVideoMediaUrl,
} from '../../utils/brandingDefaults.ts';
import { AdminPageHeader } from '../../components/admin/AdminPageHeader.tsx';
import { PartnerLogoManager } from '../../components/admin/PartnerLogoManager.tsx';
import { AnimatedTabsEffect } from '../../components/effects/index.ts';

const EFFECTS: Array<{ value: SlideEffect; label: string }> = [
  { value: 'ken-burns', label: 'Ken Burns (زوم نرم سینمایی)' },
  { value: 'fade', label: 'Fade (محو شدن)' },
  { value: 'slide', label: 'Slide (اسلاید افقی)' },
  { value: 'zoom-in', label: 'Zoom In (بزرگنمایی)' },
  { value: 'parallax', label: 'Parallax (پارالاکس)' },
];

const TEXT_ANIMS: Array<{ value: SlideTextAnimation; label: string }> = [
  { value: 'fade-up', label: 'Fade Up' },
  { value: 'split-text', label: 'Split Text (کلمه‌به‌کلمه)' },
  { value: 'typewriter', label: 'Typewriter (ماشین تحریر)' },
  { value: 'mask-reveal', label: 'Mask Reveal' },
];

const CTA_DESTINATIONS = [
  { value: '/', label: 'صفحه اصلی' },
  { value: '/about', label: 'درباره ما' },
  { value: '/services', label: 'خدمات' },
  { value: '/products', label: 'محصولات' },
  { value: '/projects', label: 'پروژه‌ها' },
  { value: '/contracts', label: 'قراردادها' },
  { value: '/licenses', label: 'گواهینامه‌ها' },
  { value: '/org-chart', label: 'ساختار سازمانی' },
  { value: '/org-team', label: 'مدیران و اعضای تیم' },
  { value: '/news', label: 'اخبار و مقالات' },
  { value: '/contact', label: 'تماس با ما' },
  { value: '/rfq', label: 'درخواست همکاری' },
  { value: '/faq', label: 'سوالات متداول' },
  { value: '/legal', label: 'قوانین' },
  { value: '/sitemap', label: 'نقشه سایت' },
] as const;

const SLIDER_PAGE_DESTINATIONS = [
  { value: 'home', label: 'صفحهٔ اصلی · /' },
  { value: 'about', label: 'دربارهٔ ما · /about' },
  { value: 'machinery', label: 'ماشین‌آلات · /machinery' },
  { value: 'services', label: 'خدمات · /services' },
  { value: 'products', label: 'محصولات · /products' },
  { value: 'projects', label: 'پروژه‌ها · /projects' },
  { value: 'contracts', label: 'قراردادها · /contracts' },
  { value: 'licenses', label: 'گواهینامه‌ها · /licenses' },
  { value: 'org-chart', label: 'ساختار سازمانی · /org-chart' },
  { value: 'org-team', label: 'مدیران و اعضای تیم · /org-team' },
  { value: 'news', label: 'اخبار و مقالات · /news' },
  { value: 'albums', label: 'آلبوم‌ها · /albums' },
  { value: 'contact', label: 'تماس با ما · /contact' },
  { value: 'rfq', label: 'درخواست همکاری · /rfq' },
  { value: 'faq', label: 'سوالات متداول · /faq' },
  { value: 'legal', label: 'قوانین · /legal' },
  { value: 'sitemap', label: 'نقشهٔ سایت · /sitemap' },
] as const;

const OVERLAY_PRESETS = [
  {
    label: 'تیره از سمت چپ',
    value: 'linear-gradient(90deg, rgba(10,15,28,0.88) 0%, rgba(15,23,42,0.4) 100%)',
  },
  {
    label: 'تیره از پایین',
    value: 'linear-gradient(180deg, rgba(15,23,42,0.35) 0%, rgba(15,23,42,0.82) 100%)',
  },
  {
    label: 'تیره ملایم',
    value: 'linear-gradient(90deg, rgba(10,15,28,0.55) 0%, rgba(15,23,42,0.18) 100%)',
  },
] as const;

const slideFormLabelClass = 'mb-1.5 block text-xs font-semibold text-(--theme-text-muted)';
const slideFormControlClass = 'w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2.5 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition-colors focus:border-(--theme-primary)';
const slideFormGroupClass = 'grid gap-4 rounded-2xl border border-(--theme-border) bg-(--theme-card-surface) p-4 sm:grid-cols-2';

const slideFormSchema = z.object({
  slider_id: z.number().int().positive(),
  title_fa: z.string().trim().min(1, 'عنوان فارسی الزامی است.').max(255),
  title_en: z.string().trim().min(1, 'عنوان انگلیسی الزامی است.').max(255),
  subtitle_fa: z.string().max(500).nullish().transform((value) => value ?? ''),
  subtitle_en: z.string().max(500).nullish().transform((value) => value ?? ''),
  cta_text_fa: z.string().max(120).nullish().transform((value) => value ?? ''),
  cta_text_en: z.string().max(120).nullish().transform((value) => value ?? ''),
  cta_link: z.string().max(255).nullish().transform((value) => value ?? ''),
  media_type: z.enum(['image', 'video']),
  desktop_media: z.string().trim().min(1, 'رسانه دسکتاپ الزامی است.').max(255),
  mobile_media: z.string().max(255).nullish().transform((value) => value ?? ''),
  mobile_media_type: z.enum(['image', 'video']),
  media_fit: z.enum(['cover', 'contain', 'fill']),
  media_position: z.enum(['center', 'top', 'bottom', 'left', 'right']),
  mobile_media_fit: z.enum(['cover', 'contain', 'fill']),
  mobile_media_position: z.enum(['center', 'top', 'bottom', 'left', 'right']),
  text_position: z.enum(['right', 'center', 'left']),
  text_color: z.string().min(1).max(20),
  subtitle_color: z.string().max(20).nullish().transform((value) => value ?? ''),
  text_border_enabled: z.boolean().default(false),
  text_border_color: z.string().min(1).max(20),
  text_border_width: z.number().int().min(1).max(12),
  button_color: z.string().min(1).max(20),
  button_text_color: z.string().max(20).nullish().transform((value) => value ?? ''),
  overlay_gradient: z.string().max(255).nullish().transform((value) => value ?? ''),
  duration_ms: z.number().int().min(3000).max(30000),
  transition_duration_ms: z.number().int().min(500).max(5000),
  effect: z.enum(['ken-burns', 'fade', 'slide', 'zoom-in', 'parallax']),
  text_animation: z.enum(['fade-up', 'split-text', 'typewriter', 'mask-reveal']),
  particles_enabled: z.boolean(),
  particles_position: z.enum(['over', 'under']).default('over'),
  sort_order: z.number().int().min(0),
  is_active: z.boolean(),
}).superRefine((slide, context) => {
  const desktopIsVideo = isVideoMediaUrl(slide.desktop_media);
  if ((slide.media_type === 'video') !== desktopIsVideo) {
    context.addIssue({
      code: 'custom',
      path: ['desktop_media'],
      message: slide.media_type === 'video'
        ? 'برای نوع ویدیو، فایل دسکتاپ باید MP4 یا WebM باشد.'
        : 'فایل دسکتاپ ویدیویی است؛ نوع رسانه را روی ویدیو بگذارید.',
    });
  }

  if (slide.mobile_media.trim() && (slide.mobile_media_type === 'video') !== isVideoMediaUrl(slide.mobile_media)) {
    context.addIssue({
      code: 'custom',
      path: ['mobile_media'],
      message: 'نوع رسانه موبایل با فایل انتخاب‌شده مطابقت ندارد.',
    });
  }

  if ((slide.cta_text_fa.trim() || slide.cta_text_en.trim()) && !slide.cta_link.trim()) {
    context.addIssue({
      code: 'custom',
      path: ['cta_link'],
      message: 'برای نمایش دکمه، مقصد آن را انتخاب یا وارد کنید.',
    });
  }

  if (slide.cta_link && (!slide.cta_link.startsWith('/') || slide.cta_link.startsWith('//'))) {
    context.addIssue({
      code: 'custom',
      path: ['cta_link'],
      message: 'مسیر داخلی باید با / شروع شود؛ برای مقصدهای رایج از فهرست استفاده کنید.',
    });
  }
});

const normalizeSlideForEditor = (slide: Slide): Slide => {
  const mobileMedia = slide.mobile_media || '';
  return {
    ...slide,
    subtitle_fa: slide.subtitle_fa || '',
    subtitle_en: slide.subtitle_en || '',
    cta_text_fa: slide.cta_text_fa || '',
    cta_text_en: slide.cta_text_en || '',
    cta_link: slide.cta_link || '',
    mobile_media: mobileMedia,
    mobile_media_type: slide.mobile_media_type || (isVideoMediaUrl(mobileMedia) ? 'video' : 'image'),
    media_fit: slide.media_fit || 'cover',
    media_position: slide.media_position || 'center',
    mobile_media_fit: slide.mobile_media_fit || slide.media_fit || 'cover',
    mobile_media_position: slide.mobile_media_position || slide.media_position || 'center',
    particles_position: slide.particles_position || 'over',
    overlay_gradient: slide.overlay_gradient || '',
  };
};

export const SliderAdminPage: React.FC = () => {
  const { fetchBootstrap, addToast } = useAppStore();
  const [sliders, setSliders] = useState<Slider[]>([]);
  const [selectedSliderId, setSelectedSliderId] = useState<number | null>(null);
  const [creatingSlider, setCreatingSlider] = useState(false);
  const [newSlider, setNewSlider] = useState({ key: '', title_fa: '', title_en: '', page_slug: '' });
  const [sliderDeleteTarget, setSliderDeleteTarget] = useState<Slider | null>(null);
  const [deletingSlider, setDeletingSlider] = useState(false);
  const [slides, setSlides] = useState<Slide[]>([]);
  const [editing, setEditing] = useState<Slide | null>(null);
  const [slideFormTab, setSlideFormTab] = useState('content');
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [savingSlide, setSavingSlide] = useState(false);
  const [savingPauseOnHover, setSavingPauseOnHover] = useState(false);
  const [sliderSection, setSliderSection] = useState<'slides' | 'partners'>('slides');
  const slider = sliders.find((item) => item.id === selectedSliderId) ?? null;

  useEffect(() => {
    apiRequest<{ data: Slider[] }>('/admin/sliders')
      .then((r) => {
        setSliders(r.data);
        setSelectedSliderId((current) => current ?? r.data[0]?.id ?? null);
      })
      .catch((error: unknown) => addToast('error', error instanceof Error ? error.message : 'دریافت اسلایدرها ناموفق بود.'));
  }, [addToast]);

  useEffect(() => {
    setSlides(slider ? [...slider.slides].sort((a, b) => a.sort_order - b.sort_order) : []);
  }, [slider]);

  const createSlider = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!newSlider.page_slug) {
      addToast('error', 'صفحهٔ مقصد اسلایدر را انتخاب کنید.');
      return;
    }
    try {
      const response = await apiRequest<{ data: Slider }>('/admin/sliders', {
        method: 'POST',
        body: JSON.stringify(newSlider),
      });
      setSliders((current) => [...current, response.data]);
      setSelectedSliderId(response.data.id);
      setCreatingSlider(false);
      setNewSlider({ key: '', title_fa: '', title_en: '', page_slug: '' });
      await fetchBootstrap();
      addToast('success', 'اسلایدر صفحه جدید ایجاد شد.');
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : 'ایجاد اسلایدر ناموفق بود.');
    }
  };

  const confirmDeleteSlider = async () => {
    if (!sliderDeleteTarget) return;
    setDeletingSlider(true);
    try {
      await apiRequest(`/admin/sliders/${sliderDeleteTarget.id}`, { method: 'DELETE' });
      const remainingSliders = sliders.filter((item) => item.id !== sliderDeleteTarget.id);
      setSliders(remainingSliders);
      if (selectedSliderId === sliderDeleteTarget.id) {
        setSelectedSliderId(remainingSliders[0]?.id ?? null);
      }
      setSliderDeleteTarget(null);
      addToast('success', 'اسلایدر و اسلایدهای آن حذف شدند.');
      try {
        await fetchBootstrap();
      } catch (error) {
        addToast('error', error instanceof Error
          ? `اسلایدر حذف شد، اما تازه‌سازی محتوای سایت ناموفق بود: ${error.message}`
          : 'اسلایدر حذف شد، اما تازه‌سازی محتوای سایت ناموفق بود.');
      }
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : 'حذف اسلایدر ناموفق بود.');
    } finally {
      setDeletingSlider(false);
    }
  };

  const updatePauseOnHover = async (continueOnHover: boolean) => {
    if (!slider) return;
    const pauseOnHover = !continueOnHover;
    setSavingPauseOnHover(true);
    try {
      await apiRequest(`/admin/sliders/${slider.id}`, {
        method: 'PUT',
        body: JSON.stringify({ pause_on_hover: pauseOnHover }),
      });
      setSliders((current) => current.map((item) => item.id === slider.id
        ? { ...item, pause_on_hover: pauseOnHover }
        : item));
      await fetchBootstrap();
      addToast('success', 'تنظیم توقف اسلایدر ذخیره شد.');
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : 'ذخیره تنظیم توقف اسلایدر ناموفق بود.');
    } finally {
      setSavingPauseOnHover(false);
    }
  };

  const persistSlides = async (nextSlides: Slide[], successMessage = 'ترتیب و تنظیمات اسلایدر با موفقیت ذخیره شد.') => {
    if (!slider) return;
    const slidesToSave = nextSlides.map(({ id, ...slide }) => ({
      ...slide,
      ...(id > 0 ? { id } : {}),
    }));
    const response = await apiRequest<{ data: Slider }>(`/admin/sliders/${slider.id}/slides`, {
      method: 'PUT',
      body: JSON.stringify({ slides: slidesToSave }),
    });
    const savedSlides = [...response.data.slides].sort((a, b) => a.sort_order - b.sort_order);
    setSlides(savedSlides);
    setSliders((current) => current.map((item) => item.id === response.data.id ? response.data : item));
    await fetchBootstrap();
    addToast('success', successMessage);
  };

  const handleDrop = async (targetIdx: number) => {
    if (dragIdx === null || dragIdx === targetIdx) return;
    const copy = [...slides];
    const [moved] = copy.splice(dragIdx, 1);
    copy.splice(targetIdx, 0, moved);
    const reordered = copy.map((s, idx) => ({ ...s, sort_order: idx + 1 }));
    setDragIdx(null);
    try {
      await persistSlides(reordered);
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : 'ذخیره ترتیب اسلایدها ناموفق بود.');
    }
  };

  const openNewSlide = () => {
    if (!slider) return;
    setSlideFormTab('content');
    setEditing({
      id: -Date.now(),
      slider_id: slider.id,
      title_fa: 'عنوان اسلاید جدید',
      title_en: 'New Slide Headline',
      subtitle_fa: 'توضیحات اسلاید تجهیزات سرچاهی و درون‌چاهی',
      subtitle_en: 'Wellhead & Downhole Engineering',
      cta_text_fa: 'مشاهده جزئیات',
      cta_text_en: 'Learn More',
      cta_link: '/projects',
      media_type: 'image',
      desktop_media: '/storage/hero/hero-banner.jpg',
      mobile_media: '/storage/hero/hero-banner.jpg',
      mobile_media_type: 'image',
      media_fit: 'cover',
      media_position: 'center',
      mobile_media_fit: 'cover',
      mobile_media_position: 'center',
      text_position: 'right',
      text_color: '#FFFFFF',
      subtitle_color: '#FFFFFF',
      text_border_enabled: false,
      text_border_color: '#FFFFFF',
      text_border_width: 1,
      button_color: '#B91C1C',
      button_text_color: '#FFFFFF',
      overlay_gradient: 'linear-gradient(90deg, rgba(10,15,28,0.88) 0%, rgba(15,23,42,0.4) 100%)',
      duration_ms: 6000,
      transition_duration_ms: DEFAULT_SLIDE_TRANSITION_DURATION_MS,
      effect: 'ken-burns',
      text_animation: 'fade-up',
      particles_enabled: false,
      particles_position: 'over',
      sort_order: slides.length + 1,
      is_active: true,
    });
  };

  const saveSlideEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const parsed = slideFormSchema.safeParse(editing);
    if (!parsed.success) {
      addToast('error', parsed.error.issues[0]?.message ?? 'اطلاعات اسلاید معتبر نیست.');
      return;
    }
    const validatedSlide = { ...editing, ...parsed.data };
    const exists = slides.some((s) => s.id === editing.id);
    const next = exists
      ? slides.map((s) => (s.id === editing.id ? validatedSlide : s))
      : [...slides, validatedSlide];
    setSavingSlide(true);
    try {
      await persistSlides(next);
      setEditing(null);
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : 'ذخیره اسلاید ناموفق بود.');
    } finally {
      setSavingSlide(false);
    }
  };

  const confirmDeleteSlide = async () => {
    if (deleteId === null) return;

    const next = slides.filter((s) => s.id !== deleteId).map((s, idx) => ({ ...s, sort_order: idx + 1 }));
    setDeleting(true);
    try {
      await persistSlides(next, 'اسلاید حذف شد.');
      setDeleteId(null);
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : 'حذف اسلاید ناموفق بود.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={PanelTop}
        eyebrow="Page sliders"
        title={sliderSection === 'partners' ? 'لوگوهای اسلایدر صفحه اصلی' : 'مدیریت اسلایدر صفحات'}
        description={sliderSection === 'partners'
          ? 'لوگوها و برندهای همکار را برای نوار لوگوهای صفحهٔ اصلی مدیریت کنید.'
          : 'اسلایدر را بر اساس صفحه انتخاب کنید؛ ترتیب اسلایدها را با کشیدن کارت‌ها تغییر دهید.'}
        actions={(
          sliderSection === 'slides' ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setCreatingSlider((open) => !open)}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-(--theme-border) bg-(--theme-surface) px-4 py-2.5 text-sm font-semibold text-(--theme-text) transition hover:border-(--theme-primary)/40 hover:bg-(--theme-surface-muted)"
              >
                اسلایدر صفحه جدید
              </button>
              <button
                type="button"
                onClick={openNewSlide}
                disabled={!slider}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-(--theme-btn-bg) px-4 py-2.5 text-sm font-semibold text-(--theme-btn-text) shadow-sm transition hover:bg-(--theme-btn-hover) disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                <span>افزودن اسلاید</span>
              </button>
            </div>
          ) : null
        )}
      />

      <AnimatedTabsEffect
        ariaLabel="بخش‌های مدیریت اسلایدر"
        activeId={sliderSection}
        onChange={(next) => setSliderSection(next as 'slides' | 'partners')}
        items={[
          { id: 'slides', label: 'اسلایدهای صفحات', icon: <PanelTop className="h-4 w-4" /> },
          { id: 'partners', label: 'لوگوهای اسلایدر صفحه اصلی', icon: <GripVertical className="h-4 w-4" /> },
        ]}
      />

      {sliderSection === 'slides' && slider && (
        <div className="flex flex-col gap-2 rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-4 shadow-(--theme-card-shadow) sm:flex-row sm:items-center sm:justify-between">
          <div>
            <label htmlFor="active-slider" className="block text-sm font-bold text-(--theme-text)">اسلایدر صفحه</label>
            <p className="mt-1 text-xs text-(--theme-text-muted)">
              {sliders.length > 1 ? 'صفحه‌ای را که می‌خواهید ویرایش کنید انتخاب کنید.' : `${slider.title_fa} · /${slider.page_slug}`}
            </p>
          </div>
          <div className="flex w-full items-center gap-2 sm:w-auto">
            {sliders.length > 1 && (
              <SearchableSelect
                ariaLabel="انتخاب اسلایدر"
                value={String(selectedSliderId ?? '')}
                onChange={(value) => setSelectedSliderId(Number(value) || null)}
                options={sliders.map((item) => ({
                  value: String(item.id),
                  label: `${item.title_fa} · /${item.page_slug}`,
                }))}
                className="w-full sm:max-w-md"
              />
            )}
            <button
              type="button"
              onClick={() => setSliderDeleteTarget(slider)}
              className="inline-flex h-10.5 w-10.5 shrink-0 items-center justify-center rounded-xl border border-red-200 text-red-600 transition hover:bg-red-50 dark:border-red-900 dark:hover:bg-red-950/40"
              aria-label="حذف اسلایدر انتخاب‌شده"
              title="حذف اسلایدر انتخاب‌شده"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {sliderSection === 'slides' && slider && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-4 shadow-(--theme-card-shadow)">
          <div>
            <h2 className="text-sm font-bold text-(--theme-text)">رفتار پخش اسلایدر</h2>
            <p className="mt-1 text-xs text-(--theme-text-muted)">این تنظیم برای تمام اسلایدهای همین صفحه اعمال می‌شود.</p>
          </div>
          <label className="flex items-center gap-2 text-sm font-medium text-(--theme-text)">
            <input
              type="checkbox"
              checked={!(slider.pause_on_hover ?? true)}
              disabled={savingPauseOnHover}
              onChange={(event) => void updatePauseOnHover(event.target.checked)}
              className="accent-(--theme-primary)"
            />
            <span>ادامهٔ حرکت خودکار هنگام قرارگیری ماوس روی اسلایدر</span>
          </label>
          {savingPauseOnHover && (
            <span role="status" className="text-xs text-(--theme-text-muted)">در حال ذخیره...</span>
          )}
        </div>
      )}

      {sliderSection === 'partners' ? (
        <PartnerLogoManager />
      ) : (
        <>

      {creatingSlider && (
        <form onSubmit={createSlider} className="grid gap-3 rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-4 shadow-(--theme-card-shadow) sm:grid-cols-2">
          <input required value={newSlider.title_fa} onChange={(event) => setNewSlider({ ...newSlider, title_fa: event.target.value })} placeholder="عنوان فارسی" className="rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
          <input required value={newSlider.title_en} onChange={(event) => setNewSlider({ ...newSlider, title_en: event.target.value })} placeholder="عنوان انگلیسی" className="rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
          <input required pattern="[a-z0-9_-]+" value={newSlider.key} onChange={(event) => setNewSlider({ ...newSlider, key: event.target.value })} placeholder="کلید یکتا (مثلاً services)" dir="ltr" className="rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
          <div>
            <SearchableSelect
              label="صفحهٔ مقصد اسلایدر"
              ariaLabel="صفحهٔ مقصد اسلایدر"
              value={newSlider.page_slug}
              onChange={(page_slug) => setNewSlider({ ...newSlider, page_slug })}
              options={SLIDER_PAGE_DESTINATIONS.map((destination) => ({
                value: destination.value,
                label: destination.label,
              }))}
              placeholder="صفحه را انتخاب کنید"
            />
          </div>
          <button type="submit" className="rounded-lg bg-(--theme-btn-bg) px-4 py-2 text-xs font-semibold text-(--theme-btn-text) hover:bg-(--theme-btn-hover) sm:col-span-2">ایجاد اسلایدر</button>
        </form>
      )}

      {!slider && !creatingSlider && <p className="rounded-xl border border-dashed border-(--theme-border) p-6 text-center text-sm text-(--theme-text-muted)">برای این بخش هنوز اسلایدری ایجاد نشده است.</p>}

      <div className="space-y-3">
        {slides.map((slide, idx) => (
          <div
            key={slide.id}
            draggable
            onDragStart={() => setDragIdx(idx)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => handleDrop(idx)}
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-4 shadow-(--theme-card-shadow) transition-colors hover:border-(--theme-primary-ink)"
          >
            <div className="flex items-center gap-3 min-w-0">
              <GripVertical className="h-5 w-5 cursor-grab text-(--theme-text-muted) shrink-0" />
              <div className="h-14 w-24 shrink-0 overflow-hidden rounded-lg bg-slate-900">
                {slide.media_type === 'video' ? (
                  <video
                    src={mediaUrl(slide.desktop_media)}
                    muted
                    className="h-full w-full"
                    style={{
                      objectFit: slide.media_fit || 'cover',
                      objectPosition: slide.media_position || 'center',
                    }}
                  />
                ) : (
                  <ZeroBrokenImage
                    src={mediaUrl(slide.desktop_media)}
                    alt={slide.title_fa}
                    className="h-full w-full"
                    style={{
                      objectFit: slide.media_fit || 'cover',
                      objectPosition: slide.media_position || 'center',
                    }}
                  />
                )}
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-(--theme-text)">{slide.title_fa}</div>
                <div className="mt-1 text-xs text-(--theme-text-muted) tabular-nums">
                  افکت: {slide.effect} · ورود متن: {slide.text_animation} · ترنزیشن: {slide.transition_duration_ms / 1000}ثانیه · مدت نمایش: {slide.duration_ms / 1000}ثانیه · {slide.is_active ? 'فعال' : 'غیرفعال'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setSlideFormTab('content');
                  setEditing(normalizeSlideForEditor(slide));
                }}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-(--theme-border) bg-(--theme-surface) text-(--theme-text) transition hover:bg-(--theme-surface-muted)"
                aria-label="ویرایش افکت و محتوا"
                title="ویرایش افکت و محتوا"
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setDeleteId(slide.id)}
                className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50 dark:border-red-900 dark:hover:bg-red-950/40"
                aria-label="حذف"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={Boolean(editing)}
        onClose={() => {
          if (!savingSlide) setEditing(null);
        }}
        title={editing && editing.id < 0 ? 'افزودن اسلاید' : 'ویرایش اسلاید'}
        size="xl"
        fixedHeight
      >
        {editing && (
          <form onSubmit={saveSlideEdit} className="flex h-full min-h-0 flex-col gap-3">
            <AnimatedTabsEffect
              items={[
                { id: 'content', label: 'متن و دکمه', icon: <Type className="h-4 w-4" /> },
                { id: 'media', label: 'رسانه', icon: <Image className="h-4 w-4" /> },
                { id: 'appearance', label: 'ظاهر و افکت', icon: <SlidersHorizontal className="h-4 w-4" /> },
                { id: 'timing', label: 'زمان‌بندی', icon: <Clock3 className="h-4 w-4" /> },
              ]}
              activeId={slideFormTab}
              onChange={setSlideFormTab}
              ariaLabel="بخش‌های فرم اسلاید"
              className="shrink-0"
            />
            <div role="tabpanel" aria-label="اطلاعات اسلاید" className="min-h-0 flex-1 space-y-4 overflow-y-auto pe-1">
            <div style={{ display: slideFormTab === 'content' ? 'grid' : 'none' }} className={slideFormGroupClass}>
              <div>
                <label className={slideFormLabelClass}>عنوان فارسی</label>
                <input value={editing.title_fa} onChange={(e) => setEditing({ ...editing, title_fa: e.target.value })} className={slideFormControlClass} />
              </div>
              <div>
                <label className={slideFormLabelClass}>عنوان انگلیسی</label>
                <input value={editing.title_en} onChange={(e) => setEditing({ ...editing, title_en: e.target.value })} dir="ltr" className={slideFormControlClass} />
              </div>
            </div>

            <div style={{ display: slideFormTab === 'content' ? 'grid' : 'none' }} className={slideFormGroupClass}>
              <div>
                <label className={slideFormLabelClass}>زیرعنوان فارسی</label>
                <textarea rows={2} value={editing.subtitle_fa || ''} onChange={(e) => setEditing({ ...editing, subtitle_fa: e.target.value })} className={`${slideFormControlClass} resize-y`} />
              </div>
              <div>
                <label className={slideFormLabelClass}>زیرعنوان انگلیسی</label>
                <textarea rows={2} value={editing.subtitle_en || ''} onChange={(e) => setEditing({ ...editing, subtitle_en: e.target.value })} dir="ltr" className={`${slideFormControlClass} resize-y`} />
              </div>
            </div>

            <div style={{ display: slideFormTab === 'content' ? 'grid' : 'none' }} className={slideFormGroupClass}>
              <div>
                <label className={slideFormLabelClass}>متن دکمه فارسی</label>
                <input value={editing.cta_text_fa || ''} onChange={(e) => setEditing({ ...editing, cta_text_fa: e.target.value })} className={slideFormControlClass} />
              </div>
              <div>
                <label className={slideFormLabelClass}>متن دکمه انگلیسی</label>
                <input dir="ltr" value={editing.cta_text_en || ''} onChange={(e) => setEditing({ ...editing, cta_text_en: e.target.value })} className={slideFormControlClass} />
              </div>
            </div>

            <div style={{ display: slideFormTab === 'content' ? 'grid' : 'none' }} className={slideFormGroupClass}>
              <div>
                <label className={slideFormLabelClass}>مقصد پیشنهادی دکمه</label>
                <SearchableSelect
                  ariaLabel="مقصد پیشنهادی دکمه"
                  value={CTA_DESTINATIONS.some((route) => route.value === editing.cta_link) ? editing.cta_link || '' : ''}
                  onChange={(value) => setEditing({ ...editing, cta_link: value })}
                  options={[
                    { value: '', label: 'انتخاب از مسیرهای آماده' },
                    ...CTA_DESTINATIONS.map((route) => ({
                      value: route.value,
                      label: `${route.label} — ${route.value}`,
                    })),
                  ]}
                  compact
                />
                <p className="mt-1 text-[11px] text-(--theme-text-muted)">برای مثال، «پروژه‌ها» مسیر /projects را تنظیم می‌کند.</p>
              </div>
              <div>
                <label className={slideFormLabelClass}>مسیر داخلی سفارشی</label>
                <input dir="ltr" value={editing.cta_link || ''} onChange={(e) => setEditing({ ...editing, cta_link: e.target.value })} placeholder="/projects/example" className={slideFormControlClass} />
                <p className="mt-1 text-[11px] text-(--theme-text-muted)">مسیر باید با / شروع شود. اگر متن دکمه خالی باشد، دکمه نمایش داده نمی‌شود.</p>
              </div>
            </div>

            <div style={{ display: slideFormTab === 'timing' ? 'grid' : 'none' }} className={slideFormGroupClass}>
              <div>
                <label className={slideFormLabelClass}>مدت نمایش (میلی‌ثانیه)</label>
                <input type="number" min={3000} max={30000} step={500} value={editing.duration_ms} onChange={(e) => setEditing({ ...editing, duration_ms: Number(e.target.value) })} className={slideFormControlClass} />
                <p className="mt-1 text-[11px] text-(--theme-text-muted)">
                  معادل {(editing.duration_ms / 1000).toLocaleString('fa-IR', { maximumFractionDigits: 2 })} ثانیه؛ حد مجاز ۳ تا ۳۰ ثانیه است.
                </p>
              </div>
              <div>
                <label className={slideFormLabelClass}>مدت ترنزیشن (میلی‌ثانیه)</label>
                <input type="number" min={500} max={5000} step={100} value={editing.transition_duration_ms} onChange={(e) => setEditing({ ...editing, transition_duration_ms: Number(e.target.value) })} className={slideFormControlClass} />
                <p className="mt-1 text-[11px] text-(--theme-text-muted)">
                  پیش‌فرض {(DEFAULT_SLIDE_TRANSITION_DURATION_MS / 1000).toLocaleString('fa-IR')} ثانیه؛ بازهٔ مجاز ۰٫۵ تا ۵ ثانیه است.
                </p>
              </div>
            </div>

            <div style={{ display: slideFormTab === 'appearance' ? 'grid' : 'none' }} className="grid gap-4 sm:grid-cols-3">
              <SearchableSelect
                label="افکت ترنزیشن"
                options={EFFECTS}
                value={editing.effect}
                onChange={(v) => setEditing({ ...editing, effect: v as SlideEffect })}
              />
              <SearchableSelect
                label="انیمیشن ورود متن"
                options={TEXT_ANIMS}
                value={editing.text_animation}
                onChange={(v) => setEditing({ ...editing, text_animation: v as SlideTextAnimation })}
              />
              <SearchableSelect
                label="موقعیت متن"
                options={[{ value: 'right', label: 'راست' }, { value: 'center', label: 'وسط' }, { value: 'left', label: 'چپ' }]}
                value={editing.text_position}
                onChange={(v) => setEditing({ ...editing, text_position: v as 'right' | 'center' | 'left' })}
              />
            </div>

            <div style={{ display: slideFormTab === 'media' ? 'grid' : 'none' }} className="gap-4">
              <details className="group overflow-hidden rounded-2xl border border-sky-200 bg-(--theme-card-surface) dark:border-sky-900">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 bg-sky-50/80 px-4 py-3 text-sky-950 dark:bg-sky-950/30 dark:text-sky-100">
                  <span>
                    <span className="block text-sm font-bold">رسانه دسکتاپ</span>
                    <span className="mt-0.5 block text-xs text-sky-800/75 dark:text-sky-200/75">نمایش در عرض ۷۶۸ پیکسل و بیشتر</span>
                  </span>
                  <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" />
                </summary>
                <div className="space-y-4 border-t border-sky-100 p-4 dark:border-sky-900">
                <div className="grid gap-4 sm:grid-cols-3">
                  <SearchableSelect
                    label="نوع رسانه دسکتاپ"
                    options={[{ value: 'image', label: 'تصویر' }, { value: 'video', label: 'ویدیو MP4/WebM' }]}
                    value={editing.media_type}
                    onChange={(v) => setEditing({ ...editing, media_type: v as 'image' | 'video' })}
                  />
                  <SearchableSelect
                    label="نحوه نمایش دسکتاپ"
                    options={[
                      { value: 'cover', label: 'پوشش کامل (Cover)' },
                      { value: 'contain', label: 'نمایش کامل (Fit)' },
                      { value: 'fill', label: 'پر کردن قاب (Fill)' },
                    ]}
                    value={editing.media_fit}
                    onChange={(v) => setEditing({ ...editing, media_fit: v as Slide['media_fit'] })}
                  />
                  <SearchableSelect
                    label="کانون نمایش دسکتاپ"
                    options={[
                      { value: 'center', label: 'مرکز' },
                      { value: 'top', label: 'بالا' },
                      { value: 'bottom', label: 'پایین' },
                      { value: 'right', label: 'راست' },
                      { value: 'left', label: 'چپ' },
                    ]}
                    value={editing.media_position}
                    onChange={(v) => setEditing({ ...editing, media_position: v as Slide['media_position'] })}
                  />
                </div>
                <MediaUrlField
                  label="مسیر رسانه دسکتاپ (اصلی و الزامی)"
                  value={editing.desktop_media}
                  onChange={(url) => setEditing({
                    ...editing,
                    desktop_media: url,
                    media_type: isVideoMediaUrl(url) ? 'video' : 'image',
                  })}
                  folder="hero"
                  publicOnly
                  accept=".jpg,.jpeg,.png,.webp,.gif,.mp4,.webm"
                  placeholder="/storage/hero/hero-banner.jpg"
                  hint="در نمایشگرهای ۷۶۸ پیکسل و بزرگ‌تر استفاده می‌شود. نوع فایل هنگام آپلود یا انتخاب از کتابخانه به‌طور خودکار تشخیص داده می‌شود."
                />
                </div>
              </details>

              <details className="group overflow-hidden rounded-2xl border border-violet-200 bg-(--theme-card-surface) dark:border-violet-900">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 bg-violet-50/80 px-4 py-3 text-violet-950 dark:bg-violet-950/30 dark:text-violet-100">
                  <span>
                    <span className="block text-sm font-bold">رسانه موبایل</span>
                    <span className="mt-0.5 block text-xs text-violet-800/75 dark:text-violet-200/75">نمایش در عرض کمتر از ۷۶۸ پیکسل</span>
                  </span>
                  <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" />
                </summary>
                <div className="space-y-4 border-t border-violet-100 p-4 dark:border-violet-900">
                <div className="grid gap-4 sm:grid-cols-3">
                  <SearchableSelect
                    label="نوع رسانه موبایل"
                    options={[{ value: 'image', label: 'تصویر' }, { value: 'video', label: 'ویدیو MP4/WebM' }]}
                    value={editing.mobile_media_type}
                    onChange={(v) => setEditing({ ...editing, mobile_media_type: v as Slide['mobile_media_type'] })}
                  />
                  <SearchableSelect
                    label="نحوه نمایش موبایل"
                    options={[
                      { value: 'cover', label: 'پوشش کامل (Cover)' },
                      { value: 'contain', label: 'نمایش کامل (Fit)' },
                      { value: 'fill', label: 'پر کردن قاب (Fill)' },
                    ]}
                    value={editing.mobile_media_fit}
                    onChange={(v) => setEditing({ ...editing, mobile_media_fit: v as Slide['mobile_media_fit'] })}
                  />
                  <SearchableSelect
                    label="کانون نمایش موبایل"
                    options={[
                      { value: 'center', label: 'مرکز' },
                      { value: 'top', label: 'بالا' },
                      { value: 'bottom', label: 'پایین' },
                      { value: 'right', label: 'راست' },
                      { value: 'left', label: 'چپ' },
                    ]}
                    value={editing.mobile_media_position}
                    onChange={(v) => setEditing({ ...editing, mobile_media_position: v as Slide['mobile_media_position'] })}
                  />
                </div>
                <MediaUrlField
                  label="مسیر رسانه موبایل (اختیاری)"
                  value={editing.mobile_media || ''}
                  onChange={(url) => setEditing({
                    ...editing,
                    mobile_media: url,
                    mobile_media_type: isVideoMediaUrl(url) ? 'video' : 'image',
                  })}
                  folder="hero"
                  publicOnly
                  accept=".jpg,.jpeg,.png,.webp,.gif,.mp4,.webm"
                  placeholder="/storage/hero/hero-mobile.jpg"
                  hint="در نمایشگرهای کوچک‌تر از ۷۶۸ پیکسل استفاده می‌شود. اگر خالی باشد، رسانه و تنظیمات دسکتاپ به‌کار می‌رود."
                />
                </div>
              </details>
            </div>

            <div style={{ display: slideFormTab === 'appearance' ? 'grid' : 'none' }} className="grid gap-4">
              <div>
                <label className={slideFormLabelClass}>پوشش رنگی روی تصویر (Overlay)</label>
                <SearchableSelect
                  ariaLabel="پوشش رنگی روی تصویر"
                  value={OVERLAY_PRESETS.some((preset) => preset.value === editing.overlay_gradient) ? editing.overlay_gradient || '' : ''}
                  onChange={(value) => {
                    if (value) setEditing({ ...editing, overlay_gradient: value });
                  }}
                  options={[
                    { value: '', label: 'گرادیان سفارشی' },
                    ...OVERLAY_PRESETS.map((preset) => ({ value: preset.value, label: preset.label })),
                  ]}
                  compact
                  className="mb-2"
                />
                <textarea rows={2} value={editing.overlay_gradient || ''} onChange={(event) => setEditing({ ...editing, overlay_gradient: event.target.value })} dir="ltr" aria-label="CSS گرادیان پوشش اسلاید" className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-xs text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
              </div>
            </div>

            <div style={{ display: slideFormTab === 'appearance' ? 'grid' : 'none' }} className="grid gap-4 sm:grid-cols-2">
              <ColorPicker label="رنگ عنوان اصلی اسلاید" value={editing.text_color} onChange={(v) => setEditing({ ...editing, text_color: v })} />
              <ColorPicker
                label="رنگ متن زیرعنوان"
                value={editing.subtitle_color || editing.text_color}
                onChange={(v) => setEditing({ ...editing, subtitle_color: v })}
              />
              <ColorPicker label="رنگ پس‌زمینه دکمه CTA" value={editing.button_color} onChange={(v) => setEditing({ ...editing, button_color: v })} />
              <ColorPicker
                label="رنگ نوشته دکمه CTA"
                value={editing.button_text_color || '#FFFFFF'}
                onChange={(v) => setEditing({ ...editing, button_text_color: v })}
              />
              <div className="space-y-3 rounded-xl border border-(--theme-border) p-3 sm:col-span-2">
                <label className="flex items-center gap-2 text-xs font-medium text-(--theme-text)">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.text_border_enabled)}
                    onChange={(event) => setEditing({ ...editing, text_border_enabled: event.target.checked })}
                    className="accent-(--theme-primary)"
                  />
                  استروک دور حروف عنوان اصلی
                </label>
                {editing.text_border_enabled && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <ColorPicker
                      label="رنگ استروک عنوان"
                      value={editing.text_border_color || '#FFFFFF'}
                      onChange={(v) => setEditing({ ...editing, text_border_color: v })}
                    />
                    <label className="block text-xs font-semibold text-(--theme-text-muted)">
                      ضخامت استروک (پیکسل)
                      <input
                        type="number"
                        min={1}
                        max={12}
                        value={editing.text_border_width || 1}
                        onChange={(event) => setEditing({ ...editing, text_border_width: Number(event.target.value) })}
                        className={`${slideFormControlClass} mt-1.5`}
                      />
                    </label>
                  </div>
                )}
              </div>
            </div>

            <div style={{ display: slideFormTab === 'appearance' ? 'flex' : 'none' }} className="flex flex-wrap gap-6">
              <label className="flex items-center gap-2 text-xs font-medium text-(--theme-text)">
                <input type="checkbox" checked={editing.particles_enabled} onChange={(e) => setEditing({ ...editing, particles_enabled: e.target.checked })} className="accent-(--theme-primary)" />
                <span>افکت ستاره‌ای روی اسلاید</span>
              </label>
              <SearchableSelect
                label="جایگاه افکت ستاره‌ای"
                options={[
                  { value: 'over', label: 'روی تصویر' },
                  { value: 'under', label: 'زیر تصویر' },
                ]}
                value={editing.particles_position || 'over'}
                onChange={(value) => setEditing({
                  ...editing,
                  particles_position: value === 'under' ? 'under' : 'over',
                })}
              />
            </div>
            <div style={{ display: slideFormTab === 'timing' ? 'flex' : 'none' }} className="flex flex-wrap gap-6">
              <label className="flex items-center gap-2 text-xs font-medium text-(--theme-text)">
                <input type="checkbox" checked={editing.is_active} onChange={(e) => setEditing({ ...editing, is_active: e.target.checked })} className="accent-(--theme-primary)" />
                <span>اسلاید فعال باشد</span>
              </label>
            </div>
            </div>

            <div className="flex shrink-0 justify-end gap-2 border-t border-(--theme-border) pt-3">
              <button type="button" onClick={() => setEditing(null)} disabled={savingSlide} className="rounded-lg border border-(--theme-border) bg-(--theme-surface) px-4 py-2 text-xs font-semibold text-(--theme-text) hover:bg-(--theme-surface-muted) disabled:opacity-50">انصراف</button>
              <button type="submit" disabled={savingSlide} className="inline-flex items-center gap-1.5 rounded-lg bg-(--theme-btn-bg) px-5 py-2 text-xs font-semibold text-(--theme-btn-text) hover:bg-(--theme-btn-hover) disabled:opacity-50">
                <Save className="h-4 w-4" />
                <span>{savingSlide ? 'در حال ذخیره...' : 'ذخیره اسلاید'}</span>
              </button>
            </div>
          </form>
        )}
      </Modal>
      </>
      )}

      <ConfirmDialog
        open={deleteId !== null}
        onClose={() => setDeleteId(null)}
        onConfirm={confirmDeleteSlide}
        message="حذف این اسلاید از صفحه اول را تأیید می‌کنید؟"
        loading={deleting}
      />
      <ConfirmDialog
        open={sliderDeleteTarget !== null}
        onClose={() => {
          if (!deletingSlider) setSliderDeleteTarget(null);
        }}
        onConfirm={confirmDeleteSlider}
        title="حذف اسلایدر صفحه"
        message={`حذف اسلایدر «${sliderDeleteTarget?.title_fa ?? ''}» و تمام اسلایدهای آن را تأیید می‌کنید؟`}
        confirmLabel="بله، اسلایدر حذف شود"
        loading={deletingSlider}
      />
    </div>
  );
};
