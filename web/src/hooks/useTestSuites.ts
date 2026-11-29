import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { SEED_TEST_SUITES } from '../data/seed';
import type { DepartmentRecordRow, TestSuite, TestSuiteStatus } from '../types/dashboard';
import {
  isSeedScopeCleared,
  readMetaNumber,
  readMetaString,
} from './seedScopeRegistry';

function normalizeTestSuiteStatus(status: string | null | undefined): TestSuiteStatus {
  const normalized = (status || '').trim().toLowerCase();
  if (normalized === 'failed') return 'failed';
  if (normalized === 'running') return 'running';
  if (normalized === 'pending') return 'pending';
  return 'passed';
}

function mapRecordToTestSuite(row: DepartmentRecordRow): TestSuite {
  const meta = row.metadata;
  const total = Math.max(1, readMetaNumber(meta, 'total', 25));
  const passed = Math.min(total, Math.max(0, readMetaNumber(meta, 'passed', total)));
  const failed = Math.max(0, readMetaNumber(meta, 'failed', total - passed));

  return {
    id: row.id,
    name: row.title,
    total,
    passed,
    failed,
    lastRun: readMetaString(meta, 'last_run', row.updated_at || row.created_at),
    status: normalizeTestSuiteStatus(row.status),
    environment: readMetaString(meta, 'environment', 'Staging'),
  };
}

export function useTestSuites(deptId: string, orgId: string) {
  const queryClient = useQueryClient();
  const queryKey = ['qa_suites', deptId] as const;
  const scopeKey = `qa_suites:${deptId}`;

  const query = useQuery<TestSuite[], Error>({
    queryKey,
    staleTime: Infinity,
    queryFn: async () => {
      if (!deptId) {
        return isSeedScopeCleared(scopeKey)
          ? []
          : SEED_TEST_SUITES.map((s) => ({ ...s }));
      }

      const { data, error } = await supabase
        .from('department_records')
        .select('*')
        .eq('department_id', deptId)
        .eq('module_key', 'qa_suites')
        .order('created_at', { ascending: false });

      if (error) {
        throw new Error(error.message || 'Failed to load QA test suites');
      }

      const rows = (data ?? []) as DepartmentRecordRow[];
      if (rows.length === 0) {
        return isSeedScopeCleared(scopeKey)
          ? []
          : SEED_TEST_SUITES.map((s) => ({ ...s }));
      }

      return rows.map(mapRecordToTestSuite);
    },
  });

  const runSuiteMutation = useMutation<TestSuite | null, Error, string>({
    mutationFn: async (suiteId) => {
      const currentSuites = queryClient.getQueryData<TestSuite[]>(queryKey) ?? [];
      const target = currentSuites.find((s) => s.id === suiteId);
      if (!target) return null;

      // Mark suite running immediately in cache
      queryClient.setQueryData<TestSuite[]>(queryKey, (prev) =>
        (prev ?? []).map((s) =>
          s.id === suiteId ? { ...s, status: 'running' } : s,
        ),
      );

      // Simulate short test execution window
      await new Promise<void>((resolve) => {
        setTimeout(resolve, 750);
      });

      const nextPassed = target.total;
      const nextFailed = 0;
      const nextLastRun = new Date().toISOString();
      const updatedSuite: TestSuite = {
        ...target,
        passed: nextPassed,
        failed: nextFailed,
        lastRun: nextLastRun,
        status: 'passed',
      };

      if (!suiteId.startsWith('seed-') && deptId && orgId) {
        await supabase
          .from('department_records')
          .update({
            status: 'passed',
            updated_at: nextLastRun,
            metadata: {
              total: updatedSuite.total,
              passed: nextPassed,
              failed: nextFailed,
              last_run: nextLastRun,
              environment: updatedSuite.environment || 'Staging',
            },
          })
          .eq('id', suiteId);
      }

      return updatedSuite;
    },
    onSuccess: (updated) => {
      if (!updated) return;
      queryClient.setQueryData<TestSuite[]>(queryKey, (prev) =>
        (prev ?? []).map((s) => (s.id === updated.id ? updated : s)),
      );
    },
    onError: () => {
      queryClient.invalidateQueries({ queryKey });
    },
  });

  return {
    suites: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    runSuite: runSuiteMutation.mutateAsync,
    runningSuiteId: runSuiteMutation.isPending ? runSuiteMutation.variables ?? null : null,
  };
}

