import React, { useEffect, useState } from 'react';
import { Bell, Check, CheckCheck, Mail, Save, ShieldCheck, Trash2, UserRound } from 'lucide-react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import type { NotificationItem, User } from '../../types/index.ts';
import { FileUploader } from '../../components/ui/FileUploader.tsx';
import { DataTable, type Column } from '../../components/ui/DataTable.tsx';
import { AnimatedTabsEffect, EffectProfileAvatar, EffectProfileCard, EffectTabPanel } from '../../components/effects/index.ts';
import { AdminPageHeader } from '../../components/admin/AdminPageHeader.tsx';
import { AdminMobileRecordCard } from '../../components/admin/AdminMobileRecordCard.tsx';
import { CustomNotificationPanel } from './CustomNotificationPanel.tsx';
import { useConfirmDialog } from '../../hooks/useConfirmDialog.tsx';
import { localizedText } from '../../utils/i18n.ts';

const createProfileSchema = (isEnglish: boolean) => z.object({
  name: z.string().trim()
    .min(1, isEnglish ? 'Name is required.' : 'نام الزامی است.')
    .max(120, isEnglish ? 'Name must be 120 characters or fewer.' : 'نام نمی‌تواند بیش از ۱۲۰ نویسه باشد.'),
  phone: z.string().max(30, isEnglish ? 'Phone number must be 30 characters or fewer.' : 'شماره تماس نمی‌تواند بیش از ۳۰ نویسه باشد.'),
  avatar: z.string().max(255, isEnglish ? 'Avatar URL is too long.' : 'نشانی آواتار بیش از حد طولانی است.'),
  two_factor_enabled: z.boolean(),
  current_password: z.string(),
  new_password: z.string().refine(
    (value) => value === '' || value.length >= 8,
    isEnglish ? 'New password must be at least 8 characters.' : 'رمز عبور جدید باید حداقل ۸ نویسه باشد.',
  ),
}).refine((values) => values.new_password === '' || values.current_password !== '', {
  path: ['current_password'],
  message: isEnglish ? 'Enter your current password to change your password.' : 'برای تغییر رمز عبور، رمز فعلی را وارد کنید.',
});
type ProfileForm = z.infer<ReturnType<typeof createProfileSchema>>;

