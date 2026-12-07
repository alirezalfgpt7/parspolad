import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2, Users } from 'lucide-react';
import { AdminPageHeader } from '../../components/admin/AdminPageHeader.tsx';
import { AdminMobileRecordCard } from '../../components/admin/AdminMobileRecordCard.tsx';
import { DataTable, type Column } from '../../components/ui/DataTable.tsx';
import { SearchableSelect } from '../../components/ui/SearchableSelect.tsx';
import { apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import { Modal } from '../../components/ui/Modal.tsx';

interface NotificationRecipient {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  group_id: number | null;
  group: { id: number; name_fa: string; name_en: string | null } | null;
  is_active: boolean;
}

interface RecipientGroup {
  id: number;
  name_fa: string;
  name_en: string | null;
}

interface RecipientForm {
  name: string;
  email: string;
  phone: string;
  group_id: string;
  is_active: boolean;
}

interface PaginatedRecipients {
  data: NotificationRecipient[];
  meta: { last_page: number };
  groups: RecipientGroup[];
}

const EMPTY_FORM: RecipientForm = {
  name: '',
  email: '',
  phone: '',
  group_id: '',
  is_active: true,
};

const INPUT_CLASS = 'w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary)';
const BUTTON_CLASS = 'inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border border-(--theme-border) bg-(--theme-surface) px-3 py-2 text-xs font-semibold text-(--theme-text) transition hover:bg-(--theme-surface-muted) disabled:cursor-not-allowed disabled:opacity-50';

export const NotificationRecipientsAdminPage: React.FC = () => {
  const addToast = useAppStore((state) => state.addToast);
  const [recipients, setRecipients] = useState<NotificationRecipient[]>([]);
  const [groups, setGroups] = useState<RecipientGroup[]>([]);
  const [form, setForm] = useState<RecipientForm>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formOpen, setFormOpen] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const list = await apiRequest<PaginatedRecipients>('/admin/notification-recipients?per_page=1000');
      setRecipients(list.data);
      setGroups(list.groups);
      setSelectedIds([]);
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : 'دریافت دفترچهٔ مخاطبان ناموفق بود.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const edit = (recipient: NotificationRecipient) => {
    setEditingId(recipient.id);
    setForm({
      name: recipient.name,
      email: recipient.email ?? '',
      phone: recipient.phone ?? '',
      group_id: recipient.group_id?.toString() ?? '',
      is_active: recipient.is_active,
    });
    setFormOpen(true);
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      await apiRequest(
        editingId ? `/admin/notification-recipients/${editingId}` : '/admin/notification-recipients',
        {
          method: editingId ? 'PUT' : 'POST',
          body: JSON.stringify(form),
        },
      );
      addToast('success', editingId ? 'مخاطب ویرایش شد.' : 'مخاطب به دفترچه اضافه شد.');
      setFormOpen(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      await load();
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : 'ذخیرهٔ مخاطب ناموفق بود.');
    } finally {
      setSaving(false);
    }
  };

  const deleteRecipient = async (recipient: NotificationRecipient) => {
    if (!window.confirm(`مخاطب «${recipient.name}» حذف شود؟`)) return;
    try {
      await apiRequest(`/admin/notification-recipients/${recipient.id}`, { method: 'DELETE' });
      addToast('success', 'مخاطب حذف شد.');
      await load();
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : 'حذف مخاطب ناموفق بود.');
    }
  };

  const bulkAction = async (action: 'activate' | 'deactivate' | 'delete') => {
    if (selectedIds.length === 0) return;
    if (action === 'delete' && !window.confirm(`حذف ${selectedIds.length} مخاطب انتخاب‌شده؟`)) return;
    try {
      await apiRequest('/admin/notification-recipients/bulk', {
        method: 'POST',
        body: JSON.stringify({ ids: selectedIds, action }),
      });
      addToast('success', 'عملیات گروهی انجام شد.');
      await load();
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : 'عملیات گروهی ناموفق بود.');
    }
  };

  const columns: Column<NotificationRecipient>[] = [
    { key: 'name', header: 'نام', sortValue: (recipient) => recipient.name, render: (recipient) => <span className="font-semibold">{recipient.name}</span> },
    { key: 'group', header: 'گروه', sortValue: (recipient) => recipient.group?.name_fa ?? '', render: (recipient) => recipient.group?.name_fa || '—' },
    { key: 'email', header: 'ایمیل', sortValue: (recipient) => recipient.email ?? '', render: (recipient) => <span dir="ltr" className="inline-block text-start">{recipient.email || '—'}</span> },
    { key: 'phone', header: 'شماره تماس', sortValue: (recipient) => recipient.phone ?? '', render: (recipient) => <span dir="ltr" className="inline-block text-start">{recipient.phone || '—'}</span> },
    {
      key: 'status',
      header: 'وضعیت',
      sortValue: (recipient) => Number(recipient.is_active),
      render: (recipient) => <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${recipient.is_active ? 'bg-emerald-500/10 text-emerald-700' : 'bg-(--theme-surface-muted) text-(--theme-text-muted)'}`}>
        {recipient.is_active ? 'فعال' : 'غیرفعال'}
      </span>,
    },
    {
      key: 'actions',
      header: 'عملیات',
      hideable: false,
      render: (recipient) => <div className="flex items-center justify-center gap-1">
        <button type="button" onClick={() => edit(recipient)} className={BUTTON_CLASS} aria-label={`ویرایش ${recipient.name}`}><Pencil className="h-3.5 w-3.5" /></button>
        <button type="button" onClick={() => void deleteRecipient(recipient)} className={`${BUTTON_CLASS} text-red-600`} aria-label={`حذف ${recipient.name}`}><Trash2 className="h-3.5 w-3.5" /></button>
      </div>,
    },
  ];

  return (
    <div className="space-y-5">
      <AdminPageHeader
        icon={Users}
        eyebrow="Notification recipients"
        title="دفترچهٔ ایمیل و شماره‌ها"
        description="اطلاعات تماس را دسته‌بندی، ویرایش و با عملیات گروهی مدیریت کنید."
      />
      <section className="space-y-4 rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-4 shadow-(--theme-card-shadow) sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-(--theme-text)">مخاطبان سازمان</h2>
            <p className="mt-1 text-xs text-(--theme-text-muted)">برای ثبت هر مخاطب، دست‌کم یک ایمیل یا شمارهٔ تماس وارد کنید.</p>
          </div>
          <button type="button" onClick={resetForm} className={BUTTON_CLASS}><Plus className="h-4 w-4" /> مخاطب تازه</button>
        </div>
        <Modal
          open={formOpen}
          onClose={() => {
            if (saving) return;
            setFormOpen(false);
            setEditingId(null);
            setForm(EMPTY_FORM);
          }}
          title={editingId ? 'ویرایش مخاطب' : 'افزودن مخاطب'}
          size="md"
        >
        <form onSubmit={(event) => void save(event)} className="grid gap-3 sm:grid-cols-2">
          <input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="نام مخاطب" aria-label="نام مخاطب" className={INPUT_CLASS} />
          <input dir="ltr" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="ایمیل" aria-label="ایمیل مخاطب" className={INPUT_CLASS} />
          <input dir="ltr" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="شماره تماس" aria-label="شماره تماس مخاطب" className={INPUT_CLASS} />
          <SearchableSelect
            ariaLabel="گروه مخاطب"
            value={form.group_id}
            onChange={(group_id) => setForm({ ...form, group_id })}
            options={[{ value: '', label: 'بدون گروه' }, ...groups.map((group) => ({ value: String(group.id), label: group.name_fa }))]}
            compact
          />
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-xs text-(--theme-text)"><input type="checkbox" checked={form.is_active} onChange={(event) => setForm({ ...form, is_active: event.target.checked })} className="h-4 w-4 accent-(--theme-primary)" /> فعال</label>
            <button type="submit" disabled={saving} className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-(--theme-btn-bg) px-3 py-2 text-xs font-semibold text-(--theme-btn-text) hover:bg-(--theme-btn-hover) disabled:opacity-50">
              {saving ? 'در حال ذخیره...' : editingId ? 'ذخیره ویرایش' : 'افزودن'}
            </button>
            <button type="button" onClick={() => setFormOpen(false)} disabled={saving} className={BUTTON_CLASS}>انصراف</button>
          </div>
        </form>
        </Modal>

        <DataTable
          data={recipients}
          columns={columns}
          searchKeys={[(recipient) => [recipient.name, recipient.group?.name_fa ?? '', recipient.email ?? '', recipient.phone ?? ''].join(' ')]}
          tableLabel="دفترچهٔ ایمیل و شماره‌ها"
          headerVariant="primary"
          rowKey={(recipient) => recipient.id}
          selectedRowKeys={selectedIds}
          onSelectedRowKeysChange={(keys) => setSelectedIds(keys.filter((key): key is number => typeof key === 'number'))}
          selectionLabel={(recipient) => `انتخاب ${recipient.name}`}
          selectAllLabel="انتخاب همهٔ مخاطبان"
          emptyText={loading ? 'در حال دریافت مخاطبان...' : 'هنوز مخاطبی ثبت نشده است.'}
          pageSizeOptions={[5, 10, 20, 50]}
          actions={selectedIds.length > 0 ? <>
            <span className="self-center text-xs text-(--theme-text-muted)">{selectedIds.length} انتخاب‌شده</span>
            <button type="button" onClick={() => void bulkAction('activate')} className={BUTTON_CLASS}>فعال‌سازی</button>
            <button type="button" onClick={() => void bulkAction('deactivate')} className={BUTTON_CLASS}>غیرفعال‌سازی</button>
            <button type="button" onClick={() => void bulkAction('delete')} className={`${BUTTON_CLASS} text-red-600`}><Trash2 className="h-3.5 w-3.5" /> حذف گروهی</button>
          </> : undefined}
          mobileRenderer={(recipient, visibleColumnKeys) => {
            const visibleColumns = new Set(visibleColumnKeys);
            return (
              <AdminMobileRecordCard
                title={recipient.name}
                subtitle={visibleColumns.has('email') ? (
                  <span dir="ltr" className="block text-start">{recipient.email || '—'}</span>
                ) : undefined}
                badge={visibleColumns.has('status') && (
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                    recipient.is_active
                      ? 'bg-emerald-500/10 text-emerald-700'
                      : 'bg-(--theme-surface-muted) text-(--theme-text-muted)'
                  }`}>
                    {recipient.is_active ? 'فعال' : 'غیرفعال'}
                  </span>
                )}
                actions={visibleColumns.has('actions') && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => edit(recipient)}
                      className="rounded-lg p-2 text-(--theme-text-muted) hover:bg-(--theme-surface-muted)"
                      aria-label={`ویرایش ${recipient.name}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteRecipient(recipient)}
                      className="rounded-lg p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                      aria-label={`حذف ${recipient.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                )}
                fields={[
                  ...(visibleColumns.has('group') ? [{
                    key: 'group',
                    label: 'گروه',
                    value: recipient.group?.name_fa || '—',
                  }] : []),
                  ...(visibleColumns.has('phone') ? [{
                    key: 'phone',
                    label: 'شماره تماس',
                    value: <span dir="ltr" className="inline-block text-start">{recipient.phone || '—'}</span>,
                  }] : []),
                ]}
              />
            );
          }}
        />
      </section>
    </div>
  );
};
