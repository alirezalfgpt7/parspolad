import { useEffect, useState } from 'react';
import { apiRequest } from '../services/api.ts';
import type { Department, TeamMember } from '../types/index.ts';

const sortByOrderThenId = <T extends { sort_order: number; id: number }>(items: T[]): T[] =>
  [...items].sort((a, b) => ((a.sort_order ?? 0) - (b.sort_order ?? 0)) || (a.id - b.id));

export function useOrganizationData() {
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
        if (active) setError(cause instanceof Error ? cause.message : 'دریافت ساختار سازمانی ناموفق بود.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return { departments, team, loading, error };
}