export const ProfilePage: React.FC = () => {
  const { user, setAuth, token, addToast, language } = useAppStore();
  const isEnglish = language === 'en';
  const text = (persian: string, english: string) => isEnglish ? english : persian;
  const profileSchema = createProfileSchema(isEnglish);
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name || '',
      phone: user?.phone || '',
      avatar: user?.avatar || '/storage/logos/logo-small.png',
      two_factor_enabled: Boolean(user?.two_factor_enabled),
      current_password: '',
      new_password: '',
    },
  });
  const name = watch('name');
  const avatar = watch('avatar');

  useEffect(() => {
    reset({
      name: user?.name || '',
      phone: user?.phone || '',
      avatar: user?.avatar || '/storage/logos/logo-small.png',
      two_factor_enabled: Boolean(user?.two_factor_enabled),
      current_password: '',
      new_password: '',
    });
  }, [user, reset]);

  const handleSave = async (values: ProfileForm) => {
    try {
      const res = await apiRequest<{ user: User }>('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({
          name: values.name,
          phone: values.phone,
          avatar: values.avatar,
          two_factor_enabled: values.two_factor_enabled,
          current_password: values.current_password || undefined,
          new_password: values.new_password || undefined,
        }),
      });
      setAuth(res.user, token);
      reset({
        name: res.user.name,
        phone: res.user.phone || '',
        avatar: res.user.avatar || '/storage/logos/logo-small.png',
        two_factor_enabled: Boolean(res.user.two_factor_enabled),
        current_password: '',
        new_password: '',
      });
      addToast('success', text('پروفایل و تنظیمات امنیتی بروزرسانی شد.', 'Profile and security settings updated.'));
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : text('خطا در بروزرسانی پروفایل', 'Failed to update profile.'));
    }
  };

  return (
    <div className="space-y-5">
      <AdminPageHeader
        icon={UserRound}
        eyebrow="Account profile"
        title={text('پروفایل کاربری', 'User profile')}
        description={text('اطلاعات حساب، تصویر آواتار و تنظیمات احراز هویت دو مرحله‌ای را مدیریت کنید.', 'Manage your account details, avatar, and two-factor authentication settings.')}
      />
      <EffectProfileCard className="mx-auto w-full max-w-2xl rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-6 shadow-(--theme-card-shadow)">
      <form onSubmit={handleSubmit(handleSave)} className="space-y-4">
        <div className="relative h-16 w-16">
          <EffectProfileAvatar src={avatar} alt={name} className="h-16 w-16 rounded-full border border-(--theme-border) object-cover" />
          <FileUploader
            variant="icon-button"
            folder="avatars"
            accept=".jpg,.jpeg,.png,.webp,.gif"
            label={text('تغییر تصویر پروفایل', 'Change profile picture')}
            onUploaded={(url) => setValue('avatar', url, { shouldValidate: true, shouldDirty: true })}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('نام و نام خانوادگی', 'Full name')}</label>
          <input {...register('name')} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
          {errors.name && <p role="alert" className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('شماره تماس', 'Phone number')}</label>
          <input dir="ltr" {...register('phone')} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
          {errors.phone && <p role="alert" className="mt-1 text-xs text-red-600">{errors.phone.message}</p>}
        </div>
        <label className="flex items-center gap-2.5 rounded-lg border border-(--theme-border) bg-(--theme-surface-muted) p-3 text-xs font-semibold text-(--theme-text)">
          <input type="checkbox" {...register('two_factor_enabled')} className="accent-(--theme-primary)" />
          <ShieldCheck className="h-4 w-4 text-(--theme-primary-ink)" />
          <span>{text('فعال‌سازی احراز هویت دو مرحله‌ای (2FA) هنگام ورود', 'Enable two-factor authentication (2FA) at sign-in')}</span>
        </label>
        <div className="grid gap-3 border-t border-(--theme-border) pt-4 sm:grid-cols-2">
          <label className="space-y-1">
            <input type="password" dir="ltr" placeholder={text('رمز عبور فعلی (در صورت تغییر)', 'Current password (if changing)')} {...register('current_password')} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
            {errors.current_password && <span role="alert" className="block text-xs text-red-600">{errors.current_password.message}</span>}
          </label>
          <label className="space-y-1">
            <input type="password" dir="ltr" placeholder={text('رمز عبور جدید', 'New password')} {...register('new_password')} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
            {errors.new_password && <span role="alert" className="block text-xs text-red-600">{errors.new_password.message}</span>}
          </label>
        </div>
        <button type="submit" disabled={isSubmitting} className="inline-flex items-center gap-2 rounded-lg bg-(--theme-btn-bg) px-5 py-2.5 text-xs font-semibold text-(--theme-btn-text) transition-colors hover:bg-(--theme-btn-hover) disabled:opacity-60">
          <Save className="h-4 w-4" />
          <span>{text('ذخیره پروفایل', 'Save profile')}</span>
        </button>
      </form>
      </EffectProfileCard>
    </div>
  );
};

