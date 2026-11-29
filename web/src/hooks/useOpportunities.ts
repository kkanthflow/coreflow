import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import type {
  CreateOpportunityInput,
  DepartmentRecordRow,
  Opportunity,
  OpportunityStage,
} from '../types/dashboard';
import {
  OPPORTUNITY_LOCAL_STORAGE_PREFIX,
  isLegacyMockDealRecord,
  runOneTimeDealsCleanup,
} from '../utils/dealsCleanup';
import { readMetaNumber, readMetaString } from './seedScopeRegistry';

function normalizeOpportunityStage(status: string | null | undefined): OpportunityStage {
  const normalized = (status || '').trim().toLowerCase();
  switch (normalized) {
    case 'qualified':
      return 'Qualified';
    case 'proposal':
      return 'Proposal';
    case 'negotiation':
      return 'Negotiation';
    case 'won':
      return 'Won';
    case 'lost':
      return 'Lost';
    case 'lead':
    case 'new':
    case 'contacted':
    default:
      return 'Lead';
  }
}

function stageToPersistenceStatus(stage: OpportunityStage): string {
  return stage.toLowerCase();
}

function getLocalStorageKey(deptId: string): string {
  return `${OPPORTUNITY_LOCAL_STORAGE_PREFIX}${deptId || 'default'}`;
}

function sanitizeAmount(value: unknown): number {
  const numeric = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(numeric) && numeric >= 0 ? numeric : 0;
}

function isStoredOpportunity(value: unknown): value is Opportunity {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.id === 'string' &&
    typeof obj.name === 'string' &&
    typeof obj.client === 'string' &&
    typeof obj.amount === 'number' &&
    typeof obj.stage === 'string'
  );
}

function readLocalOpportunities(deptId: string): Opportunity[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(getLocalStorageKey(deptId));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is Opportunity => isStoredOpportunity(item) && !isLegacyMockDealRecord(item))
      .map((item) => ({
        ...item,
        amount: sanitizeAmount(item.amount),
        stage: normalizeOpportunityStage(item.stage),
        owner: item.owner || 'Unassigned',
        createdAt: item.createdAt || new Date().toISOString(),
      }));
  } catch {
    return [];
  }
}

function writeLocalOpportunities(deptId: string, opportunities: Opportunity[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(getLocalStorageKey(deptId), JSON.stringify(opportunities));
  } catch {
    // Ignore storage quota / privacy mode errors cleanly
  }
}

function mapRecordToOpportunity(row: DepartmentRecordRow): Opportunity {
  const meta = row.metadata;
  const amount = sanitizeAmount(
    readMetaNumber(meta, 'amount', 0) || readMetaNumber(meta, 'lead_value', 0),
  );

  return {
    id: row.id,
    name: row.title,
    client: readMetaString(meta, 'client') || readMetaString(meta, 'company', 'Client Account'),
    amount,
    stage: normalizeOpportunityStage(row.status),
    owner: readMetaString(meta, 'owner', row.assigned_user?.full_name || 'Unassigned'),
    expectedCloseDate: row.due_date || readMetaString(meta, 'expected_close_date') || undefined,
    createdAt: row.created_at,
  };
}

