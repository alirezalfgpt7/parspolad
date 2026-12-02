import React, { useEffect, useMemo, useState } from 'react';
import { Mail, Phone, Users } from 'lucide-react';
import { apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import type { Department, TeamMember } from '../../types/index.ts';
import { CmsPageIntro } from '../../components/common/CmsPageIntro.tsx';
import { ProfileCardEffect, SlidingProfileCardEffect } from '../../components/effects/index.ts';

const sortByOrderThenId = <T extends { sort_order: number; id: number }>(items: T[]): T[] =>
  [...items].sort((a, b) => ((a.sort_order ?? 0) - (b.sort_order ?? 0)) || (a.id - b.id));

const hasDescendantOrSelf = (
  departments: Department[],
  rootId: number,
  targetId: number | null,
): boolean => {
  if (targetId === null) return false;
  if (rootId === targetId) return true;
  const visited = new Set<number>([rootId]);
  const queue = [rootId];
  while (queue.length > 0) {
    const currentId = queue.shift()!;
    for (const dept of departments) {
      if (dept.parent_id === currentId && !visited.has(dept.id)) {
        if (dept.id === targetId) return true;
        visited.add(dept.id);
        queue.push(dept.id);
      }
    }
  }
  return false;
};

export const OrgChartPage: React.FC = () => {
  const language = useAppStore((s) => s.language);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [selectedDeptId, setSelectedDeptId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest<{ data: { departments: Department[]; team: TeamMember[] } }>('/departments')
      .then((r) => {
        if (!Array.isArray(r.data?.departments) || !Array.isArray(r.data?.team)) {
          throw new TypeError('Organization chart response must include department and team arrays.');
        }
        if (!active) return;
        setDepartments(sortByOrderThenId(r.data.departments));
        setTeam(sortByOrderThenId(r.data.team));
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'دریافت ساختار سازمانی ناموفق بود.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const orderedDepartments = useMemo(() => sortByOrderThenId(departments), [departments]);
  const root = orderedDepartments.find((d) => d.parent_id === null);
  const children = orderedDepartments.filter((d) => d.parent_id === root?.id);
  const hasImportedSourceChart = orderedDepartments.some((department) =>
    department.source_key?.startsWith('source-chart-'),
  );
  const executiveDepartment = hasImportedSourceChart
    ? (children.find((department) => department.source_key === 'source-chart-ceo') || children[0] || null)
    : null;
  const siblingRootDepartments = hasImportedSourceChart && executiveDepartment
    ? children.filter((department) => department.id !== executiveDepartment.id)
    : [];
  const managerDepartments = hasImportedSourceChart
    ? orderedDepartments.filter((department) => department.parent_id === executiveDepartment?.id)
    : orderedDepartments.filter((department) => department.id !== root?.id);

  // Include both imported prior key people and admin-created specialists/managers with profile details.
  const keyPeople = hasImportedSourceChart
    ? team.filter(
        (member) =>
          member.source_key?.startsWith('prior-key-person-') ||
          Boolean(member.avatar_url || member.email || member.phone || (member.experience_years ?? 0) > 0),
      )
    : [];

  const activeDept = orderedDepartments.find((d) => d.id === selectedDeptId) || root;
  const deptMembers = selectedDeptId ? team.filter((m) => m.department_id === selectedDeptId) : team;

  const visibleManagerDepartments = useMemo(() => {
    if (!selectedDeptId) return managerDepartments;
    const matched = managerDepartments.filter((department) =>
      hasDescendantOrSelf(orderedDepartments, department.id, selectedDeptId),
    );
    return matched.length > 0 ? matched : managerDepartments;
  }, [managerDepartments, orderedDepartments, selectedDeptId]);

  const managerGridClass = (() => {
    if (visibleManagerDepartments.length <= 1) {
      return 'mx-auto grid w-full max-w-md grid-cols-1 gap-4';
    }
    if (visibleManagerDepartments.length === 2) {
      return 'mx-auto grid w-full max-w-3xl grid-cols-1 gap-4 sm:grid-cols-2';
    }
    if (visibleManagerDepartments.length === 3) {
      return 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3';
    }
    return 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4';
  })();

  const renderDepartment = (
    department: Department,
    ancestors: ReadonlySet<number> = new Set(),
  ): React.ReactNode => {
    if (ancestors.has(department.id)) return null;
    const nestedDepartments = orderedDepartments.filter((item) => item.parent_id === department.id);
    const isSelected = selectedDeptId === department.id;
    const nextAncestors = new Set(ancestors).add(department.id);

    return (
      <div key={department.id} className="min-w-0">
        <button
          type="button"
          onClick={() => setSelectedDeptId(department.id)}
          className={`org-chart-node flex min-h-full w-full flex-col justify-between rounded-2xl border p-4 text-start transition-all hover:-translate-y-0.5 ${
            isSelected
              ? 'border-(--theme-primary) bg-(--theme-primary)/10 shadow-(--theme-card-shadow)'
              : 'border-(--theme-card-border) bg-(--theme-surface-muted) hover:border-(--theme-card-border-hover)'
          }`}
        >
          <div>
            <span className="inline-block h-1.5 w-8 rounded-full" style={{ backgroundColor: department.color }} />
            <h3 className="mt-2 text-xs font-bold text-(--theme-text)">
              {language === 'fa' ? department.name_fa : department.name_en}
            </h3>
            <p className="mt-1 text-xs font-medium text-(--theme-text-muted)">
              {language === 'fa' ? department.head_name_fa : department.head_name_en}
            </p>
            <p className="text-[11px] text-(--theme-text-muted)">
              {language === 'fa' ? department.head_title_fa : department.head_title_en}
            </p>
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-[11px] text-(--theme-text-muted) tabular-nums">
            <Users className="h-3.5 w-3.5" />
            <span>
              {department.member_count}{' '}
              {language === 'fa'
                ? hasImportedSourceChart ? 'سمت' : 'نفر'
                : hasImportedSourceChart ? 'positions' : 'members'}
            </span>
          </div>
        </button>
        {nestedDepartments.length > 0 && (
          <div className="mt-3 space-y-3 border-s-2 border-(--theme-border) ps-3">
            {nestedDepartments.map((nested) => renderDepartment(nested, nextAncestors))}
          </div>
        )}
      </div>
    );
  };

  const renderSourceMembers = (department: Department) => {
    const members = team
      .filter((member) =>
        member.department_id === department.id
        && !member.source_key?.startsWith('prior-key-person-'),
      )
      .sort((a, b) => (a.sort_order - b.sort_order) || (a.id - b.id));
    if (members.length === 0) return null;

    return (
      <ul
        className="grid gap-2 border-t border-(--theme-border) p-3"
        aria-label={
          language === 'fa'
            ? `سمت‌های ${department.name_fa}`
            : `${department.name_en} roles`
        }
      >
        {members.map((member) => (
          <li
            key={member.id}
            className="min-w-0 rounded-lg border border-(--theme-border) bg-(--theme-surface) px-3 py-2"
          >
            <p className="break-words text-xs font-bold leading-5 text-(--theme-text)">
              {language === 'fa' ? member.name_fa : member.name_en}
            </p>
            {(language === 'fa' ? member.role_fa : member.role_en) && (
              <p className="mt-0.5 break-words text-[11px] leading-5 text-(--theme-text-muted)">
                {language === 'fa' ? member.role_fa : member.role_en}
              </p>
            )}
          </li>
        ))}
      </ul>
    );
  };

  const renderSourceSummary = (department: Department, compact = false) => (
    <div className={`min-w-0 ${compact ? 'p-4' : 'p-5 text-center'}`}>
      <span
        className={`inline-block h-1.5 w-8 rounded-full ${compact ? '' : 'mx-auto'}`}
        style={{ backgroundColor: department.color }}
      />
      <h3 className={`mt-2 break-words font-bold text-(--theme-text) ${compact ? 'text-sm' : 'text-base'}`}>
        {language === 'fa' ? department.name_fa : department.name_en}
      </h3>
      <p className="mt-1 break-words text-xs font-semibold leading-5 text-(--theme-primary-ink)">
        {language === 'fa' ? department.head_name_fa : department.head_name_en}
      </p>
      <p className="break-words text-[11px] leading-5 text-(--theme-text-muted)">
        {language === 'fa' ? department.head_title_fa : department.head_title_en}
      </p>
      <div className={`mt-3 flex items-center gap-1.5 text-[11px] text-(--theme-text-muted) tabular-nums ${compact ? '' : 'justify-center'}`}>
        <Users className="h-3.5 w-3.5 shrink-0" />
        <span>
          {department.member_count}{' '}
          {language === 'fa' ? 'سمت' : 'positions'}
        </span>
      </div>
    </div>
  );

  // Recursively renders nested sub-departments inside imported source-chart mode so deeper units added in Admin stay visible.
  const renderSourceSubDepartments = (
    parentDepartment: Department,
    ancestors: ReadonlySet<number>,
  ): React.ReactNode => {
    const nested = orderedDepartments.filter(
      (item) => item.parent_id === parentDepartment.id && !ancestors.has(item.id),
    );
    if (nested.length === 0) return null;

    return (
      <div className="space-y-2 border-t border-(--theme-border) bg-(--theme-surface)/40 p-3">
        {nested.map((sub) => {
          const nextAncestors = new Set(ancestors).add(sub.id);
          const isSubSelected = selectedDeptId === sub.id;

          return (
            <div
              key={sub.id}
              className={`overflow-hidden rounded-lg border transition-colors ${
                isSubSelected
                  ? 'border-(--theme-primary) bg-(--theme-primary)/5'
                  : 'border-(--theme-border) bg-(--theme-surface-muted)'
              }`}
            >
              <button
                type="button"
                onClick={() => setSelectedDeptId(isSubSelected ? null : sub.id)}
                aria-pressed={isSubSelected}
                className="block w-full text-start transition-colors hover:bg-(--theme-surface)"
              >
                {renderSourceSummary(sub, true)}
              </button>
              {renderSourceMembers(sub)}
              {renderSourceSubDepartments(sub, nextAncestors)}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <CmsPageIntro slug="org-chart" />

      {loading && (
        <p className="mb-4 text-sm text-(--theme-text-muted)" role="status">
          {language === 'fa' ? 'در حال بارگذاری ساختار سازمانی…' : 'Loading the organization chart…'}
        </p>
      )}
      {error && (
        <p className="mb-4 rounded-xl border border-red-500/30 bg-red-500/5 p-4 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}

      {hasImportedSourceChart ? (
        <>
          <section className="rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-4 shadow-(--theme-card-shadow) sm:p-8">
            {root ? (
              <div className="flex flex-col items-center">
                <article className="w-full max-w-md rounded-2xl border-2 border-(--theme-border-strong) bg-(--theme-surface-muted)">
                  {renderSourceSummary(root)}
                  {renderSourceMembers(root)}
                </article>

                {executiveDepartment ? (
                  <>
                    <div className="h-7 w-px bg-(--theme-border-strong)" aria-hidden="true" />
                    <article className="w-full max-w-md rounded-2xl border border-(--theme-card-border) bg-(--theme-surface-muted)">
                      {renderSourceSummary(executiveDepartment)}
                      {renderSourceMembers(executiveDepartment)}
                    </article>
                  </>
                ) : (
                  <p className="mt-4 text-sm text-red-700" role="alert">
                    {language === 'fa' ? 'واحد مدیریت عامل در ساختار ثبت نشده است.' : 'The executive management unit is missing.'}
                  </p>
                )}

                {siblingRootDepartments.length > 0 && (
                  <div className="mt-6 w-full">
                    <h2 className="mb-3 text-center text-xs font-bold text-(--theme-text-muted)">
                      {language === 'fa' ? 'سایر واحدهای مستقل زیرمجموعهٔ هیئت مدیره' : 'Direct Board Units'}
                    </h2>
                    <div className="mx-auto grid max-w-4xl grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {siblingRootDepartments.map((department) => {
                        const isSelected = selectedDeptId === department.id;
                        return (
                          <article
                            key={department.id}
                            className={`min-w-0 overflow-hidden rounded-xl border transition-colors ${
                              isSelected
                                ? 'border-(--theme-primary) bg-(--theme-primary)/5'
                                : 'border-(--theme-card-border) bg-(--theme-surface-muted)'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => setSelectedDeptId(isSelected ? null : department.id)}
                              aria-pressed={isSelected}
                              className="block w-full text-start transition-colors hover:bg-(--theme-surface)"
                            >
                              {renderSourceSummary(department, true)}
                            </button>
                            {renderSourceMembers(department)}
                            {renderSourceSubDepartments(department, new Set([root.id, department.id]))}
                          </article>
                        );
                      })}
                    </div>
                  </div>
                )}

                {managerDepartments.length > 0 && (
                  <>
                    <div className="h-7 w-px bg-(--theme-border-strong)" aria-hidden="true" />
                    <div className="w-full">
                      <h2 className="mb-4 text-center text-sm font-bold text-(--theme-text)">
                        {language === 'fa' ? 'واحدهای زیرمجموعهٔ مدیریت عامل' : 'Executive management units'}
                      </h2>
                      <div className={managerGridClass}>
                        {visibleManagerDepartments.map((department) => (
                          <article
                            key={department.id}
                            className={`h-full min-w-0 overflow-hidden rounded-xl border transition-colors ${
                              selectedDeptId === department.id
                                ? 'border-(--theme-primary) bg-(--theme-primary)/5'
                                : 'border-(--theme-card-border) bg-(--theme-surface-muted)'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => setSelectedDeptId(
                                selectedDeptId === department.id ? null : department.id,
                              )}
                              aria-pressed={selectedDeptId === department.id}
                              className="block w-full text-start transition-colors hover:bg-(--theme-surface)"
                            >
                              {renderSourceSummary(department, true)}
                            </button>
                            {renderSourceMembers(department)}
                            {renderSourceSubDepartments(
                              department,
                              new Set([root.id, ...(executiveDepartment ? [executiveDepartment.id] : []), department.id]),
                            )}
                          </article>
                        ))}
                      </div>
                    </div>
                    {selectedDeptId && (
                      <button
                        type="button"
                        onClick={() => setSelectedDeptId(null)}
                        className="mt-5 rounded-lg border border-(--theme-border) px-3 py-2 text-xs font-semibold text-(--theme-primary-ink) hover:bg-(--theme-surface-muted)"
                      >
                        {language === 'fa' ? 'نمایش همهٔ واحدها' : 'Show all units'}
                      </button>
                    )}
                  </>
                )}
              </div>
            ) : !loading && !error ? (
              <p className="text-sm text-(--theme-text-muted)" role="status">
                {language === 'fa' ? 'ساختار سازمانی ثبت نشده است.' : 'No organization chart is available.'}
              </p>
            ) : null}
          </section>
          {managerDepartments.length > 0 && (
            <section className="mt-10">
              <h2 className="mb-4 text-lg font-bold text-(--theme-text)">
                {language === 'fa' ? 'مسئولان واحدهای سازمانی' : 'Organizational Unit Leads'}
              </h2>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {managerDepartments.map((department) => {
                  const leadMember = team.find(
                    (member) => member.department_id === department.id && member.avatar_url,
                  );
                  const name = language === 'fa' ? department.head_name_fa : department.head_name_en;
                  const role = language === 'fa' ? department.name_fa : department.name_en;
                  return (
                    <ProfileCardEffect
                      key={department.id}
                      name={name}
                      role={role}
                      subtitle={language === 'fa' ? department.head_title_fa : department.head_title_en}
                      imageUrl={leadMember?.avatar_url}
                      accentColor={department.color}
                      actions={
                        <button
                          type="button"
                          onClick={() => setSelectedDeptId(
                            selectedDeptId === department.id ? null : department.id,
                          )}
                          aria-label={language === 'fa' ? `نمایش واحد ${role}` : `Show ${role}`}
                          className="rounded-lg bg-white/15 p-1.5 text-white hover:bg-white/30"
                        >
                          <Users className="h-3.5 w-3.5" />
                        </button>
                      }
                    />
                  );
                })}
              </div>
            </section>
          )}
          {keyPeople.length > 0 && (
            <section className="mt-10">
              <h2 className="mb-4 text-lg font-bold text-(--theme-text)">
                {language === 'fa' ? 'مدیران و کارشناسان کلیدی شرکت' : 'Key Managers and Specialists'}
              </h2>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {keyPeople.map((member) => {
                  const hasExperience = (member.experience_years ?? 0) > 0;
                  const bio = hasExperience
                    ? (language === 'fa'
                      ? `سابقه تخصصی: ${member.experience_years} سال`
                      : `${member.experience_years} years of field experience`)
                    : '';

                  return (
                    <SlidingProfileCardEffect
                      key={member.id}
                      name={language === 'fa' ? member.name_fa : member.name_en}
                      role={language === 'fa' ? member.role_fa : member.role_en}
                      bio={bio}
                      imageUrl={member.avatar_url}
                      viewLabel={language === 'fa' ? 'مشاهدهٔ سمت' : 'View Role'}
                      meta={
                        (member.phone || member.email) ? (
                          <div className="flex flex-col gap-1">
                            {member.phone && (
                              <span className="inline-flex items-center gap-1.5 tabular-nums">
                                <Phone className="h-3 w-3" />
                                <span dir="ltr">{member.phone}</span>
                              </span>
                            )}
                            {member.email && (
                              <span className="inline-flex items-center gap-1.5 truncate">
                                <Mail className="h-3 w-3" />
                                <span>{member.email}</span>
                              </span>
                            )}
                          </div>
                        ) : undefined
                      }
                    />
                  );
                })}
              </div>
            </section>
          )}
        </>
      ) : (
        <>
          <div className="rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-6 shadow-(--theme-card-shadow) sm:p-8">
            {root ? (
              <div className="flex flex-col items-center">
                <button
                  type="button"
                  onClick={() => setSelectedDeptId(selectedDeptId === root.id ? null : root.id)}
                  style={{ borderColor: selectedDeptId === root.id ? root.color : undefined }}
                  className="org-chart-node w-full max-w-xs rounded-2xl border-2 border-(--theme-border) bg-(--theme-surface-muted) p-4 text-center transition-all hover:border-(--theme-primary-ink)"
                >
                  <div className="text-xs font-bold text-(--theme-primary-ink)">
                    {language === 'fa' ? root.name_fa : root.name_en}
                  </div>
                  <div className="mt-1 text-base font-extrabold text-(--theme-text)">
                    {language === 'fa' ? root.head_name_fa : root.head_name_en}
                  </div>
                  <div className="text-xs text-(--theme-text-muted)">
                    {language === 'fa' ? root.head_title_fa : root.head_title_en}
                  </div>
                </button>

                {children.length > 0 && (
                  <>
                    <div className="h-8 w-px bg-(--theme-border-strong)" />
                    {children.length > 1 && <div className="h-px w-full max-w-5xl bg-(--theme-border-strong)" />}
                    <div
                      className={`mt-6 grid w-full grid-cols-1 gap-4 ${
                        children.length === 1
                          ? 'max-w-md'
                          : children.length === 2
                            ? 'max-w-3xl sm:grid-cols-2'
                            : children.length === 3
                              ? 'sm:grid-cols-2 lg:grid-cols-3'
                              : 'sm:grid-cols-2 lg:grid-cols-4'
                      }`}
                    >
                      {children.map((department) => renderDepartment(department))}
                    </div>
                  </>
                )}
              </div>
            ) : !loading && !error ? (
              <p className="text-sm text-(--theme-text-muted)" role="status">
                {language === 'fa' ? 'ساختار سازمانی ثبت نشده است.' : 'No organization chart is available.'}
              </p>
            ) : null}
          </div>

          {managerDepartments.length > 0 && (
            <div className="mt-10">
              <h2 className="mb-4 text-lg font-bold text-(--theme-text)">
                {language === 'fa' ? 'مدیران واحدهای تخصصی' : 'Department Heads'}
              </h2>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {managerDepartments.map((dept) => {
                  const leadMember = team.find((m) => m.department_id === dept.id && m.avatar_url);
                  return (
                    <ProfileCardEffect
                      key={dept.id}
                      name={language === 'fa' ? dept.head_name_fa : dept.head_name_en}
                      role={language === 'fa' ? dept.name_fa : dept.name_en}
                      subtitle={`${language === 'fa' ? dept.head_title_fa : dept.head_title_en} · ${dept.member_count} ${language === 'fa' ? 'نفر' : 'members'}`}
                      imageUrl={leadMember?.avatar_url}
                      accentColor={dept.color}
                      actions={
                        <button
                          type="button"
                          onClick={() => setSelectedDeptId(selectedDeptId === dept.id ? null : dept.id)}
                          className="rounded-lg bg-white/15 p-1.5 text-white hover:bg-white/30"
                          title={language === 'fa' ? 'فیلتر واحد' : 'Filter department'}
                        >
                          <Users className="h-3.5 w-3.5" />
                        </button>
                      }
                    />
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-12">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-(--theme-text)">
                {selectedDeptId && activeDept
                  ? `${language === 'fa' ? 'اعضای کلیدی واحد' : 'Team Members'}: ${language === 'fa' ? activeDept.name_fa : activeDept.name_en}`
                  : (language === 'fa' ? 'مدیران و کارشناسان کلیدی شرکت' : 'Key Specialists & Engineers')}
              </h2>
              {selectedDeptId && (
                <button
                  type="button"
                  onClick={() => setSelectedDeptId(null)}
                  className="text-xs font-semibold text-(--theme-primary-ink) hover:underline"
                >
                  {language === 'fa' ? 'نمایش همه واحدها' : 'Show All'}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {deptMembers.map((member) => (
                <SlidingProfileCardEffect
                  key={member.id}
                  name={language === 'fa' ? member.name_fa : member.name_en}
                  role={language === 'fa' ? member.role_fa : member.role_en}
                  bio={language === 'fa' ? `سابقه تخصصی: ${member.experience_years} سال در پروژه‌های سرچاهی و درون‌چاهی` : `${member.experience_years} years of oil & gas field engineering`}
                  imageUrl={member.avatar_url}
                  viewLabel={language === 'fa' ? 'مشاهده اطلاعات' : 'View Profile'}
                  meta={
                    (member.phone || member.email) ? (
                      <div className="flex flex-col gap-1">
                        {member.phone && (
                          <span className="inline-flex items-center gap-1.5 tabular-nums">
                            <Phone className="h-3 w-3" />
                            <span dir="ltr">{member.phone}</span>
                          </span>
                        )}
                        {member.email && (
                          <span className="inline-flex items-center gap-1.5 truncate">
                            <Mail className="h-3 w-3" />
                            <span>{member.email}</span>
                          </span>
                        )}
                      </div>
                    ) : undefined
                  }
                />
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
