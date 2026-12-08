import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Mail, Phone, Users, X } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore.ts';
import type { Department, TeamMember } from '../../types/index.ts';
import { CmsPageIntro } from '../../components/common/CmsPageIntro.tsx';
import { useOrganizationData } from '../../hooks/useOrganizationData.ts';
import './OrgChartPage.css';

type ChartSelection =
  | { type: 'department'; department: Department }
  | { type: 'member'; member: TeamMember };

type ChartRow = { items: Department[]; depth: number };
type CeoAssistantPosition =
  | { kind: 'member'; item: TeamMember }
  | { kind: 'department'; item: Department };

const getDepartmentLevels = (departments: Department[]): Department[][] => {
  const visibleDepartments = departments.filter(
    (department) => department.chart_position !== 'ceo_assistant',
  );
  const departmentIds = new Set(visibleDepartments.map((department) => department.id));
  const roots = visibleDepartments.filter(
    (department) => department.parent_id === null || !departmentIds.has(department.parent_id),
  );
  const visited = new Set<number>();
  const levels: Department[][] = [];
  let currentLevel = roots;

  while (currentLevel.length > 0) {
    const level = currentLevel.filter((department) => !visited.has(department.id));
    if (level.length === 0) break;
    level.forEach((department) => visited.add(department.id));
    levels.push(level);
    const parentIds = new Set(level.map((department) => department.id));
    currentLevel = visibleDepartments.filter(
      (department) => department.parent_id !== null && parentIds.has(department.parent_id),
    );
  }

  return levels;
};

const getInitials = (name: string) =>
  name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('') || '؟';

const getDepartmentName = (department: Department, language: string) =>
  language === 'fa' ? department.name_fa : department.name_en || department.name_fa;

const getHeadName = (department: Department, language: string) =>
  language === 'fa' ? department.head_name_fa : department.head_name_en || department.head_name_fa;

const getHeadTitle = (department: Department, language: string) =>
  language === 'fa' ? department.head_title_fa : department.head_title_en || department.head_title_fa;

const getMemberName = (member: TeamMember, language: string) =>
  language === 'fa' ? member.name_fa : member.name_en || member.name_fa;

const getMemberRole = (member: TeamMember, language: string) =>
  language === 'fa' ? member.role_fa : member.role_en || member.role_fa;

const isSourcePosition = (member: TeamMember) => member.source_key?.startsWith('source-chart-') ?? false;
const isKeyPerson = (member: TeamMember) => member.source_key?.startsWith('prior-key-person-') ?? false;

