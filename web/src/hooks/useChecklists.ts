import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { SEED_CHECKLISTS } from '../data/seed';
import type {
  Checklist,
  ChecklistItem,
  CreateChecklistInput,
  DepartmentRecordRow,
} from '../types/dashboard';
import {
  isSeedScopeCleared,
  markSeedScopeCleared,
  unmarkSeedScopeCleared,
} from './seedScopeRegistry';

function parseChecklistItems(metadata: Record<string, unknown> | null | undefined): ChecklistItem[] {
  if (!metadata || !Array.isArray(metadata.items)) return [];

  const result: ChecklistItem[] = [];
  for (let i = 0; i < metadata.items.length; i += 1) {
    const raw = metadata.items[i];
    if (typeof raw === 'object' && raw !== null) {
      const candidate = raw as Record<string, unknown>;
      const label = typeof candidate.label === 'string' ? candidate.label : '';
      if (label) {
        result.push({
          id: typeof candidate.id === 'string' ? candidate.id : `item-${i + 1}`,
          label,
          completed: Boolean(candidate.completed),
        });
      }
    }
  }
  return result;
}

function mapRecordToChecklist(row: DepartmentRecordRow): Checklist {
  return {
    id: row.id,
    title: row.title,
    description: row.description || undefined,
    items: parseChecklistItems(row.metadata),
    updatedAt: row.updated_at || row.created_at,
  };
}

export function useChecklists(deptId: string, orgId: string) {
  const queryClient = useQueryClient();
  const queryKey = ['qa_checklists', deptId] as const;
  const scopeKey = `qa_checklists:${deptId}`;

  const query = useQuery<Checklist[], Error>({
    queryKey,
    staleTime: Infinity,
    queryFn: async () => {
      if (!deptId) {
        return isSeedScopeCleared(scopeKey)
          ? []
          : SEED_CHECKLISTS.map((c) => ({
              ...c,
              items: c.items.map((item) => ({ ...item })),
            }));
      }

      const { data, error } = await supabase
        .from('department_records')
        .select('*')
        .eq('department_id', deptId)
        .eq('module_key', 'qa_checklists')
        .order('created_at', { ascending: false });

      if (error) {
        throw new Error(error.message || 'Failed to load QA checklists');
      }

      const rows = (data ?? []) as DepartmentRecordRow[];
      if (rows.length === 0) {
        return isSeedScopeCleared(scopeKey)
          ? []
          : SEED_CHECKLISTS.map((c) => ({
              ...c,
              items: c.items.map((item) => ({ ...item })),
            }));
      }

      return rows.map(mapRecordToChecklist);
    },
  });

  const addChecklistMutation = useMutation<Checklist, Error, CreateChecklistInput>({
    mutationFn: async (input) => {
      const now = new Date().toISOString();
      const items: ChecklistItem[] = input.items
        .map((label) => label.trim())
        .filter((label) => label.length > 0)
        .map((label, idx) => ({
          id: `chk-item-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
          label,
          completed: false,
        }));

      const localChecklist: Checklist = {
        id: `chk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: input.title.trim(),
        description: input.description?.trim() || undefined,
        items,
        updatedAt: now,
      };

      if (deptId && orgId) {
        const { data, error } = await supabase
          .from('department_records')
          .insert({
            org_id: orgId,
            department_id: deptId,
            module_key: 'qa_checklists',
            title: localChecklist.title,
            description: localChecklist.description || null,
            status: 'active',
            priority: 'medium',
            metadata: { items },
          })
          .select('*')
          .single();

        if (!error && data) {
          return mapRecordToChecklist(data as DepartmentRecordRow);
        }
      }

      return localChecklist;
    },
    onSuccess: (created) => {
      unmarkSeedScopeCleared(scopeKey);
      queryClient.setQueryData<Checklist[]>(queryKey, (prev) => [
        created,
        ...(prev ?? []),
      ]);
    },
  });

  const toggleItemMutation = useMutation<
    { checklistId: string; itemId: string },
    Error,
    { checklistId: string; itemId: string }
  >({
    mutationFn: async ({ checklistId, itemId }) => {
      const currentList = queryClient.getQueryData<Checklist[]>(queryKey) ?? [];
      const target = currentList.find((c) => c.id === checklistId);
      if (!target) return { checklistId, itemId };

      const updatedItems = target.items.map((item) =>
        item.id === itemId ? { ...item, completed: !item.completed } : item,
      );

      if (!checklistId.startsWith('seed-') && !checklistId.startsWith('chk-') && deptId && orgId) {
        await supabase
          .from('department_records')
          .update({
            metadata: { items: updatedItems },
            updated_at: new Date().toISOString(),
          })
          .eq('id', checklistId);
      }

      return { checklistId, itemId };
    },
    onSuccess: ({ checklistId, itemId }) => {
      const now = new Date().toISOString();
      queryClient.setQueryData<Checklist[]>(queryKey, (prev) =>
        (prev ?? []).map((c) =>
          c.id === checklistId
            ? {
                ...c,
                updatedAt: now,
                items: c.items.map((item) =>
                  item.id === itemId ? { ...item, completed: !item.completed } : item,
                ),
              }
            : c,
        ),
      );
    },
  });

  const removeChecklistMutation = useMutation<string, Error, string>({
    mutationFn: async (checklistId) => {
      if (!checklistId.startsWith('seed-') && !checklistId.startsWith('chk-')) {
        await supabase.from('department_records').delete().eq('id', checklistId);
      }
      return checklistId;
    },
    onSuccess: (deletedId) => {
      queryClient.setQueryData<Checklist[]>(queryKey, (prev) => {
        const next = (prev ?? []).filter((c) => c.id !== deletedId);
        if (next.length === 0) {
          markSeedScopeCleared(scopeKey);
        }
        return next;
      });
    },
  });

  return {
    checklists: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    addChecklist: addChecklistMutation.mutateAsync,
    isAdding: addChecklistMutation.isPending,
    toggleItem: toggleItemMutation.mutateAsync,
    removeChecklist: removeChecklistMutation.mutateAsync,
  };
}

