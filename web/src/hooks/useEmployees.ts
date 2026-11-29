import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import type {
  CreateEmployeeInput,
  DepartmentRecordRow,
  Employee,
  EmployeeStatus,
  WorkspaceMember,
  WorkspaceUserSummary,
} from '../types/dashboard';
import { readMetaString } from './seedScopeRegistry';

interface OrgUserRow {
  user_id: string;
  role?: string | null;
  job_title?: string | null;
  department_id?: string | null;
  created_at?: string | null;
  users?: WorkspaceUserSummary | WorkspaceUserSummary[] | null;
}

interface DeptLookupRow {
  id: string;
  name: string;
}

function normalizeEmployeeStatus(value: string | null | undefined): EmployeeStatus {
  const normalized = (value || '').trim().toLowerCase();
  if (normalized === 'remote') return 'Remote';
  if (normalized === 'on leave' || normalized === 'on_leave') return 'On Leave';
  if (normalized === 'onboarding') return 'Onboarding';
  if (normalized === 'inactive') return 'Inactive';
  return 'Active';
}

function formatRoleLabel(raw: string | null | undefined): string {
  if (!raw) return 'Team Member';
  return raw
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function mapRecordToEmployee(row: DepartmentRecordRow, fallbackDept: string): Employee {
  const meta = row.metadata;
  return {
    id: row.id,
    name: row.title,
    role: readMetaString(meta, 'role', 'Team Member'),
    department: readMetaString(meta, 'department', fallbackDept || 'Human Resources'),
    email: readMetaString(meta, 'email', 'member@organization.io'),
    phone: readMetaString(meta, 'phone', 'Not provided'),
    status: normalizeEmployeeStatus(row.status),
    joiningDate: row.due_date || readMetaString(meta, 'joining_date', row.created_at.slice(0, 10)),
  };
}

export function useEmployees(
  orgId: string,
  deptId: string,
  departmentName: string,
  departmentMembers: WorkspaceMember[] = [],
) {
  const queryClient = useQueryClient();
  const queryKey = ['employees', orgId, deptId, departmentMembers.length] as const;

  const query = useQuery<Employee[], Error>({
    queryKey,
    staleTime: Infinity,
    queryFn: async () => {
      const results = new Map<string, Employee>();

      // 1. Fetch organization departments lookup & directory users if orgId present
      if (orgId) {
        const deptNameMap = new Map<string, string>();
        const { data: deptRows } = await supabase
          .from('departments')
          .select('id, name')
          .eq('org_id', orgId)
          .eq('is_deleted', false);

        for (const d of (deptRows ?? []) as DeptLookupRow[]) {
          deptNameMap.set(d.id, d.name);
        }

        let orgRows: OrgUserRow[] = [];
        const { data: orgUsersData, error: orgUsersErr } = await supabase
          .from('user_organizations')
          .select(
            'user_id, role, job_title, department_id, created_at, users:user_id(id, full_name, email, phone, department, role, job_title, avatar_url, created_at, is_online)',
          )
          .eq('org_id', orgId);

        if (orgUsersErr) {
          // Graceful fallback in case optional columns (e.g. phone/job_title on users) differ across environments
          const { data: fallbackOrgUsers, error: fallbackErr } = await supabase
            .from('user_organizations')
            .select(
              'user_id, role, department_id, created_at, users:user_id(id, full_name, email, department, avatar_url, is_online)',
            )
            .eq('org_id', orgId);

          if (fallbackErr) {
            throw new Error(fallbackErr.message || 'Failed to load organization personnel');
          }
          orgRows = (fallbackOrgUsers ?? []) as unknown as OrgUserRow[];
        } else {
          orgRows = (orgUsersData ?? []) as unknown as OrgUserRow[];
        }

        for (const row of orgRows) {
          const user = Array.isArray(row.users) ? row.users[0] : row.users;
          if (!user) continue;
          const resolvedDept =
            (row.department_id ? deptNameMap.get(row.department_id) : undefined) ||
            user.department ||
            departmentName ||
            'General';

          results.set(user.id, {
            id: user.id,
            name: user.full_name || user.email || 'Team Member',
            role: row.job_title || user.job_title || formatRoleLabel(row.role || user.role),
            department: resolvedDept,
            email: user.email || '—',
            phone: user.phone || 'Not provided',
            status: 'Active',
            joiningDate: (row.created_at || user.created_at || new Date().toISOString()).slice(0, 10),
            avatarUrl: user.avatar_url ?? null,
          });
        }
      }

      // 2. Include passed department_members (in case org query skipped or dept-only assignments exist)
      for (const member of departmentMembers) {
        const uid = member.user?.id || member.user_id;
        if (!uid || results.has(uid)) continue;
        results.set(uid, {
          id: uid,
          name: member.user?.full_name || member.user?.email || 'Department Member',
          role: member.user?.job_title || formatRoleLabel(member.department_role),
          department: member.user?.department || departmentName || 'Human Resources',
          email: member.user?.email || '—',
          phone: member.user?.phone || 'Not provided',
          status: 'Active',
          joiningDate: (member.joined_at || new Date().toISOString()).slice(0, 10),
          avatarUrl: member.user?.avatar_url ?? null,
        });
      }

      // 3. Fetch custom employee records stored in department_records
      if (deptId) {
        const { data: recData, error: recErr } = await supabase
          .from('department_records')
          .select('*')
          .eq('department_id', deptId)
          .eq('module_key', 'employees')
          .order('created_at', { ascending: false });

        if (recErr) {
          throw new Error(recErr.message || 'Failed to load directory records');
        }

        for (const row of (recData ?? []) as DepartmentRecordRow[]) {
          results.set(row.id, mapRecordToEmployee(row, departmentName));
        }
      }

      return Array.from(results.values());
    },
  });

  const addEmployeeMutation = useMutation<Employee, Error, CreateEmployeeInput>({
    mutationFn: async (input) => {
      const localEmployee: Employee = {
        id: `emp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: input.name.trim(),
        role: input.role.trim(),
        department: input.department.trim() || departmentName || 'Human Resources',
        email: input.email.trim(),
        phone: input.phone.trim() || 'Not provided',
        status: input.status,
        joiningDate: input.joiningDate || new Date().toISOString().slice(0, 10),
      };

      if (deptId && orgId) {
        const { data, error } = await supabase
          .from('department_records')
          .insert({
            org_id: orgId,
            department_id: deptId,
            module_key: 'employees',
            title: localEmployee.name,
            description: `${localEmployee.role} — ${localEmployee.department}`,
            status: localEmployee.status,
            priority: 'medium',
            due_date: localEmployee.joiningDate,
            metadata: {
              role: localEmployee.role,
              department: localEmployee.department,
              email: localEmployee.email,
              phone: localEmployee.phone,
              joining_date: localEmployee.joiningDate,
            },
          })
          .select('*')
          .single();

        if (!error && data) {
          return mapRecordToEmployee(data as DepartmentRecordRow, departmentName);
        }
      }

      return localEmployee;
    },
    onSuccess: (created) => {
      queryClient.setQueryData<Employee[]>(queryKey, (prev) => [
        created,
        ...(prev ?? []),
      ]);
    },
  });

  const removeEmployeeMutation = useMutation<string, Error, string>({
    mutationFn: async (employeeId) => {
      if (employeeId.startsWith('emp-') || employeeId.startsWith('seed-')) {
        return employeeId;
      }
      // Attempt deleting from department_records if it was a custom employee record
      await supabase
        .from('department_records')
        .delete()
        .eq('id', employeeId)
        .eq('module_key', 'employees');
      return employeeId;
    },
    onSuccess: (deletedId) => {
      queryClient.setQueryData<Employee[]>(queryKey, (prev) =>
        (prev ?? []).filter((emp) => emp.id !== deletedId),
      );
    },
  });

  return {
    employees: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    addEmployee: addEmployeeMutation.mutateAsync,
    isAdding: addEmployeeMutation.isPending,
    removeEmployee: removeEmployeeMutation.mutateAsync,
  };
}