const normalizePersonName = (name: string) =>
  name
    .replace(/^(مهندس|دکتر|سیده|سید|Eng\.|Dr\.)\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLocaleLowerCase();

const memberIsDepartmentHead = (member: TeamMember, department: Department) => {
  const departmentKey = department.source_key?.replace(/^source-chart-/, '');

  return (
    member.id === department.head_member_id
    || (departmentKey !== undefined && member.source_key === `prior-key-person-${departmentKey}`)
    || normalizePersonName(member.name_fa) === normalizePersonName(department.head_name_fa)
    || normalizePersonName(member.name_en) === normalizePersonName(department.head_name_en)
  );
};

interface DepartmentCardProps {
  department: Department;
  depth: number;
  language: string;
  avatarUrl?: string;
  isSelected: boolean;
  onClick: () => void;
}

const DepartmentCard: React.FC<DepartmentCardProps> = ({
  department,
  depth,
  language,
  avatarUrl,
  isSelected,
  onClick,
}) => {
  const name = getHeadName(department, language);
  const title = getHeadTitle(department, language);
  const hasPersonName = name
    && normalizePersonName(name) !== normalizePersonName(title)
    && normalizePersonName(name) !== normalizePersonName(getDepartmentName(department, language));
  const showPersonName = department.parent_id !== null;
  const displayName = hasPersonName ? name : language === 'fa' ? 'بدون انتصاب' : 'Unassigned';

  return (
    <button
      type="button"
      className="org-chart-person-card"
      data-depth={depth % 4}
      data-selected={isSelected}
      style={{ borderColor: department.color || undefined }}
      onClick={onClick}
      aria-pressed={isSelected}
      aria-label={language === 'fa'
        ? `جزئیات ${getDepartmentName(department, language)}، ${title || getDepartmentName(department, language)}${showPersonName ? `، ${displayName}` : ''}`
        : `${getDepartmentName(department, language)}, ${title || getDepartmentName(department, language)} details${showPersonName ? `, ${displayName}` : ''}`}
    >
      {avatarUrl ? (
        <img className="org-chart-person-avatar" src={avatarUrl} alt={name} loading="lazy" />
      ) : (
        <span className="org-chart-person-avatar" aria-hidden="true">
          {getInitials(hasPersonName ? name : title || getDepartmentName(department, language))}
        </span>
      )}
      <span className="org-chart-person-copy">
        <span className="org-chart-person-unit">{getDepartmentName(department, language)}</span>
        <span className="org-chart-person-role">{title || getDepartmentName(department, language)}</span>
        {showPersonName && <span className="org-chart-person-name">{displayName}</span>}
      </span>
    </button>
  );
};

interface TeamRoleCardProps {
  member: TeamMember;
  language: string;
  depth: number;
  isSelected: boolean;
  onClick: () => void;
}

const TeamRoleCard: React.FC<TeamRoleCardProps> = ({
  member,
  language,
  depth,
  isSelected,
  onClick,
}) => {
  const role = getMemberRole(member, language) || getMemberName(member, language);
  const name = getMemberName(member, language);
  const personName = isSourcePosition(member) ? '' : name;
  const displayName = personName || (language === 'fa' ? 'بدون انتصاب' : 'Unassigned');

  return (
    <button
      type="button"
      className="org-chart-person-card org-chart-role-card"
      data-depth={depth % 4}
      data-selected={isSelected}
      onClick={onClick}
      aria-pressed={isSelected}
      aria-label={language === 'fa'
        ? `جزئیات ${role}، ${displayName}`
        : `${role} details, ${displayName}`}
    >
      {member.avatar_url ? (
        <img
          className="org-chart-person-avatar"
          src={member.avatar_url}
          alt={personName || role}
          loading="lazy"
        />
      ) : (
        <span className="org-chart-person-avatar" aria-hidden="true">
          {getInitials(personName || role)}
        </span>
      )}
      <span className="org-chart-person-copy">
        <span className="org-chart-person-role org-chart-role-title">{role}</span>
        <span className="org-chart-person-name">{displayName}</span>
      </span>
    </button>
  );
};

interface AssistantDepartmentCardProps {
  department: Department;
  language: string;
  avatarUrl?: string;
  isSelected: boolean;
  onClick: () => void;
}

const AssistantDepartmentCard: React.FC<AssistantDepartmentCardProps> = ({
  department,
  language,
  avatarUrl,
  isSelected,
  onClick,
}) => {
  const role = getDepartmentName(department, language);
  const name = getHeadName(department, language);
  const normalizedName = normalizePersonName(name);
  const hasPersonName = name
    && normalizedName !== normalizePersonName('تخصیص‌نیافته')
    && normalizedName !== normalizePersonName('Unassigned')
    && normalizedName !== normalizePersonName(role);
  const displayName = hasPersonName ? name : language === 'fa' ? 'بدون انتصاب' : 'Unassigned';

  return (
    <button
      type="button"
      className="org-chart-person-card org-chart-role-card"
      data-depth="2"
      data-selected={isSelected}
      style={{ borderColor: department.color || undefined }}
      onClick={onClick}
      aria-pressed={isSelected}
      aria-label={language === 'fa'
        ? `جزئیات ${role}، ${displayName}`
        : `${role} details, ${displayName}`}
    >
      {avatarUrl ? (
        <img
          className="org-chart-person-avatar"
          src={avatarUrl}
          alt={hasPersonName ? name : role}
          loading="lazy"
        />
      ) : (
        <span className="org-chart-person-avatar" aria-hidden="true">
          {getInitials(hasPersonName ? name : role)}
        </span>
      )}
      <span className="org-chart-person-copy">
        <span className="org-chart-person-role org-chart-role-title">{role}</span>
        <span className="org-chart-person-name">{displayName}</span>
      </span>
    </button>
  );
};

export const OrgChartPage: React.FC = () => {
  const language = useAppStore((state) => state.language);
  const { departments, team, loading, error } = useOrganizationData(language);
  const [selection, setSelection] = useState<ChartSelection | null>(null);
  const chartScrollRef = useRef<HTMLDivElement>(null);
  const chartContentRef = useRef<HTMLDivElement>(null);
  const detailPanelRef = useRef<HTMLElement>(null);
  const isPersian = language === 'fa';
  const departmentLevels = useMemo(() => getDepartmentLevels(departments), [departments]);
  const ceoDepartment = departments.find((department) => department.source_key === 'source-chart-ceo');
  const ceoMembers = useMemo(
    () => ceoDepartment
      ? team.filter((member) => member.department_id === ceoDepartment.id && !isKeyPerson(member))
      : [],
    [ceoDepartment, team],
  );
  const ceoAssistantDepartments = useMemo(
    () => departments.filter((department) =>
      department.chart_position === 'ceo_assistant' && department.parent_id === ceoDepartment?.id,
    ),
    [ceoDepartment, departments],
  );
  const ceoAssistantGroups = useMemo(
    () => {
      const groups: [CeoAssistantPosition[], CeoAssistantPosition[]] = [
        ceoMembers.filter((_, index) => index % 2 === 0).map((member) => ({
          kind: 'member',
          item: member,
        })),
        ceoMembers.filter((_, index) => index % 2 === 1).map((member) => ({
          kind: 'member',
          item: member,
        })),
      ];

      ceoAssistantDepartments.forEach((department) => {
        const targetGroup = groups[0].length <= groups[1].length ? 0 : 1;
        groups[targetGroup].push({ kind: 'department', item: department });
      });

      return groups;
    },
    [ceoAssistantDepartments, ceoMembers],
  );
  const ceoAssistantCount = ceoAssistantGroups[0].length + ceoAssistantGroups[1].length;
  const chartRows = useMemo(
    () => departmentLevels.map((items, depth) => ({ items, depth })),
    [departmentLevels],
  );

  const selectedDepartment = selection?.type === 'department' ? selection.department : null;
  const selectedMember = selection?.type === 'member' ? selection.member : null;
  const departmentMembers = selectedDepartment
    ? team.filter((member) => member.department_id === selectedDepartment.id)
    : [];
  const departmentLead = selectedDepartment
    ? departmentMembers.find((member) => memberIsDepartmentHead(member, selectedDepartment))
      || departmentMembers.find((member) => member.avatar_url)
    : undefined;
  const departmentLeadAvatar = departmentLead?.avatar_url;
  const otherDepartmentMembers = selectedDepartment
    ? departmentMembers.filter(
        (member) => member.id !== departmentLead?.id && !memberIsDepartmentHead(member, selectedDepartment),
      )
    : [];
  const selectedMemberDepartment = selectedMember
    ? departments.find((department) => department.id === selectedMember.department_id)
    : undefined;

  useLayoutEffect(() => {
    const scrollElement = chartScrollRef.current;
    if (!scrollElement) return undefined;

    const centerChart = () => {
      scrollElement.scrollLeft = Math.max(0, (scrollElement.scrollWidth - scrollElement.clientWidth) / 2);
    };

    centerChart();
    window.addEventListener('resize', centerChart);
    return () => window.removeEventListener('resize', centerChart);
  }, [departmentLevels]);

  useLayoutEffect(() => {
    const chartContent = chartContentRef.current;
    const detailPanel = detailPanelRef.current;
    if (!selection || !chartContent || !detailPanel) return undefined;

    const positionDetailPanel = () => {
      const chartRect = chartContent.getBoundingClientRect();
      const viewportTopInset = 88;
      const viewportBottomInset = 16;
      const panelMargin = 12;
      const visibleChartTop = Math.max(chartRect.top + panelMargin, viewportTopInset);
      const visibleChartBottom = Math.min(
        chartRect.bottom - panelMargin,
        window.innerHeight - viewportBottomInset,
      );
      const availableHeight = Math.max(0, visibleChartBottom - visibleChartTop);
      const panelHeight = detailPanel.offsetHeight;

      const viewportContentHeight = Math.max(
        0,
        window.innerHeight - viewportTopInset - viewportBottomInset,
      );
      const scrollRange = Math.max(0, chartContent.offsetHeight - viewportContentHeight);
      const chartDocumentTop = window.scrollY + chartRect.top;
      const chartScrollProgress = scrollRange === 0
        ? Number(window.scrollY + viewportTopInset >= chartDocumentTop)
        : Math.min(
          1,
          Math.max(0, (window.scrollY + viewportTopInset - chartDocumentTop) / scrollRange),
        );
      const panelTravel = Math.max(0, availableHeight - panelHeight);
      const desiredViewportTop = visibleChartTop + chartScrollProgress * panelTravel;
      const panelViewportTop = Math.max(
        visibleChartTop,
        Math.min(visibleChartBottom - panelHeight, desiredViewportTop),
      );

      detailPanel.style.top = `${panelViewportTop - chartRect.top}px`;
    };

    positionDetailPanel();
    window.addEventListener('scroll', positionDetailPanel, { passive: true });
    window.addEventListener('resize', positionDetailPanel);

    return () => {
      window.removeEventListener('scroll', positionDetailPanel);
      window.removeEventListener('resize', positionDetailPanel);
    };
  }, [selection]);

  const selectDepartment = (department: Department) => {
    setSelection((current) =>
      current?.type === 'department' && current.department.id === department.id
        ? null
        : { type: 'department', department },
    );
  };

  const selectMember = (member: TeamMember) => {
    setSelection((current) =>
      current?.type === 'member' && current.member.id === member.id
        ? null
        : { type: 'member', member },
    );
  };

  const selectedMemberIsPosition = selectedMember ? isSourcePosition(selectedMember) : false;
  const detailTitle = selectedDepartment
    ? getDepartmentName(selectedDepartment, language)
    : selectedMember
      ? getMemberRole(selectedMember, language) || getMemberName(selectedMember, language)
      : '';
  const detailRole = selectedDepartment
    ? getHeadTitle(selectedDepartment, language)
    : selectedMember
      ? selectedMemberDepartment ? getDepartmentName(selectedMemberDepartment, language) : ''
      : '';
  const detailPersonName = selectedDepartment
    ? departmentLead && !memberIsDepartmentHead(departmentLead, selectedDepartment)
      ? getMemberName(departmentLead, language)
      : normalizePersonName(getHeadName(selectedDepartment, language)) !== normalizePersonName(detailRole)
        && normalizePersonName(getHeadName(selectedDepartment, language)) !== normalizePersonName(detailTitle)
        ? getHeadName(selectedDepartment, language)
        : ''
    : selectedMember && !selectedMemberIsPosition
      ? getMemberName(selectedMember, language)
      : '';
  const detailAvatar = selectedDepartment ? departmentLeadAvatar : selectedMember?.avatar_url;
  const renderCeoAssistants = (positions: CeoAssistantPosition[]) => (
    <div className="org-chart-ceo-assistants">
      {positions.map((position) => {
        if (position.kind === 'member') {
          return (
            <TeamRoleCard
              key={`member-${position.item.id}`}
              member={position.item}
              language={language}
              depth={3}
              isSelected={selection?.type === 'member' && selection.member.id === position.item.id}
              onClick={() => selectMember(position.item)}
            />
          );
        }

        const head = team.find((member) => member.id === position.item.head_member_id)
          || team.find((member) =>
            member.department_id === position.item.id && memberIsDepartmentHead(member, position.item),
          );

        return (
          <AssistantDepartmentCard
            key={`department-${position.item.id}`}
            department={position.item}
            language={language}
            avatarUrl={head?.avatar_url}
            isSelected={selection?.type === 'department' && selection.department.id === position.item.id}
            onClick={() => selectDepartment(position.item)}
          />
        );
      })}
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <CmsPageIntro slug="org-chart" />

      <section className="rounded-2xl border border-(--theme-card-border) bg-(--theme-card-surface) p-4 shadow-(--theme-card-shadow) sm:p-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-(--theme-text)">
              {isPersian ? 'ساختار سازمانی' : 'Organization Chart'}
            </h2>
            <p className="mt-1 text-sm text-(--theme-text-muted)">
              {isPersian ? 'برای مشاهده جزئیات هر باکس، روی آن کلیک کنید.' : 'Select a card to view its details.'}
            </p>
          </div>
          <Link
            to="/org-team"
            className="inline-flex items-center gap-2 rounded-xl border border-(--theme-border) px-4 py-2.5 text-sm font-bold text-(--theme-primary-ink) transition-colors hover:bg-(--theme-surface-muted)"
          >
            {isPersian ? 'مدیران و اعضای تیم' : 'Management & Team'}
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {loading && (
          <p className="py-8 text-center text-sm text-(--theme-text-muted)" role="status">
            {isPersian ? 'در حال بارگذاری ساختار سازمانی…' : 'Loading the organization chart…'}
          </p>
        )}
        {error && (
          <p className="rounded-xl border border-red-500/30 bg-red-500/5 p-4 text-sm text-red-700" role="alert">
            {error}
          </p>
        )}
        {!loading && !error && chartRows.length === 0 && (
          <p className="py-8 text-center text-sm text-(--theme-text-muted)" role="status">
            {isPersian ? 'ساختار سازمانی ثبت نشده است.' : 'No organization chart is available.'}
          </p>
        )}

        {!loading && !error && chartRows.length > 0 && (
          <div className="org-chart-content" ref={chartContentRef}>
            <div
              ref={chartScrollRef}
              className="org-chart-scroll"
              role="region"
              aria-label={isPersian ? 'نمودار ساختار سازمانی' : 'Organization chart'}
              tabIndex={0}
            >
              <div className="org-chart-tree">
                {chartRows.map((row, rowIndex) => (
                  <React.Fragment key={`row-${rowIndex}`}>
                    {rowIndex > 0 && <div className="org-chart-row-connector" aria-hidden="true" />}
                    <div
                      className={`org-chart-level ${rowIndex === 0 ? 'org-chart-level--root' : 'org-chart-level--children'}`}
                      data-single={row.items.length === 1}
                    >
                      {row.items.map((department) => {
                        const departmentIsCeo = department.id === ceoDepartment?.id;
                        const departmentMembers = team.filter((member) => member.department_id === department.id);
                        const lead = departmentMembers.find((member) => memberIsDepartmentHead(member, department))
                          || departmentMembers.find((member) => member.avatar_url);
                        const roleMembers = departmentMembers.filter(
                          (member) => !isKeyPerson(member)
                            && member.id !== lead?.id
                            && !memberIsDepartmentHead(member, department)
                            && !(departmentIsCeo && ceoMembers.some((ceoMember) => ceoMember.id === member.id)),
                        );
                        const departmentCard = (
                          <DepartmentCard
                            department={department}
                            depth={row.depth}
                            language={language}
                            avatarUrl={lead?.avatar_url}
                            isSelected={selection?.type === 'department' && selection.department.id === department.id}
                            onClick={() => selectDepartment(department)}
                          />
                        );

                        return (
                          <div
                            className={`org-chart-level-item ${departmentIsCeo && ceoAssistantCount > 0 ? 'org-chart-level-item--ceo' : ''}`}
                            key={`department-${department.id}`}
                          >
                            {departmentIsCeo && ceoAssistantCount > 0 ? (
                              <div className="org-chart-ceo-layout">
                                <div className="org-chart-ceo-core">{departmentCard}</div>
                                <div className="org-chart-ceo-assistant-row">
                                  {renderCeoAssistants(ceoAssistantGroups[0])}
                                  <span className="org-chart-ceo-assistant-junction" aria-hidden="true" />
                                  {renderCeoAssistants(ceoAssistantGroups[1])}
                                </div>
                              </div>
                            ) : departmentCard}
                            {roleMembers.length > 0 && (
                              <div className="org-chart-subunit-list">
                                {roleMembers.map((member) => (
                                  <TeamRoleCard
                                    key={member.id}
                                    member={member}
                                    language={language}
                                    depth={3}
                                    isSelected={selection?.type === 'member' && selection.member.id === member.id}
                                    onClick={() => selectMember(member)}
                                  />
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </React.Fragment>
                ))}
              </div>
            </div>

            {selection && (
              <aside
                ref={detailPanelRef}
                className="org-chart-detail-panel"
                aria-labelledby="org-chart-detail-title"
              >
                <header className="flex items-start justify-between gap-3 border-b border-(--theme-border) p-4">
                  <div className="flex min-w-0 items-center gap-3">
                    {detailAvatar ? (
                      <img
                        className="h-12 w-12 shrink-0 rounded-full border-2 border-(--theme-border) object-cover"
                        src={detailAvatar}
                        alt={detailPersonName || detailTitle}
                      />
                    ) : (
                      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-(--theme-primary)/10 text-sm font-extrabold text-(--theme-primary-ink)">
                        {getInitials(detailPersonName || detailTitle)}
                      </span>
                    )}
                    <div className="min-w-0">
                      <h2 id="org-chart-detail-title" className="break-words text-base font-extrabold text-(--theme-text)">
                        {detailTitle}
                      </h2>
                      <p className="mt-1 break-words text-xs font-semibold text-(--theme-primary-ink)">
                        {detailRole}
                      </p>
                      {detailPersonName && (
                        <p className="mt-0.5 break-words text-xs text-(--theme-text-muted)">
                          {detailPersonName}
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelection(null)}
                    className="shrink-0 rounded-lg p-2 text-(--theme-text-muted) transition-colors hover:bg-(--theme-surface-muted) hover:text-(--theme-text)"
                    aria-label={isPersian ? 'بستن جزئیات' : 'Close details'}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </header>

                <div className="space-y-4 p-4">
                  {selectedDepartment ? (
                    <>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="rounded-lg bg-(--theme-surface-muted) p-3">
                          <p className="text-[11px] text-(--theme-text-muted)">{isPersian ? 'تعداد ثبت‌شده' : 'Registered positions'}</p>
                          <p className="mt-1 text-base font-extrabold text-(--theme-text)">{selectedDepartment.member_count}</p>
                        </div>
                        <div className="rounded-lg bg-(--theme-surface-muted) p-3">
                          <p className="text-[11px] text-(--theme-text-muted)">{isPersian ? 'اعضای دارای پروفایل' : 'Team profiles'}</p>
                          <p className="mt-1 text-base font-extrabold text-(--theme-text)">{departmentMembers.length}</p>
                        </div>
                      </div>

                      <div>
                        <h3 className="mb-2 flex items-center gap-2 text-xs font-bold text-(--theme-text)">
                          <Users className="h-4 w-4 text-(--theme-primary-ink)" />
                          {isPersian ? 'مدیر و اعضای این واحد' : 'Department lead and team'}
                        </h3>
                        <div className="space-y-2">
                          <PersonDetail
                            name={detailPersonName}
                            role={getHeadTitle(selectedDepartment, language)}
                            avatar={departmentLeadAvatar}
                          />
                          {otherDepartmentMembers.map((member) => (
                            <PersonDetail
                              key={member.id}
                              name={isSourcePosition(member) ? '' : getMemberName(member, language)}
                              role={getMemberRole(member, language)}
                              avatar={member.avatar_url}
                              phone={member.phone}
                              email={member.email}
                            />
                          ))}
                          {otherDepartmentMembers.length === 0 && (
                            <p className="rounded-xl border border-dashed border-(--theme-border) p-3 text-xs text-(--theme-text-muted)">
                              {isPersian ? 'برای این واحد عضو دیگری ثبت نشده است.' : 'No additional team profiles are available.'}
                            </p>
                          )}
                        </div>
                      </div>
                    </>
                  ) : selectedMember ? (
                    <>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="rounded-lg bg-(--theme-surface-muted) p-3">
                          <p className="text-[11px] text-(--theme-text-muted)">{isPersian ? 'واحد سازمانی' : 'Department'}</p>
                          <p className="mt-1 break-words text-sm font-bold text-(--theme-text)">
                            {selectedMemberDepartment ? getDepartmentName(selectedMemberDepartment, language) : '—'}
                          </p>
                        </div>
                        <div className="rounded-lg bg-(--theme-surface-muted) p-3">
                          <p className="text-[11px] text-(--theme-text-muted)">{isPersian ? 'سابقه' : 'Experience'}</p>
                          <p className="mt-1 text-sm font-bold text-(--theme-text)">
                            {selectedMember.experience_years > 0
                              ? `${selectedMember.experience_years} ${isPersian ? 'سال' : 'years'}`
                              : isPersian ? 'ثبت نشده' : 'Not specified'}
                          </p>
                        </div>
                      </div>
                      <PersonDetail
                        name={detailPersonName}
                        role={getMemberRole(selectedMember, language)}
                        avatar={selectedMember.avatar_url}
                        phone={selectedMember.phone}
                        email={selectedMember.email}
                      />
                      {selectedMemberIsPosition && (
                        <p className="rounded-lg bg-(--theme-surface-muted) p-3 text-xs text-(--theme-text-muted)">
                          {isPersian ? 'این باکس جایگاه سازمانی را نشان می‌دهد؛ نام فرد برای این سمت ثبت نشده است.' : 'This is an organizational position; no individual name is recorded.'}
                        </p>
                      )}
                    </>
                  ) : null}
                </div>
              </aside>
            )}
          </div>
        )}
      </section>
    </div>
  );
};

interface PersonDetailProps {
  name: string;
  role: string;
  avatar?: string | null;
  phone?: string | null;
  email?: string | null;
}

const PersonDetail: React.FC<PersonDetailProps> = ({ name, role, avatar, phone, email }) => (
  <article className="flex items-center gap-3 rounded-xl border border-(--theme-border) bg-(--theme-surface) p-3">
    {avatar ? (
      <img className="h-11 w-11 shrink-0 rounded-full object-cover" src={avatar} alt={name || role} loading="lazy" />
    ) : (
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-(--theme-surface-muted) text-sm font-bold text-(--theme-primary-ink)">
        {getInitials(name || role)}
      </span>
    )}
    <div className="min-w-0 flex-1">
      {name && <p className="break-words text-sm font-bold text-(--theme-text)">{name}</p>}
      {role && <p className="mt-0.5 break-words text-xs text-(--theme-text-muted)">{role}</p>}
      {(phone || email) && (
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-(--theme-text-muted)">
          {phone && (
            <span className="inline-flex items-center gap-1" dir="ltr">
              <Phone className="h-3 w-3" />{phone}
            </span>
          )}
          {email && (
            <span className="inline-flex items-center gap-1">
              <Mail className="h-3 w-3" />{email}
            </span>
          )}
        </div>
      )}
    </div>
  </article>
);
