import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDownToLine, ArrowLeftRight, FileSpreadsheet, Upload } from 'lucide-react';
import * as XLSX from 'xlsx';
import { AdminPageHeader } from '../../components/admin/AdminPageHeader.tsx';
import { SearchableSelect } from '../../components/ui/SearchableSelect.tsx';
import { apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';

type FieldType = 'boolean' | 'date' | 'datetime' | 'jalali-date' | 'json' | 'number' | 'select' | 'string' | 'textarea' | 'richtext' | 'color';

interface TransferField {
  name: string;
  label_fa: string;
  label_en?: string;
  type: FieldType;
  required: boolean;
}

interface ContentResource {
  key: string;
  label_fa: string;
  label_en?: string;
}

interface TransferDataset {
  key: string;
  label: string;
  label_en?: string;
  kind: 'content' | 'projects' | 'products' | 'contracts' | 'licenses' | 'albums';
  fields?: TransferField[];
}

interface TransferRow {
  line: number;
  title: string;
  id?: number;
  payload: Record<string, unknown>;
  errors: string[];
  importError?: string;
  imported?: boolean;
}

interface PageResponse<T> {
  data: T[];
  meta: {
    last_page: number;
  };
}

const PROJECT_FIELDS: TransferField[] = [
  'slug', 'title_fa', 'title_en', 'category_id', 'client_name_fa', 'client_name_en', 'contract_number',
  'contract_type_fa', 'contract_type_en', 'location_fa', 'location_en', 'year', 'status', 'summary_fa',
  'summary_en', 'description_fa', 'description_en', 'standards', 'cover_image', 'images', 'videos',
  'documents', 'is_featured',
].map((name) => ({
  name,
  label_fa: name,
  type: ['standards', 'images', 'videos', 'documents'].includes(name)
    ? 'json'
    : ['category_id', 'year'].includes(name)
      ? 'number'
      : name === 'is_featured'
        ? 'boolean'
        : 'string',
  required: ['title_fa', 'title_en', 'category_id', 'client_name_fa', 'client_name_en', 'contract_number', 'year', 'status', 'summary_fa', 'cover_image'].includes(name),
}));

const PRODUCT_FIELDS: TransferField[] = [
  'slug', 'name_fa', 'name_en', 'category_id', 'category_fa', 'category_en', 'model_code', 'pressure_rating',
  'standard', 'summary_fa', 'summary_en', 'specs', 'specs_en', 'image_url', 'catalog_url', 'images', 'videos', 'documents',
].map((name) => ({
  name,
  label_fa: name,
  type: ['specs', 'specs_en', 'images', 'videos', 'documents'].includes(name)
    ? 'json'
    : name === 'category_id'
      ? 'number'
      : 'string',
  required: ['name_fa', 'name_en', 'category_fa', 'category_en', 'model_code', 'standard', 'summary_fa', 'image_url'].includes(name),
}));

const CONTRACT_FIELDS: TransferField[] = [
  'contract_number', 'title_fa', 'title_en', 'client_fa', 'client_en', 'amount_billion_irr', 'start_year',
  'end_year', 'status', 'scope_fa', 'scope_en', 'document_url', 'requires_auth',
].map((name) => ({
  name,
  label_fa: name,
  type: ['amount_billion_irr', 'start_year', 'end_year'].includes(name)
    ? 'number'
    : name === 'requires_auth'
      ? 'boolean'
      : 'string',
  required: ['contract_number', 'title_fa', 'title_en', 'client_fa', 'client_en', 'amount_billion_irr', 'status'].includes(name),
}));

const LICENSE_FIELDS: TransferField[] = [
  'code', 'title_fa', 'title_en', 'issuer_fa', 'issuer_en', 'issue_date', 'expiry_date', 'category',
  'image_url', 'document_url', 'requires_auth',
].map((name) => ({
  name,
  label_fa: name,
  type: name === 'requires_auth' ? 'boolean' : 'string',
  required: ['code', 'title_fa', 'title_en', 'issuer_fa', 'issuer_en', 'category', 'image_url'].includes(name),
}));

const NOTIFICATION_RECIPIENT_FIELDS: TransferField[] = [
  { name: 'name', label_fa: 'نام', type: 'string', required: true },
  { name: 'email', label_fa: 'ایمیل', type: 'string', required: false },
  { name: 'phone', label_fa: 'شماره تماس', type: 'string', required: false },
  { name: 'group_id', label_fa: 'شناسه گروه', type: 'number', required: false },
  { name: 'is_active', label_fa: 'فعال', type: 'boolean', required: false },
];

const ALBUM_FIELDS: TransferField[] = [
  'title_fa', 'title_en', 'slug', 'description_fa', 'description_en', 'cover_media_id', 'layout',
  'gallery3d_settings', 'columns', 'rows', 'transition', 'interval_ms', 'image_effect', 'card_effect',
  'sort_order', 'is_active', 'media_ids',
].map((name) => ({
  name,
  label_fa: name,
  type: ['gallery3d_settings', 'media_ids'].includes(name)
    ? 'json'
    : ['cover_media_id', 'columns', 'rows', 'interval_ms', 'sort_order'].includes(name)
      ? 'number'
      : name === 'is_active'
        ? 'boolean'
        : 'string',
  required: [
    'title_fa', 'title_en', 'slug', 'layout', 'columns', 'rows', 'transition',
    'interval_ms', 'image_effect', 'card_effect', 'sort_order', 'is_active', 'media_ids',
  ].includes(name),
}));

const SPECIAL_DATASETS: TransferDataset[] = [
  { key: 'projects', label: 'مدیریت پروژه‌ها', label_en: 'Projects', kind: 'projects', fields: PROJECT_FIELDS },
  { key: 'products', label: 'مدیریت محصولات', label_en: 'Products', kind: 'products', fields: PRODUCT_FIELDS },
  { key: 'contracts', label: 'مدیریت قراردادها', label_en: 'Contracts', kind: 'contracts', fields: CONTRACT_FIELDS },
  { key: 'licenses', label: 'گواهینامه‌ها', label_en: 'Certificates', kind: 'licenses', fields: LICENSE_FIELDS },
  { key: 'albums', label: 'آلبوم تصاویر', label_en: 'Photo albums', kind: 'albums', fields: ALBUM_FIELDS },
  { key: 'notification-recipients', label: 'دفترچهٔ ایمیل و شماره‌ها', label_en: 'Email & phone directory', kind: 'content', fields: NOTIFICATION_RECIPIENT_FIELDS },
  { key: 'machinery', label: 'ماشین‌آلات', label_en: 'Machinery', kind: 'content' },
  { key: 'articles', label: 'اخبار و مقالات', label_en: 'News & articles', kind: 'content' },
];

const PROJECT_COLUMN_ALIASES: Record<string, string[]> = {
  title_fa: ['عنوان پروژه'],
  title_en: ['عنوان انگلیسی'],
  client_name_fa: ['کارفرما'],
  client_name_en: ['کارفرما انگلیسی', 'client'],
  contract_number: ['شماره قرارداد'],
  category_id: ['category', 'دسته‌بندی', 'دسته بندی'],
  year: ['سال'],
  status: ['وضعیت'],
  summary_fa: ['خلاصه فارسی', 'خلاصه'],
  summary_en: ['خلاصه انگلیسی'],
  description_fa: ['شرح فارسی'],
  description_en: ['شرح انگلیسی'],
  contract_type_fa: ['نوع قرارداد'],
  location_fa: ['محل اجرا'],
  cover_image: ['تصویر کاور', 'تصویر'],
  standards: ['استانداردها'],
};

const toCellValue = (value: unknown): string | number | boolean => {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return value;
  return JSON.stringify(value);
};

const isEmpty = (value: unknown): boolean => value === undefined || value === null || String(value).trim() === '';

const normalizePrivateMediaUrl = (value: string): string =>
  value.match(/^(?:https?:\/\/[^/]+)?(\/api\/v1\/media\/\d+\/download)(?:\?.*)?$/)?.[1] ?? value;

const parseBoolean = (value: unknown): boolean | undefined => {
  if (typeof value === 'boolean') return value;
  const text = String(value).trim().toLowerCase();
  if (['1', 'true', 'yes', 'بله', 'فعال'].includes(text)) return true;
  if (['0', 'false', 'no', 'خیر', 'غیرفعال'].includes(text)) return false;
  return undefined;
};

const parseFieldValue = (value: unknown, field: TransferField): unknown => {
  if (isEmpty(value)) return undefined;
  if (field.type === 'json') {
    if (typeof value !== 'string') return value;
    return JSON.parse(value);
  }
  if (field.type === 'boolean') return parseBoolean(value) ?? value;
  if (field.type === 'number' || /(^|_)id$/.test(field.name)) {
    const number = Number(value);
    return Number.isFinite(number) ? number : value;
  }
  return String(value).trim();
};

const unwrapRecord = (value: Record<string, unknown>): Record<string, unknown> => {
  const nested = value.data;
  return typeof nested === 'object' && nested !== null && !Array.isArray(nested)
    ? nested as Record<string, unknown>
    : value;
};

const getRecordTitle = (payload: Record<string, unknown>, line: number, language: 'fa' | 'en'): string => {
  const localizedKeys = language === 'en'
    ? ['title_en', 'name_en', 'question_en', 'contract_number', 'code', 'title_fa', 'name_fa', 'question_fa']
    : ['title_fa', 'name_fa', 'question_fa', 'contract_number', 'code'];
  for (const key of localizedKeys) {
    const value = payload[key];
    if (value !== undefined && value !== null && String(value).trim()) return String(value);
  }
  return `ردیف ${line}`;
};

const getListLimit = (dataset: TransferDataset): number =>
  ['contracts', 'licenses', 'albums'].includes(dataset.kind) ? 50 : 100;

const getExportRows = async (dataset: TransferDataset): Promise<Record<string, unknown>[]> => {
  const perPage = getListLimit(dataset);
  const rows: Record<string, unknown>[] = [];
  let page = 1;
  let lastPage = 1;

  do {
    const params = new URLSearchParams({ page: String(page), per_page: String(perPage) });
    const response = await apiRequest<PageResponse<Record<string, unknown>>>(`/admin/${dataset.key}?${params.toString()}`);
    if (!Array.isArray(response.data) || !Number.isInteger(response.meta?.last_page)) {
      throw new Error(`ساختار پاسخ بخش «${dataset.label}» معتبر نیست.`);
    }

    let pageRows = response.data;
    if (['projects', 'products', 'contracts', 'licenses', 'albums'].includes(dataset.kind)) {
      const detailedRows: Record<string, unknown>[] = [];
      for (let offset = 0; offset < pageRows.length; offset += 10) {
        const batch = pageRows.slice(offset, offset + 10);
        const details = await Promise.all(batch.map((record) => {
          const id = record.id;
          if (id === undefined || id === null) throw new Error(`شناسه یکی از رکوردهای «${dataset.label}» در پاسخ API وجود ندارد.`);
          return apiRequest<Record<string, unknown>>(`/admin/${dataset.key}/${encodeURIComponent(String(id))}`);
        }));
        detailedRows.push(...details.map(unwrapRecord));
      }
      pageRows = detailedRows;
    }

    rows.push(...pageRows.map((record) => {
      const output: Record<string, unknown> = {};
      if (record.id !== undefined) output.id = record.id;
      for (const field of dataset.fields ?? []) {
        if (field.name === 'media_ids' && dataset.kind === 'albums' && Array.isArray(record.media)) {
          output.media_ids = record.media
            .map((media) => typeof media === 'object' && media !== null ? (media as Record<string, unknown>).id : undefined)
            .filter((id) => id !== undefined);
        } else if (field.name === 'documents' && Array.isArray(record.documents)) {
          output.documents = record.documents.map((document) => {
            if (typeof document !== 'object' || document === null) return document;
            const value = document as Record<string, unknown>;
            return Object.fromEntries(
              ['title_fa', 'title_en', 'file_url', 'file_type', 'requires_auth']
                .filter((key) => Object.hasOwn(value, key))
                .map((key) => [key, key === 'file_url' && typeof value[key] === 'string'
                  ? normalizePrivateMediaUrl(value[key] as string)
                  : value[key]]),
            );
          });
        } else if (Object.hasOwn(record, field.name)) {
          const value = record[field.name];
          output[field.name] = field.name === 'document_url' && typeof value === 'string'
            ? normalizePrivateMediaUrl(value)
            : value;
        }
      }
      return output;
    }));

    lastPage = response.meta.last_page;
    if (lastPage < page) throw new Error(`شماره صفحه پاسخ بخش «${dataset.label}» معتبر نیست.`);
    page += 1;
  } while (page <= lastPage);

  return rows;
};

export const DataTransferAdminPage: React.FC = () => {
  const { addToast, bootstrap, language } = useAppStore();
  const isEnglish = language === 'en';
  const text = (persian: string, english: string) => isEnglish ? english : persian;
  const datasetLabel = (dataset: TransferDataset) => isEnglish ? dataset.label_en || dataset.label : dataset.label;
  const [datasets, setDatasets] = useState<TransferDataset[]>(SPECIAL_DATASETS);
  const [datasetKey, setDatasetKey] = useState('projects');
  const [fields, setFields] = useState<TransferField[]>(PROJECT_FIELDS);
  const [loadingDatasets, setLoadingDatasets] = useState(true);
  const [loadingFields, setLoadingFields] = useState(false);
  const [schemaError, setSchemaError] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [rows, setRows] = useState<TransferRow[]>([]);
  const fileInput = useRef<HTMLInputElement>(null);

  const selectedDataset = useMemo(
    () => datasets.find((dataset) => dataset.key === datasetKey),
    [datasets, datasetKey],
  );

  useEffect(() => {
    let active = true;
    apiRequest<{ data: ContentResource[] }>('/admin/content-resources')
      .then(({ data }) => {
        if (!active) return;
        const contentDatasets = data
          .filter((resource) => !resource.key.startsWith('notification-'))
          .filter((resource) => !SPECIAL_DATASETS.some((special) => special.key === resource.key))
          .map((resource): TransferDataset => ({
            key: resource.key,
            label: resource.label_fa,
            label_en: resource.label_en,
            kind: 'content',
          }));
        setDatasets([...SPECIAL_DATASETS, ...contentDatasets]);
      })
      .catch((error: unknown) => {
        if (active)         addToast('error', error instanceof Error ? error.message : text('دریافت بخش‌های قابل انتقال ناموفق بود.', 'Failed to load transferable sections.'));
      })
      .finally(() => {
        if (active) setLoadingDatasets(false);
      });
    return () => {
      active = false;
    };
  }, [addToast]);

  useEffect(() => {
    if (!selectedDataset) return;
    setRows([]);
    setSchemaError(false);
    if (selectedDataset.fields) {
      setFields(selectedDataset.fields);
      setLoadingFields(false);
      return;
    }

    let active = true;
    setLoadingFields(true);
    apiRequest<{ data: { fields: TransferField[] } }>(`/admin/content-schema/${selectedDataset.key}`)
      .then(({ data }) => {
        if (active) setFields(data.fields);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setFields([]);
        setSchemaError(true);
        addToast('error', error instanceof Error ? error.message : text('دریافت ساختار فیلدهای این بخش ناموفق بود.', 'Failed to load this section’s field structure.'));
      })
      .finally(() => {
        if (active) setLoadingFields(false);
      });

    return () => {
      active = false;
    };
  }, [selectedDataset, addToast]);

  const downloadTemplate = () => {
    if (!selectedDataset || fields.length === 0) return;
    try {
      const sheet = XLSX.utils.aoa_to_sheet([['id', ...fields.map((field) => field.name)]]);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, sheet, 'Template');
      XLSX.writeFile(workbook, `parspolad-${selectedDataset.key}-template.xlsx`);
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('دانلود قالب اکسل ناموفق بود.', 'Failed to download the Excel template.'));
    }
  };

  const exportDataset = async () => {
    if (!selectedDataset || fields.length === 0) return;
    setExporting(true);
    try {
      const records = await getExportRows(selectedDataset);
      const headers = ['id', ...fields.map((field) => field.name)];
      const sheetRows = records.map((record) => Object.fromEntries(
        headers.map((header) => [header, toCellValue(record[header])]),
      ));
      const sheet = XLSX.utils.json_to_sheet(sheetRows, { header: headers });
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, sheet, 'Data');
      XLSX.writeFile(workbook, `parspolad-${selectedDataset.key}.xlsx`);
      addToast('success', isEnglish
        ? `Exported ${records.length} records from “${datasetLabel(selectedDataset)}”.`
        : `خروجی ${records.length} رکورد از «${datasetLabel(selectedDataset)}» آماده شد.`);
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('خروجی اکسل ناموفق بود.', 'Excel export failed.'));
    } finally {
      setExporting(false);
    }
  };

  const previewImport = async (file?: File) => {
    if (!file || !selectedDataset) return;
    if (!/\.(xlsx|xls|csv)$/i.test(file.name) || file.size > 10 * 1024 * 1024) {
      addToast('error', 'فقط فایل xlsx، xls یا csv تا حجم ۱۰ مگابایت قابل بررسی است.');
      if (fileInput.current) fileInput.current.value = '';
      return;
    }
    if (fields.length === 0 || schemaError) {
      addToast('error', 'ساختار فیلدهای بخش انتخاب‌شده در دسترس نیست.');
      return;
    }

    setPreviewing(true);
    try {
      const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array' });
      const sheetName = workbook.SheetNames[0];
      if (!sheetName) throw new Error('فایل شیت قابل‌خواندن ندارد.');
      const sourceRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(workbook.Sheets[sheetName], {
        defval: '',
        raw: false,
      }).filter((row) => Object.values(row).some((value) => !isEmpty(value)));
      if (sourceRows.length === 0) throw new Error('فایل هیچ ردیف داده‌ای ندارد.');
      if (sourceRows.length > 500) throw new Error('حداکثر ۵۰۰ ردیف در هر بار قابل ورود است.');

      const fieldNames = new Set(fields.map((field) => field.name));
      const hasKnownColumns = sourceRows.some((row) => Object.keys(row).some((key) => key === 'id' || fieldNames.has(key)));
      if (!hasKnownColumns) throw new Error('ستون‌های فایل با قالب بخش انتخاب‌شده مطابقت ندارند.');

      const preview = sourceRows.map((sourceRow, index): TransferRow => {
        const errors: string[] = [];
        const payload: Record<string, unknown> = {};
        const rawId = sourceRow.id;
        let id: number | undefined;
        if (!isEmpty(rawId)) {
          const parsedId = Number(rawId);
          if (!Number.isSafeInteger(parsedId) || parsedId < 1) errors.push('شناسه باید عدد صحیح مثبت باشد.');
          else id = parsedId;
        }

        for (const field of fields) {
          const fieldValue = [field.name, ...(selectedDataset.key === 'projects' ? PROJECT_COLUMN_ALIASES[field.name] ?? [] : [])]
            .map((key) => sourceRow[key])
            .find((value) => !isEmpty(value));
          try {
            let value: unknown;
            if (selectedDataset.key === 'projects' && field.name === 'category_id' && !isEmpty(fieldValue)) {
              const label = String(fieldValue).trim();
              const category = bootstrap?.categories?.find((item) =>
                String(item.id) === label
                || item.slug === label
                || item.name_fa === label
                || item.name_en === label,
              );
              if (!category) {
                errors.push('دسته‌بندی باید با شناسه، نام یا شناسه یکتای دسته موجود تطبیق داشته باشد.');
                continue;
              }
              value = category.id;
            } else if (selectedDataset.key === 'projects' && field.name === 'standards' && typeof fieldValue === 'string') {
              try {
                value = JSON.parse(fieldValue);
              } catch {
                value = fieldValue.split(/[,،]/).map((item) => item.trim()).filter(Boolean);
              }
            } else {
              value = parseFieldValue(fieldValue, field);
            }
            if (value === undefined) {
              if (field.required) errors.push(`ستون ${field.name} الزامی است.`);
              else if (field.type !== 'json' && field.type !== 'boolean') payload[field.name] = null;
              continue;
            }
            if (field.name === 'document_url' && typeof value === 'string') {
              value = normalizePrivateMediaUrl(value);
            } else if (field.name === 'documents' && Array.isArray(value)) {
              value = value.map((document) => {
                if (typeof document !== 'object' || document === null) return document;
                const item = document as Record<string, unknown>;
                return {
                  ...item,
                  ...(typeof item.file_url === 'string' ? { file_url: normalizePrivateMediaUrl(item.file_url) } : {}),
                };
              });
            }
            if (field.type === 'number' && typeof value !== 'number') errors.push(`ستون ${field.name} باید عددی باشد.`);
            if (field.type === 'boolean' && typeof value !== 'boolean') errors.push(`ستون ${field.name} باید درست/نادرست باشد.`);
            if (
              field.type === 'json'
              && ['standards', 'images', 'videos', 'documents', 'media_ids'].includes(field.name)
              && !Array.isArray(value)
            ) errors.push(`ستون ${field.name} باید آرایه‌ای از مقادیر JSON باشد.`);
            payload[field.name] = value;
          } catch {
            errors.push(`مقدار ستون ${field.name} باید JSON معتبر باشد.`);
          }
        }

        return {
          line: index + 2,
          title: getRecordTitle(payload, index + 2, language),
          ...(id ? { id } : {}),
          payload,
          errors,
        };
      });
      setRows(preview);
      addToast('info', isEnglish
        ? `${preview.length} rows checked; ${preview.filter((row) => row.errors.length === 0).length} are ready to import.`
        : `${preview.length} ردیف بررسی شد؛ ${preview.filter((row) => row.errors.length === 0).length} ردیف آماده ورود است.`);
    } catch (error) {
      setRows([]);
      addToast('error', error instanceof Error ? error.message : 'خواندن فایل اکسل ناموفق بود.');
    } finally {
      setPreviewing(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const importValidRows = async () => {
    if (!selectedDataset) return;
    setImporting(true);
    setImportProgress(0);
    let imported = 0;
    const updatedRows = rows.map((row) => ({ ...row }));
    for (let index = 0; index < updatedRows.length; index += 1) {
      const row = updatedRows[index];
      if (row.errors.length > 0 || row.imported) continue;
      const method = row.id ? 'PUT' : 'POST';
      const path = `/admin/${selectedDataset.key}${row.id ? `/${row.id}` : ''}`;
      try {
        await apiRequest(path, { method, body: JSON.stringify(row.payload) });
        imported += 1;
        row.imported = true;
        delete row.importError;
      } catch (error) {
        row.importError = error instanceof Error ? error.message : 'خطای نامشخص هنگام ثبت ردیف.';
      }
      setImportProgress(index + 1);
    }
    setRows(updatedRows);
    setImporting(false);
    const failed = updatedRows.filter((row) => row.importError).length;
    addToast(imported > 0 ? 'success' : 'error', isEnglish
      ? `${imported} rows imported; ${failed} rows failed during final save.`
      : `${imported} ردیف وارد شد؛ ${failed} ردیف در ثبت نهایی خطا داشت.`);
  };

  const readyRows = rows.filter((row) => row.errors.length === 0 && !row.imported).length;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={ArrowLeftRight}
        eyebrow="Excel data transfer"
        title={text('ورود و خروج اکسل', 'Excel import & export')}
        description={text('مدیریت یکپارچه ورود و خروج داده‌های محتوا و دارایی‌های سازمان', 'Import and export content data and organization assets.')}
      />

      <section className="space-y-5 rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-4 shadow-(--theme-card-shadow) sm:p-6">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div className="min-w-0">
            <SearchableSelect
              label={text('بخش موردنظر', 'Select a section')}
              options={datasets.map((dataset) => ({ value: dataset.key, label: datasetLabel(dataset) }))}
              value={datasetKey}
              onChange={setDatasetKey}
              placeholder={text('انتخاب بخش...', 'Select a section...')}
              allowClear
              disabled={loadingDatasets || importing || exporting || previewing}
              compact
            />
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={downloadTemplate}
              disabled={!selectedDataset || loadingFields || schemaError}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-(--theme-border) bg-(--theme-surface) px-4 py-2 text-sm font-semibold text-(--theme-text) hover:border-(--theme-primary)/40 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ArrowDownToLine className="h-4 w-4" />
              {text('دانلود قالب', 'Download template')}
            </button>
            <button
              type="button"
              onClick={() => void exportDataset()}
              disabled={!selectedDataset || loadingFields || exporting || previewing || importing || schemaError}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <FileSpreadsheet className="h-4 w-4" />
              {exporting ? text('در حال دریافت داده‌ها...', 'Exporting data...') : text('خروجی اکسل', 'Export to Excel')}
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-3 rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-4 text-sm leading-7 text-(--theme-text-muted) md:flex-row md:items-center md:justify-between">
          <p>
            {isEnglish
              ? <>Download the template here. Leave the <code dir="ltr" className="rounded bg-(--theme-surface) px-1.5 py-0.5">id</code> column empty to create a record; an existing ID updates that record. Array and structured values must be valid JSON. xlsx, xls, and csv files up to 10 MB and 500 rows are supported.</>
              : <>قالب از همین صفحه دریافت شود. ستون <code dir="ltr" className="rounded bg-(--theme-surface) px-1.5 py-0.5">id</code> را برای ایجاد رکورد جدید خالی بگذارید؛ با شناسه موجود، رکورد به‌روزرسانی می‌شود. مقادیر آرایه‌ای و ساختاری باید به صورت JSON باشند. فایل‌های xlsx، xls و csv تا ۱۰ مگابایت و حداکثر ۵۰۰ ردیف پشتیبانی می‌شوند.</>}
          </p>
          <label className="inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border border-(--theme-border) bg-(--theme-surface) px-4 py-2 font-semibold text-(--theme-text) transition hover:border-(--theme-primary)/40 focus-within:outline-none focus-within:ring-2 focus-within:ring-(--theme-primary) focus-within:ring-offset-2">
            <Upload className="h-4 w-4" />
            {previewing ? text('در حال بررسی فایل...', 'Validating file...') : text('انتخاب فایل اکسل', 'Choose Excel file')}
            <input
              ref={fileInput}
              type="file"
              accept=".xlsx,.xls,.csv"
              disabled={!selectedDataset || loadingFields || previewing || importing || schemaError}
              className="sr-only"
              onChange={(event) => void previewImport(event.target.files?.[0])}
            />
          </label>
        </div>

        {loadingFields && <p className="text-sm text-(--theme-text-muted)">{text('در حال دریافت ساختار فیلدها...', 'Loading field structure...')}</p>}
        {selectedDataset && fields.length > 0 && !loadingFields && (
          <div className="flex flex-wrap gap-2" aria-label={text('ستون‌های قالب', 'Template columns')}>
            {fields.map((field) => (
              <span key={field.name} className="rounded-lg border border-(--theme-border) bg-(--theme-surface) px-2.5 py-1 text-xs text-(--theme-text-muted)" title={field.label_fa}>
                {field.name}{field.required ? ' *' : ''}
              </span>
            ))}
          </div>
        )}
      </section>

      {rows.length > 0 && (
        <section className="space-y-4 rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-4 shadow-(--theme-card-shadow) sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm font-bold text-(--theme-text)">
              {text('پیش‌نمایش', 'Preview')} {selectedDataset ? datasetLabel(selectedDataset) : ''}: {rows.length} {text('ردیف', 'rows')}
            </div>
            <button
              type="button"
              onClick={() => void importValidRows()}
              disabled={importing || readyRows === 0}
              className="min-h-10 rounded-lg bg-(--theme-btn-bg) px-4 py-2 text-xs font-semibold text-(--theme-btn-text) hover:bg-(--theme-btn-hover) disabled:cursor-not-allowed disabled:opacity-50"
            >
              {importing
                ? (isEnglish ? `Importing ${importProgress} of ${rows.length}...` : `در حال ورود ${importProgress} از ${rows.length}...`)
                : (isEnglish ? `Import ${readyRows} valid rows` : `ثبت ${readyRows} ردیف معتبر`)}
            </button>
          </div>
          <div className="overflow-x-auto rounded-xl border border-(--theme-border)">
            <table className="w-full min-w-[680px] text-right text-sm">
              <thead className="bg-(--theme-primary) text-xs text-(--theme-primary-foreground)">
                <tr>
                  <th className="px-3 py-3">{text('ردیف', 'Row')}</th>
                  <th className="px-3 py-3">{text('شناسه', 'ID')}</th>
                  <th className="px-3 py-3">{text('رکورد', 'Record')}</th>
                  <th className="px-3 py-3">{text('وضعیت', 'Status')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-(--theme-border)">
                {rows.map((row) => {
                  const messages = [...row.errors, ...(row.importError ? [row.importError] : [])];
                  const success = row.imported;
                  return (
                    <tr key={row.line} className="align-top">
                      <td className="whitespace-nowrap px-3 py-3 tabular-nums">{row.line}</td>
                      <td className="px-3 py-3">{row.id ?? text('جدید', 'New')}</td>
                      <td className="max-w-[260px] truncate px-3 py-3" title={row.title}>{row.title}</td>
                      <td className={`min-w-[280px] px-3 py-3 ${success ? 'text-emerald-700 dark:text-emerald-400' : messages.length ? 'text-red-600' : 'text-(--theme-text-muted)'}`}>
                        {success
                          ? text('با موفقیت ثبت شد', 'Saved successfully')
                          : messages.join(' · ') || (row.id ? text('آماده به‌روزرسانی', 'Ready to update') : text('آماده ایجاد', 'Ready to create'))}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
