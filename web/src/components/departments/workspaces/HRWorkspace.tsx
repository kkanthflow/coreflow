import { useMemo, useState, type FormEvent } from 'react';
import {
  Award,
  Calendar,
  GraduationCap,
  Plus,
  Shield,
  User,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useCandidates } from '../../../hooks/useCandidates';
import { useEmployees } from '../../../hooks/useEmployees';
import { useLeaveRequests } from '../../../hooks/useLeaveRequests';
import type {
  CandidateStage,
  LeaveStatus,
  WorkspaceDepartment,
  WorkspaceMember,
} from '../../../types/dashboard';
import { EmployeeDirectory } from '../../employees/EmployeeDirectory';
import { SectionEmpty } from '../../ui/SectionEmpty';
import { SectionError } from '../../ui/SectionError';
import { SectionSkeleton } from '../../ui/SectionSkeleton';
import { toast } from '../../ui/Toast';
import { DepartmentHeader } from '../DepartmentHeader';
import { DepartmentTabs, type TabDefinition } from '../DepartmentTabs';

interface HRWorkspaceProps {
  department: WorkspaceDepartment | null;
  deptId: string;
  orgId: string;
  members: WorkspaceMember[];
  canAdminWorkspace: boolean;
  isOwner: boolean;
  hasOrgOversight: boolean;
  onRefresh: () => void;
}

