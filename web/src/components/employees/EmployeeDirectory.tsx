import { useMemo, useState } from 'react';
import {
  Building2,
  Calendar,
  Mail,
  Phone,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type {
  CreateEmployeeInput,
  Employee,
  EmployeeStatus,
} from '../../types/dashboard';
import { formatShortDate } from '../../utils/formatters';
import { toast } from '../ui/Toast';
import { SectionEmpty } from '../ui/SectionEmpty';
import { SectionError } from '../ui/SectionError';
import { SectionSkeleton } from '../ui/SectionSkeleton';
import { AddEmployeeModal } from './AddEmployeeModal';

interface EmployeeDirectoryProps {
  employees: Employee[];
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  departmentName: string;
  isAdding: boolean;
  onRefetch: () => void;
  onAddEmployee: (input: CreateEmployeeInput) => Promise<Employee>;
  onRemoveEmployee: (employeeId: string) => Promise<string>;
}

const STATUS_STYLES: Record<EmployeeStatus, string> = {
  Active: 'bg-success/10 text-success border-success/25',
  Remote: 'bg-info/10 text-info border-info/25',
  'On Leave': 'bg-warning/10 text-warning border-warning/25',
  Onboarding: 'bg-info/10 text-info border-info/25',
  Inactive: 'bg-line-strong/10 text-muted border-line-strong/25',
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function EmployeeDirectory({
  employees,
  isLoading,
  isError,
  error,
  departmentName,
  isAdding,
  onRefetch,
  onAddEmployee,
  onRemoveEmployee,
}: EmployeeDirectoryProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const departments = useMemo(() => {
    const unique = new Set<string>();
    for (const emp of employees) {
      if (emp.department) {
        unique.add(emp.department);
      }
    }
    return Array.from(unique).sort((a, b) => a.localeCompare(b));
  }, [employees]);

  const filteredEmployees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return employees.filter((emp) => {
      const matchesDept =
        selectedDepartment === 'ALL' || emp.department === selectedDepartment;
      if (!matchesDept) return false;
      if (!q) return true;
      return (
        emp.name.toLowerCase().includes(q) ||
        emp.role.toLowerCase().includes(q) ||
        emp.department.toLowerCase().includes(q) ||
        emp.email.toLowerCase().includes(q) ||
        emp.phone.toLowerCase().includes(q) ||
        emp.status.toLowerCase().includes(q)
      );
    });
  }, [employees, searchQuery, selectedDepartment]);

  const hasActiveFilters = searchQuery.trim().length > 0 || selectedDepartment !== 'ALL';

  const handleClearFilters = () => {
    setSearchQuery('');
    setSelectedDepartment('ALL');
  };

  const handleCreateEmployee = async (input: CreateEmployeeInput) => {
    try {
      await onAddEmployee(input);
      toast.success(`${input.name} added to employee directory.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to add employee.';
      toast.error(msg);
    }
  };

  const handleRemove = async (emp: Employee) => {
    try {
      await onRemoveEmployee(emp.id);
      toast.success(`${emp.name} removed from directory.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to remove employee.';
      toast.error(msg);
    }
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-text-primary">Department Personnel Directory</h3>
          <p className="text-xs text-text-muted mt-0.5">
            Searchable roster across organizational roles, contact channels, and onboarding status.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="btn btn-primary self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add employee</span>
        </button>
      </div>

      {/* Search & Department Filter Bar */}
      {!isLoading && !isError && employees.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              aria-label="Search employees"
              placeholder="Search by name, role, department, email, or phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-8 py-2 bg-surface-1 border border-border-subtle rounded-lg text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-1 focus:ring-info"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <label
              htmlFor="directory-dept-filter"
              className="text-2xs font-semibold text-text-muted"
            >
              Department:
            </label>
            <select
              id="directory-dept-filter"
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value)}
              className="px-3 py-2 bg-surface-1 border border-border-subtle rounded-lg text-xs text-text-primary focus:outline-none focus:ring-1 focus:ring-info cursor-pointer"
            >
              <option value="ALL">All Departments ({employees.length})</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="px-2.5 py-1.5 text-xs font-semibold text-info hover:underline cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      )}

      {isLoading && <SectionSkeleton variant="table" count={5} />}

      {!isLoading && isError && (
        <SectionError
          title="Could not load employee directory"
          message={error?.message || 'An error occurred while loading personnel records.'}
          onRetry={onRefetch}
        />
      )}

      {!isLoading && !isError && employees.length === 0 && (
        <SectionEmpty
          icon={Users}
          title="No employees in directory yet"
          description="Add team members to track department assignments, contact details, active status, and joining dates."
          actionLabel="Add employee"
          onAction={() => setIsModalOpen(true)}
        />
      )}

      {!isLoading && !isError && employees.length > 0 && filteredEmployees.length === 0 && (
        <SectionEmpty
          icon={Users}
          title="No matching employees found"
          description="Try clearing your search terms or selecting a different department filter."
          actionLabel="Add employee"
          onAction={() => setIsModalOpen(true)}
          secondaryAction={
            <button
              type="button"
              onClick={handleClearFilters}
              className="px-3.5 py-2 rounded-lg bg-surface-2 hover:bg-surface-3 border border-border-subtle text-xs font-semibold text-text-primary transition-colors cursor-pointer"
            >
              Clear filters
            </button>
          }
        />
      )}

      {!isLoading && !isError && filteredEmployees.length > 0 && (
        <>
          {/* Desktop & Tablet Responsive Table */}
          <div className="hidden md:block bg-surface-1 border border-border-subtle rounded-xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-2 border-b border-border-subtle text-text-muted uppercase text-2xs tracking-wide">
                  <tr>
                    <th className="py-3 px-4">Employee</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Phone</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Joining Date</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {filteredEmployees.map((emp) => (
                    <tr key={emp.id} className="hover:bg-surface-2/40 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          {emp.avatarUrl ? (
                            <img
                              src={emp.avatarUrl}
                              alt={emp.name}
                              className="w-8 h-8 rounded-full object-cover border border-border-subtle shrink-0"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-info/10 border border-info/20 text-info flex items-center justify-center font-semibold text-2xs shrink-0">
                              {getInitials(emp.name)}
                            </div>
                          )}
                          <span className="font-semibold text-text-primary whitespace-nowrap">
                            {emp.name}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-text-primary">{emp.role}</td>
                      <td className="py-3 px-4 text-text-muted">{emp.department}</td>
                      <td className="py-3 px-4 text-text-muted tabular-nums text-2xs">
                        {emp.email}
                      </td>
                      <td className="py-3 px-4 text-text-muted tabular-nums text-2xs whitespace-nowrap">
                        {emp.phone}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-2xs font-semibold border ${STATUS_STYLES[emp.status]}`}
                        >
                          {emp.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-text-muted whitespace-nowrap">
                        {formatShortDate(emp.joiningDate)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            void handleRemove(emp);
                          }}
                          aria-label={`Remove ${emp.name}`}
                          className="p-1.5 rounded-lg text-text-muted hover:text-danger hover:bg-danger/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Responsive Card Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:hidden">
            {filteredEmployees.map((emp) => (
              <div
                key={emp.id}
                className="bg-surface-1 border border-border-subtle rounded-xl p-4 shadow-xs space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {emp.avatarUrl ? (
                      <img
                        src={emp.avatarUrl}
                        alt={emp.name}
                        className="w-9 h-9 rounded-full object-cover border border-border-subtle shrink-0"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-info/10 border border-info/20 text-info flex items-center justify-center font-semibold text-xs shrink-0">
                        {getInitials(emp.name)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-text-primary truncate">
                        {emp.name}
                      </div>
                      <div className="text-2xs text-text-muted truncate">{emp.role}</div>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 px-2 py-0.5 rounded-full text-2xs font-semibold border ${STATUS_STYLES[emp.status]}`}
                  >
                    {emp.status}
                  </span>
                </div>

                <div className="space-y-1.5 text-2xs text-text-muted pt-2 border-t border-border-subtle">
                  <div className="flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-info shrink-0" />
                    <span className="truncate">{emp.department}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-info shrink-0" />
                    <span className="tabular-nums truncate">{emp.email}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-info shrink-0" />
                    <span className="tabular-nums">{emp.phone}</span>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-text-muted shrink-0" />
                      <span>Joined {formatShortDate(emp.joiningDate)}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        void handleRemove(emp);
                      }}
                      aria-label={`Remove ${emp.name}`}
                      className="p-1 rounded text-text-muted hover:text-danger cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <AddEmployeeModal
        isOpen={isModalOpen}
        isSubmitting={isAdding}
        defaultDepartment={departmentName}
        availableDepartments={departments}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleCreateEmployee}
      />
    </div>
  );
}