export function useOpportunities(deptId: string, orgId: string) {
  const queryClient = useQueryClient();
  const queryKey = ['opportunities', deptId, orgId] as const;

  useEffect(() => {
    runOneTimeDealsCleanup();
  }, []);

  const query = useQuery<Opportunity[], Error>({
    queryKey,
    staleTime: 30_000,
    queryFn: async () => {
      runOneTimeDealsCleanup();

      if (!deptId || !orgId) {
        return readLocalOpportunities(deptId);
      }

      const { data, error } = await supabase
        .from('department_records')
        .select('*')
        .eq('department_id', deptId)
        .in('module_key', ['opportunities', 'leads'])
        .order('created_at', { ascending: false });

      if (error) {
        throw new Error(error.message || 'Failed to load opportunity pipeline');
      }

      const rows = (data ?? []) as DepartmentRecordRow[];
      return rows
        .filter((row) => !isLegacyMockDealRecord(row))
        .map(mapRecordToOpportunity);
    },
  });

  const addOpportunityMutation = useMutation<Opportunity, Error, CreateOpportunityInput>({
    mutationFn: async (input) => {
      const now = new Date().toISOString();
      const amount = sanitizeAmount(input.amount);
      const trimmedName = input.name.trim();
      const trimmedClient = input.client.trim();
      const ownerName = input.owner?.trim() || 'Unassigned';

      if (deptId && orgId) {
        const { data: authData } = await supabase.auth.getUser();
        const { data, error } = await supabase
          .from('department_records')
          .insert({
            org_id: orgId,
            department_id: deptId,
            module_key: 'opportunities',
            title: trimmedName,
            description: `Opportunity with ${trimmedClient}`,
            status: stageToPersistenceStatus(input.stage),
            priority: 'high',
            due_date: input.expectedCloseDate || null,
            created_by: authData.user?.id ?? null,
            metadata: {
              amount,
              lead_value: amount,
              client: trimmedClient,
              company: trimmedClient,
              owner: ownerName,
            },
          })
          .select('*')
          .single();

        if (error || !data) {
          throw new Error(error?.message || 'Failed to save opportunity');
        }

        return mapRecordToOpportunity(data as DepartmentRecordRow);
      }

      const localOpportunity: Opportunity = {
        id: `opp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: trimmedName,
        client: trimmedClient,
        amount,
        stage: input.stage,
        owner: ownerName,
        expectedCloseDate: input.expectedCloseDate || undefined,
        createdAt: now,
      };

      const existing = readLocalOpportunities(deptId);
      writeLocalOpportunities(deptId, [localOpportunity, ...existing]);
      return localOpportunity;
    },
    onSuccess: (created) => {
      queryClient.setQueryData<Opportunity[]>(queryKey, (prev) => {
        const current = prev ?? [];
        if (current.some((opp) => opp.id === created.id)) return current;
        return [created, ...current];
      });
    },
  });

  const updateStageMutation = useMutation<
    { id: string; stage: OpportunityStage },
    Error,
    { id: string; stage: OpportunityStage }
  >({
    mutationFn: async ({ id, stage }) => {
      if (deptId && orgId && !id.startsWith('opp-')) {
        const { error } = await supabase
          .from('department_records')
          .update({
            status: stageToPersistenceStatus(stage),
            updated_at: new Date().toISOString(),
          })
          .eq('id', id);

        if (error) {
          throw new Error(error.message || 'Failed to update opportunity stage');
        }
      } else {
        const current = readLocalOpportunities(deptId);
        const updated = current.map((opp) =>
          opp.id === id ? { ...opp, stage } : opp,
        );
        writeLocalOpportunities(deptId, updated);
      }
      return { id, stage };
    },
    onSuccess: ({ id, stage }) => {
      queryClient.setQueryData<Opportunity[]>(queryKey, (prev) =>
        (prev ?? []).map((opp) => (opp.id === id ? { ...opp, stage } : opp)),
      );
    },
  });

  const removeOpportunityMutation = useMutation<string, Error, string>({
    mutationFn: async (id) => {
      if (deptId && orgId && !id.startsWith('opp-')) {
        const { error } = await supabase
          .from('department_records')
          .delete()
          .eq('id', id);

        if (error) {
          throw new Error(error.message || 'Failed to delete opportunity');
        }
      } else {
        const current = readLocalOpportunities(deptId);
        writeLocalOpportunities(
          deptId,
          current.filter((opp) => opp.id !== id),
        );
      }
      return id;
    },
    onSuccess: (deletedId) => {
      queryClient.setQueryData<Opportunity[]>(queryKey, (prev) =>
        (prev ?? []).filter((opp) => opp.id !== deletedId),
      );
    },
  });

  return {
    opportunities: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    addOpportunity: addOpportunityMutation.mutateAsync,
    isAdding: addOpportunityMutation.isPending,
    updateStage: updateStageMutation.mutateAsync,
    isUpdatingStage: updateStageMutation.isPending,
    removeOpportunity: removeOpportunityMutation.mutateAsync,
  };
}
