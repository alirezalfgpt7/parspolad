import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowUpRight,
  CopyPlus,
  Database,
  Eye,
  EyeOff,
  FileText,
  Images,
  Pencil,
  Plus,
  Settings2,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog.tsx';
import { MediaUrlField } from '../../components/ui/MediaUrlField.tsx';
import { PersianDatePicker, gregorianToJalali, jalaliToGregorian } from '../../components/ui/PersianDatePicker.tsx';
import { AdminPageHeader } from '../../components/admin/AdminPageHeader.tsx';
import { AdminMobileRecordCard } from '../../components/admin/AdminMobileRecordCard.tsx';
import { SearchableSelect } from '../../components/ui/SearchableSelect.tsx';
import { IconPicker } from '../../components/ui/IconPicker.tsx';
import { InlineLoader } from '../../components/common/InlineLoader.tsx';
import { RichTextEditor } from '../../components/ui/RichTextEditor.tsx';
import { DataTable, type Column } from '../../components/ui/DataTable.tsx';
import { ZeroBrokenImage } from '../../components/ui/ZeroBrokenImage.tsx';
import { TabbedFormModal, TabbedFormPanel } from '../../components/admin/TabbedFormModal.tsx';

type FieldType = 'boolean' | 'color' | 'date' | 'datetime' | 'jalali-date' | 'json' | 'number' | 'richtext' | 'select' | 'string' | 'textarea';

interface ContentFieldOption {
  value: string;
  label_fa: string;
  label_en: string;
}

interface ContentField {
  name: string;
  label_fa: string;
  label_en: string;
  type: FieldType;
  required: boolean;
  unique: boolean;
  options?: ContentFieldOption[];
}

interface ContentResource {
  key: string;
  label_fa: string;
  label_en: string;
  description_fa: string;
  description_en?: string;
  usage_fa: string;
  usage_en?: string;
  public_path: string | null;
  related_admin_path: string | null;
  count: number;
}

interface ContentRecord extends Record<string, unknown> {
  id: number;
}

