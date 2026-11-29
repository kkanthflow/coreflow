import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { CreateEmployeeInput, EmployeeStatus } from '../../types/dashboard';

interface AddEmployeeModalProps {
  isOpen: boolean;
  isSubmitting: boolean;
  defaultDepartment: string;
  availableDepartments: string[];
  onClose: () => void;
  onSubmit: (input: CreateEmployeeInput) => Promise<void>;
}

const EMPLOYEE_STATUS_OPTIONS: readonly EmployeeStatus[] = [
  'Active',
  'Remote',
  'On Leave',
  'Onboarding',
  'Inactive',
] as const;

export function AddEmployeeModal({
  isOpen,
  isSubmitting,
  defaultDepartment,
  availableDepartments,
  onClose,
  onSubmit,
}: AddEmployeeModalProps) {
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [department, setDepartment] = useState(defaultDepartment || 'Human Resources');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [status, setStatus] = useState<EmployeeStatus>('Active');
  const [joiningDate, setJoiningDate] = useState(() => new Date().toISOString().slice(0, 10));

  useEffect(() => {
    if (isOpen) {
      setDepartment(defaultDepartment || 'Human Resources');
      setJoiningDate(new Date().toISOString().slice(0, 10));
    }
  }, [isOpen, defaultDepartment]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!name.trim() || !role.trim() || !email.trim()) return;

    await onSubmit({
      name: name.trim(),
      role: role.trim(),
      department: department.trim() || 'Human Resources',
      email: email.trim(),
      phone: phone.trim() || 'Not provided',
      status,
      joiningDate: joiningDate || new Date().toISOString().slice(0, 10),
    });

    setName('');
    setRole('');
    setEmail('');
    setPhone('');
    setStatus('Active');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-scrim/65 backdrop-blur-xs animate-fade-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-employee-title"
        className="bg-elevated border border-line dark:border-line rounded-xl max-w-lg w-full p-5 space-y-4 shadow-2xl text-main"
      >
        <div className="flex justify-between items-center border-b border-line dark:border-line pb-3">
          <h3 id="add-employee-title" className="text-sm font-semibold">
            Add Employee to Directory
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-muted hover:text-main cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="emp-name"
                className="block text-xs font-semibold text-main mb-1"
              >
                Full Name *
              </label>
              <input
                id="emp-name"
                type="text"
                required
                placeholder="e.g. Meera Krishnan"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 bg-surface-2 dark:bg-surface border border-line dark:border-line rounded-lg text-xs text-main focus:outline-none focus:ring-1 focus:ring-info"
              />
            </div>

            <div>
              <label
                htmlFor="emp-role"
                className="block text-xs font-semibold text-main mb-1"
              >
                Role / Title *
              </label>
              <input
                id="emp-role"
                type="text"
                required
                placeholder="e.g. Talent Partner"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full px-3 py-2 bg-surface-2 dark:bg-surface border border-line dark:border-line rounded-lg text-xs text-main focus:outline-none focus:ring-1 focus:ring-info"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="emp-dept"
                className="block text-xs font-semibold text-main mb-1"
              >
                Department *
              </label>
              <input
                id="emp-dept"
                type="text"
                list="employee-departments-list"
                required
                placeholder="e.g. Human Resources"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-2 bg-surface-2 dark:bg-surface border border-line dark:border-line rounded-lg text-xs text-main focus:outline-none focus:ring-1 focus:ring-info"
              />
              <datalist id="employee-departments-list">
                {availableDepartments.map((dept) => (
                  <option key={dept} value={dept} />
                ))}
              </datalist>
            </div>

            <div>
              <label
                htmlFor="emp-email"
                className="block text-xs font-semibold text-main mb-1"
              >
                Work Email *
              </label>
              <input
                id="emp-email"
                type="email"
                required
                placeholder="meera.k@auvryn.io"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 bg-surface-2 dark:bg-surface border border-line dark:border-line rounded-lg text-xs text-main focus:outline-none focus:ring-1 focus:ring-info"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="emp-phone"
                className="block text-xs font-semibold text-main mb-1"
              >
                Phone
              </label>
              <input
                id="emp-phone"
                type="tel"
                placeholder="+91 98200 12345"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 bg-surface-2 dark:bg-surface border border-line dark:border-line rounded-lg text-xs text-main focus:outline-none focus:ring-1 focus:ring-info"
              />
            </div>

            <div>
              <label
                htmlFor="emp-status"
                className="block text-xs font-semibold text-main mb-1"
              >
                Status
              </label>
              <select
                id="emp-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as EmployeeStatus)}
                className="w-full px-3 py-2 bg-surface-2 dark:bg-surface border border-line dark:border-line rounded-lg text-xs text-main focus:outline-none focus:ring-1 focus:ring-info"
              >
                {EMPLOYEE_STATUS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="emp-joining"
                className="block text-xs font-semibold text-main mb-1"
              >
                Joining Date
              </label>
              <input
                id="emp-joining"
                type="date"
                value={joiningDate}
                onChange={(e) => setJoiningDate(e.target.value)}
                className="w-full px-3 py-2 bg-surface-2 dark:bg-surface border border-line dark:border-line rounded-lg text-xs text-main focus:outline-none focus:ring-1 focus:ring-info"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-line dark:border-line">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-xs text-muted hover:text-main cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn btn-primary btn-sm"
            >
              {isSubmitting ? 'Saving...' : 'Save Employee'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

