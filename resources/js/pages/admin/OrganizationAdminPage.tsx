import React, { useEffect, useMemo, useState } from 'react';
import { Building2, ContactRound, Pencil, Plus, Settings2, Trash2, Users } from 'lucide-react';
import { apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import type { Department, TeamMember } from '../../types/index.ts';
import { TabbedFormModal, TabbedFormPanel } from '../../components/admin/TabbedFormModal.tsx';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog.tsx';
import { FileUploader } from '../../components/ui/FileUploader.tsx';
import { SearchableSelect } from '../../components/ui/SearchableSelect.tsx';
import { AdminPageHeader } from '../../components/admin/AdminPageHeader.tsx';

interface DepartmentForm {
  parent_id: string;
  name_fa: string;
  name_en: string;
  head_name_fa: string;
  head_name_en: string;
  head_title_fa: string;
  head_title_en: string;
  color: string;
  member_count: string;
  sort_order: string;
}

interface TeamForm {
  department_id: string;
  name_fa: string;
  name_en: string;
  role_fa: string;
  role_en: string;
  experience_years: string;
  email: string;
  phone: string;
  avatar_url: string;
  sort_order: string;
}

type PendingDelete =
  | { kind: 'department'; item: Department }
  | { kind: 'member'; item: TeamMember }
  | null;

const emptyDepartment: DepartmentForm = {
  parent_id: '',
  name_fa: '',
  name_en: '',
  head_name_fa: '',
  head_name_en: '',
  head_title_fa: '',
  head_title_en: '',
  color: '#B91C1C',
  member_count: '0',
  sort_order: '0',
};

const emptyMember: TeamForm = {
  department_id: '',
  name_fa: '',
  name_en: '',
  role_fa: '',
  role_en: '',
  experience_years: '0',
  email: '',
  phone: '',
  avatar_url: '',
  sort_order: '0',
};

const inputClass =
  'w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) px-3 py-2 text-sm text-(--theme-input-text) placeholder:text-(--theme-placeholder) outline-none focus:border-(--theme-primary)';

/**
 * Collects all descendant IDs of a department to prevent circular parent assignment in the UI.
 */
const collectDescendantIds = (departments: Department[], rootId: number): Set<number> => {
  const result = new Set<number>([rootId]);
  const queue = [rootId];
  while (queue.length > 0) {
    const currentId = queue.shift()!;
    for (const dept of departments) {
      if (dept.parent_id === currentId && !result.has(dept.id)) {
        result.add(dept.id);
        queue.push(dept.id);
      }
    }
  }
  return result;
};

export const OrganizationAdminPage: React.FC = () => {
  const addToast = useAppStore((state) => state.addToast);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDepartmentFilter, setSelectedDepartmentFilter] = useState<number | 'all'>('all');
  const [departmentModalOpen, setDepartmentModalOpen] = useState(false);
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState<Department | null>(null);
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);
  const [departmentForm, setDepartmentForm] = useState<DepartmentForm>(emptyDepartment);
  const [memberForm, setMemberForm] = useState<TeamForm>(emptyMember);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete>(null);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [departmentResponse, memberResponse] = await Promise.all([
        apiRequest<{ data: Department[] }>('/admin/departments?per_page=100'),
        apiRequest<{ data: TeamMember[] }>('/admin/team?per_page=100'),
      ]);
      setDepartments(
        [...departmentResponse.data].sort((a, b) => (a.sort_order - b.sort_order) || (a.id - b.id)),
      );
      setTeam(
        [...memberResponse.data].sort((a, b) => (a.sort_order - b.sort_order) || (a.id - b.id)),
      );
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : 'بارگذاری ساختار سازمانی ناموفق بود.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  // Disallow selecting self or any nested descendant as parent department.
  const excludedParentIds = useMemo(
    () => (editingDepartment ? collectDescendantIds(departments, editingDepartment.id) : new Set<number>()),
    [departments, editingDepartment],
  );

  // Actual registered TeamMember count per department for card metadata.
  const registeredCountByDept = useMemo(() => {
    const counts = new Map<number, number>();
    for (const member of team) {
      counts.set(member.department_id, (counts.get(member.department_id) ?? 0) + 1);
    }
    return counts;
  }, [team]);

  const filteredTeam = useMemo(
    () => (selectedDepartmentFilter === 'all'
      ? team
      : team.filter((member) => member.department_id === selectedDepartmentFilter)),
    [team, selectedDepartmentFilter],
  );

  const openNewDepartment = () => {
    setEditingDepartment(null);
    setDepartmentForm({ ...emptyDepartment, sort_order: String(departments.length * 10) });
    setDepartmentModalOpen(true);
  };

  const openEditDepartment = (department: Department) => {
    setEditingDepartment(department);
    setDepartmentForm({
      parent_id: department.parent_id === null ? '' : String(department.parent_id),
      name_fa: department.name_fa,
      name_en: department.name_en,
      head_name_fa: department.head_name_fa,
      head_name_en: department.head_name_en,
      head_title_fa: department.head_title_fa,
      head_title_en: department.head_title_en,
      color: department.color || '#B91C1C',
      member_count: String(department.member_count ?? 0),
      sort_order: String(department.sort_order ?? 0),
    });
    setDepartmentModalOpen(true);
  };

  const saveDepartment = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const requiredDepartmentFields = [
      departmentForm.name_fa,
      departmentForm.name_en,
      departmentForm.head_name_fa,
      departmentForm.head_name_en,
      departmentForm.head_title_fa,
      departmentForm.head_title_en,
    ];
    if (requiredDepartmentFields.some((value) => !value.trim())) {
      addToast('error', 'نام واحد و اطلاعات مدیر باید تکمیل شوند.');
      return;
    }
    const memberCount = Number(departmentForm.member_count);
    const departmentSort = Number(departmentForm.sort_order);
    if (
      [departmentForm.name_fa, departmentForm.name_en, departmentForm.head_name_fa, departmentForm.head_name_en, departmentForm.head_title_fa, departmentForm.head_title_en]
        .some((value) => value.length > 255)
      || (departmentForm.member_count !== '' && (!Number.isInteger(memberCount) || memberCount < 0))
      || (departmentForm.sort_order !== '' && (!Number.isInteger(departmentSort) || departmentSort < 0))
    ) {
      addToast('error', 'مقادیر واحد سازمانی معتبر نیستند.');
      return;
    }
    setSaving(true);
    const body = {
      ...departmentForm,
      parent_id: departmentForm.parent_id ? Number(departmentForm.parent_id) : null,
      member_count: Math.max(0, Number(departmentForm.member_count) || 0),
      sort_order: Math.max(0, Number(departmentForm.sort_order) || 0),
    };
    try {
      await apiRequest(editingDepartment
        ? `/admin/departments/${editingDepartment.id}`
        : '/admin/departments', {
        method: editingDepartment ? 'PUT' : 'POST',
        body: JSON.stringify(body),
      });
      setDepartmentModalOpen(false);
      addToast('success', editingDepartment ? 'واحد سازمانی بروزرسانی شد.' : 'واحد سازمانی اضافه شد.');
      await load();
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : 'ذخیره واحد سازمانی ناموفق بود.');
    } finally {
      setSaving(false);
    }
  };

  const openNewMember = (departmentId?: number) => {
    setEditingMember(null);
    const fallbackDeptId = selectedDepartmentFilter !== 'all'
      ? String(selectedDepartmentFilter)
      : (departments[0] ? String(departments[0].id) : '');
    setMemberForm({
      ...emptyMember,
      department_id: departmentId ? String(departmentId) : fallbackDeptId,
      sort_order: String(team.length * 10),
    });
    setMemberModalOpen(true);
  };

  const openEditMember = (member: TeamMember) => {
    setEditingMember(member);
    setMemberForm({
      department_id: String(member.department_id),
      name_fa: member.name_fa,
      name_en: member.name_en,
      role_fa: member.role_fa,
      role_en: member.role_en,
      experience_years: String(member.experience_years ?? 0),
      email: member.email || '',
      phone: member.phone || '',
      avatar_url: member.avatar_url || '',
      sort_order: String(member.sort_order ?? 0),
    });
    setMemberModalOpen(true);
  };

  const saveMember = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (
      !memberForm.department_id
      || !memberForm.name_fa.trim()
      || !memberForm.name_en.trim()
      || !memberForm.role_fa.trim()
      || !memberForm.role_en.trim()
    ) {
      addToast('error', 'نام، سمت و واحد سازمانی باید تکمیل شوند.');
      return;
    }
    const experience = Number(memberForm.experience_years);
    const memberSort = Number(memberForm.sort_order);
    if (
      [memberForm.name_fa, memberForm.name_en, memberForm.role_fa, memberForm.role_en].some((value) => value.length > 255)
      || memberForm.phone.length > 30
      || memberForm.email.length > 255
      || (memberForm.email !== '' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(memberForm.email))
      || !Number.isInteger(experience) || experience < 0 || experience > 100
      || (memberForm.sort_order !== '' && (!Number.isInteger(memberSort) || memberSort < 0))
    ) {
      addToast('error', 'مقادیر عضو سازمانی معتبر نیستند.');
      return;
    }
    setSaving(true);
    const body = {
      ...memberForm,
      department_id: Number(memberForm.department_id),
      experience_years: Math.max(0, Math.min(100, Number(memberForm.experience_years) || 0)),
      sort_order: Math.max(0, Number(memberForm.sort_order) || 0),
      email: memberForm.email.trim() || null,
      phone: memberForm.phone.trim() || null,
      avatar_url: memberForm.avatar_url.trim() || null,
    };
    try {
      await apiRequest(editingMember
        ? `/admin/team/${editingMember.id}`
        : '/admin/team', {
        method: editingMember ? 'PUT' : 'POST',
        body: JSON.stringify(body),
      });
      setMemberModalOpen(false);
      addToast('success', editingMember ? 'اطلاعات عضو تیم بروزرسانی شد.' : 'عضو جدید به تیم اضافه شد.');
      await load();
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : 'ذخیره عضو تیم ناموفق بود.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      if (pendingDelete.kind === 'department') {
        await apiRequest(`/admin/departments/${pendingDelete.item.id}`, { method: 'DELETE' });
        if (selectedDepartmentFilter === pendingDelete.item.id) {
          setSelectedDepartmentFilter('all');
        }
        addToast('success', 'واحد سازمانی حذف شد.');
      } else {
        await apiRequest(`/admin/team/${pendingDelete.item.id}`, { method: 'DELETE' });
        addToast('success', 'عضو تیم حذف شد.');
      }
      setPendingDelete(null);
      await load();
    } catch (error) {
      addToast(
        'error',
        error instanceof Error
          ? error.message
          : (pendingDelete.kind === 'department' ? 'حذف واحد سازمانی ناموفق بود.' : 'حذف عضو تیم ناموفق بود.'),
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-8">
      <AdminPageHeader
        icon={Building2}
        title="ساختار سازمانی، مدیران و تیم فنی"
        description="تعریف واحدهای سازمانی، مدیران کلیدی، ترتیب نمایش چارت و تصویر هر عضو."
        eyebrow={`${departments.length} واحد · ${team.length} عضو`}
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={openNewDepartment}
              className="inline-flex items-center gap-1.5 rounded-lg bg-(--theme-btn-bg) px-3.5 py-2 text-xs font-semibold text-(--theme-btn-text) hover:bg-(--theme-btn-hover)"
            >
              <Plus className="h-4 w-4" />
              افزودن واحد سازمانی
            </button>
            <button
              type="button"
              onClick={() => openNewMember()}
              disabled={departments.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-(--theme-border) bg-(--theme-surface) px-3.5 py-2 text-xs font-semibold text-(--theme-text) hover:bg-(--theme-surface-muted) disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              افزودن مدیر یا کارمند
            </button>
          </div>
        }
      />

      <section className="space-y-3">
        {loading ? (
          <p className="rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-4 text-sm text-(--theme-text-muted)" role="status">
            در حال بارگذاری ساختار سازمانی...
          </p>
        ) : departments.length === 0 ? (
          <p className="rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-4 text-sm text-(--theme-text-muted)">
            هنوز واحدی ثبت نشده است.
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {departments.map((department) => {
              const registeredCount = registeredCountByDept.get(department.id) ?? 0;
              const isFiltered = selectedDepartmentFilter === department.id;

              return (
                <article
                  key={department.id}
                  className={`rounded-2xl border p-4 shadow-(--theme-card-shadow) transition-colors ${
                    isFiltered
                      ? 'border-(--theme-primary) bg-(--theme-primary)/5'
                      : 'border-(--theme-card-border) bg-(--theme-card-surface)'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: department.color }} />
                        <h2 className="truncate text-sm font-bold text-(--theme-text)">{department.name_fa}</h2>
                      </div>
                      <p className="mt-1 text-[11px] text-(--theme-text-muted)" dir="ltr">{department.name_en}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditDepartment(department)}
                        className="rounded-md p-1.5 text-(--theme-text-muted) hover:bg-(--theme-surface-muted) hover:text-(--theme-primary-ink)"
                        aria-label={`ویرایش ${department.name_fa}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDelete({ kind: 'department', item: department })}
                        className="rounded-md p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                        aria-label={`حذف ${department.name_fa}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-4 border-t border-(--theme-border) pt-3 text-xs">
                    <p className="font-semibold text-(--theme-text)">{department.head_name_fa}</p>
                    <p className="mt-1 text-(--theme-text-muted)">{department.head_title_fa}</p>
                    <p className="mt-2 text-[11px] text-(--theme-text-muted)">
                      {department.parent_id
                        ? `زیرمجموعهٔ ${departments.find((parent) => parent.id === department.parent_id)?.name_fa || 'واحد دیگر'}`
                        : 'واحد اصلی'}
                      {' · ترتیب نمایش: '}
                      {department.sort_order ?? 0}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-(--theme-text-muted)">
                      <span className="inline-flex items-center gap-1 rounded-md bg-(--theme-surface-muted) px-2 py-0.5 tabular-nums">
                        <Users className="h-3 w-3" />
                        ظرفیت چارت: {department.member_count ?? 0}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedDepartmentFilter(isFiltered ? 'all' : department.id)}
                        className="inline-flex items-center gap-1 rounded-md bg-(--theme-surface-muted) px-2 py-0.5 font-medium text-(--theme-primary-ink) hover:underline tabular-nums"
                      >
                        اعضای ثبت‌شده: {registeredCount}
                      </button>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openNewMember(department.id)}
                    className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-(--theme-primary-ink) hover:underline"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    افزودن مدیر یا کارمند
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="space-y-4 rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-5 shadow-(--theme-card-shadow)">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-(--theme-text)">
              مدیران و کارکنان ({filteredTeam.length}{selectedDepartmentFilter !== 'all' ? ` از ${team.length}` : ''})
            </h2>
            <p className="mt-1 text-xs text-(--theme-text-muted)">ویرایش اطلاعات، عکس، واحد سازمانی و ترتیب نمایش کارت‌ها.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {departments.length > 0 && (
              <SearchableSelect
                ariaLabel="فیلتر اعضا بر اساس واحد سازمانی"
                value={selectedDepartmentFilter === 'all' ? 'all' : String(selectedDepartmentFilter)}
                onChange={(val) => {
                  setSelectedDepartmentFilter(val === 'all' ? 'all' : Number(val));
                }}
                options={[
                  { value: 'all', label: 'همهٔ واحدها' },
                  ...departments.map((department) => ({ value: String(department.id), label: department.name_fa })),
                ]}
                compact
                className="min-w-40"
              />
            )}
            <button
              type="button"
              onClick={() => openNewMember()}
              disabled={departments.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-(--theme-border) bg-(--theme-surface) px-3 py-2 text-xs font-semibold text-(--theme-text) hover:bg-(--theme-surface-muted) disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              افزودن عضو
            </button>
          </div>
        </div>
        {filteredTeam.length === 0 ? (
          <p className="rounded-xl bg-(--theme-surface-muted) p-4 text-sm text-(--theme-text-muted)">
            {selectedDepartmentFilter === 'all'
              ? 'هنوز مدیری یا کارمندی ثبت نشده است.'
              : 'برای این واحد سازمانی عضوی ثبت نشده است.'}
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {filteredTeam.map((member) => (
              <article key={member.id} className="flex items-start gap-3 rounded-xl border border-(--theme-card-border) bg-(--theme-card-surface) p-3 shadow-(--theme-card-shadow)">
                {member.avatar_url ? (
                  <img src={member.avatar_url} alt={member.name_fa} className="h-12 w-12 shrink-0 rounded-xl object-cover" />
                ) : (
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-(--theme-primary)/12 text-sm font-bold text-(--theme-primary-ink)">
                    {member.name_fa.slice(0, 1)}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-sm font-bold text-(--theme-text)">{member.name_fa}</h3>
                  <p className="mt-1 truncate text-xs text-(--theme-text-muted)">{member.role_fa}</p>
                  <p className="mt-1 truncate text-[11px] text-(--theme-text-muted)">
                    {departments.find((department) => department.id === member.department_id)?.name_fa || 'بدون واحد'}
                    {' · ترتیب '}
                    {member.sort_order ?? 0}
                  </p>
                </div>
                <div className="flex shrink-0">
                  <button type="button" onClick={() => openEditMember(member)} className="rounded-md p-1.5 text-(--theme-text-muted) hover:bg-(--theme-surface-muted) hover:text-(--theme-primary-ink)" aria-label={`ویرایش ${member.name_fa}`}>
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button type="button" onClick={() => setPendingDelete({ kind: 'member', item: member })} className="rounded-md p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30" aria-label={`حذف ${member.name_fa}`}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <TabbedFormModal
        open={departmentModalOpen}
        onClose={() => setDepartmentModalOpen(false)}
        title={editingDepartment ? 'ویرایش واحد سازمانی' : 'افزودن واحد سازمانی'}
        tabs={[
          { id: 'department', label: 'اطلاعات واحد', icon: <Building2 className="h-4 w-4" /> },
          { id: 'manager', label: 'مدیر واحد', icon: <ContactRound className="h-4 w-4" /> },
          { id: 'settings', label: 'ساختار و نمایش', icon: <Settings2 className="h-4 w-4" /> },
        ]}
        onSubmit={saveDepartment}
        submitLabel="ذخیره واحد سازمانی"
        saving={saving}
      >
        <TabbedFormPanel id="department">
          <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-semibold">
            <span>نام واحد (فارسی)</span>
            <input required maxLength={255} value={departmentForm.name_fa} onChange={(event) => setDepartmentForm({ ...departmentForm, name_fa: event.target.value })} className={inputClass} />
          </label>
          <label className="space-y-1 text-xs font-semibold">
            <span>نام واحد (انگلیسی)</span>
            <input required maxLength={255} dir="ltr" value={departmentForm.name_en} onChange={(event) => setDepartmentForm({ ...departmentForm, name_en: event.target.value })} className={inputClass} />
          </label>
          </div>
        </TabbedFormPanel>
        <TabbedFormPanel id="manager">
          <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-semibold">
            <span>نام مدیر (فارسی)</span>
            <input required maxLength={255} value={departmentForm.head_name_fa} onChange={(event) => setDepartmentForm({ ...departmentForm, head_name_fa: event.target.value })} className={inputClass} />
          </label>
          <label className="space-y-1 text-xs font-semibold">
            <span>نام مدیر (انگلیسی)</span>
            <input required maxLength={255} dir="ltr" value={departmentForm.head_name_en} onChange={(event) => setDepartmentForm({ ...departmentForm, head_name_en: event.target.value })} className={inputClass} />
          </label>
          <label className="space-y-1 text-xs font-semibold">
            <span>سمت مدیر (فارسی)</span>
            <input required maxLength={255} value={departmentForm.head_title_fa} onChange={(event) => setDepartmentForm({ ...departmentForm, head_title_fa: event.target.value })} className={inputClass} />
          </label>
          <label className="space-y-1 text-xs font-semibold">
            <span>سمت مدیر (انگلیسی)</span>
            <input required maxLength={255} dir="ltr" value={departmentForm.head_title_en} onChange={(event) => setDepartmentForm({ ...departmentForm, head_title_en: event.target.value })} className={inputClass} />
          </label>
          </div>
        </TabbedFormPanel>
        <TabbedFormPanel id="settings">
          <div className="grid gap-3 sm:grid-cols-2">
          <SearchableSelect
            label="واحد بالادست (برای ساخت زیرمجموعه)"
            value={departmentForm.parent_id}
            onChange={(parent_id) => setDepartmentForm({ ...departmentForm, parent_id })}
            options={[
              { value: '', label: 'واحد اصلی' },
              ...departments
                .filter((department) => !excludedParentIds.has(department.id))
                .map((department) => ({ value: String(department.id), label: department.name_fa })),
            ]}
            compact
          />
          <label className="space-y-1 text-xs font-semibold">
            <span>رنگ واحد</span>
            <input type="color" value={departmentForm.color} onChange={(event) => setDepartmentForm({ ...departmentForm, color: event.target.value })} className="h-10 w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) p-1" />
          </label>
          <label className="space-y-1 text-xs font-semibold">
            <span>تعداد پرسنل</span>
            <input type="number" min="0" value={departmentForm.member_count} onChange={(event) => setDepartmentForm({ ...departmentForm, member_count: event.target.value })} className={inputClass} />
          </label>
          <label className="space-y-1 text-xs font-semibold">
            <span>ترتیب نمایش (عدد کمتر، بالاتر)</span>
            <input type="number" min="0" value={departmentForm.sort_order} onChange={(event) => setDepartmentForm({ ...departmentForm, sort_order: event.target.value })} className={inputClass} />
          </label>
          </div>
        </TabbedFormPanel>
      </TabbedFormModal>

      <TabbedFormModal
        open={memberModalOpen}
        onClose={() => setMemberModalOpen(false)}
        title={editingMember ? 'ویرایش مدیر یا کارمند' : 'افزودن مدیر یا کارمند'}
        tabs={[
          { id: 'identity', label: 'اطلاعات فردی', icon: <ContactRound className="h-4 w-4" /> },
          { id: 'contact', label: 'راه‌های ارتباطی', icon: <Users className="h-4 w-4" /> },
          { id: 'display', label: 'تصویر و ترتیب', icon: <Settings2 className="h-4 w-4" /> },
        ]}
        onSubmit={saveMember}
        submitLabel="ذخیره اطلاعات"
        saving={saving}
        disabled={departments.length === 0}
      >
        <TabbedFormPanel id="identity">
          <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-semibold">
            <span>نام (فارسی)</span>
            <input required maxLength={255} value={memberForm.name_fa} onChange={(event) => setMemberForm({ ...memberForm, name_fa: event.target.value })} className={inputClass} />
          </label>
          <label className="space-y-1 text-xs font-semibold">
            <span>نام (انگلیسی)</span>
            <input required maxLength={255} dir="ltr" value={memberForm.name_en} onChange={(event) => setMemberForm({ ...memberForm, name_en: event.target.value })} className={inputClass} />
          </label>
          <label className="space-y-1 text-xs font-semibold">
            <span>سمت (فارسی)</span>
            <input required maxLength={255} value={memberForm.role_fa} onChange={(event) => setMemberForm({ ...memberForm, role_fa: event.target.value })} className={inputClass} />
          </label>
          <label className="space-y-1 text-xs font-semibold">
            <span>سمت (انگلیسی)</span>
            <input required maxLength={255} dir="ltr" value={memberForm.role_en} onChange={(event) => setMemberForm({ ...memberForm, role_en: event.target.value })} className={inputClass} />
          </label>
          <SearchableSelect
            label="واحد سازمانی"
            value={memberForm.department_id}
            onChange={(department_id) => setMemberForm({ ...memberForm, department_id })}
            options={[
              { value: '', label: 'انتخاب واحد' },
              ...departments.map((department) => ({ value: String(department.id), label: department.name_fa })),
            ]}
            compact
          />
          <label className="space-y-1 text-xs font-semibold">
            <span>سابقه (سال)</span>
            <input type="number" min="0" max="100" value={memberForm.experience_years} onChange={(event) => setMemberForm({ ...memberForm, experience_years: event.target.value })} className={inputClass} />
          </label>
          </div>
        </TabbedFormPanel>
        <TabbedFormPanel id="contact">
          <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-semibold">
            <span>ایمیل</span>
            <input type="email" maxLength={255} dir="ltr" value={memberForm.email} onChange={(event) => setMemberForm({ ...memberForm, email: event.target.value })} className={inputClass} />
          </label>
          <label className="space-y-1 text-xs font-semibold">
            <span>تلفن</span>
            <input type="tel" maxLength={30} dir="ltr" value={memberForm.phone} onChange={(event) => setMemberForm({ ...memberForm, phone: event.target.value })} className={inputClass} />
          </label>
          <div className="space-y-1 text-xs font-semibold sm:col-span-2">
            <span className="block">تصویر پرسنلی</span>
            <FileUploader
              folder="team"
              accept="image/*"
              label="بارگذاری یا رها کردن تصویر پرسنلی"
              currentUrl={memberForm.avatar_url || undefined}
              onUploaded={(url) => setMemberForm({ ...memberForm, avatar_url: url })}
            />
          </div>
          </div>
        </TabbedFormPanel>
        <TabbedFormPanel id="display">
          <label className="block space-y-1 text-xs font-semibold">
            <span>ترتیب نمایش کارت (عدد کمتر، بالاتر)</span>
            <input type="number" min="0" value={memberForm.sort_order} onChange={(event) => setMemberForm({ ...memberForm, sort_order: event.target.value })} className={inputClass} />
          </label>
        </TabbedFormPanel>
      </TabbedFormModal>

      <ConfirmDialog
        open={pendingDelete !== null}
        onClose={() => { if (!deleting) setPendingDelete(null); }}
        onConfirm={() => { void confirmDelete(); }}
        loading={deleting}
        title={pendingDelete?.kind === 'department' ? 'حذف واحد سازمانی' : 'حذف عضو تیم'}
        message={
          pendingDelete?.kind === 'department'
            ? `واحد «${pendingDelete.item.name_fa}» حذف شود؟ واحدهای زیرمجموعه و کارکنان وابسته باید ابتدا منتقل شوند.`
            : pendingDelete
              ? `اطلاعات «${pendingDelete.item.name_fa}» از ساختار سازمانی حذف شود؟`
              : ''
        }
        confirmLabel="بله، حذف شود"
      />
    </div>
  );
};
