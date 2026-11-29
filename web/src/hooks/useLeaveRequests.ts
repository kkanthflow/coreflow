import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import type {
  CreateLeaveRequestInput,
  DepartmentRecordRow,
  LeaveRequest,
  LeaveStatus,
} from '../types/dashboard';
import { readMetaNumber, readMetaString } from './seedScopeRegistry';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function normalizeLeaveStatus(status: string | null | undefined): LeaveStatus {
  const normalized = (status || '').trim().toLowerCase();
  if (normalized === 'approved') return 'approved';
  if (normalized === 'rejected') return 'rejected';
  return 'pending';
}

function mapRecordToLeaveRequest(row: DepartmentRecordRow): LeaveRequest {
  const meta = row.metadata;
  return {
    id: row.id,
    employeeId: row.assigned_to,
    title: row.title,
    description: row.description,
    type: readMetaString(meta, 'type', 'Paid Time Off (PTO)'),
    days: readMetaNumber(meta, 'days', 1),
    startDate: row.due_date || readMetaString(meta, 'start_date', 'Upcoming'),
    status: normalizeLeaveStatus(row.status),
  };
}

export function useLeaveRequests(deptId: string, orgId: string) {
  const queryClient = useQueryClient();
  const queryKey = ['leave_requests', deptId] as const;

  const query = useQuery<LeaveRequest[], Error>({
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
        .eq('module_key', 'leave_approvals')
        .order('created_at', { ascending: false });

      if (error) {
        throw new Error(error.message || 'Failed to load leave requests');
      }

      const rows = (data ?? []) as DepartmentRecordRow[];
      return rows.map(mapRecordToLeaveRequest);
    },
  });

  const addLeaveMutation = useMutation<LeaveRequest, Error, CreateLeaveRequestInput>({
    mutationFn: async (input) => {
      const title = `${input.employeeName} — ${input.type}`;
      const description = `${input.days} days starting ${input.startDate}`;
      const localLeave: LeaveRequest = {
        id: `leave-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        employeeId: input.employeeId || null,
        title,
        description,
        type: input.type,
        days: input.days,
        startDate: input.startDate,
        status: 'pending',
      };

      if (deptId && orgId) {
        const assignedUserId =
          input.employeeId && UUID_REGEX.test(input.employeeId) ? input.employeeId : null;

        const { data, error } = await supabase
          .from('department_records')
          .insert({
            org_id: orgId,
            department_id: deptId,
            module_key: 'leave_approvals',
            title,
            description,
            status: 'pending',
            priority: 'medium',
            assigned_to: assignedUserId,
            due_date: input.startDate,
            metadata: {
              type: input.type,
              days: input.days,
              start_date: input.startDate,
            },
          })
          .select('*')
          .single();

        if (!error && data) {
          return mapRecordToLeaveRequest(data as DepartmentRecordRow);
        }
      }

      return localLeave;
    },
    onSuccess: (created) => {
      queryClient.setQueryData<LeaveRequest[]>(queryKey, (prev) => [
        created,
        ...(prev ?? []),
      ]);
    },
  });

  const updateStatusMutation = useMutation<
    { id: string; status: LeaveStatus },
    Error,
    { id: string; status: LeaveStatus }
  >({
    mutationFn: async ({ id, status }) => {
      if (!id.startsWith('seed-') && !id.startsWith('leave-')) {
        const { error } = await supabase
          .from('department_records')
          .update({ status, updated_at: new Date().toISOString() })
          .eq('id', id);

        if (error) {
          throw new Error(error.message || 'Failed to update leave status');
        }
      }
      return { id, status };
    },
    onSuccess: ({ id, status }) => {
      queryClient.setQueryData<LeaveRequest[]>(queryKey, (prev) =>
        (prev ?? []).map((l) => (l.id === id ? { ...l, status } : l)),
      );
    },
  });

  return {
    leaveRequests: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    addLeaveRequest: addLeaveMutation.mutateAsync,
    isAdding: addLeaveMutation.isPending,
    updateStatus: updateStatusMutation.mutateAsync,
  };
}
