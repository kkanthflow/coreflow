import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import type {
  Candidate,
  CandidateStage,
  CreateCandidateInput,
  DepartmentRecordRow,
} from '../types/dashboard';
import { readMetaString } from './seedScopeRegistry';

function normalizeCandidateStage(status: string | null | undefined): CandidateStage {
  const normalized = (status || '').trim().toLowerCase();
  switch (normalized) {
    case 'screening':
      return 'screening';
    case 'interview':
      return 'interview';
    case 'offered':
      return 'offered';
    case 'hired':
      return 'hired';
    case 'rejected':
      return 'rejected';
    case 'applied':
    default:
      return 'applied';
  }
}

function mapRecordToCandidate(row: DepartmentRecordRow): Candidate {
  const meta = row.metadata;
  return {
    id: row.id,
    name: row.title,
    role: readMetaString(meta, 'role', 'Applicant'),
    experience: readMetaString(meta, 'experience', '3+ Years'),
    stage: normalizeCandidateStage(row.status),
    createdAt: row.created_at,
  };
}

export function useCandidates(deptId: string, orgId: string) {
  const queryClient = useQueryClient();
  const queryKey = ['candidates', deptId] as const;

  const query = useQuery<Candidate[], Error>({
    queryKey,
    staleTime: Infinity,
    queryFn: async () => {
      if (!deptId) {
        return [];
      }

      const { data, error } = await supabase
        .from('department_records')
        .select('*')
        .eq('department_id', deptId)
        .eq('module_key', 'recruitment')
        .order('created_at', { ascending: false });

      if (error) {
        throw new Error(error.message || 'Failed to load candidates');
      }

      const rows = (data ?? []) as DepartmentRecordRow[];
      return rows.map(mapRecordToCandidate);
    },
  });

  const addCandidateMutation = useMutation<Candidate, Error, CreateCandidateInput>({
    mutationFn: async (input) => {
      const now = new Date().toISOString();
      const localCandidate: Candidate = {
        id: `cand-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: input.name.trim(),
        role: input.role.trim(),
        experience: input.experience,
        stage: input.stage,
        createdAt: now,
      };

      if (deptId && orgId) {
        const { data, error } = await supabase
          .from('department_records')
          .insert({
            org_id: orgId,
            department_id: deptId,
            module_key: 'recruitment',
            title: localCandidate.name,
            description: `Candidate for ${localCandidate.role}`,
            status: localCandidate.stage,
            priority: 'high',
            metadata: {
              role: localCandidate.role,
              experience: localCandidate.experience,
            },
          })
          .select('*')
          .single();

        if (!error && data) {
          return mapRecordToCandidate(data as DepartmentRecordRow);
        }
      }

      return localCandidate;
    },
    onSuccess: (created) => {
      queryClient.setQueryData<Candidate[]>(queryKey, (prev) => [
        created,
        ...(prev ?? []),
      ]);
    },
  });

  const updateStageMutation = useMutation<
    { id: string; stage: CandidateStage },
    Error,
    { id: string; stage: CandidateStage }
  >({
    mutationFn: async ({ id, stage }) => {
      if (!id.startsWith('seed-') && !id.startsWith('cand-')) {
        const { error } = await supabase
          .from('department_records')
          .update({ status: stage, updated_at: new Date().toISOString() })
          .eq('id', id);

        if (error) {
          throw new Error(error.message || 'Failed to update candidate stage');
        }
      }
      return { id, stage };
    },
    onSuccess: ({ id, stage }) => {
      queryClient.setQueryData<Candidate[]>(queryKey, (prev) =>
        (prev ?? []).map((c) => (c.id === id ? { ...c, stage } : c)),
      );
    },
  });

  return {
    candidates: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    addCandidate: addCandidateMutation.mutateAsync,
    isAdding: addCandidateMutation.isPending,
    updateStage: updateStageMutation.mutateAsync,
  };
}

