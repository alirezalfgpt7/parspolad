import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ClipboardList, CopyPlus, Files, FolderKanban, Images, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import type { Project, ProjectCategory, ProjectStatus } from '../../types/index.ts';
import { ColorPicker } from '../../components/ui/ColorPicker.tsx';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog.tsx';
import { DataTable, type Column } from '../../components/ui/DataTable.tsx';
import { AdminMobileRecordCard } from '../../components/admin/AdminMobileRecordCard.tsx';
import { MediaUrlField } from '../../components/ui/MediaUrlField.tsx';
import { Modal } from '../../components/ui/Modal.tsx';
import { Pagination } from '../../components/ui/Pagination.tsx';
import { SearchableSelect } from '../../components/ui/SearchableSelect.tsx';
import { ZeroBrokenImage } from '../../components/ui/ZeroBrokenImage.tsx';
import { z } from 'zod';
import { AdminPageHeader } from '../../components/admin/AdminPageHeader.tsx';
import { TabbedFormModal, TabbedFormPanel } from '../../components/admin/TabbedFormModal.tsx';
import { Link } from 'react-router-dom';
import { localizedText } from '../../utils/i18n.ts';

const projectFormSchema = z.object({
  slug: z.string().max(160).nullish(),
  title_fa: z.string().trim().min(1, 'عنوان فارسی پروژه الزامی است.').max(255),
  title_en: z.string().trim().min(1, 'عنوان انگلیسی پروژه الزامی است.').max(255),
  category_id: z.number().int().positive('دسته‌بندی پروژه را انتخاب کنید.'),
  client_name_fa: z.string().trim().min(1, 'نام کارفرما الزامی است.').max(255),
  client_name_en: z.string().trim().min(1, 'نام انگلیسی کارفرما الزامی است.').max(255),
  contract_number: z.string().trim().min(1, 'شماره قرارداد الزامی است.').max(120),
  contract_type_fa: z.string().max(120).nullish(),
  contract_type_en: z.string().max(120).nullish(),
  location_fa: z.string().max(200).nullish(),
  location_en: z.string().max(200).nullish(),
  year: z.number().int().min(1348).max(1450),
  status: z.enum(['completed', 'in_progress', 'planned', 'contracted']),
  summary_fa: z.string().trim().min(1, 'خلاصه پروژه الزامی است.'),
  summary_en: z.string().nullish(),
  description_fa: z.string().nullish(),
  description_en: z.string().nullish(),
  cover_image: z.string().trim().min(1, 'تصویر کاور پروژه الزامی است.').max(255),
  images: z.array(z.string().trim().min(1).max(500)).optional(),
  videos: z.array(z.string().trim().min(1).max(500)).optional(),
  documents: z.array(z.object({
    title_fa: z.string().trim().min(1, 'عنوان فارسی مدرک الزامی است.').max(255),
    title_en: z.string().trim().min(1, 'عنوان انگلیسی مدرک الزامی است.').max(255),
    file_url: z.string().trim().min(1, 'فایل مدرک را انتخاب کنید.').max(500),
    file_type: z.string().max(20).optional(),
    requires_auth: z.boolean().optional(),
  })).optional(),
  is_featured: z.boolean().optional(),
});
const categoryFormSchema = z.object({
  slug: z.string().trim().min(1).max(120),
  name_fa: z.string().trim().min(1, 'نام فارسی دسته الزامی است.').max(255),
  name_en: z.string().trim().min(1, 'نام انگلیسی دسته الزامی است.').max(255),
  icon: z.string().max(80).nullish(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'رنگ دسته باید کد HEX معتبر باشد.'),
  description_fa: z.string().nullish(),
});