export const NotificationsPage: React.FC = () => {
  const addToast = useAppStore((state) => state.addToast);
  const user = useAppStore((state) => state.user);
  const language = useAppStore((state) => state.language);
  const { confirm, dialog: confirmDialog } = useConfirmDialog();
  const isEnglish = language === 'en';
  const text = (persian: string, english: string) => isEnglish ? english : persian;
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [activeTab, setActiveTab] = useState<'inbox' | 'custom'>('inbox');
  const canSendCustom = user?.permissions.includes('settings.manage') ?? false;

  const load = async (targetPage = page, silent = false) => {
    if (!user?.permissions.includes('notifications.view')) return;
    if (!silent) setLoading(true);

    try {
      const response = await apiRequest<{ data: NotificationItem[]; meta: { last_page: number; total: number } }>(
        `/admin/notifications?page=${targetPage}&per_page=${pageSize}`,
      );
      if (targetPage > response.meta.last_page) {
        setPage(Math.max(1, response.meta.last_page));
        return;
      }
      setItems(response.data);
      setLastPage(response.meta.last_page);
      setTotal(response.meta.total);
    } catch (error) {
      if (!silent) {
        addToast('error', error instanceof Error ? error.message : text('دریافت اعلان‌ها ناموفق بود.', 'Failed to load notifications.'));
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    if (!user?.permissions.includes('notifications.view')) return;

    void load(page);
    const refreshVisible = () => {
      if (document.visibilityState === 'visible') void load(page, true);
    };
    const interval = window.setInterval(refreshVisible, 30_000);
    window.addEventListener('focus', refreshVisible);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refreshVisible);
    };
  }, [page, pageSize, user?.permissions]);

  const markAsRead = async (notification: NotificationItem) => {
    try {
      await apiRequest(`/notifications/${notification.id}/read`, { method: 'POST' });
      await load(page, true);
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('علامت‌گذاری اعلان ناموفق بود.', 'Failed to mark notification as read.'));
    }
  };

  const deleteNotification = async (notification: NotificationItem) => {
    if (!(await confirm({
      message: text('این اعلان از صندوق شما حذف شود؟', 'Remove this notification from your inbox?'),
      confirmLabel: text('حذف اعلان', 'Remove notification'),
    }))) return;
    setDeleting(true);
    try {
      await apiRequest(`/notifications/${notification.id}`, { method: 'DELETE' });
      setSelectedIds((ids) => ids.filter((id) => id !== notification.id));
      addToast('success', text('اعلان از صندوق شما حذف شد.', 'Notification removed from your inbox.'));
      await load(page, true);
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('حذف اعلان ناموفق بود.', 'Failed to delete notification.'));
    } finally {
      setDeleting(false);
    }
  };

  const deleteSelected = async () => {
    if (selectedIds.length === 0 || deleting) return;
    if (!(await confirm({
      message: text(`حذف ${selectedIds.length} اعلان انتخاب‌شده از صندوق شما؟`, `Remove ${selectedIds.length} selected notifications from your inbox?`),
      confirmLabel: text('حذف انتخاب‌شده‌ها', 'Remove selected'),
    }))) return;
    setDeleting(true);
    try {
      await apiRequest('/notifications/bulk-delete', {
        method: 'POST',
        body: JSON.stringify({ ids: selectedIds }),
      });
      setSelectedIds([]);
      addToast('success', text('اعلان‌های انتخاب‌شده حذف شدند.', 'Selected notifications removed.'));
      await load(page, true);
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('حذف گروهی اعلان‌ها ناموفق بود.', 'Failed to delete selected notifications.'));
    } finally {
      setDeleting(false);
    }
  };

  const clearNotifications = async () => {
    if (total === 0 || deleting) return;
    if (!(await confirm({
      message: text(`همهٔ ${total} اعلان از صندوق شما حذف شوند؟`, `Remove all ${total} notifications from your inbox?`),
      confirmLabel: text('خالی کردن صندوق', 'Clear inbox'),
    }))) return;
    setDeleting(true);
    try {
      await apiRequest('/notifications', { method: 'DELETE' });
      setSelectedIds([]);
      setPage(1);
      addToast('success', text('صندوق اعلان‌های شما خالی شد.', 'Your notification inbox has been cleared.'));
      await load(1, true);
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('خالی کردن صندوق اعلان ناموفق بود.', 'Failed to clear the notification inbox.'));
    } finally {
      setDeleting(false);
    }
  };

  const statusIcon = (notification: NotificationItem) => notification.is_read ? (
    <span
      role="img"
      aria-label={text('اعلان خوانده شده', 'Notification read')}
      title={text('خوانده شده', 'Read')}
      className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-emerald-500/20 bg-emerald-500/10 text-emerald-600"
    >
      <CheckCheck className="h-4 w-4" aria-hidden="true" />
    </span>
  ) : (
    <span
      role="img"
      aria-label={text('اعلان خوانده نشده', 'Notification unread')}
      title={text('خوانده نشده', 'Unread')}
      className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-amber-500/20 bg-amber-500/10 text-amber-600"
    >
      <Mail className="h-4 w-4" aria-hidden="true" />
    </span>
  );

  const actionButtons = (notification: NotificationItem) => (
    <div className="flex items-center justify-center gap-1">
      {!notification.is_read && (
        <button
          type="button"
          onClick={() => void markAsRead(notification)}
          disabled={deleting}
          aria-label={text('علامت‌گذاری به‌عنوان خوانده شده', 'Mark as read')}
          title={text('علامت‌گذاری به‌عنوان خوانده شده', 'Mark as read')}
          className="grid h-9 w-9 place-items-center rounded-lg border border-(--theme-border) bg-(--theme-surface) text-(--theme-text-muted) transition-colors hover:border-emerald-500/30 hover:bg-emerald-500/10 hover:text-emerald-600 disabled:opacity-50"
        >
          <Check className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
      <button
        type="button"
        onClick={() => void deleteNotification(notification)}
        disabled={deleting}
        aria-label={`${text('حذف اعلان', 'Delete notification')}: ${localizedText(language, notification.title_fa, notification.title_en)}`}
        title={text('حذف اعلان', 'Delete notification')}
        className="grid h-9 w-9 place-items-center rounded-lg border border-red-500/20 bg-red-500/5 text-red-600 transition-colors hover:bg-red-500/10 disabled:opacity-50"
      >
        <Trash2 className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );

  const columns: Column<NotificationItem>[] = [
    {
      key: 'notification',
      header: text('اعلان', 'Notification'),
      render: (notification) => (
        <div className="min-w-52">
          <div className="font-semibold text-(--theme-text)">{localizedText(language, notification.title_fa, notification.title_en)}</div>
          <p className="mt-1 line-clamp-2 max-w-xl whitespace-pre-wrap text-xs text-(--theme-text-muted)">
            {localizedText(language, notification.body_fa, notification.body_en)}
          </p>
        </div>
      ),
    },
    {
      key: 'channel',
      header: text('روش ارسال', 'Channel'),
      render: (notification) => <span className="rounded-full bg-(--theme-surface-muted) px-2.5 py-1 text-[11px] font-semibold">
        {notification.channel === 'email' ? text('ایمیل', 'Email') : notification.channel === 'sms' ? text('پیامک', 'SMS') : text('داخل پنل', 'In-app')}
      </span>,
    },
    {
      key: 'created_at',
      header: text('تاریخ', 'Date'),
      render: (notification) => <span className="whitespace-nowrap text-xs text-(--theme-text-muted)">
        {new Date(notification.created_at).toLocaleString(isEnglish ? 'en-US' : 'fa-IR')}
      </span>,
    },
    {
      key: 'status',
      header: text('وضعیت', 'Status'),
      align: 'center',
      render: statusIcon,
    },
    {
      key: 'actions',
      header: text('عملیات', 'Actions'),
      align: 'center',
      hideable: false,
      render: actionButtons,
    },
  ];

  if (!user?.permissions.includes('notifications.view')) {
    return (
      <div role="alert" className="rounded-xl border border-(--theme-card-border) bg-(--theme-card-surface) p-5 text-sm text-(--theme-text)">
        {text('برای مشاهدهٔ اعلان‌ها دسترسی لازم را ندارید.', 'You do not have permission to view notifications.')}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <AdminPageHeader
        icon={Bell}
        eyebrow="Notification center"
        title={text('مرکز اعلان‌ها (Notification Center)', 'Notification center')}
        description={text('اعلان‌های پنل را مدیریت کنید یا پیام سفارشی برای مخاطبان بفرستید.', 'Review panel notifications or send a custom message to recipients.')}
      />
      {canSendCustom && (
        <AnimatedTabsEffect
          ariaLabel={text('بخش‌های مرکز اعلان', 'Notification center sections')}
          activeId={activeTab}
          onChange={(next) => setActiveTab(next as 'inbox' | 'custom')}
          items={[
            { id: 'inbox', label: text('اعلان‌های پنل', 'Panel notifications'), icon: <Bell className="h-4 w-4" /> },
            { id: 'custom', label: text('ارسال پیام سفارشی', 'Send custom message'), icon: <Mail className="h-4 w-4" /> },
          ]}
        />
      )}
      {canSendCustom && activeTab === 'custom' ? (
        <EffectTabPanel><CustomNotificationPanel /></EffectTabPanel>
      ) : (
        <EffectTabPanel>
          <DataTable
            data={items}
            columns={columns}
            loading={loading}
            loadingText={text('در حال دریافت اعلان‌ها...', 'Loading notifications...')}
            emptyText={text('هنوز اعلانی برای این حساب ثبت نشده است.', 'There are no notifications for this account yet.')}
            tableLabel={text('فهرست اعلان‌ها', 'Notification list')}
            rowKey={(notification) => notification.id}
            currentPage={page}
            lastPage={lastPage}
            total={total}
            onPageChange={setPage}
            pageSize={pageSize}
            pageSizeOptions={[10, 20, 50]}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
            selectedRowKeys={selectedIds}
            onSelectedRowKeysChange={(keys) => setSelectedIds(keys.filter((key): key is number => typeof key === 'number'))}
            selectionLabel={(notification) => `${text('انتخاب اعلان', 'Select notification')}: ${localizedText(language, notification.title_fa, notification.title_en)}`}
            selectAllLabel={text('انتخاب اعلان‌های این صفحه', 'Select notifications on this page')}
            columnVisibilityKey="notification-center"
            actions={<>
              {selectedIds.length > 0 && (
                <>
                  <span className="self-center text-xs text-(--theme-text-muted)">{selectedIds.length} {text('انتخاب‌شده', 'selected')}</span>
                  <button
                    type="button"
                    onClick={() => void deleteSelected()}
                    disabled={deleting}
                    className="inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border border-red-500/20 bg-red-500/5 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-500/10 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {text('حذف انتخاب‌شده‌ها', 'Delete selected')}
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => void clearNotifications()}
                disabled={deleting || total === 0}
                className="inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border border-red-500/20 bg-red-500/5 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-500/10 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {text('خالی کردن صندوق', 'Clear inbox')}
              </button>
            </>}
            mobileRenderer={(notification) => (
              <AdminMobileRecordCard
                title={localizedText(language, notification.title_fa, notification.title_en)}
                subtitle={localizedText(language, notification.body_fa, notification.body_en)}
                badge={<>
                  {statusIcon(notification)}
                  <span className="rounded-full bg-(--theme-surface-muted) px-2.5 py-1 text-[11px] font-semibold">
                    {notification.channel === 'email' ? text('ایمیل', 'Email') : notification.channel === 'sms' ? text('پیامک', 'SMS') : text('داخل پنل', 'In-app')}
                  </span>
                </>}
                actions={actionButtons(notification)}
                fields={[{
                  key: 'created-at',
                  label: text('تاریخ', 'Date'),
                  value: new Date(notification.created_at).toLocaleString(isEnglish ? 'en-US' : 'fa-IR'),
                }]}
              />
            )}
          />
        </EffectTabPanel>
      )}
      {confirmDialog}
    </div>
  );
};
