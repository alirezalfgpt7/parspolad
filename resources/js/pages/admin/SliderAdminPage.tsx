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
  media_loop: z.boolean().default(true),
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
    media_loop: slide.media_loop ?? true,
    particles_position: slide.particles_position || 'over',
    overlay_gradient: slide.overlay_gradient || '',
  };
};

export const SliderAdminPage: React.FC = () => {
  const { fetchBootstrap, addToast, language } = useAppStore();
  const isEnglish = language === 'en';
  const text = (persian: string, english: string) => isEnglish ? english : persian;
  const destinationLabels: Record<string, string> = {
    '/': 'Home', '/about': 'About', '/services': 'Services', '/products': 'Products',
    '/projects': 'Projects', '/contracts': 'Contracts', '/licenses': 'Certificates',
    '/org-chart': 'Organization chart', '/org-team': 'Management & team',
    '/news': 'News & articles', '/contact': 'Contact', '/rfq': 'Request a quote',
    '/faq': 'FAQs', '/legal': 'Legal', '/sitemap': 'Sitemap',
    home: 'Home', about: 'About', machinery: 'Machinery', services: 'Services',
    products: 'Products', projects: 'Projects', contracts: 'Contracts', licenses: 'Certificates',
    'org-chart': 'Organization chart', 'org-team': 'Management & team', news: 'News & articles',
    albums: 'Photo albums', contact: 'Contact', rfq: 'Request a quote', faq: 'FAQs',
    legal: 'Legal', sitemap: 'Sitemap',
  };
  const localizedDestination = (value: string, label: string) => isEnglish
    ? `${destinationLabels[value] || label} · ${value.startsWith('/') ? value : `/${value}`}`
    : label;
  const effectLabels: Record<SlideEffect, string> = {
    'ken-burns': 'Ken Burns (cinematic zoom)',
    fade: 'Fade',
    slide: 'Horizontal slide',
    'zoom-in': 'Zoom in',
    parallax: 'Parallax',
  };
  const textAnimationLabels: Record<SlideTextAnimation, string> = {
    'fade-up': 'Fade up',
    'split-text': 'Split text',
    typewriter: 'Typewriter',
    'mask-reveal': 'Mask reveal',
  };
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
      .catch((error: unknown) => addToast('error', error instanceof Error ? error.message : text('دریافت اسلایدرها ناموفق بود.', 'Failed to load sliders.')));
  }, [addToast]);

  useEffect(() => {
    setSlides(slider ? [...slider.slides].sort((a, b) => a.sort_order - b.sort_order) : []);
  }, [slider]);

  const createSlider = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!newSlider.page_slug) {
      addToast('error', text('صفحهٔ مقصد اسلایدر را انتخاب کنید.', 'Select a destination page for the slider.'));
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
      addToast('success', text('اسلایدر صفحه جدید ایجاد شد.', 'Page slider created.'));
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('ایجاد اسلایدر ناموفق بود.', 'Failed to create slider.'));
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
      addToast('success', text('اسلایدر و اسلایدهای آن حذف شدند.', 'Slider and its slides deleted.'));
      try {
        await fetchBootstrap();
      } catch (error) {
        addToast('error', error instanceof Error
          ? (isEnglish ? `Slider deleted, but site content refresh failed: ${error.message}` : `اسلایدر حذف شد، اما تازه‌سازی محتوای سایت ناموفق بود: ${error.message}`)
          : text('اسلایدر حذف شد، اما تازه‌سازی محتوای سایت ناموفق بود.', 'Slider deleted, but site content refresh failed.'));
      }
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('حذف اسلایدر ناموفق بود.', 'Failed to delete slider.'));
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
      addToast('success', text('تنظیم توقف اسلایدر ذخیره شد.', 'Slider pause setting saved.'));
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('ذخیره تنظیم توقف اسلایدر ناموفق بود.', 'Failed to save slider pause setting.'));
    } finally {
      setSavingPauseOnHover(false);
    }
  };

  const persistSlides = async (nextSlides: Slide[], successMessage = text('ترتیب و تنظیمات اسلایدر با موفقیت ذخیره شد.', 'Slider order and settings saved.')) => {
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
      addToast('error', error instanceof Error ? error.message : text('ذخیره ترتیب اسلایدها ناموفق بود.', 'Failed to save slide order.'));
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
      media_loop: true,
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
      addToast('error', parsed.error.issues[0]?.message ?? text('اطلاعات اسلاید معتبر نیست.', 'Slide information is invalid.'));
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
      addToast('error', error instanceof Error ? error.message : text('ذخیره اسلاید ناموفق بود.', 'Failed to save slide.'));
    } finally {
      setSavingSlide(false);
    }
  };

  const confirmDeleteSlide = async () => {
    if (deleteId === null) return;

    const next = slides.filter((s) => s.id !== deleteId).map((s, idx) => ({ ...s, sort_order: idx + 1 }));
    setDeleting(true);
    try {
      await persistSlides(next, text('اسلاید حذف شد.', 'Slide deleted.'));
      setDeleteId(null);
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('حذف اسلاید ناموفق بود.', 'Failed to delete slide.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={PanelTop}
        eyebrow="Page sliders"
        title={sliderSection === 'partners' ? text('لوگوهای اسلایدر صفحه اصلی', 'Homepage partner logos') : text('مدیریت اسلایدر صفحات', 'Page sliders')}
        description={sliderSection === 'partners'
          ? text('لوگوها و برندهای همکار را برای نوار لوگوهای صفحهٔ اصلی مدیریت کنید.', 'Manage partner logos and brands shown in the homepage logo strip.')
          : text('اسلایدر را بر اساس صفحه انتخاب کنید؛ ترتیب اسلایدها را با کشیدن کارت‌ها تغییر دهید.', 'Choose a page slider and reorder slides by dragging their cards.')}
        actions={(
          sliderSection === 'slides' ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setCreatingSlider((open) => !open)}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-(--theme-border) bg-(--theme-surface) px-4 py-2.5 text-sm font-semibold text-(--theme-text) transition hover:border-(--theme-primary)/40 hover:bg-(--theme-surface-muted)"
              >
                {text('اسلایدر صفحه جدید', 'New page slider')}
              </button>
              <button
                type="button"
                onClick={openNewSlide}
                disabled={!slider}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-(--theme-btn-bg) px-4 py-2.5 text-sm font-semibold text-(--theme-btn-text) shadow-sm transition hover:bg-(--theme-btn-hover) disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                <span>{text('افزودن اسلاید', 'Add slide')}</span>
              </button>
            </div>
          ) : null
        )}
      />

      <AnimatedTabsEffect
        ariaLabel={text('بخش‌های مدیریت اسلایدر', 'Slider sections')}
        activeId={sliderSection}
        onChange={(next) => setSliderSection(next as 'slides' | 'partners')}
        items={[
          { id: 'slides', label: text('اسلایدهای صفحات', 'Page slides'), icon: <PanelTop className="h-4 w-4" /> },
          { id: 'partners', label: text('لوگوهای اسلایدر صفحه اصلی', 'Homepage partner logos'), icon: <GripVertical className="h-4 w-4" /> },
        ]}
      />

      {sliderSection === 'slides' && slider && (
        <div className="flex flex-col gap-2 rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-4 shadow-(--theme-card-shadow) sm:flex-row sm:items-center sm:justify-between">
          <div>
            <label htmlFor="active-slider" className="block text-sm font-bold text-(--theme-text)">{text('اسلایدر صفحه', 'Page slider')}</label>
            <p className="mt-1 text-xs text-(--theme-text-muted)">
              {sliders.length > 1 ? text('صفحه‌ای را که می‌خواهید ویرایش کنید انتخاب کنید.', 'Select the page slider you want to edit.') : `${isEnglish ? slider.title_en || slider.title_fa : slider.title_fa} · /${slider.page_slug}`}
            </p>
          </div>
          <div className="flex w-full items-center gap-2 sm:w-auto">
            {sliders.length > 1 && (
              <SearchableSelect
                ariaLabel={text('انتخاب اسلایدر', 'Select slider')}
                value={String(selectedSliderId ?? '')}
                onChange={(value) => setSelectedSliderId(Number(value) || null)}
                options={sliders.map((item) => ({
                  value: String(item.id),
                  label: `${isEnglish ? item.title_en || item.title_fa : item.title_fa} · /${item.page_slug}`,
                }))}
                className="w-full sm:max-w-md"
              />
            )}
            <button
              type="button"
              onClick={() => setSliderDeleteTarget(slider)}
              className="inline-flex h-10.5 w-10.5 shrink-0 items-center justify-center rounded-xl border border-red-200 text-red-600 transition hover:bg-red-50 dark:border-red-900 dark:hover:bg-red-950/40"
              aria-label={text('حذف اسلایدر انتخاب‌شده', 'Delete selected slider')}
              title={text('حذف اسلایدر انتخاب‌شده', 'Delete selected slider')}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {sliderSection === 'slides' && slider && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-4 shadow-(--theme-card-shadow)">
          <div>
            <h2 className="text-sm font-bold text-(--theme-text)">{text('رفتار پخش اسلایدر', 'Slider playback')}</h2>
            <p className="mt-1 text-xs text-(--theme-text-muted)">{text('این تنظیم برای تمام اسلایدهای همین صفحه اعمال می‌شود.', 'This setting applies to every slide on this page.')}</p>
          </div>
          <label className="flex items-center gap-2 text-sm font-medium text-(--theme-text)">
            <input
              type="checkbox"
              checked={!(slider.pause_on_hover ?? true)}
              disabled={savingPauseOnHover}
              onChange={(event) => void updatePauseOnHover(event.target.checked)}
              className="accent-(--theme-primary)"
            />
            <span>{text('ادامهٔ حرکت خودکار هنگام قرارگیری ماوس روی اسلایدر', 'Continue autoplay while hovering over the slider')}</span>
          </label>
          {savingPauseOnHover && (
            <span role="status" className="text-xs text-(--theme-text-muted)">{text('در حال ذخیره...', 'Saving...')}</span>
          )}
        </div>
      )}

      {sliderSection === 'partners' ? (
        <PartnerLogoManager />
      ) : (
        <>

      {creatingSlider && (
        <form onSubmit={createSlider} className="grid gap-3 rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-4 shadow-(--theme-card-shadow) sm:grid-cols-2">
          <input required value={newSlider.title_fa} onChange={(event) => setNewSlider({ ...newSlider, title_fa: event.target.value })} placeholder={text('عنوان فارسی', 'Title (Persian)')} aria-label={text('عنوان فارسی', 'Title (Persian)')} className="rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
          <input required value={newSlider.title_en} onChange={(event) => setNewSlider({ ...newSlider, title_en: event.target.value })} placeholder={text('عنوان انگلیسی', 'Title (English)')} aria-label={text('عنوان انگلیسی', 'Title (English)')} className="rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
          <input required pattern="[a-z0-9_-]+" value={newSlider.key} onChange={(event) => setNewSlider({ ...newSlider, key: event.target.value })} placeholder={text('کلید یکتا (مثلاً services)', 'Unique key (e.g. services)')} aria-label={text('کلید یکتا', 'Unique key')} dir="ltr" className="rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
          <div>
            <SearchableSelect
              label={text('صفحهٔ مقصد اسلایدر', 'Slider destination page')}
              ariaLabel={text('صفحهٔ مقصد اسلایدر', 'Slider destination page')}
              value={newSlider.page_slug}
              onChange={(page_slug) => setNewSlider({ ...newSlider, page_slug })}
              options={SLIDER_PAGE_DESTINATIONS.map((destination) => ({
                value: destination.value,
                label: localizedDestination(destination.value, destination.label),
              }))}
              placeholder={text('صفحه را انتخاب کنید', 'Select a page')}
            />
          </div>
          <button type="submit" className="rounded-lg bg-(--theme-btn-bg) px-4 py-2 text-xs font-semibold text-(--theme-btn-text) hover:bg-(--theme-btn-hover) sm:col-span-2">{text('ایجاد اسلایدر', 'Create slider')}</button>
        </form>
      )}

      {!slider && !creatingSlider && <p className="rounded-xl border border-dashed border-(--theme-border) p-6 text-center text-sm text-(--theme-text-muted)">{text('برای این بخش هنوز اسلایدری ایجاد نشده است.', 'No slider has been created for this section yet.')}</p>}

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
                    alt={isEnglish ? slide.title_en || slide.title_fa : slide.title_fa}
                    className="h-full w-full"
                    style={{
                      objectFit: slide.media_fit || 'cover',
                      objectPosition: slide.media_position || 'center',
                    }}
                  />
                )}
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-(--theme-text)">{isEnglish ? slide.title_en || slide.title_fa : slide.title_fa}</div>
                <div className="mt-1 text-xs text-(--theme-text-muted) tabular-nums">
                  {text('افکت:', 'Effect:')} {isEnglish ? effectLabels[slide.effect] : EFFECTS.find((item) => item.value === slide.effect)?.label} · {text('ورود متن:', 'Text animation:')} {isEnglish ? textAnimationLabels[slide.text_animation] : TEXT_ANIMS.find((item) => item.value === slide.text_animation)?.label} · {text('ترنزیشن:', 'Transition:')} {slide.transition_duration_ms / 1000} {text('ثانیه', 'sec')} · {text('مدت نمایش:', 'Duration:')} {slide.duration_ms / 1000} {text('ثانیه', 'sec')} · {slide.is_active ? text('فعال', 'Active') : text('غیرفعال', 'Inactive')}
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
                aria-label={text('ویرایش افکت و محتوا', 'Edit content and effects')}
                title={text('ویرایش افکت و محتوا', 'Edit content and effects')}
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setDeleteId(slide.id)}
                className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50 dark:border-red-900 dark:hover:bg-red-950/40"
                aria-label={text('حذف', 'Delete')}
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
        title={editing && editing.id < 0 ? text('افزودن اسلاید', 'Add slide') : text('ویرایش اسلاید', 'Edit slide')}
        size="xl"
        fixedHeight
      >
        {editing && (
          <form onSubmit={saveSlideEdit} className="flex h-full min-h-0 flex-col gap-3">
            <AnimatedTabsEffect
              items={[
                { id: 'content', label: text('متن و دکمه', 'Text & button'), icon: <Type className="h-4 w-4" /> },
                { id: 'media', label: text('رسانه', 'Media'), icon: <Image className="h-4 w-4" /> },
                { id: 'appearance', label: text('ظاهر و افکت', 'Appearance & effects'), icon: <SlidersHorizontal className="h-4 w-4" /> },
                { id: 'timing', label: text('زمان‌بندی', 'Timing'), icon: <Clock3 className="h-4 w-4" /> },
              ]}
              activeId={slideFormTab}
              onChange={setSlideFormTab}
              ariaLabel={text('بخش‌های فرم اسلاید', 'Slide form sections')}
              className="shrink-0"
            />
            <div role="tabpanel" aria-label={text('اطلاعات اسلاید', 'Slide details')} className="min-h-0 flex-1 space-y-4 overflow-y-auto pe-1">
            <div style={{ display: slideFormTab === 'content' ? 'grid' : 'none' }} className={slideFormGroupClass}>
              <div>
                <label className={slideFormLabelClass}>{text('عنوان فارسی', 'Title (Persian)')}</label>
                <input value={editing.title_fa} onChange={(e) => setEditing({ ...editing, title_fa: e.target.value })} className={slideFormControlClass} />
              </div>
              <div>
                <label className={slideFormLabelClass}>{text('عنوان انگلیسی', 'Title (English)')}</label>
                <input value={editing.title_en} onChange={(e) => setEditing({ ...editing, title_en: e.target.value })} dir="ltr" className={slideFormControlClass} />
              </div>
            </div>

            <div style={{ display: slideFormTab === 'content' ? 'grid' : 'none' }} className={slideFormGroupClass}>
              <div>
                <label className={slideFormLabelClass}>{text('زیرعنوان فارسی', 'Subtitle (Persian)')}</label>
                <textarea rows={2} value={editing.subtitle_fa || ''} onChange={(e) => setEditing({ ...editing, subtitle_fa: e.target.value })} className={`${slideFormControlClass} resize-y`} />
              </div>
              <div>
                <label className={slideFormLabelClass}>{text('زیرعنوان انگلیسی', 'Subtitle (English)')}</label>
                <textarea rows={2} value={editing.subtitle_en || ''} onChange={(e) => setEditing({ ...editing, subtitle_en: e.target.value })} dir="ltr" className={`${slideFormControlClass} resize-y`} />
              </div>
            </div>

            <div style={{ display: slideFormTab === 'content' ? 'grid' : 'none' }} className={slideFormGroupClass}>
              <div>
                <label className={slideFormLabelClass}>{text('متن دکمه فارسی', 'Button text (Persian)')}</label>
                <input value={editing.cta_text_fa || ''} onChange={(e) => setEditing({ ...editing, cta_text_fa: e.target.value })} className={slideFormControlClass} />
              </div>
              <div>
                <label className={slideFormLabelClass}>{text('متن دکمه انگلیسی', 'Button text (English)')}</label>
                <input dir="ltr" value={editing.cta_text_en || ''} onChange={(e) => setEditing({ ...editing, cta_text_en: e.target.value })} className={slideFormControlClass} />
              </div>
            </div>

            <div style={{ display: slideFormTab === 'content' ? 'grid' : 'none' }} className={slideFormGroupClass}>
              <div>
                <label className={slideFormLabelClass}>{text('مقصد پیشنهادی دکمه', 'Suggested button destination')}</label>
                <SearchableSelect
                  ariaLabel={text('مقصد پیشنهادی دکمه', 'Suggested button destination')}
                  value={CTA_DESTINATIONS.some((route) => route.value === editing.cta_link) ? editing.cta_link || '' : ''}
                  onChange={(value) => setEditing({ ...editing, cta_link: value })}
                  options={[
                    { value: '', label: text('انتخاب از مسیرهای آماده', 'Choose a predefined route') },
                    ...CTA_DESTINATIONS.map((route) => ({
                      value: route.value,
                      label: `${isEnglish ? destinationLabels[route.value] || route.label : route.label} — ${route.value}`,
                    })),
                  ]}
                  compact
                />
                <p className="mt-1 text-[11px] text-(--theme-text-muted)">{text('برای مثال، «پروژه‌ها» مسیر /projects را تنظیم می‌کند.', 'For example, “Projects” sets the route to /projects.')}</p>
              </div>
              <div>
                <label className={slideFormLabelClass}>{text('مسیر داخلی سفارشی', 'Custom internal route')}</label>
                <input dir="ltr" value={editing.cta_link || ''} onChange={(e) => setEditing({ ...editing, cta_link: e.target.value })} placeholder="/projects/example" className={slideFormControlClass} />
                <p className="mt-1 text-[11px] text-(--theme-text-muted)">{text('مسیر باید با / شروع شود. اگر متن دکمه خالی باشد، دکمه نمایش داده نمی‌شود.', 'The route must start with /. The button is hidden when its text is empty.')}</p>
              </div>
            </div>

            <div style={{ display: slideFormTab === 'timing' ? 'grid' : 'none' }} className={slideFormGroupClass}>
              <div>
                <label className={slideFormLabelClass}>{text('مدت نمایش (میلی‌ثانیه)', 'Slide duration (ms)')}</label>
                <input type="number" min={3000} max={30000} step={500} value={editing.duration_ms} onChange={(e) => setEditing({ ...editing, duration_ms: Number(e.target.value) })} className={slideFormControlClass} />
                <p className="mt-1 text-[11px] text-(--theme-text-muted)">
                  {text('معادل', 'Equivalent to')} {(editing.duration_ms / 1000).toLocaleString(isEnglish ? 'en-US' : 'fa-IR', { maximumFractionDigits: 2 })} {text('ثانیه؛ حد مجاز ۳ تا ۳۰ ثانیه است.', 'seconds; allowed range is 3–30 seconds.')}
                </p>
              </div>
              <div>
                <label className={slideFormLabelClass}>{text('مدت ترنزیشن (میلی‌ثانیه)', 'Transition duration (ms)')}</label>
                <input type="number" min={500} max={5000} step={100} value={editing.transition_duration_ms} onChange={(e) => setEditing({ ...editing, transition_duration_ms: Number(e.target.value) })} className={slideFormControlClass} />
                <p className="mt-1 text-[11px] text-(--theme-text-muted)">
                  {text('پیش‌فرض', 'Default')} {(DEFAULT_SLIDE_TRANSITION_DURATION_MS / 1000).toLocaleString(isEnglish ? 'en-US' : 'fa-IR')} {text('ثانیه؛ بازهٔ مجاز ۰٫۵ تا ۵ ثانیه است.', 'seconds; allowed range is 0.5–5 seconds.')}
                </p>
              </div>
              <div className="space-y-2 rounded-xl border border-(--theme-border) bg-(--theme-surface) p-3">
                <label className="flex items-center gap-2 text-xs font-medium text-(--theme-text)">
                  <input
                    type="checkbox"
                    checked={editing.media_loop ?? true}
                    onChange={(event) => setEditing({ ...editing, media_loop: event.target.checked })}
                    className="accent-(--theme-primary)"
                  />
                  <span>{text('تکرار ویدئو در مدت نمایش اسلاید', 'Loop video during slide display')}</span>
                </label>
                <p className="text-[11px] leading-5 text-(--theme-text-muted)">
                  {text(
                    'اگر خاموش باشد، ویدئو یک‌بار پخش می‌شود و فریم آخر تا پایان زمان نمایش اسلاید ثابت می‌ماند.',
                    'When off, the video plays once and holds its final frame until the slide display duration ends.',
                  )}
                </p>
              </div>
            </div>

            <div style={{ display: slideFormTab === 'appearance' ? 'grid' : 'none' }} className="grid gap-4 sm:grid-cols-3">
              <SearchableSelect
                label={text('افکت ترنزیشن', 'Transition effect')}
                options={EFFECTS.map((effect) => ({ ...effect, label: isEnglish ? effectLabels[effect.value] : effect.label }))}
                value={editing.effect}
                onChange={(v) => setEditing({ ...editing, effect: v as SlideEffect })}
              />
              <SearchableSelect
                label={text('انیمیشن ورود متن', 'Text entrance animation')}
                options={TEXT_ANIMS.map((animation) => ({ ...animation, label: isEnglish ? textAnimationLabels[animation.value] : animation.label }))}
                value={editing.text_animation}
                onChange={(v) => setEditing({ ...editing, text_animation: v as SlideTextAnimation })}
              />
              <SearchableSelect
                label={text('موقعیت متن', 'Text position')}
                options={[
                  { value: 'right', label: text('راست', 'Right') },
                  { value: 'center', label: text('وسط', 'Center') },
                  { value: 'left', label: text('چپ', 'Left') },
                ]}
                value={editing.text_position}
                onChange={(v) => setEditing({ ...editing, text_position: v as 'right' | 'center' | 'left' })}
              />
            </div>

            <div style={{ display: slideFormTab === 'media' ? 'grid' : 'none' }} className="gap-4">
              <details className="group overflow-hidden rounded-2xl border border-sky-200 bg-(--theme-card-surface) dark:border-sky-900">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 bg-sky-50/80 px-4 py-3 text-sky-950 dark:bg-sky-950/30 dark:text-sky-100">
                  <span>
                    <span className="block text-sm font-bold">{text('رسانه دسکتاپ', 'Desktop media')}</span>
                    <span className="mt-0.5 block text-xs text-sky-800/75 dark:text-sky-200/75">{text('نمایش در عرض ۷۶۸ پیکسل و بیشتر', 'Shown at widths of 768px and above')}</span>
                  </span>
                  <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" />
                </summary>
                <div className="space-y-4 border-t border-sky-100 p-4 dark:border-sky-900">
                <div className="grid gap-4 sm:grid-cols-3">
                  <SearchableSelect
                    label={text('نوع رسانه دسکتاپ', 'Desktop media type')}
                    options={[{ value: 'image', label: text('تصویر', 'Image') }, { value: 'video', label: 'Video (MP4/WebM)' }]}
                    value={editing.media_type}
                    onChange={(v) => setEditing({ ...editing, media_type: v as 'image' | 'video' })}
                  />
                  <SearchableSelect
                    label={text('نحوه نمایش دسکتاپ', 'Desktop fit')}
                    options={[
                      { value: 'cover', label: text('پوشش کامل (Cover)', 'Cover') },
                      { value: 'contain', label: text('نمایش کامل (Fit)', 'Contain') },
                      { value: 'fill', label: text('پر کردن قاب (Fill)', 'Fill') },
                    ]}
                    value={editing.media_fit}
                    onChange={(v) => setEditing({ ...editing, media_fit: v as Slide['media_fit'] })}
                  />
                  <SearchableSelect
                    label={text('کانون نمایش دسکتاپ', 'Desktop focal position')}
                    options={[
                      { value: 'center', label: text('مرکز', 'Center') },
                      { value: 'top', label: text('بالا', 'Top') },
                      { value: 'bottom', label: text('پایین', 'Bottom') },
                      { value: 'right', label: text('راست', 'Right') },
                      { value: 'left', label: text('چپ', 'Left') },
                    ]}
                    value={editing.media_position}
                    onChange={(v) => setEditing({ ...editing, media_position: v as Slide['media_position'] })}
                  />
                </div>
                <MediaUrlField
                  label={text('مسیر رسانه دسکتاپ (اصلی و الزامی)', 'Desktop media path (required)')}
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
                  hint={text('در نمایشگرهای ۷۶۸ پیکسل و بزرگ‌تر استفاده می‌شود. نوع فایل هنگام آپلود یا انتخاب از کتابخانه به‌طور خودکار تشخیص داده می‌شود.', 'Used at widths of 768px and above. File type is detected automatically when uploaded or selected from the library.')}
                />
                </div>
              </details>

              <details className="group overflow-hidden rounded-2xl border border-violet-200 bg-(--theme-card-surface) dark:border-violet-900">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 bg-violet-50/80 px-4 py-3 text-violet-950 dark:bg-violet-950/30 dark:text-violet-100">
                  <span>
                    <span className="block text-sm font-bold">{text('رسانه موبایل', 'Mobile media')}</span>
                    <span className="mt-0.5 block text-xs text-violet-800/75 dark:text-violet-200/75">{text('نمایش در عرض کمتر از ۷۶۸ پیکسل', 'Shown at widths below 768px')}</span>
                  </span>
                  <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" />
                </summary>
                <div className="space-y-4 border-t border-violet-100 p-4 dark:border-violet-900">
                <div className="grid gap-4 sm:grid-cols-3">
                  <SearchableSelect
                    label={text('نوع رسانه موبایل', 'Mobile media type')}
                    options={[{ value: 'image', label: text('تصویر', 'Image') }, { value: 'video', label: 'Video (MP4/WebM)' }]}
                    value={editing.mobile_media_type}
                    onChange={(v) => setEditing({ ...editing, mobile_media_type: v as Slide['mobile_media_type'] })}
                  />
                  <SearchableSelect
                    label={text('نحوه نمایش موبایل', 'Mobile fit')}
                    options={[
                      { value: 'cover', label: text('پوشش کامل (Cover)', 'Cover') },
                      { value: 'contain', label: text('نمایش کامل (Fit)', 'Contain') },
                      { value: 'fill', label: text('پر کردن قاب (Fill)', 'Fill') },
                    ]}
                    value={editing.mobile_media_fit}
                    onChange={(v) => setEditing({ ...editing, mobile_media_fit: v as Slide['mobile_media_fit'] })}
                  />
                  <SearchableSelect
                    label={text('کانون نمایش موبایل', 'Mobile focal position')}
                    options={[
                      { value: 'center', label: text('مرکز', 'Center') },
                      { value: 'top', label: text('بالا', 'Top') },
                      { value: 'bottom', label: text('پایین', 'Bottom') },
                      { value: 'right', label: text('راست', 'Right') },
                      { value: 'left', label: text('چپ', 'Left') },
                    ]}
                    value={editing.mobile_media_position}
                    onChange={(v) => setEditing({ ...editing, mobile_media_position: v as Slide['mobile_media_position'] })}
                  />
                </div>
                <MediaUrlField
                  label={text('مسیر رسانه موبایل (اختیاری)', 'Mobile media path (optional)')}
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
                  hint={text('در نمایشگرهای کوچک‌تر از ۷۶۸ پیکسل استفاده می‌شود. اگر خالی باشد، رسانه و تنظیمات دسکتاپ به‌کار می‌رود.', 'Used below 768px. If empty, desktop media and settings are used.')}
                />
                </div>
              </details>
            </div>

            <div style={{ display: slideFormTab === 'appearance' ? 'grid' : 'none' }} className="grid gap-4">
              <div>
                <label className={slideFormLabelClass}>{text('پوشش رنگی روی تصویر (Overlay)', 'Image overlay')}</label>
                <SearchableSelect
                  ariaLabel={text('پوشش رنگی روی تصویر', 'Image overlay')}
                  value={OVERLAY_PRESETS.some((preset) => preset.value === editing.overlay_gradient) ? editing.overlay_gradient || '' : ''}
                  onChange={(value) => {
                    if (value) setEditing({ ...editing, overlay_gradient: value });
                  }}
                  options={[
                    { value: '', label: text('گرادیان سفارشی', 'Custom gradient') },
                    ...OVERLAY_PRESETS.map((preset, index) => ({
                      value: preset.value,
                      label: isEnglish
                        ? ['Dark left overlay', 'Dark bottom overlay', 'Soft dark overlay'][index]
                        : preset.label,
                    })),
                  ]}
                  compact
                  className="mb-2"
                />
                <textarea rows={2} value={editing.overlay_gradient || ''} onChange={(event) => setEditing({ ...editing, overlay_gradient: event.target.value })} dir="ltr" aria-label={text('CSS گرادیان پوشش اسلاید', 'Slide overlay CSS gradient')} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-xs text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
              </div>
            </div>

            <div style={{ display: slideFormTab === 'appearance' ? 'grid' : 'none' }} className="grid gap-4 sm:grid-cols-2">
              <ColorPicker label={text('رنگ عنوان اصلی اسلاید', 'Slide headline color')} value={editing.text_color} onChange={(v) => setEditing({ ...editing, text_color: v })} />
              <ColorPicker
                label={text('رنگ متن زیرعنوان', 'Subtitle color')}
                value={editing.subtitle_color || editing.text_color}
                onChange={(v) => setEditing({ ...editing, subtitle_color: v })}
              />
              <ColorPicker label={text('رنگ پس‌زمینه دکمه CTA', 'CTA button background')} value={editing.button_color} onChange={(v) => setEditing({ ...editing, button_color: v })} />
              <ColorPicker
                label={text('رنگ نوشته دکمه CTA', 'CTA button text')}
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
                  {text('استروک دور حروف عنوان اصلی', 'Headline text outline')}
                </label>
                {editing.text_border_enabled && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <ColorPicker
                      label={text('رنگ استروک عنوان', 'Headline outline color')}
                      value={editing.text_border_color || '#FFFFFF'}
                      onChange={(v) => setEditing({ ...editing, text_border_color: v })}
                    />
                    <label className="block text-xs font-semibold text-(--theme-text-muted)">
                      {text('ضخامت استروک (پیکسل)', 'Outline width (px)')}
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
                <span>{text('افکت ستاره‌ای روی اسلاید', 'Particle effect on slide')}</span>
              </label>
              <SearchableSelect
                label={text('جایگاه افکت ستاره‌ای', 'Particle effect position')}
                options={[
                  { value: 'over', label: text('روی تصویر', 'Above image') },
                  { value: 'under', label: text('زیر تصویر', 'Behind image') },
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
                <span>{text('اسلاید فعال باشد', 'Slide is active')}</span>
              </label>
            </div>
            </div>

            <div className="flex shrink-0 justify-end gap-2 border-t border-(--theme-border) pt-3">
              <button type="button" onClick={() => setEditing(null)} disabled={savingSlide} className="rounded-lg border border-(--theme-border) bg-(--theme-surface) px-4 py-2 text-xs font-semibold text-(--theme-text) hover:bg-(--theme-surface-muted) disabled:opacity-50">{text('انصراف', 'Cancel')}</button>
              <button type="submit" disabled={savingSlide} className="inline-flex items-center gap-1.5 rounded-lg bg-(--theme-btn-bg) px-5 py-2 text-xs font-semibold text-(--theme-btn-text) hover:bg-(--theme-btn-hover) disabled:opacity-50">
                <Save className="h-4 w-4" />
                <span>{savingSlide ? text('در حال ذخیره...', 'Saving...') : text('ذخیره اسلاید', 'Save slide')}</span>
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
        message={text('حذف این اسلاید از صفحه اول را تأیید می‌کنید؟', 'Are you sure you want to delete this slide?')}
        loading={deleting}
      />
      <ConfirmDialog
        open={sliderDeleteTarget !== null}
        onClose={() => {
          if (!deletingSlider) setSliderDeleteTarget(null);
        }}
        onConfirm={confirmDeleteSlider}
        title={text('حذف اسلایدر صفحه', 'Delete page slider')}
        message={isEnglish
          ? `Delete slider “${sliderDeleteTarget?.title_en || sliderDeleteTarget?.title_fa || ''}” and all its slides?`
          : `حذف اسلایدر «${sliderDeleteTarget?.title_fa ?? ''}» و تمام اسلایدهای آن را تأیید می‌کنید؟`}
        confirmLabel={text('بله، اسلایدر حذف شود', 'Yes, delete slider')}
        loading={deletingSlider}
      />
    </div>
  );
};