interface PaginatedResponse<T> {
  data: T[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

type ProjectListRow = Pick<
  Project,
  'id' | 'slug' | 'title_fa' | 'title_en' | 'category_id' | 'category' | 'client_name_fa' | 'client_name_en' |
  'contract_number' | 'year' | 'status' | 'cover_image'
>;

const PROJECT_PAGE_SIZES = [5, 10, 20, 50] as const;
const CATEGORY_PAGE_SIZE = 8;

export const ProjectsAdminPage: React.FC = () => {
  const { addToast, fetchBootstrap, language } = useAppStore();
  const isEnglish = language === 'en';
  const text = (persian: string, english: string) => isEnglish ? english : persian;
  const projectStatusOptions: Array<{ value: ProjectStatus; label: string }> = [
    { value: 'in_progress', label: text('در حال اجرا', 'In progress') },
    { value: 'completed', label: text('تکمیل‌شده', 'Completed') },
    { value: 'contracted', label: text('منعقدشده', 'Contracted') },
    { value: 'planned', label: text('برنامه‌ریزی‌شده', 'Planned') },
  ];
  const [projects, setProjects] = useState<ProjectListRow[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [projectTotal, setProjectTotal] = useState(0);
  const [perPage, setPerPage] = useState<number>(10);
  const [projectSearch, setProjectSearch] = useState('');
  const [appliedProjectSearch, setAppliedProjectSearch] = useState('');
  const [projectSortBy, setProjectSortBy] = useState('year');
  const [projectSortOrder, setProjectSortOrder] = useState<'asc' | 'desc'>('desc');
  const [projectRefresh, setProjectRefresh] = useState(0);
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<ProjectCategory[]>([]);
  const [categoryOptions, setCategoryOptions] = useState<ProjectCategory[]>([]);
  const [categorySelectSearch, setCategorySelectSearch] = useState('');
  const [appliedCategorySelectSearch, setAppliedCategorySelectSearch] = useState('');
  const [categoryOptionsLoading, setCategoryOptionsLoading] = useState(false);
  const [categoryPage, setCategoryPage] = useState(1);
  const [categoryLastPage, setCategoryLastPage] = useState(1);
  const [categoryTotal, setCategoryTotal] = useState(0);
  const [categorySearch, setCategorySearch] = useState('');
  const [appliedCategorySearch, setAppliedCategorySearch] = useState('');
  const [categoryRefresh, setCategoryRefresh] = useState(0);
  const [categoriesExpanded, setCategoriesExpanded] = useState(false);
  const [categoryLoading, setCategoryLoading] = useState(false);
  const [editing, setEditing] = useState<Partial<Project> | null>(null);
  const [editingLoading, setEditingLoading] = useState(false);
  const [catModal, setCatModal] = useState<Partial<ProjectCategory> | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deletingProject, setDeletingProject] = useState(false);
  const [selectedProjectIds, setSelectedProjectIds] = useState<number[]>([]);
  const [bulkProjectStatus, setBulkProjectStatus] = useState<ProjectStatus>('in_progress');
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);
  const projectEditRequest = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const nextSearch = projectSearch.trim();
      if (nextSearch !== appliedProjectSearch) setPage(1);
      setAppliedProjectSearch(nextSearch);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [projectSearch, appliedProjectSearch]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const params = new URLSearchParams({
      page: String(page),
      per_page: String(perPage),
      sort_by: projectSortBy,
      sort_order: projectSortOrder,
    });
    if (appliedProjectSearch) params.set('q', appliedProjectSearch);

    setLoading(true);
    apiRequest<PaginatedResponse<ProjectListRow>>(`/admin/projects?${params.toString()}`, { signal: controller.signal })
      .then((response) => {
        if (!active) return;
        if (page > response.meta.last_page) {
          setPage(Math.max(1, response.meta.last_page));
          return;
        }
        setProjects(response.data);
        setLastPage(response.meta.last_page);
        setProjectTotal(response.meta.total);
      })
      .catch((error: unknown) => {
        if (active) addToast('error', error instanceof Error ? error.message : 'بارگذاری پروژه‌ها ناموفق بود.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [page, perPage, appliedProjectSearch, projectSortBy, projectSortOrder, projectRefresh, addToast]);

  useEffect(() => {
    const timer = window.setTimeout(() => setAppliedCategorySearch(categorySearch.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [categorySearch]);

  useEffect(() => {
    const timer = window.setTimeout(() => setAppliedCategorySelectSearch(categorySelectSearch.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [categorySelectSearch]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({
      page: String(categoryPage),
      per_page: String(CATEGORY_PAGE_SIZE),
    });
    if (appliedCategorySearch) params.set('search', appliedCategorySearch);

    setCategoryLoading(true);
    apiRequest<PaginatedResponse<ProjectCategory>>(`/admin/categories?${params.toString()}`)
      .then((response) => {
        if (!active) return;
        if (categoryPage > response.meta.last_page) {
          setCategoryPage(Math.max(1, response.meta.last_page));
          return;
        }
        setCategories(response.data);
        setCategoryLastPage(response.meta.last_page);
        setCategoryTotal(response.meta.total);
      })
      .catch((error: unknown) => {
        if (active) addToast('error', error instanceof Error ? error.message : 'بارگذاری دسته‌بندی‌ها ناموفق بود.');
      })
      .finally(() => {
        if (active) setCategoryLoading(false);
      });

    return () => {
      active = false;
    };
  }, [categoryPage, appliedCategorySearch, categoryRefresh, addToast]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ page: '1', per_page: '30' });
    if (appliedCategorySelectSearch) params.set('search', appliedCategorySelectSearch);

    setCategoryOptionsLoading(true);
    apiRequest<PaginatedResponse<ProjectCategory>>(`/admin/categories?${params.toString()}`)
      .then((response) => {
        if (active) setCategoryOptions(response.data);
      })
      .catch((error: unknown) => {
        if (active) {
          setCategoryOptions([]);
          addToast('error', error instanceof Error ? error.message : 'بارگذاری گزینه‌های دسته‌بندی ناموفق بود.');
        }
      })
      .finally(() => {
        if (active) setCategoryOptionsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [appliedCategorySelectSearch, categoryRefresh, addToast]);

  const openProjectEditor = async (project: ProjectListRow) => {
    const requestId = ++projectEditRequest.current;
    setEditing(null);
    setEditingLoading(true);
    try {
      const response = await apiRequest<{ data: Project }>(`/admin/projects/${project.id}`);
      if (projectEditRequest.current === requestId) setEditing(response.data);
    } catch (error) {
      if (projectEditRequest.current === requestId) {
        addToast('error', error instanceof Error ? error.message : 'بارگذاری جزئیات پروژه ناموفق بود.');
      }
    } finally {
      if (projectEditRequest.current === requestId) setEditingLoading(false);
    }
  };

  const duplicateProject = async (project: ProjectListRow) => {
    const requestId = ++projectEditRequest.current;
    setEditing(null);
    setEditingLoading(true);
    try {
      const response = await apiRequest<{ data: Project }>(`/admin/projects/${project.id}`);
      if (projectEditRequest.current === requestId) {
        const privateDocuments = (response.data.documents ?? []).filter((document) => document.requires_auth);
        setEditing({
          ...response.data,
          id: undefined,
          slug: '',
          contract_number: '',
          documents: (response.data.documents ?? []).filter((document) => !document.requires_auth),
        });
        if (privateDocuments.length > 0) {
          addToast('info', text(
            'مدارک محدود به دسترسی در نسخهٔ جدید کپی نشدند؛ برای حفظ امنیت، آن‌ها را دوباره بارگذاری کنید.',
            'Restricted documents were not copied; re-upload them to preserve access controls.',
          ));
        }
      }
    } catch (error) {
      if (projectEditRequest.current === requestId) {
        addToast('error', error instanceof Error ? error.message : text('بارگذاری اطلاعات برای کپی پروژه ناموفق بود.', 'Failed to load project for duplication.'));
      }
    } finally {
      if (projectEditRequest.current === requestId) setEditingLoading(false);
    }
  };

  const closeProjectEditor = () => {
    projectEditRequest.current += 1;
    setEditing(null);
    setEditingLoading(false);
  };

  const saveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const formData = {
      ...editing,
      images: (editing.images || []).filter((image) => image.trim()),
      videos: (editing.videos || []).filter((video) => video.trim()),
      documents: (editing.documents || []).filter((document) =>
        document.title_fa?.trim() || document.title_en?.trim() || document.file_url?.trim(),
      ),
    };
    const parsed = projectFormSchema.safeParse(formData);
    if (!parsed.success) {
      addToast('error', parsed.error.issues[0]?.message ?? 'اطلاعات پروژه معتبر نیست.');
      return;
    }
    try {
      if (editing.id) {
        await apiRequest(`/admin/projects/${editing.id}`, { method: 'PUT', body: JSON.stringify({ ...editing, ...parsed.data }) });
      } else {
        await apiRequest('/admin/projects', { method: 'POST', body: JSON.stringify({ ...editing, ...parsed.data, standards: ['API 6A', 'ISO 9001'] }) });
      }
      setEditing(null);
      setProjectRefresh((current) => current + 1);
      addToast('success', 'پروژه ذخیره شد.');
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'خطا در ذخیره');
    }
  };

  const saveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catModal) return;
    const parsed = categoryFormSchema.safeParse(catModal);
    if (!parsed.success) {
      addToast('error', parsed.error.issues[0]?.message ?? 'اطلاعات دسته‌بندی معتبر نیست.');
      return;
    }
    try {
      if (catModal.id) {
        await apiRequest(`/admin/categories/${catModal.id}`, { method: 'PUT', body: JSON.stringify(parsed.data) });
      } else {
        await apiRequest('/admin/categories', { method: 'POST', body: JSON.stringify(parsed.data) });
      }
      setCatModal(null);
      setCategoryRefresh((current) => current + 1);
      await fetchBootstrap();
      addToast('success', 'دسته‌بندی فنی ذخیره شد.');
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : 'خطا در ذخیره دسته‌بندی');
    }
  };

  const confirmDeleteProject = async () => {
    if (deleteId === null) return;

    setDeletingProject(true);
    try {
      await apiRequest(`/admin/projects/${deleteId}`, { method: 'DELETE' });
      setDeleteId(null);
      setSelectedProjectIds((ids) => ids.filter((id) => id !== deleteId));
      setProjectRefresh((current) => current + 1);
      addToast('success', 'پروژه حذف شد.');
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : 'حذف پروژه ناموفق بود.');
    } finally {
      setDeletingProject(false);
    }
  };

  const refreshProjectPublicContent = async () => {
    try {
      await fetchBootstrap();
    } catch (error) {
      addToast('error', error instanceof Error
        ? text(`عملیات پروژه انجام شد، اما تازه‌سازی محتوای سایت ناموفق بود: ${error.message}`, `Project operation succeeded, but refreshing site content failed: ${error.message}`)
        : text('عملیات پروژه انجام شد، اما تازه‌سازی محتوای سایت ناموفق بود.', 'Project operation succeeded, but refreshing site content failed.'));
    }
  };

  const updateSelectedProjectStatus = async () => {
    if (selectedProjectIds.length === 0) return;
    setBulkBusy(true);
    try {
      await apiRequest('/admin/projects/bulk/status', {
        method: 'PATCH',
        body: JSON.stringify({ ids: selectedProjectIds, status: bulkProjectStatus }),
      });
      setSelectedProjectIds([]);
      setPage(1);
      setProjectRefresh((current) => current + 1);
      await refreshProjectPublicContent();
      addToast('success', text('وضعیت پروژه‌های انتخاب‌شده به‌روزرسانی شد.', 'Selected project statuses were updated.'));
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('به‌روزرسانی گروهی پروژه‌ها ناموفق بود.', 'Failed to update selected projects.'));
    } finally {
      setBulkBusy(false);
    }
  };

  const deleteSelectedProjects = async () => {
    if (selectedProjectIds.length === 0) return;
    setBulkBusy(true);
    try {
      await apiRequest('/admin/projects/bulk', {
        method: 'DELETE',
        body: JSON.stringify({ ids: selectedProjectIds }),
      });
      setSelectedProjectIds([]);
      setBulkDeleteOpen(false);
      setPage(1);
      setProjectRefresh((current) => current + 1);
      await refreshProjectPublicContent();
      addToast('success', text('پروژه‌های انتخاب‌شده حذف شدند.', 'Selected projects were deleted.'));
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('حذف گروهی پروژه‌ها ناموفق بود.', 'Failed to delete selected projects.'));
    } finally {
      setBulkBusy(false);
    }
  };

  const renderProjectActions = (project: ProjectListRow) => (
    <div className="flex items-center justify-end gap-2">
      <Link to={`/projects/${project.slug}`} target="_blank" rel="noreferrer" className="rounded-lg p-2 text-(--theme-text-muted) hover:bg-(--theme-surface-muted) hover:text-(--theme-primary-ink)" aria-label={`${text('مشاهده پروژه', 'View project')} ${localizedText(language, project.title_fa, project.title_en)}`} title={text('مشاهده در سایت', 'View on site')}>
        <ArrowUpRight className="h-4 w-4" />
      </Link>
      <button type="button" onClick={() => void duplicateProject(project)} className="rounded-lg p-2 text-(--theme-text-muted) hover:bg-indigo-50 hover:text-indigo-700 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-300" aria-label={`${text('ساخت نسخهٔ جدید از', 'Duplicate')} ${localizedText(language, project.title_fa, project.title_en)}`} title={text('کپی و ساخت پروژه مشابه', 'Duplicate project')}>
        <CopyPlus className="h-4 w-4" />
      </button>
      <button type="button" onClick={() => openProjectEditor(project)} className="rounded-lg p-2 text-(--theme-text-muted) hover:bg-(--theme-surface-muted) hover:text-(--theme-text)" aria-label={`${isEnglish ? 'Edit' : 'ویرایش'} ${localizedText(language, project.title_fa, project.title_en)}`}>
        <Pencil className="h-4 w-4" />
      </button>
      <button type="button" onClick={() => setDeleteId(project.id)} className="rounded-lg p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40" aria-label={`${isEnglish ? 'Delete' : 'حذف'} ${localizedText(language, project.title_fa, project.title_en)}`}>
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );

  const cols: Column<ProjectListRow>[] = [
    {
      key: 'image',
      header: isEnglish ? 'Project image' : 'تصویر پروژه',
      align: 'center',
      className: 'w-24',
      render: (p) => (
        <div className="mx-auto h-9 w-12 overflow-hidden rounded-md bg-(--theme-surface-muted)">
          <ZeroBrokenImage src={p.cover_image} alt={localizedText(language, p.title_fa, p.title_en)} className="h-full w-full object-cover" />
        </div>
      ),
    },
    {
      key: 'title',
      sortKey: isEnglish ? 'title_en' : 'title_fa',
      header: isEnglish ? 'Project title' : 'عنوان پروژه',
      className: 'min-w-[220px]',
      render: (p) => <span className="font-semibold text-(--theme-text)">{localizedText(language, p.title_fa, p.title_en)}</span>,
    },
    {
      key: 'category',
      hideable: true,
      header: isEnglish ? 'Technical category' : 'دسته فنی',
      className: 'min-w-[140px]',
      render: (p) => p.category ? (
        <span className="inline-flex max-w-48 items-center gap-2 rounded-full border border-(--theme-border) bg-(--theme-surface-muted) px-2.5 py-1 text-xs font-medium text-(--theme-text)">
          <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: p.category.color }} />
          <span className="truncate">{localizedText(language, p.category.name_fa, p.category.name_en)}</span>
        </span>
      ) : <span className="text-(--theme-text-muted)">{isEnglish ? 'Uncategorized' : 'بدون دسته'}</span>,
    },
    { key: 'client', sortKey: isEnglish ? 'client_name_en' : 'client_name_fa', hideable: true, header: isEnglish ? 'Client' : 'کارفرما', className: 'hidden md:table-cell', render: (p) => <span>{localizedText(language, p.client_name_fa, p.client_name_en)}</span> },
    { key: 'contract', sortKey: 'contract_number', hideable: true, header: isEnglish ? 'Contract number' : 'شماره قرارداد', className: 'hidden lg:table-cell', render: (p) => <span className="font-mono text-xs">{p.contract_number}</span> },
    { key: 'year', sortKey: 'year', hideable: true, header: isEnglish ? 'Year' : 'سال', className: 'hidden sm:table-cell', render: (p) => <span>{p.year}</span> },
    {
      key: 'actions',
      header: isEnglish ? 'Actions' : 'عملیات',
      align: 'end',
      className: 'whitespace-nowrap',
      render: renderProjectActions,
    },
  ];

  const projectCategoryOptions = [
    ...(editing?.category ? [editing.category] : []),
    ...categoryOptions.filter((category) => category.id !== editing?.category?.id),
  ].map((category) => ({
    value: String(category.id),
    label: localizedText(language, category.name_fa, category.name_en),
  }));

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={FolderKanban}
        eyebrow="Projects workspace"
        title="مدیریت پروژه‌ها"
        description="پروژه‌ها و دسته‌های فنی را جست‌وجو، مشاهده و مدیریت کنید."
        actions={(
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/admin/content-records?resource=categories"
              className="inline-flex items-center gap-1.5 rounded-lg border border-(--theme-border) bg-(--theme-surface) px-3 py-2 text-xs font-semibold text-(--theme-primary-ink) hover:bg-(--theme-surface-muted)"
            >
              <ArrowUpRight className="h-3.5 w-3.5" />
              <span>{text('دسته‌بندی‌ها', 'Categories')}</span>
            </Link>
            <button
              type="button"
              onClick={() => setEditing({ slug: `proj-${Date.now()}`, title_fa: '', title_en: '', category_id: categoryOptions[0]?.id || categories[0]?.id || 0, client_name_fa: '', client_name_en: '', contract_number: '', contract_type_fa: 'ساخت و تولید', contract_type_en: 'Manufacturing', location_fa: 'اهواز', location_en: 'Ahvaz', year: 1404, status: 'in_progress', summary_fa: '', summary_en: '', description_fa: '', description_en: '', cover_image: '/storage/hero/hero-rig.jpg', images: [], videos: [], documents: [], is_featured: true })}
              className="inline-flex items-center gap-1.5 rounded-lg bg-(--theme-btn-bg) px-4 py-2 text-xs font-semibold text-(--theme-btn-text) hover:bg-(--theme-btn-hover)"
            >
              <Plus className="h-4 w-4" />
              <span>{text('پروژه جدید', 'New project')}</span>
            </button>
          </div>
        )}
      />

      <DataTable
        data={projects}
        columns={cols}
        rowKey={(project) => project.id}
        selectedRowKeys={selectedProjectIds}
        onSelectedRowKeysChange={(keys) => setSelectedProjectIds(keys.map(Number))}
        selectionLabel={(project) => `${text('انتخاب پروژه', 'Select project')} ${localizedText(language, project.title_fa, project.title_en)}`}
        selectAllLabel={text('انتخاب پروژه‌های این صفحه', 'Select projects on this page')}
        actions={selectedProjectIds.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-(--theme-text-muted)">
              {text(`${selectedProjectIds.length} پروژه انتخاب شده`, `${selectedProjectIds.length} projects selected`)}
            </span>
            <select
              aria-label={text('وضعیت گروهی پروژه‌ها', 'Bulk project status')}
              value={bulkProjectStatus}
              onChange={(event) => setBulkProjectStatus(event.target.value as ProjectStatus)}
              className="min-h-9 rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-2 text-xs text-(--theme-input-text)"
            >
              {projectStatusOptions.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
            <button type="button" disabled={bulkBusy} onClick={updateSelectedProjectStatus} className="min-h-9 rounded-lg bg-(--theme-btn-bg) px-3 py-1.5 text-xs font-semibold text-(--theme-btn-text) disabled:opacity-50">
              {text('اعمال وضعیت', 'Apply status')}
            </button>
            <button type="button" disabled={bulkBusy} onClick={() => setBulkDeleteOpen(true)} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950/40">
              <Trash2 className="h-4 w-4" />
              {text('حذف انتخاب‌شده‌ها', 'Delete selected')}
            </button>
          </div>
        ) : null}
        tableLabel={isEnglish ? 'Projects list' : 'فهرست پروژه‌ها'}
        pageSize={perPage}
        pageSizeOptions={PROJECT_PAGE_SIZES}
        onPageSizeChange={(size) => {
          setPerPage(size);
          setPage(1);
        }}
        currentPage={page}
        lastPage={lastPage}
        total={projectTotal}
        onPageChange={setPage}
        searchValue={projectSearch}
        onSearchChange={(value) => {
          setSelectedProjectIds([]);
          setProjectSearch(value);
        }}
        searchPlaceholder={isEnglish ? 'Search title, category, client, or contract...' : 'جست‌وجوی عنوان، دسته، کارفرما یا قرارداد...'}
        searchLabel={isEnglish ? 'Search projects' : 'جست‌وجوی پروژه‌ها'}
        sortBy={projectSortBy}
        sortDirection={projectSortOrder}
        onSortChange={(field, direction) => {
          setProjectSortBy(field);
          setProjectSortOrder(direction);
          setPage(1);
        }}
        loading={loading}
        emptyText={appliedProjectSearch
          ? isEnglish ? 'No projects match this search.' : 'پروژه‌ای با این جست‌وجو پیدا نشد.'
          : isEnglish ? 'No projects have been added yet.' : 'هنوز پروژه‌ای ثبت نشده است.'}
        mobileRenderer={(project, visibleColumnKeys) => {
          const visibleColumns = new Set(visibleColumnKeys);
          return (
            <AdminMobileRecordCard
              title={visibleColumns.has('title') ? localizedText(language, project.title_fa, project.title_en) : undefined}
              subtitle={<span className="font-mono">#{project.id}</span>}
              image={visibleColumns.has('image') && (
                <ZeroBrokenImage src={project.cover_image} alt={localizedText(language, project.title_fa, project.title_en)} className="h-full w-full object-cover" />
              )}
              badge={visibleColumns.has('category') && project.category && (
                <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-(--theme-border) bg-(--theme-surface-muted) px-2 py-1 text-[10px] text-(--theme-text)">
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: project.category.color }} />
                  <span className="truncate">{localizedText(language, project.category.name_fa, project.category.name_en)}</span>
                </span>
              )}
              actions={visibleColumns.has('actions') ? renderProjectActions(project) : undefined}
              fields={[
                ...(visibleColumns.has('client') ? [{ key: 'client', label: isEnglish ? 'Client' : 'کارفرما', value: localizedText(language, project.client_name_fa, project.client_name_en) }] : []),
                ...(visibleColumns.has('contract') ? [{
                  key: 'contract',
                  label: isEnglish ? 'Contract number' : 'شماره قرارداد',
                  value: project.contract_number,
                  valueClassName: 'mt-1 truncate font-mono text-xs text-(--theme-text)',
                }] : []),
                ...(visibleColumns.has('year') ? [{ key: 'year', label: isEnglish ? 'Year' : 'سال', value: project.year }] : []),
              ]}
            />
          );
        }}
      />

      <TabbedFormModal
        open={Boolean(editing) || editingLoading}
        onClose={closeProjectEditor}
        title={editingLoading
          ? text('بارگذاری پروژه', 'Loading project')
          : editing?.id ? text('ویرایش پروژه', 'Edit project') : text('افزودن پروژه جدید', 'Add new project')}
        tabs={[
          { id: 'details', label: text('اطلاعات پروژه', 'Project details'), icon: <ClipboardList className="h-4 w-4" /> },
          { id: 'gallery', label: text('گالری و ویدئو', 'Gallery & video'), icon: <Images className="h-4 w-4" /> },
          { id: 'documents', label: text('مدارک', 'Documents'), icon: <Files className="h-4 w-4" /> },
        ]}
        onSubmit={saveProject}
        submitLabel={text('ذخیره پروژه', 'Save project')}
        loadingContent={editingLoading ? <div className="py-12 text-center text-sm text-(--theme-text-muted)" role="status">{text('در حال بارگذاری جزئیات پروژه...', 'Loading project details...')}</div> : undefined}
      >
        {editing && !editingLoading && (
          <>
            <TabbedFormPanel id="details">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('عنوان فارسی پروژه', 'Project title (Persian)')}</label>
                <input required value={editing.title_fa || ''} onChange={(e) => setEditing({ ...editing, title_fa: e.target.value })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('عنوان انگلیسی', 'Project title (English)')}</label>
                <input required dir="ltr" value={editing.title_en || ''} onChange={(e) => setEditing({ ...editing, title_en: e.target.value })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('شناسهٔ لینک پروژه (slug)', 'Project URL slug')}</label>
                <input dir="ltr" value={editing.slug || ''} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
                <p dir="ltr" className="mt-1 text-xs text-(--theme-text-muted)">/projects/{editing.slug || ':slug'}</p>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <SearchableSelect
                label={text('دسته فنی', 'Technical category')}
                options={projectCategoryOptions}
                value={String(editing.category_id || '')}
                onChange={(v) => {
                  const selectedCategory = categoryOptions.find((category) => category.id === Number(v));
                  setEditing({
                    ...editing,
                    category_id: Number(v),
                    ...(selectedCategory ? { category: selectedCategory } : {}),
                  });
                }}
                serverSearch
                onSearchChange={setCategorySelectSearch}
                searchLoading={categoryOptionsLoading}
              />
              <div>
                <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('کارفرما', 'Client')}</label>
                <input required value={editing.client_name_fa || ''} onChange={(e) => setEditing({ ...editing, client_name_fa: e.target.value })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('کارفرما (انگلیسی)', 'Client (English)')}</label>
                <input required dir="ltr" value={editing.client_name_en || ''} onChange={(e) => setEditing({ ...editing, client_name_en: e.target.value })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('شماره قرارداد', 'Contract number')}</label>
                <input required dir="ltr" value={editing.contract_number || ''} onChange={(e) => setEditing({ ...editing, contract_number: e.target.value })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('سال اجرا', 'Project year')}</label>
                <input type="number" value={editing.year || 1404} onChange={(e) => setEditing({ ...editing, year: Number(e.target.value) })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('موقعیت جغرافیایی (فارسی)', 'Location (Persian)')}</label>
                <input value={editing.location_fa || ''} onChange={(e) => setEditing({ ...editing, location_fa: e.target.value })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('موقعیت جغرافیایی (انگلیسی)', 'Location (English)')}</label>
                <input dir="ltr" value={editing.location_en || ''} onChange={(e) => setEditing({ ...editing, location_en: e.target.value })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
              </div>
              <SearchableSelect
                label={text('وضعیت', 'Status')}
                options={[
                  { value: 'in_progress', label: text('در حال اجرا', 'In progress') },
                  { value: 'completed', label: text('تکمیل‌شده', 'Completed') },
                  { value: 'contracted', label: text('قرارداد شده', 'Contracted') },
                  { value: 'planned', label: text('برنامه‌ریزی‌شده', 'Planned') },
                ]}
                value={editing.status || 'in_progress'}
                onChange={(v) => setEditing({ ...editing, status: v as ProjectStatus })}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-1 text-xs font-semibold text-(--theme-text)">
                {text('نوع قرارداد (فارسی)', 'Contract type (Persian)')}
                <input value={editing.contract_type_fa || ''} onChange={(e) => setEditing({ ...editing, contract_type_fa: e.target.value })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
              </label>
              <label className="space-y-1 text-xs font-semibold text-(--theme-text)">
                {text('نوع قرارداد (انگلیسی)', 'Contract type (English)')}
                <input dir="ltr" value={editing.contract_type_en || ''} onChange={(e) => setEditing({ ...editing, contract_type_en: e.target.value })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
              </label>
              <label className="space-y-1 text-xs font-semibold text-(--theme-text)">
                {text('خلاصه فنی (فارسی)', 'Technical summary (Persian)')}
                <textarea rows={3} value={editing.summary_fa || ''} onChange={(e) => setEditing({ ...editing, summary_fa: e.target.value, description_fa: e.target.value })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
              </label>
              <label className="space-y-1 text-xs font-semibold text-(--theme-text)">
                {text('خلاصه فنی (انگلیسی)', 'Technical summary (English)')}
                <textarea dir="ltr" rows={3} value={editing.summary_en || ''} onChange={(e) => setEditing({ ...editing, summary_en: e.target.value, description_en: e.target.value })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
              </label>
            </div>
            <MediaUrlField
              label={text('تصویر کاور یا مدرک فنی پروژه', 'Project cover image or technical document')}
              value={editing.cover_image || ''}
              onChange={(url) => setEditing({ ...editing, cover_image: url })}
              folder="projects"
              placeholder="/storage/hero/hero-rig.jpg"
            />
            </TabbedFormPanel>
            <TabbedFormPanel id="gallery">
            <section className="space-y-3 rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-(--theme-text)">{text('گالری تصاویر پروژه', 'Project image gallery')}</h3>
                <button
                  type="button"
                  onClick={() => setEditing({ ...editing, images: [...(editing.images || []), ''] })}
                  className="rounded-lg border border-(--theme-border) bg-(--theme-surface) px-3 py-1.5 text-xs font-semibold text-(--theme-text) hover:border-(--theme-primary)"
                >
                  {text('افزودن تصویر', 'Add image')}
                </button>
              </div>
              {(editing.images || []).map((image, index) => (
                <div key={`image-${index}`} className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <MediaUrlField
                      label={`${text('تصویر گالری', 'Gallery image')} ${index + 1}`}
                      value={image}
                      onChange={(url) => setEditing({
                        ...editing,
                        images: (editing.images || []).map((current, itemIndex) => itemIndex === index ? url : current),
                      })}
                      folder="projects"
                      accept=".jpg,.jpeg,.png,.webp,.gif"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditing({ ...editing, images: (editing.images || []).filter((_, itemIndex) => itemIndex !== index) })}
                    aria-label={`${text('حذف تصویر گالری', 'Delete gallery image')} ${index + 1}`}
                    className="mt-8 rounded-lg border border-(--theme-border) p-2 text-(--theme-text-muted) hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </section>
            </TabbedFormPanel>
            <TabbedFormPanel id="gallery">
            <section className="space-y-3 rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-(--theme-text)">{text('ویدئوهای پروژه', 'Project videos')}</h3>
                <button
                  type="button"
                  onClick={() => setEditing({ ...editing, videos: [...(editing.videos || []), ''] })}
                  className="rounded-lg border border-(--theme-border) bg-(--theme-surface) px-3 py-1.5 text-xs font-semibold text-(--theme-text) hover:border-(--theme-primary)"
                >
                  {text('افزودن ویدئو', 'Add video')}
                </button>
              </div>
              {(editing.videos || []).map((video, index) => (
                <div key={`video-${index}`} className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <MediaUrlField
                      label={`${text('ویدئوی پروژه', 'Project video')} ${index + 1}`}
                      value={video}
                      onChange={(url) => setEditing({
                        ...editing,
                        videos: (editing.videos || []).map((current, itemIndex) => itemIndex === index ? url : current),
                      })}
                      folder="videos"
                      accept=".mp4,.webm,.ogg,.mov"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditing({ ...editing, videos: (editing.videos || []).filter((_, itemIndex) => itemIndex !== index) })}
                    aria-label={`${text('حذف ویدئوی پروژه', 'Delete project video')} ${index + 1}`}
                    className="mt-8 rounded-lg border border-(--theme-border) p-2 text-(--theme-text-muted) hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </section>
            </TabbedFormPanel>
            <TabbedFormPanel id="documents">
            <section className="space-y-3 rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-(--theme-text)">{text('مدارک و مستندات قابل دانلود', 'Downloadable documents')}</h3>
                <button
                  type="button"
                  onClick={() => setEditing({
                    ...editing,
                    documents: [...(editing.documents || []), {
                      title_fa: '',
                      title_en: '',
                      file_url: '',
                      file_type: 'PDF',
                      requires_auth: false,
                    }],
                  })}
                  className="rounded-lg border border-(--theme-border) bg-(--theme-surface) px-3 py-1.5 text-xs font-semibold text-(--theme-text) hover:border-(--theme-primary)"
                >
                  {text('افزودن مدرک', 'Add document')}
                </button>
              </div>
              {(editing.documents || []).map((document, index) => (
                <div key={`document-${document.id ?? index}`} className="space-y-3 rounded-lg border border-(--theme-border) bg-(--theme-surface) p-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="space-y-1 text-xs font-semibold text-(--theme-text)">
                      {text('عنوان مدرک (فارسی)', 'Document title (Persian)')}
                      <input
                        value={document.title_fa}
                        onChange={(event) => setEditing({
                          ...editing,
                          documents: (editing.documents || []).map((current, itemIndex) => itemIndex === index ? { ...current, title_fa: event.target.value } : current),
                        })}
                        className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)"
                      />
                    </label>
                    <label className="space-y-1 text-xs font-semibold text-(--theme-text)">
                      Document title (English)
                      <input
                        dir="ltr"
                        value={document.title_en}
                        onChange={(event) => setEditing({
                          ...editing,
                          documents: (editing.documents || []).map((current, itemIndex) => itemIndex === index ? { ...current, title_en: event.target.value } : current),
                        })}
                        className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)"
                      />
                    </label>
                    <MediaUrlField
                      label={`${text('فایل مدرک', 'Document file')} ${index + 1}`}
                      value={document.file_url}
                      onChange={(url) => setEditing({
                        ...editing,
                        documents: (editing.documents || []).map((current, itemIndex) => itemIndex === index ? { ...current, file_url: url } : current),
                      })}
                      folder="projects"
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.zip"
                      requiresAuth={Boolean(document.requires_auth)}
                    />
                    <label className="space-y-1 text-xs font-semibold text-(--theme-text)">
                      {text('نوع فایل', 'File type')}
                      <input
                        dir="ltr"
                        value={document.file_type}
                        onChange={(event) => setEditing({
                          ...editing,
                          documents: (editing.documents || []).map((current, itemIndex) => itemIndex === index ? { ...current, file_type: event.target.value } : current),
                        })}
                        className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text)"
                      />
                    </label>
                  </div>
                  <div className="flex items-center justify-between">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-(--theme-text)">
                      <input
                        type="checkbox"
                        checked={Boolean(document.requires_auth)}
                        onChange={(event) => setEditing({
                          ...editing,
                          documents: (editing.documents || []).map((current, itemIndex) => itemIndex === index ? { ...current, requires_auth: event.target.checked } : current),
                        })}
                        className="h-4 w-4 accent-(--theme-primary)"
                      />
                      {text('فقط برای کاربران واردشده', 'Authenticated users only')}
                    </label>
                    <button
                      type="button"
                      onClick={() => setEditing({ ...editing, documents: (editing.documents || []).filter((_, itemIndex) => itemIndex !== index) })}
                      className="rounded-lg border border-(--theme-border) p-2 text-(--theme-text-muted) hover:text-red-600"
                      aria-label={`حذف مدرک ${index + 1}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </section>
            </TabbedFormPanel>
          </>
        )}
      </TabbedFormModal>

      <TabbedFormModal
        open={Boolean(catModal)}
        onClose={() => setCatModal(null)}
        title={text('مدیریت دسته‌بندی فنی', 'Manage technical categories')}
        tabs={[{ id: 'category', label: text('اطلاعات دسته‌بندی', 'Category details'), icon: <FolderKanban className="h-4 w-4" /> }]}
        onSubmit={saveCategory}
        submitLabel={text('ذخیره دسته‌بندی', 'Save category')}
      >
        {catModal && (
          <TabbedFormPanel id="category">
            <div>
              <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('نام فارسی دسته', 'Category name (Persian)')}</label>
              <input required value={catModal.name_fa || ''} onChange={(e) => setCatModal({ ...catModal, name_fa: e.target.value })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('نام انگلیسی', 'Category name (English)')}</label>
              <input dir="ltr" value={catModal.name_en || ''} onChange={(e) => setCatModal({ ...catModal, name_en: e.target.value })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-(--theme-text)">{text('شناسهٔ لینک دسته (slug)', 'Category URL slug')}</label>
              <input dir="ltr" required value={catModal.slug || ''} onChange={(e) => setCatModal({ ...catModal, slug: e.target.value })} className="w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)" />
              <p dir="ltr" className="mt-1 text-xs text-(--theme-text-muted)">/projects?category={catModal.slug || '<slug>'}</p>
            </div>
            <ColorPicker label={text('رنگ دسته فنی', 'Category color')} value={catModal.color || '#B91C1C'} onChange={(c) => setCatModal({ ...catModal, color: c })} />
          </TabbedFormPanel>
        )}
      </TabbedFormModal>

      <ConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        message={text('آیا از حذف این پروژه اطمینان دارید؟', 'Are you sure you want to delete this project?')}
        onConfirm={confirmDeleteProject}
        loading={deletingProject}
      />
      <ConfirmDialog
        open={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={deleteSelectedProjects}
        message={text(
          `${selectedProjectIds.length} پروژه انتخاب‌شده به‌صورت نرم حذف خواهند شد. ادامه می‌دهید؟`,
          `${selectedProjectIds.length} selected projects will be soft-deleted. Continue?`,
        )}
        loading={bulkBusy}
      />
    </div>
  );
};
