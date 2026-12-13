import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, CopyPlus, FileText, Images, Package, Pencil, Plus, Settings2, Trash2 } from 'lucide-react';
import { z } from 'zod';
import { apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import type { Product, ProductDocument } from '../../types/index.ts';
import { AdminPageHeader } from '../../components/admin/AdminPageHeader.tsx';
import { AdminMobileRecordCard } from '../../components/admin/AdminMobileRecordCard.tsx';
import { TabbedFormModal, TabbedFormPanel } from '../../components/admin/TabbedFormModal.tsx';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog.tsx';
import { DataTable, type Column } from '../../components/ui/DataTable.tsx';
import { MediaUrlField } from '../../components/ui/MediaUrlField.tsx';
import { ZeroBrokenImage } from '../../components/ui/ZeroBrokenImage.tsx';
import { SearchableSelect } from '../../components/ui/SearchableSelect.tsx';
import { Link } from 'react-router-dom';
import { localizedText } from '../../utils/i18n.ts';

const specsSchema = z.record(z.string(), z.union([z.string(), z.number()]));
const productFormSchema = z.object({
  slug: z.string().max(120).nullish(),
  name_fa: z.string().trim().min(1, 'نام فارسی محصول الزامی است.').max(255),
  name_en: z.string().trim().min(1, 'نام انگلیسی محصول الزامی است.').max(255),
  category_id: z.union([z.number(), z.string()])
    .refine((value) => Number.isInteger(Number(value)) && Number(value) > 0, 'دسته‌بندی محصول را انتخاب کنید.')
    .transform(Number),
  category_fa: z.string().trim().min(1, 'دسته‌بندی فارسی الزامی است.').max(255),
  category_en: z.string().trim().min(1, 'دسته‌بندی انگلیسی الزامی است.').max(255),
  model_code: z.string().max(80),
  pressure_rating: z.string().max(60).nullish(),
  standard: z.string().max(120),
  summary_fa: z.string().trim().min(1, 'شرح فارسی محصول الزامی است.').max(10000),
  summary_en: z.string().max(10000).nullish(),
  specs: specsSchema.nullable(),
  specs_en: specsSchema.nullable(),
  image_url: z.string().trim().min(1, 'تصویر اصلی محصول را انتخاب کنید.').max(500),
  catalog_url: z.string().max(500).nullish(),
  images: z.array(z.string().trim().min(1).max(500)),
  videos: z.array(z.string().trim().min(1).max(500)),
  documents: z.array(z.object({
    title_fa: z.string().trim().min(1, 'عنوان فارسی مدرک الزامی است.').max(255),
    title_en: z.string().trim().min(1, 'عنوان انگلیسی مدرک الزامی است.').max(255),
    file_url: z.string().trim().min(1, 'فایل مدرک را انتخاب کنید.').max(500),
    file_type: z.string().max(20),
    requires_auth: z.boolean(),
  })),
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

type ProductListRow = Pick<Product, 'id' | 'slug' | 'name_fa' | 'name_en' | 'category_fa' | 'category_en' | 'model_code' | 'image_url'>;
type ProductSpecs = Record<string, string | number>;
type ProductEditor = Omit<Partial<Product>, 'category_id'> & { category_id?: number | string | null };
interface ProductCategoryOption {
  id: number;
  slug: string;
  name_fa: string;
  name_en: string;
}

const PAGE_SIZES = [5, 10, 20, 50] as const;
const inputClass = 'w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)';

const emptyProduct = (): ProductEditor => ({
  slug: '',
  name_fa: '',
  name_en: '',
  category_id: '',
  category_fa: '',
  category_en: '',
  model_code: '',
  pressure_rating: '',
  standard: '',
  summary_fa: '',
  summary_en: '',
  specs: {},
  specs_en: {},
  image_url: '',
  catalog_url: '',
  images: [],
  videos: [],
  documents: [],
});

export const ProductsAdminPage: React.FC = () => {
  const { addToast, language } = useAppStore();
  const isEnglish = language === 'en';
  const text = (persian: string, english: string) => isEnglish ? english : persian;
  const [products, setProducts] = useState<ProductListRow[]>([]);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState<number>(10);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [sortBy, setSortBy] = useState('id');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [refreshKey, setRefreshKey] = useState(0);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState<ProductEditor | null>(null);
  const [editingLoading, setEditingLoading] = useState(false);
  const [specsText, setSpecsText] = useState('{}');
  const [specsEnText, setSpecsEnText] = useState('{}');
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [selectedProductIds, setSelectedProductIds] = useState<number[]>([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [productCategories, setProductCategories] = useState<ProductCategoryOption[]>([]);
  const editRequest = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const nextSearch = search.trim();
      if (nextSearch !== appliedSearch) setPage(1);
      setAppliedSearch(nextSearch);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search, appliedSearch]);

  useEffect(() => {
    let active = true;
    apiRequest<{ data: ProductCategoryOption[] }>('/admin/product-categories?per_page=100')
      .then((response) => {
        if (active) setProductCategories(response.data);
      })
      .catch(() => {
        if (active) setProductCategories([]);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const params = new URLSearchParams({
      page: String(page),
      per_page: String(perPage),
      sort_by: sortBy,
      sort_order: sortOrder,
    });
    if (appliedSearch) params.set('q', appliedSearch);

    setLoading(true);
    apiRequest<PaginatedResponse<ProductListRow>>(`/admin/products?${params.toString()}`, { signal: controller.signal })
      .then((response) => {
        if (!active) return;
        if (page > response.meta.last_page) {
          setPage(Math.max(1, response.meta.last_page));
          return;
        }
        setProducts(response.data);
        setLastPage(response.meta.last_page);
        setTotal(response.meta.total);
      })
      .catch((error: unknown) => {
        if (active) addToast('error', error instanceof Error ? error.message : 'بارگذاری محصولات ناموفق بود.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [page, perPage, appliedSearch, sortBy, sortOrder, refreshKey, addToast]);

  const closeEditor = () => {
    editRequest.current += 1;
    setEditing(null);
    setEditingLoading(false);
  };

  const openEditor = async (product: ProductListRow) => {
    const requestId = ++editRequest.current;
    setEditing(null);
    setEditingLoading(true);
    try {
      const response = await apiRequest<{ data: Product }>(`/admin/products/${product.id}`);
      if (editRequest.current !== requestId) return;
      setEditing({
        ...response.data,
        images: response.data.images ?? [],
        videos: response.data.videos ?? [],
        documents: response.data.documents ?? [],
      });
      setSpecsText(JSON.stringify(response.data.specs ?? {}, null, 2));
      setSpecsEnText(JSON.stringify(response.data.specs_en ?? {}, null, 2));
    } catch (error) {
      if (editRequest.current === requestId) {
        addToast('error', error instanceof Error ? error.message : 'بارگذاری جزئیات محصول ناموفق بود.');
      }
    } finally {
      if (editRequest.current === requestId) setEditingLoading(false);
    }
  };

  const duplicateProduct = async (product: ProductListRow) => {
    const requestId = ++editRequest.current;
    setEditing(null);
    setEditingLoading(true);
    try {
      const response = await apiRequest<{ data: Product }>(`/admin/products/${product.id}`);
      if (editRequest.current !== requestId) return;
      setEditing({
        ...response.data,
        id: undefined,
        slug: '',
        images: response.data.images ?? [],
        videos: response.data.videos ?? [],
        documents: response.data.documents ?? [],
      });
      setSpecsText(JSON.stringify(response.data.specs ?? {}, null, 2));
      setSpecsEnText(JSON.stringify(response.data.specs_en ?? {}, null, 2));
    } catch (error) {
      if (editRequest.current === requestId) {
        addToast('error', error instanceof Error ? error.message : text('بارگذاری اطلاعات برای کپی محصول ناموفق بود.', 'Failed to load product for duplication.'));
      }
    } finally {
      if (editRequest.current === requestId) setEditingLoading(false);
    }
  };

  const addDocument = () => {
    if (!editing) return;
    const document: ProductDocument = {
      title_fa: '',
      title_en: '',
      file_url: '',
      file_type: 'PDF',
      requires_auth: false,
    };
    setEditing({ ...editing, documents: [...(editing.documents ?? []), document] });
  };

  const saveProduct = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editing) return;

    let specs: ProductSpecs;
    let specsEn: ProductSpecs;
    try {
      specs = specsSchema.parse(JSON.parse(specsText));
      specsEn = specsSchema.parse(JSON.parse(specsEnText));
    } catch {
      addToast('error', 'مشخصات فنی باید یک شیء JSON معتبر از کلید و مقدار باشد.');
      return;
    }

    const payload = {
      ...editing,
      specs,
      specs_en: specsEn,
      images: (editing.images ?? []).filter((image) => image.trim()),
      videos: (editing.videos ?? []).filter((video) => video.trim()),
      documents: (editing.documents ?? []).filter((document) =>
        document.title_fa?.trim() || document.title_en?.trim() || document.file_url?.trim(),
      ),
    };
    const parsed = productFormSchema.safeParse(payload);
    if (!parsed.success) {
      addToast('error', parsed.error.issues[0]?.message ?? 'اطلاعات محصول معتبر نیست.');
      return;
    }

    setSaving(true);
    try {
      if (editing.id) {
        await apiRequest(`/admin/products/${editing.id}`, { method: 'PUT', body: JSON.stringify(parsed.data) });
      } else {
        await apiRequest('/admin/products', { method: 'POST', body: JSON.stringify(parsed.data) });
      }
      closeEditor();
      setRefreshKey((key) => key + 1);
      addToast('success', 'محصول ذخیره شد.');
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : 'ذخیره محصول ناموفق بود.');
    } finally {
      setSaving(false);
    }
  };

  const deleteProduct = async () => {
    if (deleteId === null) return;
    setDeleting(true);
    try {
      await apiRequest(`/admin/products/${deleteId}`, { method: 'DELETE' });
      setDeleteId(null);
      setSelectedProductIds((ids) => ids.filter((id) => id !== deleteId));
      setRefreshKey((key) => key + 1);
      addToast('success', 'محصول حذف شد.');
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : 'حذف محصول ناموفق بود.');
    } finally {
      setDeleting(false);
    }
  };

  const deleteSelectedProducts = async () => {
    if (selectedProductIds.length === 0) return;
    setBulkDeleting(true);
    try {
      await apiRequest('/admin/products/bulk', {
        method: 'DELETE',
        body: JSON.stringify({ ids: selectedProductIds }),
      });
      setSelectedProductIds([]);
      setBulkDeleteOpen(false);
      setPage(1);
      setRefreshKey((key) => key + 1);
      addToast('success', text('محصولات انتخاب‌شده حذف شدند.', 'Selected products were deleted.'));
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('حذف گروهی محصولات ناموفق بود.', 'Failed to delete selected products.'));
    } finally {
      setBulkDeleting(false);
    }
  };

  const renderProductActions = (product: ProductListRow) => (
    <div className="flex items-center justify-end gap-2">
      <Link to={`/products/${product.slug}`} target="_blank" rel="noreferrer" className="rounded-lg p-2 text-(--theme-text-muted) hover:bg-(--theme-surface-muted) hover:text-(--theme-primary-ink)" aria-label={`${text('مشاهده محصول', 'View product')} ${localizedText(language, product.name_fa, product.name_en)}`} title={text('مشاهده در سایت', 'View on site')}>
        <ArrowUpRight className="h-4 w-4" />
      </Link>
      <button type="button" onClick={() => void duplicateProduct(product)} className="rounded-lg p-2 text-(--theme-text-muted) hover:bg-indigo-50 hover:text-indigo-700 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-300" aria-label={`${text('ساخت نسخهٔ جدید از', 'Duplicate')} ${localizedText(language, product.name_fa, product.name_en)}`} title={text('کپی و ساخت محصول مشابه', 'Duplicate product')}>
        <CopyPlus className="h-4 w-4" />
      </button>
      <button type="button" onClick={() => openEditor(product)} className="rounded-lg p-2 text-(--theme-text-muted) hover:bg-(--theme-surface-muted) hover:text-(--theme-text)" aria-label={`${isEnglish ? 'Edit' : 'ویرایش'} ${localizedText(language, product.name_fa, product.name_en)}`}>
        <Pencil className="h-4 w-4" />
      </button>
      <button type="button" onClick={() => setDeleteId(product.id)} className="rounded-lg p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40" aria-label={`${isEnglish ? 'Delete' : 'حذف'} ${localizedText(language, product.name_fa, product.name_en)}`}>
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );

  const columns: Column<ProductListRow>[] = [
    {
      key: 'image',
      header: isEnglish ? 'Product image' : 'تصویر محصول',
      align: 'center',
      className: 'w-24',
      render: (product) => (
        <div className="mx-auto h-10 w-12 overflow-hidden rounded-md bg-(--theme-surface-muted)">
          <ZeroBrokenImage src={product.image_url} alt={localizedText(language, product.name_fa, product.name_en)} className="h-full w-full object-contain" />
        </div>
      ),
    },
    {
      key: 'name',
      sortKey: isEnglish ? 'name_en' : 'name_fa',
      header: isEnglish ? 'Product name' : 'عنوان محصول',
      className: 'min-w-[220px]',
      render: (product) => (
        <div className="min-w-0">
          <span className="block truncate font-semibold text-(--theme-text)">{localizedText(language, product.name_fa, product.name_en)}</span>
          <span dir="ltr" className="block truncate text-[10px] text-(--theme-text-muted)">{product.slug}</span>
        </div>
      ),
    },
    { key: 'category', sortKey: isEnglish ? 'category_en' : 'category_fa', hideable: true, header: isEnglish ? 'Category' : 'دسته‌بندی', className: 'min-w-[160px]', render: (product) => localizedText(language, product.category_fa, product.category_en) },
    { key: 'model', sortKey: 'model_code', hideable: true, header: isEnglish ? 'Model' : 'مدل', className: 'min-w-[130px]', render: (product) => <span dir="ltr" className="font-mono text-xs">{product.model_code || '—'}</span> },
    {
      key: 'actions',
      header: isEnglish ? 'Actions' : 'عملیات',
      align: 'end',
      className: 'whitespace-nowrap',
      render: renderProductActions,
    },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={Package}
        eyebrow="Products workspace"
        title="مدیریت محصولات"
        description="اطلاعات محصول، گالری تصاویر، ویدئوها و مستندات قابل دانلود را مدیریت کنید."
        actions={(
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/admin/content-records?resource=product-categories"
              className="inline-flex items-center gap-1.5 rounded-lg border border-(--theme-border) bg-(--theme-surface) px-3 py-2 text-xs font-semibold text-(--theme-primary-ink) hover:bg-(--theme-surface-muted)"
            >
              <ArrowUpRight className="h-3.5 w-3.5" />
              {text('دسته‌بندی‌ها', 'Categories')}
            </Link>
            <button
              type="button"
              onClick={() => {
                const product = emptyProduct();
                setEditing(product);
                setSpecsText('{}');
                setSpecsEnText('{}');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-(--theme-btn-bg) px-4 py-2 text-xs font-semibold text-(--theme-btn-text) hover:bg-(--theme-btn-hover)"
            >
              <Plus className="h-4 w-4" />
              <span>{text('محصول جدید', 'New product')}</span>
            </button>
          </div>
        )}
      />

      <DataTable
        data={products}
        columns={columns}
        rowKey={(product) => product.id}
        selectedRowKeys={selectedProductIds}
        onSelectedRowKeysChange={(keys) => setSelectedProductIds(keys.map(Number))}
        selectionLabel={(product) => `${text('انتخاب محصول', 'Select product')} ${localizedText(language, product.name_fa, product.name_en)}`}
        selectAllLabel={text('انتخاب محصولات این صفحه', 'Select products on this page')}
        actions={selectedProductIds.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-(--theme-text-muted)">
              {text(`${selectedProductIds.length} محصول انتخاب شده`, `${selectedProductIds.length} products selected`)}
            </span>
            <button
              type="button"
              onClick={() => setBulkDeleteOpen(true)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950/40"
            >
              <Trash2 className="h-4 w-4" />
              {text('حذف انتخاب‌شده‌ها', 'Delete selected')}
            </button>
          </div>
        ) : null}
        tableLabel={isEnglish ? 'Products list' : 'فهرست محصولات'}
        pageSize={perPage}
        pageSizeOptions={PAGE_SIZES}
        onPageSizeChange={(size) => {
          setPerPage(size);
          setPage(1);
        }}
        currentPage={page}
        lastPage={lastPage}
        total={total}
        onPageChange={setPage}
        searchValue={search}
        onSearchChange={(value) => {
          setSelectedProductIds([]);
          setSearch(value);
        }}
        searchPlaceholder={isEnglish ? 'Search product name, category, or model...' : 'جست‌وجوی نام، دسته یا مدل محصول...'}
        searchLabel={isEnglish ? 'Search products' : 'جست‌وجوی محصولات'}
        sortBy={sortBy}
        sortDirection={sortOrder}
        onSortChange={(field, direction) => {
          setSortBy(field);
          setSortOrder(direction);
          setPage(1);
        }}
        loading={loading}
        emptyText={appliedSearch
          ? isEnglish ? 'No products match this search.' : 'محصولی با این جست‌وجو پیدا نشد.'
          : isEnglish ? 'No products have been added yet.' : 'هنوز محصولی ثبت نشده است.'}
        mobileRenderer={(product, visibleColumnKeys) => {
          const visibleColumns = new Set(visibleColumnKeys);
          return (
            <AdminMobileRecordCard
              title={visibleColumns.has('name') ? localizedText(language, product.name_fa, product.name_en) : undefined}
              subtitle={visibleColumns.has('name') && <span dir="ltr" className="block truncate text-start font-mono">{product.slug}</span>}
              image={visibleColumns.has('image') && (
                <ZeroBrokenImage src={product.image_url} alt={localizedText(language, product.name_fa, product.name_en)} className="h-full w-full object-contain" />
              )}
              actions={visibleColumns.has('actions') ? renderProductActions(product) : undefined}
              fields={[
                ...(visibleColumns.has('category') ? [{ key: 'category', label: isEnglish ? 'Category' : 'دسته‌بندی', value: localizedText(language, product.category_fa, product.category_en) }] : []),
                ...(visibleColumns.has('model') ? [{
                  key: 'model',
                  label: text('مدل', 'Model'),
                  value: product.model_code || '—',
                  valueClassName: 'mt-1 truncate text-start font-mono text-xs text-(--theme-text)',
                }] : []),
              ]}
            />
          );
        }}
      />

      <TabbedFormModal
        open={Boolean(editing) || editingLoading}
        onClose={closeEditor}
        title={editingLoading
          ? text('بارگذاری محصول', 'Loading product')
          : editing?.id ? text('ویرایش محصول', 'Edit product') : text('افزودن محصول جدید', 'Add new product')}
        tabs={[
          { id: 'details', label: text('اطلاعات محصول', 'Product details'), icon: <FileText className="h-4 w-4" /> },
          { id: 'media', label: text('رسانه و گالری', 'Media & gallery'), icon: <Images className="h-4 w-4" /> },
          { id: 'technical', label: text('مشخصات و فایل‌ها', 'Specifications & files'), icon: <Settings2 className="h-4 w-4" /> },
        ]}
        onSubmit={saveProduct}
        submitLabel={text('ذخیره محصول', 'Save product')}
        saving={saving}
        loadingContent={editingLoading ? <div className="py-12 text-center text-sm text-(--theme-text-muted)" role="status">{text('در حال بارگذاری جزئیات محصول...', 'Loading product details...')}</div> : undefined}
      >
        {editing && !editingLoading && (
          <>
            <TabbedFormPanel id="details">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-1 text-xs font-semibold text-(--theme-text)">
                {text('نام محصول (فارسی)', 'Product name (Persian)')}
                <input required value={editing.name_fa ?? ''} onChange={(event) => setEditing({ ...editing, name_fa: event.target.value })} className={inputClass} />
              </label>
              <label className="space-y-1 text-xs font-semibold text-(--theme-text)">
                Product name (English)
                <input required dir="ltr" value={editing.name_en ?? ''} onChange={(event) => setEditing({ ...editing, name_en: event.target.value })} className={inputClass} />
              </label>
              <label className="space-y-1 text-xs font-semibold text-(--theme-text)">
                {text('شناسه لینک (slug)', 'Product URL slug')}
                <input dir="ltr" value={editing.slug ?? ''} onChange={(event) => setEditing({ ...editing, slug: event.target.value })} className={inputClass} />
              </label>
              <label className="space-y-1 text-xs font-semibold text-(--theme-text)">
                {text('کد مدل', 'Model code')}
                <input dir="ltr" value={editing.model_code ?? ''} onChange={(event) => setEditing({ ...editing, model_code: event.target.value })} className={inputClass} />
              </label>
              <div className="sm:col-span-2">
                <SearchableSelect
                  label={text('دسته‌بندی محصول', 'Product category')}
                  options={productCategories.map((category) => ({
                    value: String(category.id),
                    label: localizedText(language, category.name_fa, category.name_en),
                  }))}
                  value={productCategories.find((category) =>
                    String(category.id) === String(editing.category_id)
                    || (category.name_fa === editing.category_fa && category.name_en === editing.category_en)
                  )?.id.toString() || ''}
                  onChange={(value) => {
                    const category = productCategories.find((item) => item.id.toString() === value);
                    if (category) setEditing({
                      ...editing,
                      category_id: category.id,
                      category_fa: category.name_fa,
                      category_en: category.name_en,
                    });
                  }}
                  placeholder={text('انتخاب دسته‌بندی', 'Select a category')}
                />
                {productCategories.length === 0 && (
                  <p className="mt-2 text-[11px] leading-5 text-(--theme-text-muted)">
                    {text(
                      'ابتدا دسته‌بندی را از بخش CRUD داده‌های محتوا با عنوان «دسته‌بندی محصولات» تعریف کنید.',
                      'Create a product category first in Content Records → Product categories.',
                    )}
                  </p>
                )}
              </div>
              <label className="space-y-1 text-xs font-semibold text-(--theme-text)">
                {text('فشار کاری', 'Pressure rating')}
                <input dir="ltr" value={editing.pressure_rating ?? ''} onChange={(event) => setEditing({ ...editing, pressure_rating: event.target.value })} className={inputClass} />
              </label>
              <label className="space-y-1 text-xs font-semibold text-(--theme-text)">
                {text('استاندارد', 'Standard')}
                <input dir="ltr" value={editing.standard ?? ''} onChange={(event) => setEditing({ ...editing, standard: event.target.value })} className={inputClass} />
              </label>
              <label className="space-y-1 text-xs font-semibold text-(--theme-text) sm:col-span-2">
                {text('شرح محصول (فارسی)', 'Product description (Persian)')}
                <textarea required rows={3} value={editing.summary_fa ?? ''} onChange={(event) => setEditing({ ...editing, summary_fa: event.target.value })} className={inputClass} />
              </label>
              <label className="space-y-1 text-xs font-semibold text-(--theme-text) sm:col-span-2">
                Product description (English)
                <textarea dir="ltr" rows={3} value={editing.summary_en ?? ''} onChange={(event) => setEditing({ ...editing, summary_en: event.target.value })} className={inputClass} />
              </label>
            </div>
            </TabbedFormPanel>

            <TabbedFormPanel id="media">
            <div className="grid gap-4 sm:grid-cols-2">
              <MediaUrlField
                label={text('تصویر اصلی محصول', 'Main product image')}
                value={editing.image_url ?? ''}
                onChange={(image_url) => setEditing({ ...editing, image_url })}
                folder="products"
                accept=".jpg,.jpeg,.png,.webp,.gif"
              />
              <MediaUrlField
                label={text('کاتالوگ اصلی محصول', 'Product catalog')}
                value={editing.catalog_url ?? ''}
                onChange={(catalog_url) => setEditing({ ...editing, catalog_url })}
                folder="products"
                accept=".pdf,.doc,.docx,.xls,.xlsx,.zip"
              />
            </div>
            </TabbedFormPanel>

            <TabbedFormPanel id="technical">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-1 text-xs font-semibold text-(--theme-text)">
                {text('مشخصات فنی (JSON فارسی)', 'Technical specifications (Persian JSON)')}
                <textarea dir="ltr" rows={5} value={specsText} onChange={(event) => setSpecsText(event.target.value)} className={`${inputClass} font-mono`} />
              </label>
              <label className="space-y-1 text-xs font-semibold text-(--theme-text)">
                Technical specifications (English JSON)
                <textarea dir="ltr" rows={5} value={specsEnText} onChange={(event) => setSpecsEnText(event.target.value)} className={`${inputClass} font-mono`} />
              </label>
            </div>
            </TabbedFormPanel>

            <TabbedFormPanel id="media">
            <section className="space-y-3 rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-(--theme-text)">{text('گالری تصاویر محصول', 'Product image gallery')}</h3>
                <button type="button" onClick={() => setEditing({ ...editing, images: [...(editing.images ?? []), ''] })} className="rounded-lg border border-(--theme-border) bg-(--theme-surface) px-3 py-1.5 text-xs font-semibold text-(--theme-text) hover:border-(--theme-primary)">{text('افزودن تصویر', 'Add image')}</button>
              </div>
              {(editing.images ?? []).map((image, index) => (
                <div key={`image-${index}`} className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <MediaUrlField
                      label={`${text('تصویر گالری', 'Gallery image')} ${index + 1}`}
                      value={image}
                      onChange={(url) => setEditing({ ...editing, images: (editing.images ?? []).map((item, itemIndex) => itemIndex === index ? url : item) })}
                      folder="products"
                      accept=".jpg,.jpeg,.png,.webp,.gif"
                    />
                  </div>
                  <button type="button" onClick={() => setEditing({ ...editing, images: (editing.images ?? []).filter((_, itemIndex) => itemIndex !== index) })} aria-label={`${text('حذف تصویر گالری', 'Delete gallery image')} ${index + 1}`} className="mt-8 rounded-lg border border-(--theme-border) p-2 text-(--theme-text-muted) hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                </div>
              ))}
            </section>
            </TabbedFormPanel>

            <TabbedFormPanel id="media">
            <section className="space-y-3 rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-(--theme-text)">{text('ویدئوهای محصول', 'Product videos')}</h3>
                <button type="button" onClick={() => setEditing({ ...editing, videos: [...(editing.videos ?? []), ''] })} className="rounded-lg border border-(--theme-border) bg-(--theme-surface) px-3 py-1.5 text-xs font-semibold text-(--theme-text) hover:border-(--theme-primary)">{text('افزودن ویدئو', 'Add video')}</button>
              </div>
              {(editing.videos ?? []).map((video, index) => (
                <div key={`video-${index}`} className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <MediaUrlField
                      label={`${text('ویدئوی محصول', 'Product video')} ${index + 1}`}
                      value={video}
                      onChange={(url) => setEditing({ ...editing, videos: (editing.videos ?? []).map((item, itemIndex) => itemIndex === index ? url : item) })}
                      folder="videos"
                      accept=".mp4,.webm,.ogg,.mov"
                    />
                  </div>
                  <button type="button" onClick={() => setEditing({ ...editing, videos: (editing.videos ?? []).filter((_, itemIndex) => itemIndex !== index) })} aria-label={`${text('حذف ویدئوی محصول', 'Delete product video')} ${index + 1}`} className="mt-8 rounded-lg border border-(--theme-border) p-2 text-(--theme-text-muted) hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                </div>
              ))}
            </section>
            </TabbedFormPanel>

            <TabbedFormPanel id="technical">
            <section className="space-y-3 rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-(--theme-text)">{text('مستندات و فایل‌های محصول', 'Product documents and files')}</h3>
                <button type="button" onClick={addDocument} className="rounded-lg border border-(--theme-border) bg-(--theme-surface) px-3 py-1.5 text-xs font-semibold text-(--theme-text) hover:border-(--theme-primary)">{text('افزودن مدرک', 'Add document')}</button>
              </div>
              {(editing.documents ?? []).map((document, index) => (
                <div key={`document-${document.id ?? index}`} className="space-y-3 rounded-lg border border-(--theme-border) bg-(--theme-surface) p-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="space-y-1 text-xs font-semibold text-(--theme-text)">
                      {text('عنوان مدرک (فارسی)', 'Document title (Persian)')}
                      <input value={document.title_fa} onChange={(event) => setEditing({ ...editing, documents: (editing.documents ?? []).map((item, itemIndex) => itemIndex === index ? { ...item, title_fa: event.target.value } : item) })} className={inputClass} />
                    </label>
                    <label className="space-y-1 text-xs font-semibold text-(--theme-text)">
                      Document title (English)
                      <input dir="ltr" value={document.title_en} onChange={(event) => setEditing({ ...editing, documents: (editing.documents ?? []).map((item, itemIndex) => itemIndex === index ? { ...item, title_en: event.target.value } : item) })} className={inputClass} />
                    </label>
                    <MediaUrlField
                      label={`${text('فایل مدرک', 'Document file')} ${index + 1}`}
                      value={document.file_url ?? ''}
                      onChange={(url) => setEditing({ ...editing, documents: (editing.documents ?? []).map((item, itemIndex) => itemIndex === index ? { ...item, file_url: url } : item) })}
                      folder="products"
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.zip"
                      requiresAuth={Boolean(document.requires_auth)}
                    />
                    <label className="space-y-1 text-xs font-semibold text-(--theme-text)">
                      {text('نوع فایل', 'File type')}
                      <input dir="ltr" value={document.file_type} onChange={(event) => setEditing({ ...editing, documents: (editing.documents ?? []).map((item, itemIndex) => itemIndex === index ? { ...item, file_type: event.target.value } : item) })} className={inputClass} />
                    </label>
                  </div>
                  <div className="flex items-center justify-between">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-(--theme-text)">
                      <input type="checkbox" checked={Boolean(document.requires_auth)} onChange={(event) => setEditing({ ...editing, documents: (editing.documents ?? []).map((item, itemIndex) => itemIndex === index ? { ...item, requires_auth: event.target.checked } : item) })} className="h-4 w-4 accent-(--theme-primary)" />
                      {text('فقط برای کاربران واردشده', 'Authenticated users only')}
                    </label>
                    <button type="button" onClick={() => setEditing({ ...editing, documents: (editing.documents ?? []).filter((_, itemIndex) => itemIndex !== index) })} className="rounded-lg border border-(--theme-border) p-2 text-(--theme-text-muted) hover:text-red-600" aria-label={`${text('حذف مدرک', 'Delete document')} ${index + 1}`}><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              ))}
            </section>
            </TabbedFormPanel>
          </>
        )}
      </TabbedFormModal>

      <ConfirmDialog
        open={deleteId !== null}
        onClose={() => setDeleteId(null)}
        onConfirm={deleteProduct}
        loading={deleting}
        message={text(
          'این محصول نرم حذف می‌شود و از سایت عمومی نمایش داده نخواهد شد. ادامه می‌دهید؟',
          'This product will be soft-deleted and hidden from the public site. Continue?',
        )}
      />
      <ConfirmDialog
        open={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={deleteSelectedProducts}
        loading={bulkDeleting}
        message={text(
          `${selectedProductIds.length} محصول انتخاب‌شده به‌صورت نرم حذف و از سایت عمومی پنهان می‌شوند. ادامه می‌دهید؟`,
          `${selectedProductIds.length} selected products will be soft-deleted and hidden from the public site. Continue?`,
        )}
      />
    </div>
  );
};