export function HRWorkspace({
  department,
  deptId,
  orgId,
  members,
  canAdminWorkspace,
}: HRWorkspaceProps) {
  const [activeTab, setActiveTab] = useState('overview');
  const departmentName = department?.name || 'Human Resources';

  const {
    employees,
    isLoading: employeesLoading,
    isError: employeesIsError,
    error: employeesError,
    refetch: refetchEmployees,
    addEmployee,
    isAdding: isAddingEmployee,
    removeEmployee,
  } = useEmployees(orgId, deptId, departmentName, members);

  const {
    candidates,
    isLoading: candidatesLoading,
    isError: candidatesIsError,
    error: candidatesError,
    refetch: refetchCandidates,
    addCandidate,
    isAdding: isAddingCandidate,
    updateStage: updateCandidateStage,
  } = useCandidates(deptId, orgId);

  const {
    leaveRequests,
    isLoading: leaveLoading,
    isError: leaveIsError,
    error: leaveError,
    refetch: refetchLeave,
    addLeaveRequest,
    isAdding: isAddingLeave,
    updateStatus: updateLeaveStatus,
  } = useLeaveRequests(deptId, orgId);

  // Modals
  const [isCandidateModalOpen, setIsCandidateModalOpen] = useState(false);
  const [isLeaveModalOpen, setIsLeaveModalOpen] = useState(false);

  // Candidate Form
  const [candidateName, setCandidateName] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [candidateExp, setCandidateExp] = useState('3-5 Years');

  // Leave Form
  const [leaveMemberId, setLeaveMemberId] = useState('');
  const [leaveDays, setLeaveDays] = useState('3');
  const [leaveStartDate, setLeaveStartDate] = useState('');
  const leaveType = 'Paid Time Off (PTO)';

  const pendingLeaveRequests = useMemo(
    () => leaveRequests.filter((l) => l.status === 'pending'),
    [leaveRequests],
  );

  // Aggregate Metrics (strictly derived from real data)
  const metrics = useMemo(() => {
    const activeCandidates = candidates.filter(
      (c) => c.stage !== 'hired' && c.stage !== 'rejected',
    );
    const activeEmployeesCount = employees.filter(
      (emp) => emp.status !== 'Inactive',
    ).length;
    const retentionRate =
      employees.length > 0
        ? Math.round((activeEmployeesCount / employees.length) * 100)
        : 0;

    return {
      headcount: employees.length,
      activeCandidatesCount: activeCandidates.length,
      pendingLeaveCount: pendingLeaveRequests.length,
      retentionRate,
    };
  }, [employees, candidates, pendingLeaveRequests.length]);

  // Create Candidate
  const handleCreateCandidate = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!candidateName.trim() || !targetRole.trim()) return;

    try {
      await addCandidate({
        name: candidateName.trim(),
        role: targetRole.trim(),
        experience: candidateExp,
        stage: 'applied',
      });
      toast.success('Candidate profile added.');
      setIsCandidateModalOpen(false);
      setCandidateName('');
      setTargetRole('');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to add candidate.';
      toast.error(message);
    }
  };

  // Submit Leave Request
  const handleCreateLeave = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!leaveDays || !leaveStartDate) return;

    try {
      const matchedEmployee =
        employees.find((emp) => emp.id === leaveMemberId) || employees[0];
      const memberName = matchedEmployee?.name || 'Staff Member';

      await addLeaveRequest({
        employeeId: matchedEmployee?.id || leaveMemberId || null,
        employeeName: memberName,
        type: leaveType,
        days: parseInt(leaveDays, 10) || 1,
        startDate: leaveStartDate,
      });

      toast.success('Leave request submitted.');
      setIsLeaveModalOpen(false);
      setLeaveStartDate('');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to submit leave.';
      toast.error(message);
    }
  };

  // Update Candidate Stage
  const handleCandidateStage = async (id: string, newStage: CandidateStage) => {
    try {
      await updateCandidateStage({ id, stage: newStage });
      toast.success(`Candidate moved to ${newStage}.`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to update stage.';
      toast.error(message);
    }
  };

  // Update Leave Status
  const handleLeaveStatus = async (id: string, newStatus: LeaveStatus) => {
    try {
      await updateLeaveStatus({ id, status: newStatus });
      toast.success(`Leave request ${newStatus}.`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to update leave.';
      toast.error(message);
    }
  };

  // HR Navigation Tabs (strictly derived from real data lengths)
  const hrTabs: TabDefinition[] = useMemo(
    () => [
      { id: 'overview', label: 'People Command', icon: Users },
      {
        id: 'recruitment',
        label: 'Recruitment & ATS',
        count: candidates.length,
        icon: UserPlus,
      },
      {
        id: 'employees',
        label: 'Employee Directory',
        count: employees.length,
        icon: User,
      },
      {
        id: 'leave',
        label: 'Leave Approvals',
        count: metrics.pendingLeaveCount,
        icon: Calendar,
      },
      { id: 'performance', label: 'Performance & OKRs', icon: Award },
      { id: 'training', label: 'Training Hub', icon: GraduationCap },
    ],
    [candidates.length, employees.length, metrics.pendingLeaveCount],
  );

  return (
    <div className="space-y-6">
      {/* ── HEADER ── */}
      <DepartmentHeader
        name={departmentName}
        description={
          department?.description ||
          'Talent acquisition, employee experience, performance evaluations, and HR governance.'
        }
        color={department?.color || '#B4876A'}
        badge="HUMAN RESOURCES & TALENT"
        headUser={department?.head_user}
        parentDepartmentName={department?.parent_department?.name}
      />

      {/* ── HR KPI METRIC STRIP ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-line border border-line rounded-xl overflow-hidden">
        <div className="bg-surface p-4 min-w-0">
          <div className="text-xs text-text-muted">Department Headcount</div>
          <div className="text-xl font-semibold tabular-nums text-text-primary mt-1">
            {metrics.headcount}
          </div>
          <div className="text-2xs text-text-muted mt-1">Assigned Personnel</div>
        </div>

        <div className="bg-surface p-4 min-w-0">
          <div className="text-xs text-text-muted">Active Requisitions</div>
          <div className="text-xl font-semibold tabular-nums text-text-primary mt-1">
            {metrics.activeCandidatesCount}
          </div>
          <div className="text-2xs text-text-muted mt-1">Candidates in Pipeline</div>
        </div>

        <div className="bg-surface p-4 min-w-0">
          <div className="text-xs text-text-muted">Pending Leave Requests</div>
          <div className="text-xl font-semibold tabular-nums text-text-primary mt-1">
            {metrics.pendingLeaveCount}
          </div>
          <div className="text-2xs text-text-muted mt-1">Awaiting Manager Sign-off</div>
        </div>

        <div className="bg-surface p-4 min-w-0">
          <div className="text-xs text-text-muted">Retention Rate</div>
          <div className="text-xl font-semibold tabular-nums text-text-primary mt-1">
            {metrics.retentionRate}%
          </div>
          <div className="text-2xs text-text-muted mt-1">High Talent Stability</div>
        </div>
      </div>

      {/* ── HR TABS ── */}
      <DepartmentTabs
        activeTab={activeTab}
        onTabChange={setActiveTab}
        tabs={hrTabs}
      />

      {/* ── TAB 1: OVERVIEW ── */}
      {activeTab === 'overview' && (
        <div className="space-y-6 animate-fade-in">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              {/* ATS Pipeline Funnel */}
              <div className="bg-surface-1 border border-border-subtle rounded-xl p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-text-primary flex items-center gap-2">
                      <UserPlus className="w-4 h-4 text-muted" />
                      <span>Applicant Tracking Pipeline (ATS)</span>
                    </h3>
                    <p className="text-xs text-text-muted mt-0.5">Active interview journeys across open departmental requisitions.</p>
                  </div>
                  {canAdminWorkspace && (
                    <button
                      onClick={() => setIsCandidateModalOpen(true)}
                      className="btn btn-primary btn-sm"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Candidate</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-4 gap-2 pt-2 text-center text-xs">
                  <div className="p-3 bg-surface-2 rounded-lg border border-border-subtle space-y-1">
                    <span className="text-2xs font-semibold text-text-muted">Applied</span>
                    <div className="text-base font-semibold tabular-nums text-text-primary">
                      {candidates.filter((c) => c.stage === 'applied').length}
                    </div>
                  </div>
                  <div className="p-3 bg-surface-2 rounded-lg border border-border-subtle space-y-1">
                    <span className="text-2xs font-semibold text-text-muted">Screening</span>
                    <div className="text-base font-semibold tabular-nums text-info">
                      {candidates.filter((c) => c.stage === 'screening').length}
                    </div>
                  </div>
                  <div className="p-3 bg-surface-2 rounded-lg border border-border-subtle space-y-1">
                    <span className="text-2xs font-semibold text-text-muted">Interviewing</span>
                    <div className="text-base font-semibold tabular-nums text-warning">
                      {candidates.filter((c) => c.stage === 'interview').length}
                    </div>
                  </div>
                  <div className="p-3 bg-surface-2 rounded-lg border border-border-subtle space-y-1">
                    <span className="text-2xs font-semibold text-text-muted">Offered</span>
                    <div className="text-base font-semibold tabular-nums text-success">
                      {candidates.filter((c) => c.stage === 'offered').length}
                    </div>
                  </div>
                </div>

                {/* Candidate List */}
                <div className="pt-3 border-t border-border-subtle space-y-2">
                  <div className="text-xs font-semibold text-text-primary">Active Candidates</div>
                  {candidates.length === 0 ? (
                    <p className="text-xs text-text-muted py-2">No candidates in pipeline. Click 'Add Candidate' to intake applicant profiles.</p>
                  ) : (
                    <div className="space-y-2">
                      {candidates.slice(0, 4).map((c) => (
                        <div key={c.id} className="p-3 bg-surface-2 border border-border-subtle rounded-lg flex justify-between items-center text-xs">
                          <div>
                            <div className="font-semibold text-text-primary">{c.name}</div>
                            <div className="text-2xs text-text-muted">{c.role} • {c.experience}</div>
                          </div>
                          <span className="px-2 py-0.5 rounded text-2xs uppercase font-semibold bg-surface-1 border border-border-subtle text-text-muted">
                            {c.stage}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Pending Leave Approvals */}
              <div className="bg-surface-1 border border-border-subtle rounded-xl p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-text-primary flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-muted" />
                    <span>Time-Off Approvals Queue ({metrics.pendingLeaveCount})</span>
                  </h3>
                  {canAdminWorkspace && (
                    <button
                      onClick={() => setIsLeaveModalOpen(true)}
                      className="btn btn-primary btn-sm"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Request Leave</span>
                    </button>
                  )}
                </div>

                {pendingLeaveRequests.length === 0 ? (
                  <p className="text-xs text-text-muted">No pending leave requests requiring manager review.</p>
                ) : (
                  <div className="space-y-2">
                    {pendingLeaveRequests.slice(0, 4).map((leave) => (
                      <div
                        key={leave.id}
                        className="flex items-center justify-between p-3 bg-surface-2 border border-border-subtle rounded-lg text-xs"
                      >
                        <div className="space-y-0.5">
                          <div className="font-semibold text-text-primary">{leave.title}</div>
                          <div className="text-2xs text-text-muted">{leave.description}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          {canAdminWorkspace && (
                            <>
                              <button
                                onClick={() => {
                                  void handleLeaveStatus(leave.id, 'approved');
                                }}
                                className="px-2 py-1 bg-success/10 text-success border border-success/20 rounded hover:bg-success/20 font-semibold"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => {
                                  void handleLeaveStatus(leave.id, 'rejected');
                                }}
                                className="px-2 py-1 bg-danger/10 text-danger border border-danger/20 rounded hover:bg-danger/20 font-semibold"
                              >
                                Reject
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Policies & Team Structure */}
            <div className="space-y-6">
              <div className="bg-surface-1 border border-border-subtle rounded-xl p-5 shadow-xs space-y-3">
                <h3 className="text-sm font-semibold text-text-primary flex items-center gap-2">
                  <Shield className="w-4 h-4 text-muted" />
                  <span>HR Governance & Policies</span>
                </h3>
                <div className="text-xs text-text-muted space-y-2">
                  <div className="flex justify-between py-1 border-b border-border-subtle">
                    <span>PTO Policy:</span>
                    <strong className="text-text-primary">24 Days / Year</strong>
                  </div>
                  <div className="flex justify-between py-1 border-b border-border-subtle">
                    <span>Performance Cycle:</span>
                    <strong className="text-success">Quarterly OKRs</strong>
                  </div>
                  <div className="flex justify-between py-1">
                    <span>HR Business Partner:</span>
                    <strong className="text-text-primary">{department?.head_user?.full_name || 'Unassigned'}</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 2: RECRUITMENT ── */}
      {activeTab === 'recruitment' && (
        <div className="space-y-4 animate-fade-in">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-semibold text-text-primary">Applicant Tracking & Candidate Pipeline</h3>
            {canAdminWorkspace && (
              <button
                onClick={() => setIsCandidateModalOpen(true)}
                className="btn btn-primary btn-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Candidate</span>
              </button>
            )}
          </div>

          {candidatesLoading && <SectionSkeleton variant="table" count={4} />}

          {!candidatesLoading && candidatesIsError && (
            <SectionError
              title="Could not load candidate pipeline"
              message={candidatesError?.message || 'An error occurred while loading applicants.'}
              onRetry={() => {
                void refetchCandidates();
              }}
            />
          )}

          {!candidatesLoading && !candidatesIsError && candidates.length === 0 && (
            <SectionEmpty
              icon={UserPlus}
              title="No candidates yet"
              description="Add applicant profiles to track interview stages across open requisitions."
              actionLabel={canAdminWorkspace ? 'Add Candidate' : undefined}
              onAction={canAdminWorkspace ? () => setIsCandidateModalOpen(true) : undefined}
            />
          )}

          {!candidatesLoading && !candidatesIsError && candidates.length > 0 && (
            <div className="bg-surface-1 border border-border-subtle rounded-xl overflow-hidden shadow-xs">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-2 border-b border-border-subtle text-text-muted uppercase text-2xs tracking-wide">
                  <tr>
                    <th className="py-3 px-4">Candidate Name</th>
                    <th className="py-3 px-4">Role Requisition</th>
                    <th className="py-3 px-4">Experience</th>
                    <th className="py-3 px-4">Pipeline Stage</th>
                    {canAdminWorkspace && <th className="py-3 px-4 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {candidates.map((c) => (
                    <tr key={c.id} className="hover:bg-surface-2/40 transition-colors">
                      <td className="py-3 px-4 font-semibold text-text-primary">{c.name}</td>
                      <td className="py-3 px-4 text-text-muted">{c.role}</td>
                      <td className="py-3 px-4 text-text-muted">{c.experience}</td>
                      <td className="py-3 px-4">
                        <select
                          value={c.stage}
                          onChange={(e) => {
                            void handleCandidateStage(c.id, e.target.value as CandidateStage);
                          }}
                          className="px-2 py-0.5 rounded text-2xs font-semibold uppercase bg-surface-2 border border-border-subtle text-text-primary"
                        >
                          <option value="applied">Applied</option>
                          <option value="screening">Screening</option>
                          <option value="interview">Interview</option>
                          <option value="offered">Offered</option>
                          <option value="hired">Hired</option>
                          <option value="rejected">Rejected</option>
                        </select>
                      </td>
                      {canAdminWorkspace && (
                        <td className="py-3 px-4 text-right">
                          {c.stage !== 'hired' && (
                            <button
                              onClick={() => {
                                void handleCandidateStage(c.id, 'hired');
                              }}
                              className="px-2 py-1 bg-success/10 text-success rounded hover:bg-success/20 font-semibold"
                            >
                              Hire Candidate
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── TAB 3: EMPLOYEES ── */}
      {activeTab === 'employees' && (
        <EmployeeDirectory
          employees={employees}
          isLoading={employeesLoading}
          isError={employeesIsError}
          error={employeesError}
          departmentName={departmentName}
          isAdding={isAddingEmployee}
          onRefetch={() => {
            void refetchEmployees();
          }}
          onAddEmployee={addEmployee}
          onRemoveEmployee={removeEmployee}
        />
      )}

      {/* ── TAB 4: LEAVE ── */}
      {activeTab === 'leave' && (
        <div className="space-y-4 animate-fade-in">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-semibold text-text-primary">Time-Off Requests & Approvals</h3>
            {canAdminWorkspace && (
              <button
                onClick={() => setIsLeaveModalOpen(true)}
                className="btn btn-primary btn-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Submit Leave</span>
              </button>
            )}
          </div>

          {leaveLoading && <SectionSkeleton variant="table" count={4} />}

          {!leaveLoading && leaveIsError && (
            <SectionError
              title="Could not load leave requests"
              message={leaveError?.message || 'An error occurred while loading time-off requests.'}
              onRetry={() => {
                void refetchLeave();
              }}
            />
          )}

          {!leaveLoading && !leaveIsError && leaveRequests.length === 0 && (
            <SectionEmpty
              icon={Calendar}
              title="No leave requests yet"
              description="Submit a time-off request or monitor pending manager sign-offs here."
              actionLabel={canAdminWorkspace ? 'Submit Leave' : undefined}
              onAction={canAdminWorkspace ? () => setIsLeaveModalOpen(true) : undefined}
            />
          )}

          {!leaveLoading && !leaveIsError && leaveRequests.length > 0 && (
            <div className="bg-surface-1 border border-border-subtle rounded-xl overflow-hidden shadow-xs">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-2 border-b border-border-subtle text-text-muted uppercase text-2xs tracking-wide">
                  <tr>
                    <th className="py-3 px-4">Employee / Type</th>
                    <th className="py-3 px-4">Duration</th>
                    <th className="py-3 px-4">Start Date</th>
                    <th className="py-3 px-4">Status</th>
                    {canAdminWorkspace && <th className="py-3 px-4 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {leaveRequests.map((l) => (
                    <tr key={l.id} className="hover:bg-surface-2/40 transition-colors">
                      <td className="py-3 px-4 font-semibold text-text-primary">{l.title}</td>
                      <td className="py-3 px-4 text-text-muted">{l.days} Days</td>
                      <td className="py-3 px-4 text-text-muted">{l.startDate}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded text-2xs font-semibold uppercase ${
 l.status === 'approved' ? 'bg-success/10 text-success border border-success/20' :
                          l.status === 'rejected' ? 'bg-danger/10 text-danger border border-danger/20' :
                          'bg-warning/10 text-warning border border-warning/20'
                        }`}>
                          {l.status}
                        </span>
                      </td>
                      {canAdminWorkspace && (
                        <td className="py-3 px-4 text-right">
                          {l.status === 'pending' && (
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => {
                                  void handleLeaveStatus(l.id, 'approved');
                                }}
                                className="px-2 py-1 bg-success/10 text-success rounded font-semibold"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => {
                                  void handleLeaveStatus(l.id, 'rejected');
                                }}
                                className="px-2 py-1 bg-danger/10 text-danger rounded font-semibold"
                              >
                                Reject
                              </button>
                            </div>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── TAB 5: PERFORMANCE ── */}
      {activeTab === 'performance' && (
        <div className="space-y-4 animate-fade-in">
          <h3 className="text-sm font-semibold text-text-primary">Quarterly Appraisal Cycles & Goal OKRs</h3>
          <div className="bg-surface-1 border border-border-subtle rounded-xl p-8 text-center text-xs text-text-muted">
            <Award className="w-8 h-8 mx-auto text-info mb-2" />
            <p className="font-semibold text-text-primary">Performance reviews aren’t available yet</p>
            <p className="mt-1">Goals and quarterly appraisals will be tracked here once this module ships.</p>
          </div>
        </div>
      )}

      {/* ── TAB 6: TRAINING ── */}
      {activeTab === 'training' && (
        <div className="space-y-4 animate-fade-in">
          <h3 className="text-sm font-semibold text-text-primary">Employee Upskilling & Certifications</h3>
          <div className="bg-surface-1 border border-border-subtle rounded-xl p-8 text-center text-xs text-text-muted">
            <GraduationCap className="w-8 h-8 mx-auto text-info mb-2" />
            <p className="font-semibold text-text-primary">Training Modules & Certifications</p>
            <p className="mt-1">Internal professional development workshops are scheduled and recorded here.</p>
          </div>
        </div>
      )}

      {/* ── MODALS: ADD CANDIDATE ── */}
      {isCandidateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-scrim/65 backdrop-blur-xs animate-fade-in">
          <div className="bg-elevated border border-border-subtle rounded-xl max-w-md w-full p-5 space-y-4 shadow-xl">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-semibold text-text-primary">Add Candidate Profile</h3>
              <button onClick={() => setIsCandidateModalOpen(false)} className="text-text-muted hover:text-text-primary">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateCandidate} className="space-y-3">
              <div>
                <label htmlFor="hrworkspace-full-name" className="text-xs font-semibold text-text-primary">Full Name</label>
                <input id="hrworkspace-full-name"
                  type="text"
                  required
                  placeholder="e.g. Eleanor Vance"
                  value={candidateName}
                  onChange={(e) => setCandidateName(e.target.value)}
                  className="w-full px-3 py-2 bg-surface-2 border border-border-subtle rounded-lg text-xs text-text-primary focus:outline-hidden"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="hrworkspace-target-role" className="text-xs font-semibold text-text-primary">Target Role</label>
                  <input id="hrworkspace-target-role"
                    type="text"
                    required
                    placeholder="e.g. Senior Designer"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    className="w-full px-3 py-2 bg-surface-2 border border-border-subtle rounded-lg text-xs text-text-primary focus:outline-hidden"
                  />
                </div>
                <div>
                  <label htmlFor="hrworkspace-experience" className="text-xs font-semibold text-text-primary">Experience</label>
                  <select id="hrworkspace-experience"
                    value={candidateExp}
                    onChange={(e) => setCandidateExp(e.target.value)}
                    className="w-full px-3 py-2 bg-surface-2 border border-border-subtle rounded-lg text-xs text-text-primary focus:outline-hidden"
                  >
                    <option value="1-2 Years">1-2 Years</option>
                    <option value="3-5 Years">3-5 Years</option>
                    <option value="5+ Years">5+ Years</option>
                    <option value="Executive">Executive</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-border-subtle">
                <button
                  type="button"
                  onClick={() => setIsCandidateModalOpen(false)}
                  className="px-3 py-1.5 text-xs text-text-muted hover:text-text-primary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isAddingCandidate}
                  className="btn btn-primary btn-sm"
                >
                  Save Candidate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODALS: REQUEST LEAVE ── */}
      {isLeaveModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-scrim/65 backdrop-blur-xs animate-fade-in">
          <div className="bg-elevated border border-border-subtle rounded-xl max-w-md w-full p-5 space-y-4 shadow-xl">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-semibold text-text-primary">Submit Time-Off Request</h3>
              <button onClick={() => setIsLeaveModalOpen(false)} className="text-text-muted hover:text-text-primary">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateLeave} className="space-y-3">
              <div>
                <label htmlFor="hrworkspace-team-member" className="text-xs font-semibold text-text-primary">Team Member</label>
                <select id="hrworkspace-team-member"
                  value={leaveMemberId}
                  onChange={(e) => setLeaveMemberId(e.target.value)}
                  className="w-full px-3 py-2 bg-surface-2 border border-border-subtle rounded-lg text-xs text-text-primary focus:outline-hidden"
                >
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} — {emp.department}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="hrworkspace-days-requested" className="text-xs font-semibold text-text-primary">Days Requested</label>
                  <input id="hrworkspace-days-requested"
                    type="number"
                    required
                    min="1"
                    value={leaveDays}
                    onChange={(e) => setLeaveDays(e.target.value)}
                    className="w-full px-3 py-2 bg-surface-2 border border-border-subtle rounded-lg text-xs tabular-nums text-text-primary focus:outline-hidden"
                  />
                </div>
                <div>
                  <label htmlFor="hrworkspace-start-date" className="text-xs font-semibold text-text-primary">Start Date</label>
                  <input id="hrworkspace-start-date"
                    type="date"
                    required
                    value={leaveStartDate}
                    onChange={(e) => setLeaveStartDate(e.target.value)}
                    className="w-full px-3 py-2 bg-surface-2 border border-border-subtle rounded-lg text-xs text-text-primary focus:outline-hidden"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-border-subtle">
                <button
                  type="button"
                  onClick={() => setIsLeaveModalOpen(false)}
                  className="px-3 py-1.5 text-xs text-text-muted hover:text-text-primary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isAddingLeave}
                  className="btn btn-primary btn-sm"
                >
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
