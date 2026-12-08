import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Mail, Phone } from 'lucide-react';
import { CmsPageIntro } from '../../components/common/CmsPageIntro.tsx';
import { SlidingProfileCardEffect } from '../../components/effects/index.ts';
import { useOrganizationData } from '../../hooks/useOrganizationData.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import type { Department, TeamMember } from '../../types/index.ts';
import { Pagination } from '../../components/ui/Pagination.tsx';
import { localizedText } from '../../utils/i18n.ts';

const CARDS_PER_PAGE = 4;

const getDepartmentHeadMember = (department: Department, members: TeamMember[]) =>
  members.find((member) => member.id === department.head_member_id && member.avatar_url)
  || members.find((member) =>
    member.department_id === department.id
    && (member.name_fa === department.head_name_fa || member.name_en === department.head_name_en)
    && member.avatar_url,
  ) || members.find((member) => member.department_id === department.id && member.avatar_url);

export const OrgTeamPage: React.FC = () => {
  const language = useAppStore((state) => state.language);
  const { departments, team, loading, error } = useOrganizationData(language);
  const isPersian = language === 'fa';
  const [managerPage, setManagerPage] = useState(1);
  const [teamPage, setTeamPage] = useState(1);
  const root = departments.find((department) => department.parent_id === null);
  const executive = departments.find((department) => department.source_key === 'source-chart-ceo');
  const hasImportedSourceChart = departments.some((department) =>
    department.source_key?.startsWith('source-chart-'),
  );
  const managementDepartments = useMemo(
    () => hasImportedSourceChart && executive
      ? departments.filter((department) =>
        department.parent_id === executive.id && department.chart_position !== 'ceo_assistant',
      )
      : departments.filter((department) =>
        department.id !== root?.id && department.chart_position !== 'ceo_assistant',
      ),
    [departments, executive, hasImportedSourceChart, root?.id],
  );
  const managerLastPage = Math.max(1, Math.ceil(managementDepartments.length / CARDS_PER_PAGE));
  const teamLastPage = Math.max(1, Math.ceil(team.length / CARDS_PER_PAGE));
  const currentManagerPage = Math.min(managerPage, managerLastPage);
  const currentTeamPage = Math.min(teamPage, teamLastPage);
  const visibleManagers = managementDepartments.slice(
    (currentManagerPage - 1) * CARDS_PER_PAGE,
    currentManagerPage * CARDS_PER_PAGE,
  );
  const visibleTeam = team.slice(
    (currentTeamPage - 1) * CARDS_PER_PAGE,
    currentTeamPage * CARDS_PER_PAGE,
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <CmsPageIntro slug="org-team" />

      <div className="mb-6">
        <Link
          to="/org-chart"
          className="inline-flex items-center gap-2 rounded-xl border border-(--theme-border) px-4 py-2.5 text-sm font-bold text-(--theme-primary-ink) transition-colors hover:bg-(--theme-surface-muted)"
        >
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
          {isPersian ? 'بازگشت به ساختار سازمانی' : 'Back to organization chart'}
        </Link>
      </div>

      {loading && (
        <p className="py-8 text-center text-sm text-(--theme-text-muted)" role="status">
          {isPersian ? 'در حال بارگذاری اطلاعات مدیران و اعضای تیم…' : 'Loading management and team profiles…'}
        </p>
      )}
      {error && (
        <p className="rounded-xl border border-red-500/30 bg-red-500/5 p-4 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}

      {!loading && !error && (
        <>
          {managementDepartments.length > 0 && (
            <section className="rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-5 shadow-(--theme-card-shadow) sm:p-8">
              <h2 className="mb-5 text-lg font-extrabold text-(--theme-text)">
                {isPersian ? 'مدیران واحدهای سازمانی' : 'Department Management'}
              </h2>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {visibleManagers.map((department) => {
                  return (
                    <SlidingProfileCardEffect
                      key={department.id}
                      name={localizedText(language, department.head_name_fa, department.head_name_en)}
                      role={localizedText(language, department.head_title_fa, department.head_title_en)}
                      bio={localizedText(language, department.name_fa, department.name_en)}
                      imageUrl={getDepartmentHeadMember(department, team)?.avatar_url}
                      viewLabel={isPersian ? 'مشاهدهٔ سمت' : 'View Role'}
                    />
                  );
                })}
              </div>
              <Pagination page={currentManagerPage} lastPage={managerLastPage} onChange={setManagerPage} />
            </section>
          )}

          <section className="mt-8 rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-5 shadow-(--theme-card-shadow) sm:p-8">
            <h2 className="mb-5 text-lg font-extrabold text-(--theme-text)">
              {isPersian ? 'مدیران و کارشناسان کلیدی شرکت' : 'Key Managers and Specialists'}
            </h2>
            {team.length > 0 ? (
              <>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {visibleTeam.map((member) => {
                    const name = localizedText(language, member.name_fa, member.name_en);
                    const role = localizedText(language, member.role_fa, member.role_en);
                    const experience = (member.experience_years ?? 0) > 0
                      ? (isPersian
                        ? `سابقه تخصصی: ${member.experience_years} سال`
                        : `${member.experience_years} years of experience`)
                      : '';

                    return (
                      <SlidingProfileCardEffect
                        key={member.id}
                        name={name}
                        role={role}
                        bio={experience}
                        imageUrl={member.avatar_url}
                        viewLabel={isPersian ? 'مشاهدهٔ سمت' : 'View Role'}
                        meta={
                          member.phone || member.email ? (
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
                <Pagination page={currentTeamPage} lastPage={teamLastPage} onChange={setTeamPage} />
              </>
            ) : (
              <p className="rounded-xl border border-dashed border-(--theme-border) p-6 text-center text-sm text-(--theme-text-muted)">
                {isPersian ? 'اطلاعاتی برای اعضای تیم ثبت نشده است.' : 'No team profiles are available.'}
              </p>
            )}
          </section>
        </>
      )}
    </div>
  );
};
