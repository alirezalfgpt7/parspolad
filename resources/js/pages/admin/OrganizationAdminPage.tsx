import React, { useEffect, useMemo, useState } from 'react';
import { Building2, ContactRound, Pencil, Plus, Settings2, Trash2, UserPlus, Users } from 'lucide-react';
import { apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import type { Department, TeamMember } from '../../types/index.ts';
import { TabbedFormModal, TabbedFormPanel } from '../../components/admin/TabbedFormModal.tsx';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog.tsx';
import { FileUploader } from '../../components/ui/FileUploader.tsx';
import { Modal } from '../../components/ui/Modal.tsx';
import { SearchableSelect } from '../../components/ui/SearchableSelect.tsx';
import { AdminPageHeader } from '../../components/admin/AdminPageHeader.tsx';
import { AnimatedTabsEffect } from '../../components/effects/index.ts';
import { localizedText } from '../../utils/i18n.ts';

interface DepartmentForm {
  parent_id: string;
  chart_position: 'department' | 'ceo_assistant';
  name_fa: string;
  name_en: string;
  head_name_fa: string;
  head_name_en: string;
  head_title_fa: string;
  head_title_en: string;
  head_member_id: string;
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

interface DepartmentAssignmentChange {
  memberId: number;
  departmentId: number | null;
}

const emptyDepartment: DepartmentForm = {
  parent_id: '',
  chart_position: 'department',
  name_fa: '',
  name_en: '',
  head_name_fa: 'تخصیص‌نیافته',
  head_name_en: 'Unassigned',
  head_title_fa: 'مدیر واحد',
  head_title_en: 'Department manager',
  head_member_id: '',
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
  const language = useAppStore((state) => state.language);
  const isEnglish = language === 'en';
  const text = (persian: string, english: string) => isEnglish ? english : persian;
  const [departments, setDepartments] = useState<Department[]>([]);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDepartmentFilter, setSelectedDepartmentFilter] = useState<number | 'all'>('all');
  const [departmentModalOpen, setDepartmentModalOpen] = useState(false);
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [assignmentDepartment, setAssignmentDepartment] = useState<Department | null>(null);
  const [assignmentSearch, setAssignmentSearch] = useState('');
  const [assignmentSelectedIds, setAssignmentSelectedIds] = useState<number[]>([]);
  const [assigning, setAssigning] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState<Department | null>(null);
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);
  const [departmentForm, setDepartmentForm] = useState<DepartmentForm>(emptyDepartment);
  const [memberForm, setMemberForm] = useState<TeamForm>(emptyMember);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete>(null);
  const [organizationTab, setOrganizationTab] = useState<'structure' | 'team'>('structure');
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);
  const ceoDepartment = departments.find((department) => department.source_key === 'source-chart-ceo');
  const selectedManagerWillSync = Boolean(departmentForm.head_member_id)
    && departmentForm.head_member_id !== (editingDepartment?.head_member_id ? String(editingDepartment.head_member_id) : '');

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
      addToast('error', error instanceof Error ? error.message : text('بارگذاری ساختار سازمانی ناموفق بود.', 'Failed to load the organization structure.'));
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
      if (member.department_id !== null) {
        counts.set(member.department_id, (counts.get(member.department_id) ?? 0) + 1);
      }
    }
    return counts;
  }, [team]);

  const filteredTeam = useMemo(
    () => (selectedDepartmentFilter === 'all'
      ? team
      : team.filter((member) => member.department_id === selectedDepartmentFilter)),
    [team, selectedDepartmentFilter],
  );
  const assignmentCandidates = useMemo(() => {
    const query = assignmentSearch.trim().toLocaleLowerCase();
    if (!query) return team;

    return team.filter((member) => {
      const department = departments.find((item) => item.id === member.department_id);
      const departmentName = department ? localizedText(language, department.name_fa, department.name_en) : '';
      return [
        member.name_fa,
        member.name_en,
        member.role_fa,
        member.role_en,
        departmentName,
      ].some((value) => value.toLocaleLowerCase().includes(query));
    });
  }, [assignmentSearch, departments, team]);
  const assignmentChanges = useMemo(() => {
    if (!assignmentDepartment) return [];
    const selectedIds = new Set(assignmentSelectedIds);

    return team.flatMap<DepartmentAssignmentChange>((member) => {
      const selected = selectedIds.has(member.id);
      if (selected && member.department_id !== assignmentDepartment.id) {
        return [{ memberId: member.id, departmentId: assignmentDepartment.id }];
      }
      if (!selected && member.department_id === assignmentDepartment.id) {
        return [{ memberId: member.id, departmentId: null }];
      }
      return [];
    });
  }, [assignmentDepartment, assignmentSelectedIds, team]);
  const assignmentAffectsManagers = assignmentChanges.some((change) =>
    departments.some((department) => department.head_member_id === change.memberId),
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
      chart_position: department.chart_position ?? 'department',
      name_fa: department.name_fa,
      name_en: department.name_en,
      head_name_fa: department.head_name_fa,
      head_name_en: department.head_name_en,
      head_title_fa: department.head_title_fa,
      head_title_en: department.head_title_en,
      head_member_id: department.head_member_id ? String(department.head_member_id) : '',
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
      addToast('error', text('نام واحد و اطلاعات مدیر باید تکمیل شوند.', 'Complete the department and manager names in both languages.'));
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
      addToast('error', text('مقادیر واحد سازمانی معتبر نیستند.', 'Invalid department values.'));
      return;
    }
    setSaving(true);
    const body = {
      ...departmentForm,
      parent_id: departmentForm.parent_id ? Number(departmentForm.parent_id) : null,
      head_member_id: departmentForm.head_member_id ? Number(departmentForm.head_member_id) : null,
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
      addToast('success', editingDepartment ? text('واحد سازمانی بروزرسانی شد.', 'Department updated.') : text('واحد سازمانی اضافه شد.', 'Department added.'));
      await load();
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('ذخیره واحد سازمانی ناموفق بود.', 'Failed to save department.'));
    } finally {
      setSaving(false);
    }
  };

  const openNewMember = (departmentId?: number) => {
    setEditingMember(null);
    const fallbackDeptId = selectedDepartmentFilter !== 'all'
      ? String(selectedDepartmentFilter)
      : '';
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
      department_id: member.department_id === null ? '' : String(member.department_id),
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

  const openAssignmentModal = (department: Department) => {
    setAssignmentDepartment(department);
    setAssignmentSearch('');
    setAssignmentSelectedIds(
      team.filter((member) => member.department_id === department.id).map((member) => member.id),
    );
  };

  const closeAssignmentModal = () => {
    if (assigning) return;
    setAssignmentDepartment(null);
    setAssignmentSearch('');
    setAssignmentSelectedIds([]);
  };

  const assignSelectedMembers = async () => {
    if (!assignmentDepartment) return;
    const targetDepartment = assignmentDepartment;
    const changes = assignmentChanges;
    if (changes.length === 0) return;

    setAssigning(true);
    const results = await Promise.allSettled(
      changes.map((change) => apiRequest(`/admin/team/${change.memberId}`, {
        method: 'PUT',
        body: JSON.stringify({ department_id: change.departmentId }),
      })),
    );
    const succeededChanges = changes.filter((_, index) => results[index].status === 'fulfilled');
    const failedChanges = changes.filter((_, index) => results[index].status === 'rejected');
    const failedIds = failedChanges.map((change) => change.memberId);

    await load();
    if (failedChanges.length === 0) {
      setAssignmentDepartment(null);
      setAssignmentSelectedIds([]);
      setAssignmentSearch('');
      const addedCount = succeededChanges.filter((change) => change.departmentId !== null).length;
      const removedCount = succeededChanges.length - addedCount;
      const summary = [
        addedCount > 0 ? (isEnglish ? `${addedCount} members assigned to the department` : `${addedCount} نفر به واحد منتسب شدند`) : '',
        removedCount > 0 ? (isEnglish ? `${removedCount} members unassigned and kept in the team list` : `${removedCount} نفر از انتساب خارج شدند و در فهرست کارکنان باقی ماندند`) : '',
      ].filter(Boolean).join('؛ ');
      addToast('success', summary);
    } else {
      const selectedIds = new Set(assignmentSelectedIds);
      failedChanges.forEach((change) => {
        const wasAssigned = team.some(
          (member) => member.id === change.memberId && member.department_id === targetDepartment.id,
        );
        if (wasAssigned) selectedIds.add(change.memberId);
        else selectedIds.delete(change.memberId);
      });
      setAssignmentSelectedIds([...selectedIds]);
      const firstFailure = results.find((result) => result.status === 'rejected');
      const reason = firstFailure?.status === 'rejected' && firstFailure.reason instanceof Error
        ? ` ${firstFailure.reason.message}`
        : '';
      addToast(
        'error',
        isEnglish
          ? `${succeededChanges.length} changes applied; ${failedIds.length} failed.${reason}`
          : `${succeededChanges.length} تغییر اعمال شد و ${failedIds.length} تغییر ناموفق بود.${reason}`,
      );
    }
    setAssigning(false);
  };

  const saveMember = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (
      !memberForm.name_fa.trim()
      || !memberForm.name_en.trim()
      || !memberForm.role_fa.trim()
      || !memberForm.role_en.trim()
    ) {
      addToast('error', text('نام و سمت فارسی و انگلیسی باید تکمیل شوند.', 'Complete the member name and role in both languages.'));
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
      addToast('error', text('مقادیر عضو سازمانی معتبر نیستند.', 'Invalid team member values.'));
      return;
    }
    setSaving(true);
    const body = {
      ...memberForm,
      department_id: memberForm.department_id ? Number(memberForm.department_id) : null,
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
      addToast('success', editingMember ? text('اطلاعات عضو تیم بروزرسانی شد.', 'Team member updated.') : text('عضو جدید به تیم اضافه شد.', 'Team member added.'));
      await load();
    } catch (error) {
      addToast('error', error instanceof Error ? error.message : text('ذخیره عضو تیم ناموفق بود.', 'Failed to save team member.'));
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
        addToast('success', text('واحد سازمانی حذف شد.', 'Department deleted.'));
      } else {
        await apiRequest(`/admin/team/${pendingDelete.item.id}`, { method: 'DELETE' });
        addToast('success', text('عضو تیم حذف شد.', 'Team member deleted.'));
      }
      setPendingDelete(null);
      await load();
    } catch (error) {
      addToast(
        'error',
        error instanceof Error
          ? error.message
          : (pendingDelete.kind === 'department' ? text('حذف واحد سازمانی ناموفق بود.', 'Failed to delete department.') : text('حذف عضو تیم ناموفق بود.', 'Failed to delete team member.')),
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="w-full min-w-0 space-y-8 overflow-x-hidden">
      <AdminPageHeader
        icon={Building2}
        title={text('ساختار سازمانی، مدیران و تیم فنی', 'Organization, managers & technical team')}
        description={text('تعریف واحدهای سازمانی، مدیران کلیدی، ترتیب نمایش چارت و تصویر هر عضو.', 'Manage departments, key managers, chart order, and team member photos.')}
        eyebrow={isEnglish ? `${departments.length} departments · ${team.length} members` : `${departments.length} واحد · ${team.length} عضو`}
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={openNewDepartment}
              className="inline-flex items-center gap-1.5 rounded-lg bg-(--theme-btn-bg) px-3.5 py-2 text-xs font-semibold text-(--theme-btn-text) hover:bg-(--theme-btn-hover)"
            >
              <Plus className="h-4 w-4" />
              {text('افزودن واحد سازمانی', 'Add department')}
            </button>
          </div>
        }
      />

      <AnimatedTabsEffect
        ariaLabel={language === 'en' ? 'Organization sections' : 'بخش‌های ساختار سازمانی'}
        activeId={organizationTab}
        onChange={(next) => setOrganizationTab(next as 'structure' | 'team')}
        items={[
          {
            id: 'structure',
            label: language === 'en' ? 'Structure' : 'ساختار',
            description: language === 'en' ? 'Organizational units' : 'واحدهای سازمانی',
            icon: <Building2 className="h-4 w-4" />,
          },
          {
            id: 'team',
            label: language === 'en' ? 'Managers & employees' : 'مدیران و کارکنان',
            description: language === 'en' ? 'Member profiles and assignments' : 'پروفایل و انتساب اعضا',
            icon: <Users className="h-4 w-4" />,
          },
        ]}
      />

      {organizationTab === 'structure' && (
      <section className="w-full min-w-0 space-y-3 overflow-hidden">
        {loading ? (
          <p className="rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-4 text-sm text-(--theme-text-muted)" role="status">
            {text('در حال بارگذاری ساختار سازمانی...', 'Loading organization structure...')}
          </p>
        ) : departments.length === 0 ? (
          <p className="rounded-xl border border-(--theme-border) bg-(--theme-surface-muted) p-4 text-sm text-(--theme-text-muted)">
            {text('هنوز واحدی ثبت نشده است.', 'No departments have been added yet.')}
          </p>
        ) : (
          <div className="grid min-w-0 gap-4 md:grid-cols-2 lg:grid-cols-3">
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
                        <h2 className="truncate text-sm font-bold text-(--theme-text)">{localizedText(language, department.name_fa, department.name_en)}</h2>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditDepartment(department)}
                        className="rounded-md p-1.5 text-(--theme-text-muted) hover:bg-(--theme-surface-muted) hover:text-(--theme-primary-ink)"
                        aria-label={`${text('ویرایش', 'Edit')} ${localizedText(language, department.name_fa, department.name_en)}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDelete({ kind: 'department', item: department })}
                        className="rounded-md p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                        aria-label={`${text('حذف', 'Delete')} ${localizedText(language, department.name_fa, department.name_en)}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-4 border-t border-(--theme-border) pt-3 text-xs">
                    <p className="font-semibold text-(--theme-text)">{localizedText(language, department.head_name_fa, department.head_name_en)}</p>
                    <p className="mt-1 text-(--theme-text-muted)">{localizedText(language, department.head_title_fa, department.head_title_en)}</p>
                    <p className="mt-2 text-[11px] text-(--theme-text-muted)">
                      {department.parent_id
                        ? `${text('زیرمجموعهٔ', 'Subdepartment of')} ${localizedText(language, departments.find((parent) => parent.id === department.parent_id)?.name_fa, departments.find((parent) => parent.id === department.parent_id)?.name_en) || text('واحد دیگر', 'another department')}`
                        : text('واحد اصلی', 'Top-level department')}
                      {` · ${text('ترتیب نمایش:', 'Display order: ')}${department.sort_order ?? 0}`}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-(--theme-text-muted)">
                      <span className="inline-flex items-center gap-1 rounded-md bg-(--theme-surface-muted) px-2 py-0.5 tabular-nums">
                        <Users className="h-3 w-3" />
                        {text('ظرفیت چارت:', 'Chart capacity:')} {department.member_count ?? 0}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedDepartmentFilter(isFiltered ? 'all' : department.id)}
                        className="inline-flex items-center gap-1 rounded-md bg-(--theme-surface-muted) px-2 py-0.5 font-medium text-(--theme-primary-ink) hover:underline tabular-nums"
                      >
                        {text('اعضای ثبت‌شده:', 'Assigned members:')} {registeredCount}
                      </button>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openAssignmentModal(department)}
                    className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-(--theme-primary-ink) hover:underline"
                    aria-label={`${text('انتصاب افراد به', 'Assign members to')} ${localizedText(language, department.name_fa, department.name_en)}`}
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    {text('انتصاب افراد', 'Assign members')}
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>
      )}

      {organizationTab === 'team' && (
      <section className="w-full min-w-0 space-y-4 overflow-hidden rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-3 shadow-(--theme-card-shadow) sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-(--theme-text)">
              {text('مدیران و کارکنان', 'Managers & employees')} ({filteredTeam.length}{selectedDepartmentFilter !== 'all' ? ` ${text('از', 'of')} ${team.length}` : ''})
            </h2>
            <p className="mt-1 text-xs text-(--theme-text-muted)">{text('ویرایش اطلاعات، عکس، واحد سازمانی و ترتیب نمایش کارت‌ها.', 'Edit profiles, photos, departments, and card order.')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {departments.length > 0 && (
              <SearchableSelect
                ariaLabel={text('فیلتر اعضا بر اساس واحد سازمانی', 'Filter members by department')}
                value={selectedDepartmentFilter === 'all' ? 'all' : String(selectedDepartmentFilter)}
                onChange={(val) => {
                  setSelectedDepartmentFilter(val === 'all' ? 'all' : Number(val));
                }}
                options={[
                  { value: 'all', label: text('همهٔ واحدها', 'All departments') },
                  ...departments.map((department) => ({ value: String(department.id), label: localizedText(language, department.name_fa, department.name_en) })),
                ]}
                compact
                className="min-w-40"
              />
            )}
            <button
              type="button"
              onClick={() => openNewMember()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-(--theme-border) bg-(--theme-surface) px-3 py-2 text-xs font-semibold text-(--theme-text) hover:bg-(--theme-surface-muted) disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {text('افزودن عضو', 'Add member')}
            </button>
          </div>
        </div>
        {filteredTeam.length === 0 ? (
          <p className="rounded-xl bg-(--theme-surface-muted) p-4 text-sm text-(--theme-text-muted)">
            {selectedDepartmentFilter === 'all'
              ? text('هنوز مدیری یا کارمندی ثبت نشده است.', 'No managers or employees have been added yet.')
              : text('برای این واحد سازمانی عضوی ثبت نشده است.', 'No members are assigned to this department.')}
          </p>
        ) : (
          <div className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {filteredTeam.map((member) => (
              <article key={member.id} className="flex w-full min-w-0 items-start gap-2 overflow-hidden rounded-xl border border-(--theme-card-border) bg-(--theme-card-surface) p-2 shadow-(--theme-card-shadow) sm:gap-3 sm:p-3">
                {member.avatar_url ? (
                  <img src={member.avatar_url} alt={localizedText(language, member.name_fa, member.name_en)} className="h-12 w-12 shrink-0 rounded-xl object-cover" />
                ) : (
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-(--theme-primary)/12 text-sm font-bold text-(--theme-primary-ink)">
                    {localizedText(language, member.name_fa, member.name_en).slice(0, 1)}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-sm font-bold text-(--theme-text)">{localizedText(language, member.name_fa, member.name_en)}</h3>
                  <p className="mt-1 truncate text-xs text-(--theme-text-muted)">{localizedText(language, member.role_fa, member.role_en)}</p>
                  <p className="mt-1 truncate text-[11px] text-(--theme-text-muted)">
                    {localizedText(language, departments.find((department) => department.id === member.department_id)?.name_fa, departments.find((department) => department.id === member.department_id)?.name_en) || text('بدون واحد', 'Unassigned')}
                    {` · ${text('ترتیب', 'Order')} `}
                    {member.sort_order ?? 0}
                  </p>
                </div>
                <div className="flex shrink-0">
                  <button type="button" onClick={() => openEditMember(member)} className="rounded-md p-1.5 text-(--theme-text-muted) hover:bg-(--theme-surface-muted) hover:text-(--theme-primary-ink)" aria-label={`${text('ویرایش', 'Edit')} ${localizedText(language, member.name_fa, member.name_en)}`}>
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button type="button" onClick={() => setPendingDelete({ kind: 'member', item: member })} className="rounded-md p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30" aria-label={`${text('حذف', 'Delete')} ${localizedText(language, member.name_fa, member.name_en)}`}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
      )}

      <TabbedFormModal
        open={departmentModalOpen}
        onClose={() => setDepartmentModalOpen(false)}
        title={editingDepartment ? text('ویرایش واحد سازمانی', 'Edit department') : text('افزودن واحد سازمانی', 'Add department')}
        tabs={[
          { id: 'department', label: text('اطلاعات واحد', 'Department details'), icon: <Building2 className="h-4 w-4" /> },
          { id: 'settings', label: text('ساختار و نمایش', 'Structure & display'), icon: <Settings2 className="h-4 w-4" /> },
          { id: 'manager', label: text('مدیر واحد', 'Department manager'), icon: <ContactRound className="h-4 w-4" /> },
        ]}
        onSubmit={saveDepartment}
        submitLabel={text('ذخیره واحد سازمانی', 'Save department')}
        saving={saving}
      >
        <TabbedFormPanel id="department">
          <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-semibold">
            <span>{text('نام واحد (فارسی)', 'Department name (Persian)')}</span>
            <input required maxLength={255} value={departmentForm.name_fa} onChange={(event) => setDepartmentForm({ ...departmentForm, name_fa: event.target.value })} className={inputClass} />
          </label>
          <label className="space-y-1 text-xs font-semibold">
            <span>{text('نام واحد (انگلیسی)', 'Department name (English)')}</span>
            <input required maxLength={255} dir="ltr" value={departmentForm.name_en} onChange={(event) => setDepartmentForm({ ...departmentForm, name_en: event.target.value })} className={inputClass} />
          </label>
          </div>
        </TabbedFormPanel>
        <TabbedFormPanel id="manager">
          <div className="grid gap-3 sm:grid-cols-2">
            <SearchableSelect
              label={text('مدیر این واحد', 'Department manager')}
              value={departmentForm.head_member_id}
              onChange={(head_member_id) => {
                const manager = team.find((member) => String(member.id) === head_member_id);
                setDepartmentForm((current) => ({
                  ...current,
                  head_member_id,
                  head_name_fa: manager?.name_fa ?? 'تخصیص‌نیافته',
                  head_name_en: manager?.name_en ?? 'Unassigned',
                  head_title_fa: manager?.role_fa ?? 'مدیر واحد',
                  head_title_en: manager?.role_en ?? 'Department manager',
                }));
              }}
              options={[
                { value: '', label: text('بدون انتصاب', 'Unassigned') },
                ...team
                  .filter((member) => editingDepartment && member.department_id === editingDepartment.id)
                  .map((member) => ({
                    value: String(member.id),
                    label: localizedText(language, member.name_fa, member.name_en),
                    sublabel: localizedText(language, member.role_fa, member.role_en),
                  })),
              ]}
              disabled={!editingDepartment || !team.some((member) => member.department_id === editingDepartment.id)}
              compact
            />
            <label className="space-y-1 text-xs font-semibold">
              <span>{text('عنوان مسئول (فارسی)', 'Manager title (Persian)')}</span>
              <input
                required
                maxLength={255}
                value={departmentForm.head_title_fa}
                onChange={(event) => setDepartmentForm({ ...departmentForm, head_title_fa: event.target.value })}
                className={inputClass}
                disabled={selectedManagerWillSync}
              />
            </label>
            <label className="space-y-1 text-xs font-semibold">
              <span>{text('عنوان مسئول (انگلیسی)', 'Manager title (English)')}</span>
              <input
                required
                maxLength={255}
                dir="ltr"
                value={departmentForm.head_title_en}
                onChange={(event) => setDepartmentForm({ ...departmentForm, head_title_en: event.target.value })}
                className={inputClass}
                disabled={selectedManagerWillSync}
              />
            </label>
            <p className="text-xs leading-6 text-(--theme-text-muted) sm:col-span-2">
              {selectedManagerWillSync
                ? text('با انتخاب مدیر جدید، عنوان او از سمت ثبت‌شده در پروفایلش همگام می‌شود.', 'Selecting a new manager syncs the title from their team profile.')
                : text('عنوان نمایش‌داده‌شده در کارت اینجا قابل ویرایش است؛ اگر مدیر عضو تیم باشد، با انتخاب مجدد او عنوان از سمت پروفایلش همگام می‌شود.', 'Edit the title shown on the card here. Selecting a team member as manager syncs their profile role.')}
            </p>
          </div>
        </TabbedFormPanel>
        <TabbedFormPanel id="settings">
          <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-semibold">
            <span>{text('نوع جایگاه در نمودار', 'Chart position type')}</span>
            <select
              value={departmentForm.chart_position}
              onChange={(event) => {
                const chartPosition = event.target.value as DepartmentForm['chart_position'];
                setDepartmentForm((current) => ({
                  ...current,
                  chart_position: chartPosition,
                  ...(chartPosition === 'ceo_assistant'
                    ? {
                      parent_id: ceoDepartment ? String(ceoDepartment.id) : '',
                      head_title_fa: current.chart_position === 'ceo_assistant'
                        ? current.head_title_fa
                        : 'دستیار مدیرعامل',
                      head_title_en: current.chart_position === 'ceo_assistant'
                        ? current.head_title_en
                        : 'CEO Assistant',
                    }
                    : {}),
                }));
              }}
              className={inputClass}
            >
              <option value="department">{text('واحد یا ساختار عادی', 'Department')}</option>
              <option value="ceo_assistant" disabled={!ceoDepartment}>{text('جایگاه دستیار مدیرعامل', 'CEO assistant position')}</option>
            </select>
            {!ceoDepartment && (
              <span className="block font-normal text-(--theme-text-muted)">
                {text('برای تعریف دستیار، ابتدا ساختار مدیریت عامل باید وجود داشته باشد.', 'Create the executive management department before adding an assistant.')}
              </span>
            )}
          </label>
          <SearchableSelect
            label={departmentForm.chart_position === 'ceo_assistant'
              ? text('مدیریت عامل (والد جایگاه دستیار)', 'Executive management (parent)')
              : text('واحد بالادست (برای ساخت زیرمجموعه)', 'Parent department')}
            value={departmentForm.parent_id}
            onChange={(parent_id) => setDepartmentForm({ ...departmentForm, parent_id })}
            options={[
              { value: '', label: text('واحد اصلی', 'Top-level department') },
              ...departments
                .filter((department) => !excludedParentIds.has(department.id)
                  && department.chart_position !== 'ceo_assistant')
                .map((department) => ({ value: String(department.id), label: localizedText(language, department.name_fa, department.name_en) })),
            ]}
            disabled={departmentForm.chart_position === 'ceo_assistant'}
            compact
          />
          <label className="space-y-1 text-xs font-semibold">
            <span>{text('رنگ واحد', 'Department color')}</span>
            <input type="color" value={departmentForm.color} onChange={(event) => setDepartmentForm({ ...departmentForm, color: event.target.value })} className="h-10 w-full rounded-lg border border-(--theme-input-border) bg-(--theme-input-bg) p-1" />
          </label>
          <label className="space-y-1 text-xs font-semibold">
            <span>{text('تعداد پرسنل', 'Staff count')}</span>
            <input type="number" min="0" value={departmentForm.member_count} onChange={(event) => setDepartmentForm({ ...departmentForm, member_count: event.target.value })} className={inputClass} />
          </label>
          <label className="space-y-1 text-xs font-semibold">
            <span>{text('ترتیب نمایش (عدد کمتر، بالاتر)', 'Display order (lower numbers appear first)')}</span>
            <input type="number" min="0" value={departmentForm.sort_order} onChange={(event) => setDepartmentForm({ ...departmentForm, sort_order: event.target.value })} className={inputClass} />
          </label>
          </div>
        </TabbedFormPanel>
      </TabbedFormModal>

      <TabbedFormModal
        open={memberModalOpen}
        onClose={() => setMemberModalOpen(false)}
        title={editingMember ? text('ویرایش مدیر یا کارمند', 'Edit manager or employee') : text('افزودن مدیر یا کارمند', 'Add manager or employee')}
        tabs={[
          { id: 'identity', label: text('اطلاعات فردی', 'Profile'), icon: <ContactRound className="h-4 w-4" /> },
          { id: 'contact', label: text('راه‌های ارتباطی', 'Contact'), icon: <Users className="h-4 w-4" /> },
          { id: 'display', label: text('ترتیب نمایش', 'Display order'), icon: <Settings2 className="h-4 w-4" /> },
        ]}
        onSubmit={saveMember}
        submitLabel={text('ذخیره اطلاعات', 'Save profile')}
        saving={saving}
        disabled={departments.length === 0}
      >
        <TabbedFormPanel id="identity">
          <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-semibold">
            <span>{text('نام (فارسی)', 'Name (Persian)')}</span>
            <input required maxLength={255} value={memberForm.name_fa} onChange={(event) => setMemberForm({ ...memberForm, name_fa: event.target.value })} className={inputClass} />
          </label>
          <label className="space-y-1 text-xs font-semibold">
            <span>{text('نام (انگلیسی)', 'Name (English)')}</span>
            <input required maxLength={255} dir="ltr" value={memberForm.name_en} onChange={(event) => setMemberForm({ ...memberForm, name_en: event.target.value })} className={inputClass} />
          </label>
          <label className="space-y-1 text-xs font-semibold">
            <span>{text('سمت (فارسی)', 'Role (Persian)')}</span>
            <input required maxLength={255} value={memberForm.role_fa} onChange={(event) => setMemberForm({ ...memberForm, role_fa: event.target.value })} className={inputClass} />
          </label>
          <label className="space-y-1 text-xs font-semibold">
            <span>{text('سمت (انگلیسی)', 'Role (English)')}</span>
            <input required maxLength={255} dir="ltr" value={memberForm.role_en} onChange={(event) => setMemberForm({ ...memberForm, role_en: event.target.value })} className={inputClass} />
          </label>
          <div className="space-y-1 text-xs font-semibold sm:col-span-2">
            <span className="block">{text('تصویر پرسنلی', 'Profile photo')}</span>
            <FileUploader
              folder="team"
              accept="image/*"
              label={text('انتخاب یا بارگذاری تصویر پرسنلی', 'Select or upload profile photo')}
              currentUrl={memberForm.avatar_url || undefined}
              onUploaded={(url) => setMemberForm((current) => ({ ...current, avatar_url: url }))}
            />
          </div>
          <SearchableSelect
            label={text('واحد سازمانی', 'Department')}
            value={memberForm.department_id}
            onChange={(department_id) => setMemberForm({ ...memberForm, department_id })}
            options={[
              { value: '', label: text('بدون واحد', 'Unassigned') },
              ...departments.map((department) => ({ value: String(department.id), label: localizedText(language, department.name_fa, department.name_en) })),
            ]}
            compact
          />
          <p className="self-end text-xs leading-6 text-(--theme-text-muted)">
            {text('انتخاب واحد اختیاری است؛ عضو بدون واحد نیز در فهرست کارکنان باقی می‌ماند.', 'Department assignment is optional; unassigned members remain in the team list.')}
          </p>
          <label className="space-y-1 text-xs font-semibold">
            <span>{text('سابقه (سال)', 'Experience (years)')}</span>
            <input type="number" min="0" max="100" value={memberForm.experience_years} onChange={(event) => setMemberForm({ ...memberForm, experience_years: event.target.value })} className={inputClass} />
          </label>
          </div>
        </TabbedFormPanel>
        <TabbedFormPanel id="contact">
          <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-semibold">
            <span>{text('ایمیل', 'Email')}</span>
            <input type="email" maxLength={255} dir="ltr" value={memberForm.email} onChange={(event) => setMemberForm({ ...memberForm, email: event.target.value })} className={inputClass} />
          </label>
          <label className="space-y-1 text-xs font-semibold">
            <span>{text('تلفن', 'Phone')}</span>
            <input type="tel" maxLength={30} dir="ltr" value={memberForm.phone} onChange={(event) => setMemberForm({ ...memberForm, phone: event.target.value })} className={inputClass} />
          </label>
          </div>
        </TabbedFormPanel>
        <TabbedFormPanel id="display">
          <label className="block space-y-1 text-xs font-semibold">
            <span>{text('ترتیب نمایش کارت (عدد کمتر، بالاتر)', 'Card order (lower numbers appear first)')}</span>
            <input type="number" min="0" value={memberForm.sort_order} onChange={(event) => setMemberForm({ ...memberForm, sort_order: event.target.value })} className={inputClass} />
          </label>
        </TabbedFormPanel>
      </TabbedFormModal>

      <Modal
        open={assignmentDepartment !== null}
        onClose={closeAssignmentModal}
        title={assignmentDepartment ? `${text('انتصاب افراد به', 'Assign members to')} ${localizedText(language, assignmentDepartment.name_fa, assignmentDepartment.name_en)}` : text('انتصاب افراد', 'Assign members')}
        size="lg"
      >
        {assignmentDepartment && (
          <div className="space-y-4">
            <p className="rounded-lg border border-(--theme-border) bg-(--theme-surface-muted) p-3 text-xs leading-6 text-(--theme-text-muted)">
              {text(`افراد انتخاب‌شده از واحد فعلی به «${assignmentDepartment.name_fa}» منتقل می‌شوند. با برداشتن انتخاب از عضو فعلی این واحد، فقط انتساب او حذف می‌شود و در فهرست کارکنان باقی می‌ماند.`, `Selected members will be moved to “${assignmentDepartment.name_en || assignmentDepartment.name_fa}”. Unchecking an existing member only removes the assignment; they remain in the team list.`)}
            </p>

            <label className="block space-y-1 text-xs font-semibold">
              <span>{text('جستجوی نام، سمت یا واحد فعلی', 'Search name, role, or current department')}</span>
              <input
                type="search"
                value={assignmentSearch}
                onChange={(event) => setAssignmentSearch(event.target.value)}
                className={inputClass}
                placeholder={text('عبارت موردنظر را بنویسید', 'Enter a search term')}
                autoComplete="off"
              />
            </label>

            <div className="flex items-center justify-between gap-3 text-xs">
              <p className="text-(--theme-text-muted)" aria-live="polite">
                {isEnglish
                  ? `${assignmentSelectedIds.length} members will be in this department · ${assignmentChanges.length} changes to save`
                  : `${assignmentSelectedIds.length} نفر در این ساختار خواهند بود · ${assignmentChanges.length} تغییر برای ذخیره`}
              </p>
              {assignmentSelectedIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setAssignmentSelectedIds([])}
                  disabled={assigning}
                  className="font-semibold text-(--theme-primary-ink) hover:underline disabled:opacity-50"
                >
                  {text('برداشتن انتخاب همه', 'Clear all selections')}
                </button>
              )}
            </div>

            {team.length === 0 ? (
              <p className="rounded-lg bg-(--theme-surface-muted) p-4 text-sm text-(--theme-text-muted)">
                {text('هنوز فردی در فهرست مدیران و کارکنان ثبت نشده است. ابتدا از بخش پایین صفحه «افزودن عضو» را بزنید.', 'No team members exist yet. Add a member from the team section first.')}
              </p>
            ) : assignmentCandidates.length === 0 ? (
              <p className="rounded-lg bg-(--theme-surface-muted) p-4 text-sm text-(--theme-text-muted)">
                {text('فردی با این مشخصات پیدا نشد.', 'No matching members found.')}
              </p>
            ) : (
              <div className="max-h-[45vh] space-y-2 overflow-y-auto pe-1">
                {assignmentCandidates.map((member) => {
                  const alreadyAssigned = member.department_id === assignmentDepartment.id;
                  const checked = assignmentSelectedIds.includes(member.id);
                  const currentDepartment = departments.find((department) => department.id === member.department_id);
                  const currentDepartmentName = member.department_id === null
                    ? text('بدون واحد', 'Unassigned')
                    : currentDepartment
                      ? localizedText(language, currentDepartment.name_fa, currentDepartment.name_en)
                      : text('واحد نامشخص', 'Unknown department');

                  return (
                    <label
                      key={member.id}
                      className="flex cursor-pointer items-center gap-3 rounded-xl border border-(--theme-border) p-3 hover:bg-(--theme-surface-muted)"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={assigning}
                        onChange={() => setAssignmentSelectedIds((current) => (
                          current.includes(member.id)
                            ? current.filter((id) => id !== member.id)
                            : [...current, member.id]
                        ))}
                        className="h-4 w-4 accent-(--theme-primary)"
                      />
                      {member.avatar_url ? (
                        <img
                          src={member.avatar_url}
                          alt=""
                          className="h-10 w-10 shrink-0 rounded-full object-cover"
                        />
                      ) : (
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-(--theme-primary)/10 text-xs font-bold text-(--theme-primary-ink)">
                          {localizedText(language, member.name_fa, member.name_en).slice(0, 1)}
                        </span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-(--theme-text)">
                          {localizedText(language, member.name_fa, member.name_en)} · {localizedText(language, member.role_fa, member.role_en)}
                        </span>
                        <span className="mt-1 block truncate text-xs text-(--theme-text-muted)">
                          {text('واحد فعلی:', 'Current department:')} {currentDepartmentName}
                          {alreadyAssigned ? ` · ${text('عضو این واحد', 'Member of this department')}` : ''}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            )}

            {assignmentAffectsManagers && (
              <p className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs leading-6 text-amber-800 dark:text-amber-200">
                {text('توجه: این تغییر انتساب مدیر یک واحد را نیز پاک می‌کند.', 'Warning: this change will also clear a department manager assignment.')}
              </p>
            )}

            <div className="flex flex-col-reverse gap-2 border-t border-(--theme-border) pt-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeAssignmentModal}
                disabled={assigning}
                className="rounded-lg border border-(--theme-border) px-4 py-2 text-xs font-semibold text-(--theme-text) hover:bg-(--theme-surface-muted) disabled:opacity-50"
              >
                {text('انصراف', 'Cancel')}
              </button>
              <button
                type="button"
                onClick={() => { void assignSelectedMembers(); }}
                disabled={assigning || assignmentChanges.length === 0}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-(--theme-btn-bg) px-4 py-2 text-xs font-semibold text-(--theme-btn-text) hover:bg-(--theme-btn-hover) disabled:opacity-50"
              >
                <UserPlus className="h-4 w-4" />
                {assigning ? text('در حال ذخیره...', 'Saving...') : text('ذخیره انتساب‌ها', 'Save assignments')}
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={pendingDelete !== null}
        onClose={() => { if (!deleting) setPendingDelete(null); }}
        onConfirm={() => { void confirmDelete(); }}
        loading={deleting}
        title={pendingDelete?.kind === 'department' ? text('حذف واحد سازمانی', 'Delete department') : text('حذف عضو تیم', 'Delete team member')}
        message={
          pendingDelete?.kind === 'department'
            ? text(`ساختار «${pendingDelete.item.name_fa}» حذف شود؟ کارکنان آن حفظ می‌شوند و بدون واحد باقی می‌مانند. اگر زیرواحدی دارد، ابتدا آن را منتقل یا حذف کنید.`, `Delete department “${pendingDelete.item.name_en || pendingDelete.item.name_fa}”? Its employees will remain unassigned. Move or delete its subdepartments first.`)
            : pendingDelete
              ? text(`اطلاعات «${pendingDelete.item.name_fa}» از ساختار سازمانی حذف شود؟`, `Remove “${pendingDelete.item.name_en || pendingDelete.item.name_fa}” from the organization?`)
              : ''
        }
        confirmLabel={text('بله، حذف شود', 'Yes, delete')}
      />
    </div>
  );
};
