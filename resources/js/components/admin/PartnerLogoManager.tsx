import React, { useCallback, useEffect, useState } from 'react';
import { Eye, EyeOff, Pencil, Plus, Save, Trash2, X } from 'lucide-react';
import { apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import type { Partner } from '../../types/index.ts';
import { ConfirmDialog } from '../ui/ConfirmDialog.tsx';
import { FileUploader } from '../ui/FileUploader.tsx';
import { PagePreloader } from '../common/PagePreloader.tsx';
import { ZeroBrokenImage } from '../ui/ZeroBrokenImage.tsx';
import { Modal } from '../ui/Modal.tsx';

interface PartnerDraft {
  name_fa: string;
  name_en: string;
  logo_url: string;
  sector_fa: string;
  sector_en: string;
  website: string;
}

const emptyDraft: PartnerDraft = { name_fa: '', name_en: '', logo_url: '', sector_fa: 'همکار راهبردی', sector_en: '', website: '' };

export const PartnerLogoManager: React.FC = () => {
  const { addToast, fetchBootstrap, language } = useAppStore();
  const isEnglish = language === 'en';
  const text = (persian: string, english: string) => isEnglish ? english : persian;
  const [partners, setPartners] = useState<Partner[]>([]);
  const [draft, setDraft] = useState<PartnerDraft>(emptyDraft);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [partnerToDelete, setPartnerToDelete] = useState<Partner | null>(null);
  const [editingPartner, setEditingPartner] = useState<Partner | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const loadPartners = useCallback(async () => {
    const response = await apiRequest<{ data: Partner[] }>('/admin/partners?per_page=100');
    setPartners(response.data);
  }, []);

  useEffect(() => {
    setLoading(true);
    loadPartners()
      .catch((error: unknown) => setLoadError(error instanceof Error ? error.message : text('دریافت لوگوها ناموفق بود.', 'Failed to load logos.')))
      .finally(() => setLoading(false));
  }, [loadPartners, isEnglish]);

  const refreshAfterChange = async () => {
    await Promise.all([loadPartners(), fetchBootstrap()]);
    setLoadError('');
  };

  const addPartner = async () => {
    if (!draft.name_fa.trim() || !draft.name_en.trim() || !draft.logo_url) {
      addToast('error', text('نام فارسی، نام انگلیسی و لوگو را تکمیل کنید.', 'Enter both Persian and English names and select a logo.'));
      return;
    }

    setSaving(true);
    try {
      await apiRequest('/admin/partners', {
        method: 'POST',
        body: JSON.stringify({
          ...draft,
          is_active: true,
        }),
      });
      setDraft(emptyDraft);
      setFormOpen(false);
      await refreshAfterChange();
      addToast('success', text('لوگوی همکار به اسلایدر صفحه اصلی اضافه شد.', 'Partner logo added to the homepage slider.'));
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('افزودن لوگو ناموفق بود.', 'Failed to add logo.'));
    } finally {
      setSaving(false);
    }
  };

  const beginEdit = (partner: Partner) => {
    setEditingPartner(partner);
    setDraft({
      name_fa: partner.name_fa,
      name_en: partner.name_en,
      logo_url: partner.logo_url,
      sector_fa: partner.sector_fa || '',
      sector_en: partner.sector_en || '',
      website: partner.website || '',
    });
    setFormOpen(true);
  };

  const savePartner = async () => {
    if (!editingPartner) return;
    if (!draft.name_fa.trim() || !draft.name_en.trim() || !draft.logo_url.trim()) {
      addToast('error', text('نام فارسی، نام انگلیسی و لوگو الزامی هستند.', 'Persian name, English name, and logo are required.'));
      return;
    }

    setSaving(true);
    try {
      await apiRequest(`/admin/partners/${editingPartner.id}`, {
        method: 'PUT',
        body: JSON.stringify(draft),
      });
      setEditingPartner(null);
      setDraft(emptyDraft);
      setFormOpen(false);
      await refreshAfterChange();
      addToast('success', text('اطلاعات و لوگوی همکار بروزرسانی شد.', 'Partner details and logo updated.'));
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('ویرایش لوگو ناموفق بود.', 'Failed to update logo.'));
    } finally {
      setSaving(false);
    }
  };

  const togglePartner = async (partner: Partner) => {
    try {
      await apiRequest(`/admin/partners/${partner.id}`, {
        method: 'PUT',
        body: JSON.stringify({ is_active: !partner.is_active }),
      });
      await refreshAfterChange();
      addToast('success', partner.is_active
        ? text('لوگو از اسلایدر پنهان شد.', 'Logo hidden from the slider.')
        : text('لوگو در اسلایدر نمایش داده می‌شود.', 'Logo is now visible in the slider.'));
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('تغییر وضعیت لوگو ناموفق بود.', 'Failed to update logo visibility.'));
    }
  };

  const deletePartner = async () => {
    if (!partnerToDelete) return;

    setDeleting(true);
    try {
      await apiRequest(`/admin/partners/${partnerToDelete.id}`, { method: 'DELETE' });
      setPartnerToDelete(null);
      await refreshAfterChange();
      addToast('success', text('لوگو از فهرست همکاران حذف شد.', 'Logo removed from the partner list.'));
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('حذف لوگو ناموفق بود.', 'Failed to delete logo.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-5 shadow-(--theme-card-shadow)">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-(--theme-text)">{text('لوگوهای اسلایدر صفحه اصلی', 'Homepage slider logos')}</h2>
            <p className="mt-1 text-xs leading-6 text-(--theme-text-muted)">
              {text('لوگوهای فعال در نوار متحرک همکاران نمایش داده می‌شوند. فایل‌ها از کتابخانه رسانه بارگذاری می‌شوند.', 'Active logos appear in the homepage partner strip. Upload files from the media library.')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingPartner(null);
              setDraft(emptyDraft);
              setFormOpen(true);
            }}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-(--theme-btn-bg) px-4 py-2 text-xs font-bold text-(--theme-btn-text)"
          >
            <Plus className="h-4 w-4" />
            {text('افزودن لوگو', 'Add logo')}
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-5 shadow-(--theme-card-shadow)">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-(--theme-text)">{text('فهرست لوگوها', 'Logo list')}</h3>
          <span className="rounded-full bg-(--theme-surface-muted) px-2.5 py-1 text-[11px] font-semibold text-(--theme-text-muted)">
            {isEnglish
              ? `${partners.filter((partner) => partner.is_active).length.toLocaleString('en-US')} of ${partners.length.toLocaleString('en-US')} active`
              : `${partners.filter((partner) => partner.is_active).length.toLocaleString('fa-IR')} فعال از ${partners.length.toLocaleString('fa-IR')}`}
          </span>
        </div>

        {loadError && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-xs text-red-700 dark:bg-red-950/40 dark:text-red-300">{loadError}</p>}
        {loading ? (
          <PagePreloader label={text('در حال دریافت فهرست لوگوها...', 'Loading logo list...')} />
        ) : partners.length === 0 ? (
          <p className="rounded-xl border border-dashed border-(--theme-border) px-4 py-10 text-center text-sm text-(--theme-text-muted)">
            {text('هنوز لوگویی به اسلایدر اضافه نشده است.', 'No logos have been added to the slider yet.')}
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {partners.map((partner) => (
              <div
                key={partner.id}
                className="flex min-w-0 items-center gap-3 rounded-xl border border-(--theme-card-border) bg-(--theme-card-surface) p-3 shadow-(--theme-card-shadow)"
              >
                <div className="grid h-14 w-16 shrink-0 place-items-center rounded-lg bg-(--theme-surface-muted) p-2">
                  <ZeroBrokenImage src={partner.logo_url} alt="" className="max-h-full max-w-full object-contain" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-(--theme-text)">{isEnglish ? partner.name_en || partner.name_fa : partner.name_fa}</p>
                  <p dir={isEnglish ? 'rtl' : 'ltr'} className={`mt-1 truncate text-[10px] text-(--theme-text-muted) ${isEnglish ? '' : 'text-start'}`}>
                    {isEnglish ? partner.name_fa : partner.name_en}
                  </p>
                  <p className="mt-1 text-[10px] text-(--theme-text-muted)">
                    {partner.is_active
                      ? text('نمایش در صفحه اصلی', 'Visible on homepage')
                      : text('پنهان از صفحه اصلی', 'Hidden from homepage')}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col gap-1">
                  <button
                    type="button"
                    onClick={() => beginEdit(partner)}
                    aria-label={`${text('ویرایش', 'Edit')} ${isEnglish ? partner.name_en || partner.name_fa : partner.name_fa}`}
                    title={text('ویرایش لوگو و مشخصات', 'Edit logo and details')}
                    className="grid h-8 w-8 place-items-center rounded-lg text-(--theme-text-muted) transition-colors hover:bg-(--theme-surface-muted) hover:text-(--theme-primary-ink)"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => togglePartner(partner)}
                    aria-label={partner.is_active
                      ? `${text('پنهان‌کردن', 'Hide')} ${isEnglish ? partner.name_en || partner.name_fa : partner.name_fa}`
                      : `${text('نمایش', 'Show')} ${isEnglish ? partner.name_en || partner.name_fa : partner.name_fa}`}
                    title={partner.is_active ? text('پنهان کردن از اسلایدر', 'Hide from slider') : text('نمایش در اسلایدر', 'Show in slider')}
                    className="grid h-8 w-8 place-items-center rounded-lg text-(--theme-text-muted) transition-colors hover:bg-(--theme-surface-muted) hover:text-(--theme-primary-ink)"
                  >
                    {partner.is_active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPartnerToDelete(partner)}
                    aria-label={`${text('حذف', 'Delete')} ${isEnglish ? partner.name_en || partner.name_fa : partner.name_fa}`}
                    title={text('حذف لوگو', 'Delete logo')}
                    className="grid h-8 w-8 place-items-center rounded-lg text-(--theme-text-muted) transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <Modal
        open={formOpen}
        onClose={() => {
          if (saving) return;
          setFormOpen(false);
          setEditingPartner(null);
          setDraft(emptyDraft);
        }}
        title={editingPartner ? text('ویرایش لوگو همکار', 'Edit partner logo') : text('افزودن لوگو همکار', 'Add partner logo')}
        size="lg"
      >
        <div className="grid gap-3 md:grid-cols-2">
          <label className="text-xs font-medium text-(--theme-text)">
            {text('نام فارسی', 'Name (Persian)')}
            <input
              value={draft.name_fa}
              onChange={(event) => setDraft((current) => ({ ...current, name_fa: event.target.value }))}
              maxLength={255}
              className="mt-1.5 w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2.5 text-sm text-(--theme-input-text)"
            />
          </label>
          <label className="text-xs font-medium text-(--theme-text)">
            {text('نام انگلیسی', 'Name (English)')}
            <input
              dir="ltr"
              value={draft.name_en}
              onChange={(event) => setDraft((current) => ({ ...current, name_en: event.target.value }))}
              maxLength={255}
              className="mt-1.5 w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2.5 text-sm text-(--theme-input-text)"
            />
          </label>
          <FileUploader
            folder="partners"
            accept=".png,.jpg,.jpeg,.webp,.gif"
            currentUrl={draft.logo_url}
            label={text('بارگذاری لوگو', 'Upload logo')}
            onUploaded={(logo_url) => setDraft((current) => ({ ...current, logo_url }))}
          />
          <label className="text-xs font-medium text-(--theme-text)">
            {text('حوزه فعالیت', 'Sector (Persian)')}
            <input
              value={draft.sector_fa}
              onChange={(event) => setDraft((current) => ({ ...current, sector_fa: event.target.value }))}
              maxLength={255}
              className="mt-1.5 w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2.5 text-sm text-(--theme-input-text)"
            />
          </label>
          <label className="text-xs font-medium text-(--theme-text)">
            Sector (English)
            <input
              dir="ltr"
              value={draft.sector_en}
              onChange={(event) => setDraft((current) => ({ ...current, sector_en: event.target.value }))}
              maxLength={255}
              className="mt-1.5 w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2.5 text-sm text-(--theme-input-text)"
            />
          </label>
          <label className="text-xs font-medium text-(--theme-text)">
            {text('وب‌سایت', 'Website')}
            <input
              dir="ltr"
              type="url"
              value={draft.website}
              onChange={(event) => setDraft((current) => ({ ...current, website: event.target.value }))}
              maxLength={2048}
              placeholder="https://example.com"
              className="mt-1.5 w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2.5 text-sm text-(--theme-input-text)"
            />
          </label>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              setFormOpen(false);
              setEditingPartner(null);
              setDraft(emptyDraft);
            }}
            className="rounded-xl border border-(--theme-border) px-4 py-2 text-xs font-semibold text-(--theme-text)"
          >
            {text('انصراف', 'Cancel')}
          </button>
          <button
            type="button"
            onClick={editingPartner ? savePartner : addPartner}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-(--theme-btn-bg) px-4 py-2 text-xs font-bold text-(--theme-btn-text) disabled:opacity-50"
          >
            {editingPartner ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {saving ? text('در حال ذخیره...', 'Saving...') : editingPartner ? text('ذخیره ویرایش', 'Save changes') : text('افزودن لوگو', 'Add logo')}
          </button>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(partnerToDelete)}
        onClose={() => setPartnerToDelete(null)}
        onConfirm={deletePartner}
        title={text('حذف لوگو', 'Delete logo')}
        message={isEnglish
          ? `Are you sure you want to delete “${partnerToDelete?.name_en || partnerToDelete?.name_fa || ''}”?`
          : `آیا از حذف لوگوی «${partnerToDelete?.name_fa ?? ''}» مطمئن هستید؟`}
        confirmLabel={text('حذف لوگو', 'Delete logo')}
        loading={deleting}
      />
    </div>
  );
};
