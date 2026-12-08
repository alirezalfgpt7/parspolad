import { useEffect, useState } from 'react';
import { apiRequest } from '../services/api.ts';
import type { Department, Language, TeamMember } from '../types/index.ts';

const sortByOrderThenId = <T extends { sort_order: number; id: number }>(items: T[]): T[] =>
  [...items].sort((a, b) => ((a.sort_order ?? 0) - (b.sort_order ?? 0)) || (a.id - b.id));

export function useOrganizationData(language: Language) {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest<{ data: { departments: Department[]; team: TeamMember[] } }>('/departments')
      .then((response) => {
        if (!Array.isArray(response.data?.departments) || !Array.isArray(response.data?.team)) {
          throw new TypeError('Organization chart response must include department and team arrays.');
        }
        if (!active) return;
        setDepartments(sortByOrderThenId(response.data.departments));
        setTeam(sortByOrderThenId(response.data.team));
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error
            ? cause.message
            : language === 'fa' ? 'دریافت ساختار سازمانی ناموفق بود.' : 'The organization chart could not be loaded.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [language]);

  return { departments, team, loading, error };
}
