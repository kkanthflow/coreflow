import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { SEED_RELEASES } from '../data/seed';
import {
  RELEASE_STAGES,
  type CreateReleaseInput,
  type DepartmentRecordRow,
  type Release,
  type ReleaseEnvironment,
  type ReleaseStage,
  type ReleaseStatus,
} from '../types/dashboard';
import {
  isSeedScopeCleared,
  markSeedScopeCleared,
  readMetaString,
  unmarkSeedScopeCleared,
} from './seedScopeRegistry';

function normalizeReleaseStage(value: string | null | undefined): ReleaseStage {
  const normalized = (value || '').trim().toLowerCase();
  if (normalized === 'test' || normalized === 'testing') return 'Test';
  if (normalized === 'staging') return 'Staging';
  if (normalized === 'production' || normalized === 'prod') return 'Production';
  return 'Build';
}

function normalizeReleaseEnvironment(value: string | null | undefined): ReleaseEnvironment {
  return normalizeReleaseStage(value);
}

function normalizeReleaseStatus(value: string | null | undefined): ReleaseStatus {
  const normalized = (value || '').trim().toLowerCase();
  if (normalized === 'success' || normalized === 'passed' || normalized === 'live') {
    return 'Success';
  }
  if (normalized === 'failed' || normalized === 'error') {
    return 'Failed';
  }
  return 'In progress';
}

function mapRecordToRelease(row: DepartmentRecordRow): Release {
  const meta = row.metadata;
  const stage = normalizeReleaseStage(readMetaString(meta, 'current_stage', 'Build'));
  const environment = normalizeReleaseEnvironment(readMetaString(meta, 'environment', stage));

  return {
    id: row.id,
    versionTag: row.title,
    environment,
    status: normalizeReleaseStatus(row.status),
    date: readMetaString(meta, 'release_date', row.updated_at || row.created_at),
    owner: readMetaString(meta, 'owner', row.assigned_user?.full_name || 'Release Engineering'),
    currentStage: stage,
    notes: row.description || undefined,
  };
}

export function useReleases(deptId: string, orgId: string) {
  const queryClient = useQueryClient();
  const queryKey = ['releases', deptId] as const;
  const scopeKey = `releases:${deptId}`;

  const query = useQuery<Release[], Error>({
    queryKey,
    staleTime: Infinity,
    queryFn: async () => {
      if (!deptId) {
        return isSeedScopeCleared(scopeKey)
          ? []
          : SEED_RELEASES.map((r) => ({ ...r }));
      }

      const { data, error } = await supabase
        .from('department_records')
        .select('*')
        .eq('department_id', deptId)
        .eq('module_key', 'releases')
        .order('created_at', { ascending: false });

      if (error) {
        throw new Error(error.message || 'Failed to load release pipeline');
      }

      const rows = (data ?? []) as DepartmentRecordRow[];
      if (rows.length === 0) {
        return isSeedScopeCleared(scopeKey)
          ? []
          : SEED_RELEASES.map((r) => ({ ...r }));
      }

      return rows.map(mapRecordToRelease);
    },
  });

  const addReleaseMutation = useMutation<Release, Error, CreateReleaseInput>({
    mutationFn: async (input) => {
      const now = new Date().toISOString();
      const localRelease: Release = {
        id: `rel-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        versionTag: input.versionTag.trim(),
        environment: input.environment,
        status: input.status,
        date: now,
        owner: input.owner.trim() || 'Release Engineering',
        currentStage: input.currentStage,
        notes: input.notes?.trim() || undefined,
      };

      if (deptId && orgId) {
        const { data, error } = await supabase
          .from('department_records')
          .insert({
            org_id: orgId,
            department_id: deptId,
            module_key: 'releases',
            title: localRelease.versionTag,
            description: localRelease.notes || null,
            status: localRelease.status,
            priority: 'high',
            metadata: {
              environment: localRelease.environment,
              current_stage: localRelease.currentStage,
              owner: localRelease.owner,
              release_date: now,
            },
          })
          .select('*')
          .single();

        if (!error && data) {
          return mapRecordToRelease(data as DepartmentRecordRow);
        }
      }

      return localRelease;
    },
    onSuccess: (created) => {
      unmarkSeedScopeCleared(scopeKey);
      queryClient.setQueryData<Release[]>(queryKey, (prev) => [
        created,
        ...(prev ?? []),
      ]);
    },
  });

  const advanceReleaseMutation = useMutation<Release | null, Error, string>({
    mutationFn: async (releaseId) => {
      const currentList = queryClient.getQueryData<Release[]>(queryKey) ?? [];
      const target = currentList.find((r) => r.id === releaseId);
      if (!target) return null;

      const currentIdx = RELEASE_STAGES.indexOf(target.currentStage);
      let nextStage: ReleaseStage = target.currentStage;
      let nextStatus: ReleaseStatus = target.status;

      if (target.status === 'Failed') {
        nextStatus = 'In progress';
      } else if (currentIdx < RELEASE_STAGES.length - 1) {
        nextStage = RELEASE_STAGES[currentIdx + 1];
        nextStatus = nextStage === 'Production' ? 'Success' : 'In progress';
      } else {
        nextStatus = 'Success';
      }

      const now = new Date().toISOString();
      const updatedRelease: Release = {
        ...target,
        currentStage: nextStage,
        environment: nextStage,
        status: nextStatus,
        date: now,
      };

      if (!releaseId.startsWith('seed-') && !releaseId.startsWith('rel-') && deptId && orgId) {
        await supabase
          .from('department_records')
          .update({
            status: nextStatus,
            updated_at: now,
            metadata: {
              environment: nextStage,
              current_stage: nextStage,
              owner: updatedRelease.owner,
              release_date: now,
            },
          })
          .eq('id', releaseId);
      }

      return updatedRelease;
    },
    onSuccess: (updated) => {
      if (!updated) return;
      queryClient.setQueryData<Release[]>(queryKey, (prev) =>
        (prev ?? []).map((r) => (r.id === updated.id ? updated : r)),
      );
    },
  });

  const removeReleaseMutation = useMutation<string, Error, string>({
    mutationFn: async (releaseId) => {
      if (!releaseId.startsWith('seed-') && !releaseId.startsWith('rel-')) {
        await supabase.from('department_records').delete().eq('id', releaseId);
      }
      return releaseId;
    },
    onSuccess: (deletedId) => {
      queryClient.setQueryData<Release[]>(queryKey, (prev) => {
        const next = (prev ?? []).filter((r) => r.id !== deletedId);
        if (next.length === 0) {
          markSeedScopeCleared(scopeKey);
        }
        return next;
      });
    },
  });

  return {
    releases: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    addRelease: addReleaseMutation.mutateAsync,
    isAdding: addReleaseMutation.isPending,
    advanceRelease: advanceReleaseMutation.mutateAsync,
    removeRelease: removeReleaseMutation.mutateAsync,
  };
}