interface ContentListResponse {
  data: ContentRecord[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

const emptyValue = (field: ContentField, index: number): unknown => {
  if (field.name === 'article_category_id' || field.name === 'category_id') return '';
  if (field.unique && field.type !== 'boolean') return '';
  if (field.type === 'boolean') return field.name === 'is_active';
  if (field.type === 'json') return ['metadata', 'specs', 'specs_en'].includes(field.name) ? '{}' : '[]';
  if (field.type === 'number') return field.name === 'sort_order' ? index + 1 : 0;
  if (field.name === 'height_preset') {
    return field.options?.find((option) => option.value === 'compact')?.value
      ?? field.options?.[0]?.value
      ?? '';
  }
  if (field.type === 'select') return field.options?.[0]?.value ?? '';
  return '';
};

const normalizeDateInput = (value: unknown, type: FieldType): string => {
  if (typeof value !== 'string') return '';
  if (type === 'jalali-date') return value.slice(0, 10).replace(/-/g, '/');
  if (type === 'date' || type === 'datetime') {
    const [date, time = '00:00'] = value.replace(' ', 'T').split('T');
    const jalaliDate = /^\d{4}-\d{2}-\d{2}$/.test(date) ? gregorianToJalali(date) : date.replace(/-/g, '/');
    return type === 'datetime' ? `${jalaliDate}T${time.slice(0, 5)}` : jalaliDate;
  }
  return value;
};

const printableValue = (value: unknown, isEnglish = false): string => {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value
    ? isEnglish ? 'Active' : 'فعال'
    : isEnglish ? 'Inactive' : 'غیرفعال';
  if (Array.isArray(value) || typeof value === 'object') return JSON.stringify(value);
  return String(value);
};

const getPrimaryField = (fields: ContentField[], language: 'fa' | 'en'): ContentField | undefined =>
  fields.find((field) => new RegExp(`^(title|name|question|label)_${language}$`).test(field.name))
  ?? fields.find((field) => field.type === 'string' || field.type === 'textarea');

type ContentFormTab = 'details' | 'content' | 'media' | 'settings';

const CONTENT_FORM_TABS: Array<{ id: ContentFormTab; label: string; icon: React.ReactNode }> = [
  { id: 'details', label: 'اطلاعات اصلی', icon: <FileText className="h-4 w-4" /> },
  { id: 'content', label: 'متن و محتوا', icon: <Database className="h-4 w-4" /> },
  { id: 'media', label: 'رسانه و فایل‌ها', icon: <Images className="h-4 w-4" /> },
  { id: 'settings', label: 'تنظیمات', icon: <Settings2 className="h-4 w-4" /> },
];

const getContentFormTab = (field: ContentField): ContentFormTab => {
  if (/(image|logo|avatar|media|cover|file|document|catalog|attachment)/i.test(field.name)) return 'media';
  if (field.type === 'textarea' || field.type === 'richtext' || field.type === 'json') return 'content';
  if (
    field.type === 'boolean'
    || field.type === 'number'
    || field.type === 'date'
    || field.type === 'datetime'
    || field.type === 'jalali-date'
    || /(slug|sort_order|status|category|author|icon|color|published|active|placement|height|margin)/i.test(field.name)
  ) return 'settings';
  return 'details';
};

const getDefaultColumns = (fields: ContentField[], resource: string, language: 'fa' | 'en'): string[] => {
  const primary = getPrimaryField(fields, language);
  const imageField = resource === 'machinery'
    ? 'image_url'
    : resource === 'articles'
      ? 'cover_image'
      : undefined;
  const otherFields = fields.filter((field) =>
    field.name !== primary?.name
      && field.name !== imageField
      && field.type !== 'json'
      && field.type !== 'textarea'
      && field.type !== 'boolean',
  );
  return [
    ...(imageField && fields.some((field) => field.name === imageField) ? [imageField] : []),
    primary?.name,
    ...otherFields.slice(0, 3).map((field) => field.name),
  ]
    .filter((name): name is string => Boolean(name));
};

const getColumnVisibilityStorageKey = (resource: string) => `ppa:content-record-columns:${resource}`;

const readStoredVisibleColumns = (resource: string): string[] | null => {
  if (typeof window === 'undefined') return null;
  const saved = window.localStorage.getItem(getColumnVisibilityStorageKey(resource));
  if (!saved) return null;

  try {
    const parsed: unknown = JSON.parse(saved);
    return Array.isArray(parsed)
      ? parsed.filter((key): key is string => typeof key === 'string')
      : null;
  } catch (error) {
    if (error instanceof SyntaxError) return null;
    throw error;
  }
};

interface ContentRecordsAdminPageProps {
  initialResource?: string;
  lockedResource?: boolean;
  embedded?: boolean;
  pageTitle?: string;
  pageTitleEn?: string;
  pageDescription?: string;
  pageDescriptionEn?: string;
  pageIcon?: LucideIcon;
}

export const ContentRecordsAdminPage: React.FC<ContentRecordsAdminPageProps> = ({
  initialResource,
  lockedResource = false,
  embedded = false,
  pageTitle = 'مدیریت داده‌های محتوا',
  pageTitleEn = 'Content records management',
  pageDescription = 'بخش موردنظر را انتخاب کنید، اطلاعات همان بخش را جست‌وجو و مرتب کنید و فقط در صورت نیاز فرم افزودن یا ویرایش را باز کنید.',
  pageDescriptionEn = 'Choose a section, search and sort its records, and open the add or edit form only when needed.',
  pageIcon = Database,
}) => {
  const { addToast, fetchBootstrap, language } = useAppStore();
  const isEnglish = language === 'en';
  const text = (persian: string, english: string) => isEnglish ? english : persian;
  const [searchParams] = useSearchParams();
  const requestedResource = initialResource ?? searchParams.get('resource');
  const contentResourcesEndpoint = requestedResource
    ? `/admin/content-resources?resource=${encodeURIComponent(requestedResource)}`
    : '/admin/content-resources';
  const [resources, setResources] = useState<ContentResource[]>([]);
  const [resource, setResource] = useState(initialResource ?? searchParams.get('resource') ?? '');
  const [fields, setFields] = useState<ContentField[]>([]);
  const [records, setRecords] = useState<ContentRecord[]>([]);
  const [visibleColumns, setVisibleColumns] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [perPage, setPerPage] = useState(10);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('id');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [loadingResources, setLoadingResources] = useState(true);
  const [loadingSchema, setLoadingSchema] = useState(false);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [formMode, setFormMode] = useState<'create' | 'edit' | null>(null);
  const [editingRecord, setEditingRecord] = useState<ContentRecord | null>(null);
  const [isDuplicating, setIsDuplicating] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ContentRecord | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [selectedRecordIds, setSelectedRecordIds] = useState<number[]>([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);
  const detailRequest = useRef(0);
  const detailController = useRef<AbortController | null>(null);

  const formSchema = useMemo(() => {
    const shape: Record<string, z.ZodTypeAny> = {};
    for (const field of fields) {
      if (field.type === 'boolean') {
        shape[field.name] = z.boolean();
      } else if (field.type === 'json') {
        shape[field.name] = z.string().superRefine((value, context) => {
          if (value === '' && !field.required) return;
          try {
            JSON.parse(value);
          } catch {
            context.addIssue({ code: 'custom', message: text('ساختار JSON معتبر نیست.', 'Enter valid JSON.') });
          }
        });
      } else if (field.type === 'number') {
        shape[field.name] = z.union([z.number(), z.string()]).refine(
          (value) => (value === '' && !field.required) || Number.isFinite(Number(value)),
          text('یک عدد معتبر وارد کنید.', 'Enter a valid number.'),
        );
      } else if (field.type === 'select') {
        shape[field.name] = field.required
          ? z.string().min(1, text('یک گزینه انتخاب کنید.', 'Select an option.'))
          : z.string();
      } else {
        shape[field.name] = field.required
          ? z.string().trim().min(1, text('تکمیل این فیلد الزامی است.', 'This field is required.'))
          : z.string();
      }
    }
    return z.object(shape);
  }, [fields, isEnglish]);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<Record<string, unknown>>({
    resolver: zodResolver(formSchema),
    defaultValues: {},
  });

  useEffect(() => {
    let active = true;
    apiRequest<{ data: ContentResource[] }>(contentResourcesEndpoint)
      .then(({ data }) => {
        if (!active) return;
        setResources(data);
        const preferred = initialResource ?? searchParams.get('resource') ?? '';
        setResource(data.some((item) => item.key === preferred) ? preferred : '');
      })
      .catch((error: unknown) => {
        if (active) addToast('error', error instanceof Error ? error.message : text('دریافت بخش‌های محتوا ناموفق بود.', 'Failed to load content sections.'));
      })
      .finally(() => {
        if (active) setLoadingResources(false);
      });

    return () => {
      active = false;
    };
  }, [addToast, contentResourcesEndpoint, initialResource, searchParams]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (!resource) return;
    let active = true;
    setLoadingSchema(true);
    apiRequest<{ data: { fields: ContentField[] } }>(`/admin/content-schema/${resource}`)
      .then(({ data }) => {
        if (!active) return;
        setFields(data.fields);
        const savedColumns = readStoredVisibleColumns(resource);
        setVisibleColumns((current) => {
          const validSaved = savedColumns?.filter((name) => data.fields.some((field) => field.name === name)) ?? [];
          if (validSaved.length > 0) return validSaved;
          const valid = current.filter((name) => data.fields.some((field) => field.name === name));
          return valid.length > 0 ? valid : getDefaultColumns(data.fields, resource, language);
        });
      })
      .catch((error: unknown) => {
        if (active) {
          setFields([]);
          addToast('error', error instanceof Error ? error.message : text('دریافت ساختار فیلدها ناموفق بود.', 'Failed to load field definitions.'));
        }
      })
      .finally(() => {
        if (active) setLoadingSchema(false);
      });

    return () => {
      active = false;
    };
  }, [resource, addToast, language]);

  useEffect(() => {
    if (!resource || fields.length === 0 || visibleColumns.length === 0) return;
    const validColumns = visibleColumns.filter((name) => fields.some((field) => field.name === name));
    if (validColumns.length > 0) {
      window.localStorage.setItem(getColumnVisibilityStorageKey(resource), JSON.stringify(validColumns));
    }
  }, [fields, resource, visibleColumns]);

  useEffect(() => {
    if (!resource || fields.length === 0 || visibleColumns.length === 0) return;
    let active = true;
    const controller = new AbortController();
    setLoadingRecords(true);

    const params = new URLSearchParams({
      page: String(page),
      per_page: String(perPage),
      sort_by: sortBy,
      sort_order: sortOrder,
    });
    if (search) params.set('search', search);
    const requestedFields = [...new Set([
      ...visibleColumns,
      getPrimaryField(fields, language)?.name,
      resource === 'banners' ? 'placement' : undefined,
    ].filter((field): field is string => Boolean(field && fields.some((item) => item.name === field))))];
    requestedFields.forEach((field) => params.append('fields[]', field));

    apiRequest<ContentListResponse>(`/admin/${resource}?${params.toString()}`, { signal: controller.signal })
      .then((response) => {
        if (!active) return;
        setRecords(response.data);
        setLastPage(response.meta.last_page);
        setTotal(response.meta.total);
        if (page > response.meta.last_page) setPage(Math.max(1, response.meta.last_page));
      })
      .catch((error: unknown) => {
        if (active) {
          setRecords([]);
          setTotal(0);
          addToast('error', error instanceof Error ? error.message : text('دریافت اطلاعات ناموفق بود.', 'Failed to load records.'));
        }
      })
      .finally(() => {
        if (active) setLoadingRecords(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [resource, page, perPage, search, sortBy, sortOrder, refreshVersion, fields, visibleColumns, language, addToast]);

  useEffect(() => () => {
    detailRequest.current += 1;
    detailController.current?.abort();
  }, []);

  const selectedResource = resources.find((item) => item.key === resource);
  const availableResources = lockedResource && initialResource
    ? resources.filter((item) => item.key === initialResource)
    : resources;
  const primaryField = getPrimaryField(fields, language);
  const featuredImageField = fields.find((field) => (
    (resource === 'machinery' && field.name === 'image_url')
    || (resource === 'articles' && field.name === 'cover_image')
  ));
  const tableFields = fields;
  const formTabs = CONTENT_FORM_TABS.filter((tab) =>
    fields.some((field) => getContentFormTab(field) === tab.id),
  ).map((tab) => ({
    ...tab,
    label: isEnglish
      ? {
          details: 'Basic information',
          content: 'Text and content',
          media: 'Media and files',
          settings: 'Settings',
        }[tab.id]
      : tab.label,
  }));
  if (formTabs.length === 0) formTabs.push(CONTENT_FORM_TABS[0]);

  const openCreate = () => {
    detailRequest.current += 1;
    detailController.current?.abort();
    detailController.current = null;
    setDetailLoading(false);
    setEditingRecord(null);
    setIsDuplicating(false);
    setFormMode('create');
    reset(Object.fromEntries(fields.map((field) => [field.name, emptyValue(field, (page - 1) * perPage + records.length)])));
  };

  const loadRecordDetails = async (record: ContentRecord, mode: 'edit' | 'duplicate') => {
    const requestId = ++detailRequest.current;
    detailController.current?.abort();
    const controller = new AbortController();
    detailController.current = controller;
    setDetailLoading(true);
    setEditingRecord(mode === 'edit' ? record : null);
    setIsDuplicating(mode === 'duplicate');
    setFormMode(mode === 'edit' ? 'edit' : 'create');

    try {
      const { data: fullRecord } = await apiRequest<{ data: ContentRecord }>(
        `/admin/${resource}/${record.id}`,
        { signal: controller.signal },
      );
      if (requestId !== detailRequest.current) return;

      if (mode === 'edit') setEditingRecord(fullRecord);
      reset(Object.fromEntries(fields.map((field) => {
        const value = fullRecord[field.name];
        const normalized = mode === 'duplicate' && field.unique
          ? emptyValue(field, 0)
          : field.type === 'json'
            ? JSON.stringify(value ?? [], null, 2)
            : field.type === 'select'
              ? String(value ?? '')
              : field.type === 'date' || field.type === 'datetime' || field.type === 'jalali-date'
                ? normalizeDateInput(value, field.type)
                : value ?? emptyValue(field, 0);
        return [field.name, normalized];
      })));
    } catch (error) {
      if (requestId === detailRequest.current) {
        closeForm();
        addToast('error', error instanceof Error ? error.message : text('دریافت جزئیات رکورد ناموفق بود.', 'Failed to load record details.'));
      }
    } finally {
      if (requestId === detailRequest.current) {
        detailController.current = null;
        setDetailLoading(false);
      }
    }
  };

  const openEdit = (record: ContentRecord) => {
    void loadRecordDetails(record, 'edit');
  };

  const openDuplicate = (record: ContentRecord) => {
    void loadRecordDetails(record, 'duplicate');
  };

  const closeForm = () => {
    detailRequest.current += 1;
    detailController.current?.abort();
    detailController.current = null;
    setDetailLoading(false);
    setFormMode(null);
    setEditingRecord(null);
    setIsDuplicating(false);
    reset({});
  };

  const refreshPublicContent = async () => {
    try {
      await fetchBootstrap();
    } catch (error) {
      addToast('error', error instanceof Error
        ? text(`رکورد ذخیره شد، اما تازه‌سازی محتوای سایت ناموفق بود: ${error.message}`, `Record saved, but refreshing the site content failed: ${error.message}`)
        : text('رکورد ذخیره شد، اما تازه‌سازی محتوای سایت ناموفق بود.', 'Record saved, but refreshing the site content failed.'));
    }
  };

  const save = async (values: Record<string, unknown>) => {
    const payload: Record<string, unknown> = {};
    for (const field of fields) {
      const value = values[field.name];
      if (field.type === 'json') {
        if (value === '' && !field.required && formMode === 'create') continue;
        payload[field.name] = value === '' ? null : JSON.parse(String(value));
      } else if (field.type === 'number') {
        if (value === '' && !field.required && formMode === 'create') continue;
        payload[field.name] = value === '' ? null : Number(value);
      } else if (field.type === 'datetime') {
        if (value === '' && !field.required && formMode === 'create') continue;
        if (value === '') {
          payload[field.name] = null;
        } else {
          const [date, time = '00:00'] = String(value).split('T');
          payload[field.name] = date ? `${jalaliToGregorian(date)} ${time}:00` : null;
        }
      } else if (field.type === 'date') {
        if (value === '' && !field.required && formMode === 'create') continue;
        payload[field.name] = value === '' ? null : jalaliToGregorian(String(value));
      } else if (field.type === 'jalali-date') {
        if (value === '' && !field.required && formMode === 'create') continue;
        payload[field.name] = value === '' ? null : String(value).replace(/-/g, '/');
      } else if (field.type === 'boolean') {
        payload[field.name] = Boolean(value);
      } else if (field.name === 'article_category_id' || field.name === 'category_id') {
        payload[field.name] = value === '' || value === null || value === undefined ? null : Number(value);
      } else {
        if (value === '' && !field.required && formMode === 'create') continue;
        payload[field.name] = value === '' && !field.required ? null : value;
      }
    }

    try {
      const editing = formMode === 'edit' && editingRecord !== null;
      const path = editing ? `/admin/${resource}/${editingRecord.id}` : `/admin/${resource}`;
      await apiRequest(path, {
        method: editing ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      });
      closeForm();
      setPage(1);
      setSortBy('id');
      setSortOrder('desc');
      setRefreshVersion((version) => version + 1);
      apiRequest<{ data: ContentResource[] }>(contentResourcesEndpoint)
        .then(({ data }) => setResources(data))
        .catch((error: unknown) => addToast('error', error instanceof Error ? error.message : text('به‌روزرسانی شمارندهٔ بخش‌ها ناموفق بود.', 'Failed to refresh section counts.')));
      addToast('success', formMode === 'edit'
        ? text('تغییرات رکورد ذخیره شد.', 'Record changes saved.')
        : text('رکورد جدید ثبت شد.', 'New record created.'));
      await refreshPublicContent();
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('ذخیرهٔ اطلاعات ناموفق بود.', 'Failed to save the record.'));
    }
  };

  const remove = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/admin/${resource}/${deleteTarget.id}`, { method: 'DELETE' });
      setDeleteTarget(null);
      setRefreshVersion((version) => version + 1);
      apiRequest<{ data: ContentResource[] }>(contentResourcesEndpoint)
        .then(({ data }) => setResources(data))
        .catch((error: unknown) => addToast('error', error instanceof Error ? error.message : text('به‌روزرسانی شمارندهٔ بخش‌ها ناموفق بود.', 'Failed to refresh section counts.')));
      addToast('success', text('رکورد حذف شد.', 'Record deleted.'));
      await refreshPublicContent();
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('حذف رکورد ناموفق بود.', 'Failed to delete the record.'));
    } finally {
      setDeleting(false);
    }
  };

  const bulkDelete = async () => {
    if (selectedRecordIds.length === 0 || !['articles', 'machinery'].includes(resource)) return;
    setBulkBusy(true);
    try {
      await apiRequest(`/admin/${resource}/bulk`, {
        method: 'DELETE',
        body: JSON.stringify({ ids: selectedRecordIds }),
      });
      setSelectedRecordIds([]);
      setBulkDeleteOpen(false);
      setPage(1);
      setRefreshVersion((version) => version + 1);
      apiRequest<{ data: ContentResource[] }>(contentResourcesEndpoint)
        .then(({ data }) => setResources(data))
        .catch((error: unknown) => addToast('error', error instanceof Error ? error.message : text('به‌روزرسانی شمارندهٔ بخش‌ها ناموفق بود.', 'Failed to refresh section counts.')));
      addToast('success', text('رکوردهای انتخاب‌شده حذف شدند.', 'Selected records were deleted.'));
      await refreshPublicContent();
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('حذف گروهی رکوردها ناموفق بود.', 'Failed to delete selected records.'));
    } finally {
      setBulkBusy(false);
    }
  };

  const setSelectedArticlesPublished = async (published: boolean) => {
    if (selectedRecordIds.length === 0 || resource !== 'articles') return;
    setBulkBusy(true);
    try {
      await apiRequest('/admin/articles/bulk', {
        method: 'PATCH',
        body: JSON.stringify({ ids: selectedRecordIds, published }),
      });
      setSelectedRecordIds([]);
      setPage(1);
      setRefreshVersion((version) => version + 1);
      addToast('success', published
        ? text('مقالات انتخاب‌شده منتشر شدند.', 'Selected articles were published.')
        : text('انتشار مقالات انتخاب‌شده لغو شد.', 'Selected articles were unpublished.'));
      await refreshPublicContent();
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('به‌روزرسانی گروهی مقالات ناموفق بود.', 'Failed to update selected articles.'));
    } finally {
      setBulkBusy(false);
    }
  };

  const renderValue = (record: ContentRecord, field: ContentField): React.ReactNode => {
    const value = record[field.name];
    if (/(?:^|_)(?:image|logo|avatar|cover|thumbnail)(?:_(?:url|image))?$/i.test(field.name)) {
      return (
        <ZeroBrokenImage
          src={typeof value === 'string' && value.trim() ? value : undefined}
          alt={typeof (isEnglish ? record.title_en : record.title_fa) === 'string'
            ? String(isEnglish ? record.title_en : record.title_fa)
            : isEnglish ? field.label_en || field.label_fa : field.label_fa}
          className="h-12 w-16 rounded-lg border border-(--theme-border) object-cover"
        />
      );
    }
    if (field.type === 'boolean') {
      const enabled = Boolean(value);
      return (
        <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${enabled
          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
          : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'}`}>
          {isEnglish ? enabled ? 'Active' : 'Inactive' : enabled ? 'فعال' : 'غیرفعال'}
        </span>
      );
    }
    if (field.type === 'select') {
      const option = field.options?.find((item) => item.value === String(value));
      if (option) {
        const label = isEnglish ? option.label_en || option.label_fa : option.label_fa;
        return <span className="block max-w-[20rem] truncate" title={label}>{label}</span>;
      }
    }
    return <span className="block max-w-[20rem] truncate" title={printableValue(value, isEnglish)}>{printableValue(value, isEnglish)}</span>;
  };

  const getPublicPath = (record?: ContentRecord): string | null => {
    if (resource !== 'banners' || !record) return selectedResource?.public_path ?? null;
    const paths: Record<string, string> = {
      landing_mid: '/#home-spotlight',
      home: '/#home-spotlight',
      home_before_performance: '/#home-performance',
      home_after_performance: '/#home-performance',
      home_after_capabilities: '/#home-capabilities',
      home_after_products: '/#home-products',
      home_after_spotlight: '/#home-spotlight',
      home_after_projects: '/#home-projects',
      home_after_partners: '/#home-partners',
      home_after_news: '/#home-news',
      projects_top: '/projects#projects-list',
      services_bottom: '/services#services-list',
    };
    return paths[String(record.placement)] ?? selectedResource?.public_path ?? null;
  };

  const recordActions = (record: ContentRecord) => {
    const publicPath = getPublicPath(record);
    return (
      <div className="flex items-center justify-end gap-2">
        {publicPath && (
          <Link
            to={publicPath}
            target="_blank"
            rel="noreferrer"
            className="rounded-lg p-2 text-(--theme-text-muted) transition hover:bg-(--theme-surface-muted) hover:text-(--theme-primary-ink)"
            aria-label={text('مشاهدهٔ بخش رکورد در سایت', 'View record section on the site')}
            title={text('مشاهده در سایت', 'View on site')}
          >
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        )}
        <button
          type="button"
          onClick={() => openDuplicate(record)}
          className="rounded-lg p-2 text-slate-500 transition hover:bg-indigo-50 hover:text-indigo-700 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-300"
          aria-label={isEnglish ? 'Duplicate record' : 'ساخت رکورد مشابه'}
          title={isEnglish ? 'Duplicate this record' : 'کپی و ساخت رکورد مشابه'}
        >
          <CopyPlus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => openEdit(record)}
          className="rounded-lg p-2 text-(--theme-text-muted) transition hover:bg-(--theme-surface-muted) hover:text-(--theme-primary-ink)"
          aria-label={isEnglish ? 'Edit record' : 'ویرایش رکورد'}
          title={isEnglish ? 'Edit' : 'ویرایش'}
        >
          <Pencil className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => setDeleteTarget(record)}
          className="rounded-lg p-2 text-red-600 transition hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40 dark:hover:text-red-300"
          aria-label={isEnglish ? 'Delete record' : 'حذف رکورد'}
          title={isEnglish ? 'Delete' : 'حذف'}
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    );
  };

  const recordColumns: Column<ContentRecord>[] = [
    {
      key: 'id',
      hideable: false,
      header: 'شناسه',
      sortKey: 'id',
      className: 'whitespace-nowrap',
      render: (record) => <span className="font-mono text-xs text-(--theme-text-muted)">#{record.id}</span>,
    },
    ...[...tableFields].sort((a, b) => {
      const priority = (name: string) => (
        (resource === 'articles' && name === 'cover_image')
        || (resource === 'machinery' && name === 'image_url')
      ) ? 0 : 1;
      if (priority(a.name) !== priority(b.name)) return priority(a.name) - priority(b.name);
      return 0;
    }).map((field) => ({
      key: field.name,
      hideable: true,
      header: ['cover_image', 'image_url'].includes(field.name)
        ? (isEnglish ? 'Image' : 'تصویر')
        : (isEnglish ? field.label_en || field.label_fa : field.label_fa),
      sortKey: field.type === 'json' || field.type === 'textarea' ? undefined : field.name,
      className: 'min-w-[140px]',
      render: (record: ContentRecord) => renderValue(record, field),
    })),
    {
      key: 'actions',
      header: 'عملیات',
      align: 'end',
      className: 'whitespace-nowrap',
      render: recordActions,
    },
  ];

  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      {embedded ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--theme-border) px-1 pb-3">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-(--theme-text)">
              {isEnglish ? selectedResource?.label_en || selectedResource?.label_fa : selectedResource?.label_fa}
            </h2>
            <p className="mt-1 text-xs text-(--theme-text-muted)">
              {isEnglish ? selectedResource?.description_en || selectedResource?.description_fa : selectedResource?.description_fa}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {getPublicPath() && resource !== 'banners' && (
              <Link
                to={getPublicPath()!}
                target="_blank"
                rel="noreferrer"
                aria-label={isEnglish ? 'View on site' : 'مشاهده در سایت'}
                title={isEnglish ? 'View on site' : 'مشاهده در سایت'}
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-(--theme-border) bg-(--theme-surface) p-3 text-(--theme-text) transition hover:border-(--theme-primary)/40 hover:bg-(--theme-surface-muted) hover:text-(--theme-primary-ink)"
              >
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}
            {selectedResource?.related_admin_path && (
              <Link
                to={selectedResource.related_admin_path}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-(--theme-border) bg-(--theme-surface) px-3.5 py-2 text-xs font-bold text-(--theme-text) transition hover:border-(--theme-primary)/40 hover:bg-(--theme-surface-muted) hover:text-(--theme-primary-ink)"
              >
                {['articles', 'machinery'].includes(selectedResource.key)
                  ? (isEnglish ? 'Categories' : 'دسته‌بندی')
                  : (isEnglish ? 'Title & background settings' : 'تنظیمات عنوان و پس‌زمینه')}
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
            <button
              type="button"
              onClick={openCreate}
              disabled={!resource || loadingSchema || fields.length === 0}
              aria-label={`${isEnglish ? 'Add' : 'افزودن'} ${isEnglish ? selectedResource?.label_en || selectedResource?.label_fa || 'record' : selectedResource?.label_fa || 'رکورد'}`}
              title={`${isEnglish ? 'Add' : 'افزودن'} ${isEnglish ? selectedResource?.label_en || selectedResource?.label_fa || 'record' : selectedResource?.label_fa || 'رکورد'}`}
              className="inline-flex h-11 min-h-11 w-11 items-center justify-center rounded-xl bg-(--theme-btn-bg) p-0 text-(--theme-btn-text) shadow-sm transition hover:bg-(--theme-btn-hover) disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <AdminPageHeader
          icon={pageIcon}
          eyebrow="Content workspace"
          title={isEnglish ? pageTitleEn : pageTitle}
          description={isEnglish ? pageDescriptionEn : pageDescription}
          actionsPlacement={lockedResource ? 'left' : 'default'}
          actions={(
          <div className={`flex w-full items-end gap-3 lg:w-auto ${lockedResource ? '' : 'lg:min-w-104'}`}>
            {!lockedResource ? (
              <SearchableSelect
                label={isEnglish ? 'Content section' : 'بخش محتوا'}
                options={availableResources.map((item) => ({
                value: item.key,
                label: isEnglish ? item.label_en || item.label_fa : item.label_fa,
                sublabel: `${isEnglish ? item.label_fa : item.label_en} · ${item.count.toLocaleString(isEnglish ? 'en-US' : 'fa-IR')}`,
                }))}
                value={resource}
                placeholder={loadingResources
                  ? isEnglish ? 'Loading sections...' : 'در حال دریافت بخش‌ها...'
                  : isEnglish ? 'No section selected' : 'بدون انتخاب'}
                allowClear
                onChange={(value) => {
                  setResource(value);
                  setSelectedRecordIds([]);
                  setFields([]);
                  setVisibleColumns([]);
                  setPage(1);
                  setSearchInput('');
                  setSearch('');
                  setSortBy('id');
                  setSortOrder('desc');
                  setFormMode(null);
                }}
                disabled={loadingResources || availableResources.length === 0}
                className="flex-1"
              />
            ) : null}
            <div className="flex shrink-0 items-center gap-2">
              {getPublicPath() && resource !== 'banners' && (
                <Link
                  to={getPublicPath()!}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={isEnglish ? 'View on site' : 'مشاهده در سایت'}
                  title={isEnglish ? 'View on site' : 'مشاهده در سایت'}
                  className="inline-flex min-h-11 items-center justify-center rounded-xl border border-(--theme-border) bg-(--theme-surface) p-3 text-(--theme-text) transition hover:border-(--theme-primary)/40 hover:bg-(--theme-surface-muted) hover:text-(--theme-primary-ink)"
                >
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              )}
              {selectedResource?.related_admin_path && (
                <Link
                  to={selectedResource.related_admin_path}
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-(--theme-border) bg-(--theme-surface) px-3.5 py-2 text-xs font-bold text-(--theme-text) transition hover:border-(--theme-primary)/40 hover:bg-(--theme-surface-muted) hover:text-(--theme-primary-ink)"
                >
                  {['articles', 'machinery'].includes(selectedResource.key)
                    ? (isEnglish ? 'Categories' : 'دسته‌بندی')
                    : (isEnglish ? 'Title & background settings' : 'تنظیمات عنوان و پس‌زمینه')}
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )}
              <button
                type="button"
                onClick={openCreate}
                disabled={!resource || loadingSchema || fields.length === 0}
                aria-label={embedded
                  ? `${isEnglish ? 'Add' : 'افزودن'} ${isEnglish ? selectedResource?.label_en || selectedResource?.label_fa || 'record' : selectedResource?.label_fa || 'رکورد'}`
                  : isEnglish ? 'Add record' : 'افزودن رکورد'}
                title={embedded
                  ? `${isEnglish ? 'Add' : 'افزودن'} ${isEnglish ? selectedResource?.label_en || selectedResource?.label_fa || 'record' : selectedResource?.label_fa || 'رکورد'}`
                  : isEnglish ? 'Add record' : 'افزودن رکورد'}
                className="inline-flex h-11 min-h-11 w-11 items-center justify-center rounded-xl bg-(--theme-btn-bg) p-0 text-(--theme-btn-text) shadow-sm transition hover:bg-(--theme-btn-hover) disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>
          )}
        />
      )}

      {loadingResources ? (
        <div className="rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-12 text-center shadow-(--theme-card-shadow)">
          <InlineLoader label={isEnglish ? 'Loading content sections...' : 'در حال دریافت بخش‌های محتوا...'} />
        </div>
      ) : resources.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-(--theme-border-strong) bg-(--theme-card-surface) p-12 text-center shadow-(--theme-card-shadow)">
          <Database className="mx-auto h-8 w-8 text-(--theme-text-muted)" />
          <p className="mt-3 font-semibold text-(--theme-text)">
            {isEnglish ? 'No content sections are available.' : 'بخشی برای مدیریت در دسترس نیست.'}
          </p>
        </div>
      ) : (
        !resource ? (
          <div className="rounded-2xl border border-dashed border-(--theme-border-strong) bg-(--theme-card-surface) p-12 text-center shadow-(--theme-card-shadow)">
            <Database className="mx-auto h-8 w-8 text-(--theme-text-muted)" />
            <p className="mt-3 font-semibold text-(--theme-text)">
              {isEnglish ? 'Select a content section to display records.' : 'برای نمایش رکوردها یک بخش محتوا را انتخاب کنید.'}
            </p>
          </div>
        ) : (
        <>
          <DataTable
            data={records}
            columns={recordColumns}
            visibleColumnKeys={visibleColumns}
            onVisibleColumnKeysChange={setVisibleColumns}
            columnVisibilityKey={`content-records-${resource}`}
            rowKey={(record) => record.id}
            selectedRowKeys={selectedRecordIds}
            onSelectedRowKeysChange={['articles', 'machinery'].includes(resource)
              ? (keys) => setSelectedRecordIds(keys.map(Number))
              : undefined}
            selectionColumnHideable={false}
            selectionLabel={(record) => `${text('انتخاب رکورد', 'Select record')} ${record.id}`}
            selectAllLabel={text('انتخاب رکوردهای این صفحه', 'Select records on this page')}
            actions={selectedRecordIds.length > 0 && ['articles', 'machinery'].includes(resource) ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-(--theme-text-muted)">
                  {text(`${selectedRecordIds.length} رکورد انتخاب شده`, `${selectedRecordIds.length} records selected`)}
                </span>
                {resource === 'articles' && (
                  <>
                    <button type="button" disabled={bulkBusy} onClick={() => void setSelectedArticlesPublished(true)} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-(--theme-border) px-3 py-1.5 text-xs font-semibold text-(--theme-text) hover:bg-(--theme-surface-muted) disabled:opacity-50">
                      <Eye className="h-4 w-4" />
                      {text('انتشار', 'Publish')}
                    </button>
                    <button type="button" disabled={bulkBusy} onClick={() => void setSelectedArticlesPublished(false)} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-(--theme-border) px-3 py-1.5 text-xs font-semibold text-(--theme-text) hover:bg-(--theme-surface-muted) disabled:opacity-50">
                      <EyeOff className="h-4 w-4" />
                      {text('لغو انتشار', 'Unpublish')}
                    </button>
                  </>
                )}
                <button type="button" disabled={bulkBusy} onClick={() => setBulkDeleteOpen(true)} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950/40">
                  <Trash2 className="h-4 w-4" />
                  {text('حذف انتخاب‌شده‌ها', 'Delete selected')}
                </button>
              </div>
            ) : null}
            tableLabel={isEnglish ? selectedResource?.label_en || selectedResource?.label_fa : selectedResource?.label_fa}
            pageSize={perPage}
            pageSizeOptions={[5, 10, 20, 50]}
            onPageSizeChange={(size) => {
              setPerPage(size);
              setPage(1);
            }}
            currentPage={page}
            lastPage={lastPage}
            total={total}
            onPageChange={setPage}
            searchValue={searchInput}
            onSearchChange={(value) => {
              setSelectedRecordIds([]);
              setSearchInput(value);
            }}
            searchPlaceholder={isEnglish ? 'Search all text fields...' : 'جست‌وجوی سریع در همهٔ فیلدهای متنی...'}
            searchLabel={isEnglish ? 'Search records' : 'جست‌وجو در رکوردها'}
            sortBy={sortBy}
            sortDirection={sortOrder}
            onSortChange={(field, direction) => {
              setSortBy(field);
              setSortOrder(direction);
              setPage(1);
            }}
            loading={loadingRecords || loadingSchema}
            emptyText={(
              <div>
                <Database className="mx-auto h-8 w-8 text-(--theme-text-muted)" />
                <p className="mt-3 text-sm font-semibold text-(--theme-text-muted)">
                  {search
                    ? isEnglish ? 'No records match this search.' : 'رکوردی با این عبارت پیدا نشد.'
                    : isEnglish ? 'No records have been added yet.' : 'هنوز رکوردی ثبت نشده است.'}
                </p>
                {!search && (
                  <button type="button" onClick={openCreate} className="mt-3 text-xs font-bold text-(--theme-link) hover:underline">
                    {isEnglish ? 'Add the first record' : 'افزودن اولین رکورد'}
                  </button>
                )}
              </div>
            )}
            mobileRenderer={(record, visibleColumnKeys) => {
              const visibleFieldNames = new Set(visibleColumnKeys);
              const recordTitle = primaryField
                ? printableValue(record[primaryField.name], isEnglish)
                : `${isEnglish ? 'Record' : 'رکورد'} ${record.id}`;
              const imageLabel = featuredImageField
                ? (isEnglish ? featuredImageField.label_en || featuredImageField.label_fa : featuredImageField.label_fa)
                : '';
              const rawImageAlt = isEnglish ? record.title_en : record.title_fa;
              const imageAlt = typeof rawImageAlt === 'string' && rawImageAlt.trim() ? rawImageAlt : imageLabel;

              return (
                <AdminMobileRecordCard
                  title={recordTitle}
                  subtitle={`${isEnglish ? 'ID' : 'شناسه'}: ${record.id}`}
                  image={featuredImageField && visibleFieldNames.has(featuredImageField.name) && (
                    <ZeroBrokenImage
                      src={typeof record[featuredImageField.name] === 'string'
                        ? String(record[featuredImageField.name])
                        : undefined}
                      alt={imageAlt}
                      className="h-full w-full object-cover"
                    />
                  )}
                  actions={recordActions(record)}
                  fields={fields
                    .filter((field) => (
                      field.name !== primaryField?.name
                      && field.name !== featuredImageField?.name
                      && visibleFieldNames.has(field.name)
                    ))
                    .map((field) => ({
                      key: field.name,
                      label: isEnglish ? field.label_en || field.label_fa : field.label_fa,
                      value: renderValue(record, field),
                    }))}
                />
              );
            }}
          />
        </>
        )
      )}

      <TabbedFormModal
        open={formMode !== null}
        onClose={closeForm}
        title={`${isEnglish
          ? formMode === 'edit' ? 'Edit record' : isDuplicating ? 'Duplicate record' : 'Add record'
          : formMode === 'edit' ? 'ویرایش رکورد' : isDuplicating ? 'ساخت رکورد مشابه' : 'افزودن رکورد'} · ${
          isEnglish ? selectedResource?.label_en || selectedResource?.label_fa : selectedResource?.label_fa ?? ''
        }`}
        tabs={formTabs}
        onSubmit={handleSubmit(save)}
        submitLabel={isEnglish
          ? formMode === 'edit' ? 'Save changes' : 'Save record'
          : formMode === 'edit' ? 'ذخیرهٔ تغییرات' : 'ثبت رکورد'}
        saving={isSubmitting}
        disabled={fields.length === 0 || detailLoading}
      >
        {detailLoading ? (
          <div className="py-10 text-center">
            <InlineLoader label={isEnglish ? 'Loading record details...' : 'در حال دریافت جزئیات رکورد...'} />
          </div>
        ) : (
        <>
          {isDuplicating && (
            <p className="text-xs text-(--theme-text-muted)">
              {text('در حالت ساخت مشابه، شناسه‌های یکتای خالی‌شده را وارد کنید.', 'When duplicating, enter values for any unique fields that were cleared.')}
            </p>
          )}

          {fields.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              {text('ساختار فیلدهای این بخش در دسترس نیست.', 'The field definition for this section is unavailable.')}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {fields.map((field) => {
                const isMediaField = field.type === 'string' && /(image|logo|avatar|media|cover|file|document|catalog|attachment)/i.test(field.name);
                const currentMediaValue = isMediaField ? String(watch(field.name) ?? '') : '';
                const isDocumentField = /(file|document|catalog|attachment)/i.test(field.name);
                const currentColorValue = String(watch(field.name) ?? '');
                const colorInputValue = /^#[\da-f]{6}$/i.test(currentColorValue) ? currentColorValue : '#b91c1c';
                const fullWidth = field.type === 'textarea' || field.type === 'richtext' || field.type === 'json' || isMediaField;
                return (
                  <TabbedFormPanel key={field.name} id={getContentFormTab(field)}>
                  <div className={`min-w-0 space-y-1.5 ${fullWidth ? 'sm:col-span-2' : ''}`}>
                    <label className="block space-y-1.5">
                      <span className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 text-xs font-bold text-(--theme-text)">
                        <span>
                          {isEnglish ? field.label_en || field.label_fa : field.label_fa}
                          {field.required ? ' *' : ''}
                        </span>
                      </span>
                      {field.type === 'boolean' ? (
                        <span className="flex min-h-11 items-center gap-3 rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 text-(--theme-input-text)">
                          <input type="checkbox" {...register(field.name)} className="h-4 w-4 accent-(--theme-primary)" />
                          <span className="text-sm font-medium">فعال / Active</span>
                        </span>
                      ) : field.type === 'select' ? (
                        <>
                          <SearchableSelect
                            ariaLabel={isEnglish ? field.label_en || field.label_fa : field.label_fa}
                            value={String(watch(field.name) ?? '')}
                            onChange={(value) => setValue(field.name, value, { shouldDirty: true, shouldValidate: true })}
                            options={[
                              ...((!field.required || field.name === 'article_category_id')
                                ? [{ value: '', label: isEnglish ? 'Select' : 'انتخاب کنید' }]
                                : []),
                              ...(field.options ?? []).map((option) => ({
                                value: option.value,
                                label: isEnglish ? option.label_en || option.label_fa : option.label_fa,
                              })),
                            ]}
                            allowClear={!field.required}
                          />
                          <input type="hidden" {...register(field.name)} value={String(watch(field.name) ?? '')} />
                        </>
                      ) : field.type === 'richtext' ? (
                        <RichTextEditor
                          value={String(watch(field.name) ?? '')}
                          onChange={(value) => setValue(field.name, value, { shouldDirty: true, shouldValidate: true })}
                        />
                      ) : field.type === 'date' || field.type === 'datetime' || field.type === 'jalali-date' ? (
                        <div className={field.type === 'datetime' ? 'grid gap-2 sm:grid-cols-[minmax(0,1fr)_8rem]' : ''}>
                          <PersianDatePicker
                            value={String(watch(field.name) ?? '').split('T')[0]}
                            onChange={(date) => {
                              const current = String(watch(field.name) ?? '');
                              const time = field.type === 'datetime' ? current.split('T')[1] || '00:00' : '';
                              setValue(field.name, field.type === 'datetime' ? `${date}T${time}` : date, { shouldDirty: true, shouldValidate: true });
                            }}
                          />
                          {field.type === 'datetime' && (
                            <input
                              type="time"
                              value={String(watch(field.name) ?? '').split('T')[1] || ''}
                              onChange={(event) => {
                                const date = String(watch(field.name) ?? '').split('T')[0] || '';
                                setValue(field.name, `${date}T${event.target.value}`, { shouldDirty: true, shouldValidate: true });
                              }}
                              aria-label={text('زمان انتشار', 'Publication time')}
                              className="h-11 w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 text-sm text-(--theme-input-text)"
                            />
                          )}
                        </div>
                      ) : field.type === 'textarea' || field.type === 'json' ? (
                        <textarea
                          rows={field.type === 'json' ? 8 : 4}
                          dir={field.type === 'json' ? 'ltr' : undefined}
                          spellCheck={field.type !== 'json'}
                          {...register(field.name)}
                          placeholder={field.type === 'json' ? '{\n  \n}' : ''}
                          className="w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2.5 text-sm font-normal text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary) focus:ring-2 focus:ring-(--theme-primary)/15"
                        />
                      ) : field.type === 'color' ? (
                        <span className="flex h-11 items-center gap-2 rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-2">
                          <input
                            type="color"
                            value={colorInputValue}
                            onChange={(event) => setValue(field.name, event.target.value, { shouldDirty: true, shouldValidate: true })}
                            aria-label={text('انتخاب رنگ', 'Select color')}
                            className="h-8 w-10 cursor-pointer rounded border-0 bg-transparent p-0"
                          />
                          <input
                            type="text"
                            dir="ltr"
                            {...register(field.name)}
                            className="h-9 min-w-0 flex-1 bg-transparent px-2 text-sm text-(--theme-input-text) outline-none"
                          />
                        </span>
                      ) : field.name === 'icon' && field.type === 'string' ? (
                        <IconPicker
                          label={isEnglish ? field.label_en || field.label_fa : field.label_fa}
                          value={String(watch(field.name) ?? '')}
                          onChange={(icon) => setValue(field.name, icon, { shouldDirty: true, shouldValidate: true })}
                        />
                      ) : isMediaField ? (
                        <MediaUrlField
                          label={isEnglish ? field.label_en || field.label_fa : field.label_fa}
                          value={currentMediaValue}
                          onChange={(url) => setValue(field.name, url, { shouldDirty: true, shouldValidate: true })}
                          folder={resource}
                          accept={isDocumentField ? '.pdf,.doc,.docx,.xls,.xlsx,.zip' : '.png,.jpg,.jpeg,.webp,.gif,.svg,.mp4,.webm'}
                          placeholder="/storage/"
                        />
                      ) : (
                        <input
                          type={field.type === 'number' ? 'number' : 'text'}
                          {...register(field.name)}
                          className="h-11 w-full rounded-xl border border-(--theme-input-border) bg-(--theme-input-bg) px-3 text-sm font-normal text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none transition focus:border-(--theme-primary) focus:ring-2 focus:ring-(--theme-primary)/15"
                        />
                      )}
                    </label>

                    {errors[field.name]?.message && (
                      <span role="alert" className="block text-xs text-red-600 dark:text-red-400">{String(errors[field.name]?.message)}</span>
                    )}
                  </div>
                  </TabbedFormPanel>
                );
              })}
            </div>
          )}

        </>
        )}
      </TabbedFormModal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void remove()}
        title={isEnglish ? 'Delete record' : 'حذف رکورد'}
        message={isEnglish
          ? 'This record will be removed from the public list. Deletion is blocked if other data depends on it. Continue?'
          : 'این رکورد از فهرست عمومی حذف می‌شود. در صورت وابستگی اطلاعات دیگر، سامانه اجازهٔ حذف نمی‌دهد. ادامه می‌دهید؟'}
        confirmLabel={isEnglish ? 'Delete record' : 'حذف رکورد'}
        loading={deleting}
      />
      <ConfirmDialog
        open={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={() => void bulkDelete()}
        title={isEnglish ? 'Delete selected records' : 'حذف رکوردهای انتخاب‌شده'}
        message={text(
          `${selectedRecordIds.length} رکورد انتخاب‌شده به‌صورت نرم حذف خواهند شد. ادامه می‌دهید؟`,
          `${selectedRecordIds.length} selected records will be soft-deleted. Continue?`,
        )}
        confirmLabel={isEnglish ? 'Delete selected' : 'حذف انتخاب‌شده‌ها'}
        loading={bulkBusy}
      />
    </div>
  );
};
