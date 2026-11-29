import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { useWorkspace } from '../hooks/useWorkspace';
import { hasPermission } from '../lib/permissions';
import {
  Users,
  Search,
  X,
  Plus,
  Shield,
  Briefcase,
  Video,
  MessageSquare,
  ExternalLink,
  Check,
  RotateCw,
  Clock,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { 
  ASSIGNABLE_ACCESS_ROLES, 
  ACCESS_ROLES, 
  formatAccessRole 
} from '../lib/jobTitles';
import { JobTitleSelect } from '../components/ui/JobTitleSelect';
import { fmtDate } from '../lib/dates';

const ROLE_RANK: Record<string, number> = {
  owner: 1,
  administrator: 2,
  manager: 3,
  team_member: 4,
  guest: 5,
  client: 6,
  custom: 7,
};

const LEADERSHIP_ROLES = ['owner', 'administrator', 'manager'];

export default function Employees() {
  const navigate = useNavigate();
  const { user, role } = useAuth();
  const { orgId, orgName } = useWorkspace();
  const canView = hasPermission(role, 'view_team_directory');
  const canInvite = hasPermission(role, 'invite_users') || ['owner', 'administrator', 'manager'].includes(role?.toLowerCase() || '');

  // Main Tabs: 'members' | 'requests'
  const [activeTab, setActiveTab] = useState<'members' | 'requests'>('members');

  const [members, setMembers] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Join Requests State
  const [joinRequests, setJoinRequests] = useState<any[]>([]);
  const [pendingRequestsCount, setPendingRequestsCount] = useState<number>(0);
  const [joinRequestFilter, setJoinRequestFilter] = useState<'pending' | 'all' | 'approved' | 'rejected'>('pending');
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Assignment selection maps per request ID
  const [assignedRoles, setAssignedRoles] = useState<Record<string, string>>({});
  const [assignedJobTitles, setAssignedJobTitles] = useState<Record<string, string>>({});
  const [assignedDepts, setAssignedDepts] = useState<Record<string, string>>({});

  // Filters & State
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [selectedMember, setSelectedMember] = useState<any | null>(null);
  const [memberWorkContext, setMemberWorkContext] = useState<{ tasks: any[]; projects: any[] }>({ tasks: [], projects: [] });

  const fetchMembers = useCallback(async () => {
    if (!user) { setLoading(false); return; }
    setLoading(true); setError(null);
    try {
      // 1. Get current user's org IDs
      const { data: myOrgs, error: orgsErr } = await supabase
        .from('user_organizations').select('org_id, role').eq('user_id', user.id);
      if (orgsErr) throw orgsErr;

      const currentOrgId = orgId || myOrgs?.[0]?.org_id;

      let profiles: any[] = [];
      if (!currentOrgId) {
        const { data } = await supabase.from('users')
          .select('id, full_name, email, role, avatar_url, department, is_online, last_seen_at');
        profiles = data || [];
      } else {
        const { data: orgUsers } = await supabase.from('user_organizations')
          .select('user_id, role, job_title, career_level, custom_role_id, users:user_id(id, full_name, email, avatar_url, department, is_online, last_seen_at)')
          .eq('org_id', currentOrgId);

        profiles = (orgUsers || []).map((ou: any) => ({
          ...ou.users,
          role: ou.role || ou.users?.role || 'employee',
          job_title: ou.job_title || null,
          career_level: ou.career_level || null,
          custom_role_id: ou.custom_role_id || null,
        })).filter(Boolean);
      }

      // Enhance with operational task and project counts
      const enriched = await Promise.all(
        profiles.map(async (p: any) => {
          const { count: taskCount } = await supabase
            .from('tasks')
            .select('*', { count: 'exact', head: true })
            .eq('assignee_id', p.id)
            .neq('status', 'done');

          return {
            ...p,
            activeTasksCount: taskCount || 0,
            isLeadership: LEADERSHIP_ROLES.includes(p.role?.toLowerCase()),
          };
        })
      );

      // Fetch org departments
      if (currentOrgId) {
        const { data: deptData } = await supabase
          .from('departments')
          .select('id, name')
          .eq('org_id', currentOrgId);
        setDepartments(deptData || []);
      }

      setMembers([...enriched].sort((a, b) => (ROLE_RANK[a.role] || 99) - (ROLE_RANK[b.role] || 99)));
    } catch (e: any) {
      setError(e.message || 'Failed to load organizational directory');
    } finally {
      setLoading(false);
    }
  }, [user, orgId]);

  useEffect(() => { fetchMembers(); }, [fetchMembers]);

  // Fetch join requests for authorized management
  const fetchJoinRequests = useCallback(async () => {
    if (!user) return;
    setLoadingRequests(true);
    setActionError(null);
    try {
      const { data: myOrgs } = await supabase
        .from('user_organizations').select('org_id').eq('user_id', user.id);
      const currentOrgId = orgId || myOrgs?.[0]?.org_id;
      if (!currentOrgId) return;

      const { data, error: reqErr } = await supabase.rpc('get_organization_join_requests', {
        p_org_id: currentOrgId,
        p_status: joinRequestFilter === 'all' ? null : joinRequestFilter,
      });

      if (reqErr) throw reqErr;
      setJoinRequests(data || []);

      if (joinRequestFilter === 'pending') {
        setPendingRequestsCount((data || []).length);
      } else {
        const { data: pendingData } = await supabase.rpc('get_organization_join_requests', {
          p_org_id: currentOrgId,
          p_status: 'pending',
        });
        setPendingRequestsCount((pendingData || []).length);
      }
    } catch (err: any) {
      console.warn('Error fetching join requests:', err);
    } finally {
      setLoadingRequests(false);
    }
  }, [user, orgId, joinRequestFilter]);

  useEffect(() => {
    if (canInvite) {
      fetchJoinRequests();
    }
  }, [fetchJoinRequests, canInvite]);

  const handleApproveRequest = async (req: any) => {
    const roleToAssign = assignedRoles[req.id] || 'team_member';
    const titleToAssign = assignedJobTitles[req.id] || req.job_title || 'Team Member';
    const deptToAssign = assignedDepts[req.id] || null;

    setActionLoadingId(req.id);
    setActionError(null);
    setActionSuccess(null);

    try {
      const { data, error: approveErr } = await supabase.rpc('approve_organization_join_request', {
        p_request_id: req.id,
        p_assigned_role: roleToAssign,
        p_assigned_job_title: titleToAssign,
        p_department_id: deptToAssign,
        p_notes: null,
      });

      if (approveErr) throw approveErr;
      if (!data?.success) throw new Error(data?.message || 'Failed to approve join request');

      setActionSuccess(`Approved ${req.full_name || 'applicant'} as ${titleToAssign} (${formatAccessRole(roleToAssign)}).`);
      await fetchJoinRequests();
      await fetchMembers();
    } catch (err: any) {
      console.error('Approval failed:', err);
      setActionError(err.message || 'Failed to approve request.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRejectRequest = async (req: any) => {
    const confirmed = window.confirm(`Are you sure you want to reject the join request from ${req.full_name || 'this applicant'}?`);
    if (!confirmed) return;

    setActionLoadingId(req.id);
    setActionError(null);
    setActionSuccess(null);

    try {
      const { data, error: rejectErr } = await supabase.rpc('reject_organization_join_request', {
        p_request_id: req.id,
        p_notes: null,
      });

      if (rejectErr) throw rejectErr;
      if (!data?.success) throw new Error(data?.message || 'Failed to reject join request');

      setActionSuccess(`Rejected join request from ${req.full_name || 'applicant'}.`);
      await fetchJoinRequests();
    } catch (err: any) {
      console.error('Rejection failed:', err);
      setActionError(err.message || 'Failed to reject request.');
    } finally {
      setActionLoadingId(null);
    }
  };

  // Fetch contextual deliverables when an employee is selected in the inspector
  const handleSelectMember = async (m: any) => {
    setSelectedMember(m);
    try {
      const [tasksRes, projsRes] = await Promise.all([
        supabase
          .from('tasks')
          .select('id, title, status, priority, due_date, projects(title)')
          .eq('assignee_id', m.id)
          .neq('status', 'done')
          .limit(4),
        supabase
          .from('projects')
          .select('id, title, status, cover_color')
          .limit(2)
      ]);
      setMemberWorkContext({
        tasks: tasksRes.data || [],
        projects: projsRes.data || []
      });
    } catch (err) {
      console.error(err);
    }
  };

  // Telemetry Metrics
  const telemetry = useMemo(() => {
    const total = members.length;
    const leadership = members.filter(m => m.isLeadership).length;
    const freelancers = members.filter(m => m.role === 'freelancer').length;
    const online = members.filter(m => m.is_online).length;
    const depts = new Set(members.map(m => m.department).filter(Boolean)).size;

    return [
      { label: 'Members', value: total },
      { label: 'Departments with members', value: depts },
      { label: 'Leadership', value: leadership },
      { label: 'Freelancers', value: freelancers },
      { label: 'Online now', value: online },
    ];
  }, [members, departments]);

  // Roles available in the current organization
  const availableRoles = useMemo(() => {
    return Array.from(new Set(members.map(m => m.role))).filter(Boolean);
  }, [members]);

  // Filtered members list
  const filtered = useMemo(() => {
    return members.filter(m => {
      const q = search.toLowerCase();
      const matchQuery = !search ||
        m.full_name?.toLowerCase().includes(q) ||
        m.email?.toLowerCase().includes(q) ||
        m.department?.toLowerCase().includes(q) ||
        m.job_title?.toLowerCase().includes(q) ||
        m.career_level?.toLowerCase().includes(q) ||
        m.role?.toLowerCase().includes(q);

      const matchRole = roleFilter === 'ALL' || m.role === roleFilter;
      const matchDept = deptFilter === 'ALL' || (m.department || 'Unassigned') === deptFilter;

      return matchQuery && matchRole && matchDept;
    });
  }, [members, search, roleFilter, deptFilter]);

  if (!canView) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center py-20 bg-card-bg text-muted">
        <div className="w-12 h-12 rounded-lg bg-card-bg border border-divider flex items-center justify-center text-accent mb-3">
          <Shield size={22} />
        </div>
        <h2 className="text-sm font-semibold text-main mb-1">Access Restricted</h2>
        <p className="text-xs text-muted">You don't have permission to view the organizational team directory.</p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-1 bg-card-bg text-muted select-none overflow-hidden font-sans">

      {/* ── Main Directory Section ── */}
      <div className="flex-1 flex flex-col h-full overflow-y-auto p-4 sm:p-6 lg:p-7 min-w-0 space-y-6">

        {/* ── 1. Page Header & Actions ── */}
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-4 border-b border-divider pb-4 shrink-0">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-main tracking-tight">
              Employees
            </h1>
            <p className="text-xs text-muted mt-0.5 font-normal">
              {loading ? 'Synchronizing organizational roster...' : `${members.length} members${departments.length > 0 ? ` · ${departments.length} active ${departments.length === 1 ? 'department' : 'departments'}` : ''}`}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {canInvite && (
              <button
                onClick={() => navigate('/employees/invite')}
                className="btn btn-primary btn-sm"
              >
                <Plus size={13} />
                <span>Invite member</span>
              </button>
            )}
          </div>
        </div>

        {/* ── Tabs: Active Team Directory vs Join Requests ── */}
        <div className="flex items-center gap-2 border-b border-divider pb-2 shrink-0">
          <button
            onClick={() => setActiveTab('members')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
 activeTab === 'members'
                ? 'bg-ink/[0.08] text-main border border-ink/[0.1]'
                : 'text-muted hover:text-main'
            }`}
          >
            Team ({members.length})
          </button>

          {canInvite && (
            <button
              onClick={() => setActiveTab('requests')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors flex items-center gap-2 ${
 activeTab === 'requests'
                  ? 'bg-ink/[0.08] text-main border border-ink/[0.1]'
                  : 'text-muted hover:text-main'
              }`}
            >
              <span>Join requests</span>
              {pendingRequestsCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-2xs tabular-nums bg-accent/20 text-accent border border-accent/30 font-semibold animate-pulse">
                  {pendingRequestsCount}
                </span>
              )}
            </button>
          )}
        </div>

        {/* Action Feedback Notifications */}
        {actionSuccess && (
          <div className="p-3 rounded-lg bg-success/10 border border-success/30 flex items-center justify-between text-xs text-success shrink-0">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={15} />
              <span>{actionSuccess}</span>
            </div>
            <button onClick={() => setActionSuccess(null)} className="hover:text-main">
              <X size={13} />
            </button>
          </div>
        )}

        {actionError && (
          <div className="p-3 rounded-lg bg-danger/10 border border-danger/30 flex items-center justify-between text-xs text-danger shrink-0">
            <div className="flex items-center gap-2">
              <AlertCircle size={15} />
              <span>{actionError}</span>
            </div>
            <button onClick={() => setActionError(null)} className="hover:text-main">
              <X size={13} />
            </button>
          </div>
        )}

        {/* ── Sub-view: Join Requests Management ── */}
        {activeTab === 'requests' ? (
          <div className="space-y-4">
            {/* Join Request Controls & Filter */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-app border border-divider p-3 rounded-lg">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-2xs text-muted mr-1">Status:</span>
                {(['pending', 'all', 'approved', 'rejected'] as const).map(st => (
                  <button
                    key={st}
                    onClick={() => setJoinRequestFilter(st)}
                    className={`px-2.5 py-1 rounded text-xs font-mono capitalize transition-colors ${
 joinRequestFilter === st
                        ? 'bg-accent text-accent-fg font-semibold'
                        : 'bg-ink/[0.04] text-muted hover:text-main hover:bg-ink/[0.08]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <button
                onClick={fetchJoinRequests}
                disabled={loadingRequests}
                className="flex items-center gap-1.5 text-xs tabular-nums text-muted hover:text-main px-2.5 py-1 rounded bg-ink/[0.04] hover:bg-ink/[0.08] transition-colors"
              >
                <RotateCw size={12} className={loadingRequests ? 'animate-spin' : ''} />
                <span>Refresh Requests</span>
              </button>
            </div>

            {/* Table / List */}
            <div className="bg-app border border-divider rounded-lg overflow-hidden">
              <div className="grid grid-cols-12 gap-3 px-4 py-2.5 border-b border-divider bg-app text-2xs font-medium uppercase tracking-wide text-muted">
                <div className="col-span-12 sm:col-span-3">Applicant</div>
                <div className="col-span-6 sm:col-span-3">Assigned Job Title</div>
                <div className="col-span-6 sm:col-span-3">Assigned Access Role</div>
                <div className="col-span-12 sm:col-span-3 text-right">Decision / Status</div>
              </div>

              <div className="divide-y divide-ink/[0.04]">
                {loadingRequests ? (
                  <div className="p-8 text-center text-xs text-muted">
                    <RotateCw size={20} className="animate-spin text-accent mx-auto mb-2" />
                    <span>Loading join requests...</span>
                  </div>
                ) : joinRequests.length === 0 ? (
                  <div className="py-16 text-center text-xs text-muted space-y-2">
                    <Clock size={28} className="text-muted mx-auto mb-2" />
                    <p className="text-main font-medium">No {joinRequestFilter} join requests found.</p>
                    <p className="text-muted text-2xs">When employees search for {orgName || 'your organization'} and request access, their applications appear here.</p>
                  </div>
                ) : (
                  joinRequests.map((req) => {
                    const isPending = req.status === 'pending';
                    const initials = (req.full_name || 'U').split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase();
                    const selectedRole = assignedRoles[req.id] || 'team_member';
                    const selectedTitle = assignedJobTitles[req.id] || req.job_title || 'Team Member';
                    const isActing = actionLoadingId === req.id;

                    return (
                      <div
                        key={req.id}
                        className="grid grid-cols-12 gap-3 px-4 py-3.5 items-center hover:bg-ink/[0.02] transition-colors text-xs"
                      >
                        {/* Applicant Column */}
                        <div className="col-span-12 sm:col-span-3 flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-hover border border-divider flex items-center justify-center text-2xs font-semibold text-main shrink-0">
                            {initials}
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-main truncate">
                              {req.full_name || 'Anonymous User'}
                            </div>
                            <div className="text-2xs tabular-nums text-muted truncate">
                              {req.email}
                            </div>
                            <div className="text-2xs tabular-nums text-muted">
                              Requested {fmtDate(req.created_at)}
                            </div>
                          </div>
                        </div>

                        {/* Assigned Job Title */}
                        <div className="col-span-6 sm:col-span-3">
                          {isPending ? (
                            <JobTitleSelect
                              value={selectedTitle}
                              onChange={(val) => setAssignedJobTitles(prev => ({ ...prev, [req.id]: val }))}
                              placeholder="Assigned Job Title"
                            />
                          ) : (
                            <span className="text-xs text-main font-medium">
                              {req.job_title || 'Team Member'}
                            </span>
                          )}
                        </div>

                        {/* Assigned Access Role */}
                        <div className="col-span-6 sm:col-span-3">
                          {isPending ? (
                            <select
                              value={selectedRole}
                              onChange={(e) => setAssignedRoles(prev => ({ ...prev, [req.id]: e.target.value }))}
                              className="w-full bg-surface border border-divider rounded px-2.5 py-2 text-xs text-main focus:outline-none focus:border-accent"
                            >
                              {ASSIGNABLE_ACCESS_ROLES.map((r) => (
                                <option key={r.value} value={r.value}>{r.label}</option>
                              ))}
                            </select>
                          ) : (
                            <span className="text-muted text-2xs">
                              {formatAccessRole(req.assigned_role)}
                            </span>
                          )}
                        </div>

                        {/* Actions / Status */}
                        <div className="col-span-12 sm:col-span-3 flex items-center justify-end gap-2">
                          {isPending ? (
                            <>
                              <button
                                onClick={() => handleApproveRequest(req)}
                                disabled={isActing}
                                className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-success hover:bg-success/90 disabled:opacity-50 text-surface font-semibold text-xs transition-colors cursor-pointer"
                                title="Approve access and assign role"
                              >
                                {isActing ? (
                                  <RotateCw size={12} className="animate-spin" />
                                ) : (
                                  <Check size={12} />
                                )}
                                <span>Approve</span>
                              </button>

                              <button
                                onClick={() => handleRejectRequest(req)}
                                disabled={isActing}
                                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-ink/[0.04] hover:bg-danger/20 text-muted hover:text-danger border border-ink/[0.08] hover:border-danger/30 disabled:opacity-50 text-xs transition-colors cursor-pointer"
                                title="Reject join request"
                              >
                                <X size={12} />
                                <span>Reject</span>
                              </button>
                            </>
                          ) : req.status === 'approved' ? (
                            <div className="flex items-center gap-1.5 text-success tabular-nums text-2xs">
                              <CheckCircle2 size={14} />
                              <span>Approved</span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5 text-danger tabular-nums text-2xs">
                              <X size={14} />
                              <span>Rejected</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        ) : (
          <>
        {/* ── 2. Organization Overview Telemetry Strip (Continuous Strip) ── */}
        <div className="bg-card-bg border border-divider rounded-lg grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-x divide-y sm:divide-y-0 divide-ink/[0.05] shrink-0">
          {telemetry.map((t, idx) => (
            <div key={idx} className="p-3.5 flex flex-col justify-between">
              <span className="text-2xs tabular-nums font-semibold tracking-wider text-muted">{t.label}</span>
              <div className="mt-1">
                <div className="text-xl font-semibold tracking-tight tabular-nums text-main">
                  {t.value}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* ── 3. Search & Command Filter Bar ── */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 shrink-0">

          {/* Search Input */}
          <div className="relative flex-1 max-w-sm">
            <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
            <input aria-label="Search people by name, email, role, department"
              type="text"
              placeholder="Search people by name, email, role, department..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-8 pr-7 py-1.5 bg-app border border-divider focus:border-accent/50 rounded-md text-2xs text-main placeholder-muted focus:outline-none transition-colors"
            />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted hover:text-main p-0.5">
                <X size={11} />
              </button>
            )}
          </div>

          {/* Filter Dropdowns */}
          <div className="flex items-center gap-2 flex-wrap">

            {/* Role Filter */}
            <div className="flex items-center gap-1.5 px-2 py-1 bg-app border border-divider rounded text-2xs">
              <span className="text-muted tabular-nums text-2xs">Role:</span>
              <select aria-label="Filter by role"
                value={roleFilter}
                onChange={e => setRoleFilter(e.target.value)}
                className="bg-transparent text-main focus:outline-none cursor-pointer text-xs"
              >
                <option value="ALL" className="bg-app text-main">All Roles</option>
                {availableRoles.map(r => (
                  <option key={r} value={r} className="bg-app text-main capitalize">
                    {r.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            </div>

            {/* Department Filter */}
            <div className="flex items-center gap-1.5 px-2 py-1 bg-app border border-divider rounded text-2xs">
              <span className="text-muted tabular-nums text-2xs">Dept:</span>
              <select aria-label="Filter by department"
                value={deptFilter}
                onChange={e => setDeptFilter(e.target.value)}
                className="bg-transparent text-main focus:outline-none cursor-pointer text-xs"
              >
                <option value="ALL" className="bg-app text-main">All Departments</option>
                {departments.map(d => (
                  <option key={d.id} value={d.name} className="bg-app text-main">{d.name}</option>
                ))}
                <option value="Unassigned" className="bg-app text-muted">Unassigned</option>
              </select>
            </div>

            {(roleFilter !== 'ALL' || deptFilter !== 'ALL' || search) && (
              <button
                onClick={() => { setRoleFilter('ALL'); setDeptFilter('ALL'); setSearch(''); }}
                className="text-2xs tabular-nums text-muted hover:text-accent px-2 py-1 transition-colors"
              >
                Reset
              </button>
            )}

          </div>
        </div>

        {/* ── 4. Structured Team Directory Table ── */}
        <div className="bg-app border border-divider rounded-lg overflow-hidden flex flex-col flex-1">

          {/* Table Header */}
          <div className="grid grid-cols-12 gap-4 px-4 py-2.5 border-b border-divider bg-app text-2xs font-medium uppercase tracking-wide text-muted sticky top-0 z-10">
            <div className="col-span-4 sm:col-span-4">Person</div>
            <div className="col-span-3 sm:col-span-3">Department</div>
            <div className="col-span-3 sm:col-span-2">Role</div>
            <div className="col-span-2 sm:col-span-2 hidden md:block">Active Work</div>
            <div className="col-span-2 sm:col-span-1 text-right">Status</div>
          </div>

          {/* Directory Rows */}
          <div className="divide-y divide-ink/[0.04] overflow-y-auto">
            {loading ? (
              <div className="p-4 space-y-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="h-11 bg-ink/[0.02] rounded animate-pulse" />
                ))}
              </div>
            ) : error ? (
              <div className="p-12 text-center text-xs text-danger">
                <span>{error}</span>
                <button onClick={fetchMembers} className="block mx-auto mt-2 text-accent font-semibold">Retry →</button>
              </div>
            ) : filtered.length === 0 ? (
              <div className="py-16 text-center text-xs text-muted space-y-2">
                <Users size={24} className="text-muted mx-auto mb-2" />
                <p className="text-main font-medium">No team members match this criteria.</p>
                <p className="text-muted text-2xs">Try adjusting your search query or role filter.</p>
              </div>
            ) : (
              filtered.map((m, idx) => {
                const isSelected = selectedMember?.id === m.id;
                const initials = (m.full_name || 'U').split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase();

                return (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.22, delay: idx * 0.03, ease: [0.16, 1, 0.3, 1] }}
                    key={m.id}
                    onClick={() => handleSelectMember(m)}
                    className={`grid grid-cols-12 gap-4 px-4 py-3 items-center hover:bg-ink/[0.025] cursor-pointer transition-colors group ${isSelected ? 'bg-ink/[0.04] border-l-2 border-accent' : ''
 }`}
                  >
                    {/* Person Column */}
                    <div className="col-span-4 sm:col-span-4 flex items-center gap-3 min-w-0">
                      <motion.div layoutId={`avatar-${m.id}`} className="w-7 h-7 rounded-md bg-hover border border-divider flex items-center justify-center text-2xs font-semibold text-main shrink-0">
                        {m.avatar_url ? (
                          <img src={m.avatar_url} alt={initials} className="w-7 h-7 rounded-md object-cover" />
                        ) : (
                          initials
                        )}
                      </motion.div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <motion.div layoutId={`name-${m.id}`} className="text-xs font-semibold text-main group-hover:text-accent transition-colors truncate">
                            {m.full_name || 'Anonymous User'}
                          </motion.div>
                          {m.career_level && (
                            <span className="text-2xs tabular-nums font-semibold px-1 py-0.5 bg-ink/[0.06] text-muted rounded border border-ink/[0.08]">
                              {m.career_level}
                            </span>
                          )}
                        </div>
                        <div className="text-2xs text-muted truncate">
                          {m.job_title ? (
                            <span className="text-main font-medium">{m.job_title}</span>
                          ) : (
                            <span className="tabular-nums">{m.email}</span>
                          )}
                        </div>
                        {m.job_title && (
                          <div className="text-2xs tabular-nums text-muted truncate">
                            {m.email}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Department Column */}
                    <div className="col-span-3 sm:col-span-3 text-xs text-muted truncate">
                      {m.department ? (
                        <span className="text-muted">{m.department}</span>
                      ) : (
                        <span className="text-muted tabular-nums text-2xs">Unassigned</span>
                      )}
                    </div>

                    {/* Role Column */}
                    <div className="col-span-3 sm:col-span-2">
                      <span className={m.isLeadership ? 'badge-accent' : 'badge-neutral'}>
                        {formatAccessRole(m.role)}
                      </span>
                    </div>

                    {/* Active Work Column */}
                    <div className="col-span-2 sm:col-span-2 hidden md:block text-2xs tabular-nums text-muted">
                      <span>{m.activeTasksCount} Active Deliverable{m.activeTasksCount !== 1 ? 's' : ''}</span>
                    </div>

                    {/* Status Column */}
                    <div className="col-span-2 sm:col-span-1 text-right flex items-center justify-end gap-1.5 text-2xs tabular-nums text-success">
                      <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
                      <span className="hidden sm:inline">Active</span>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>

        </div>
        </>
        )}

      </div>

      {/* ── 5. Employee Context Inspector (380px - 420px Slide-in) ── */}
      {selectedMember && (
        <div className="w-96 border-l border-divider bg-app flex flex-col h-full shrink-0 overflow-y-auto font-sans">

          {/* Header */}
          <div className="h-14 px-4 flex items-center justify-between border-b border-divider">
            <span className="text-xs font-medium text-main">Employee Profile</span>
            <button onClick={() => setSelectedMember(null)} className="text-muted hover:text-main p-1">
              <X size={13} />
            </button>
          </div>

          <div className="p-4 space-y-6">

            {/* Identity Card */}
            <div className="text-center pb-4 border-b border-divider">
              <div className="w-14 h-14 rounded-lg bg-hover border border-divider flex items-center justify-center text-sm font-semibold text-main mx-auto mb-2 relative">
                {(selectedMember.full_name || 'U').charAt(0).toUpperCase()}
                <span className="w-2.5 h-2.5 rounded-full bg-success absolute -bottom-0.5 -right-0.5 ring-2 ring-bg" />
              </div>
              <h3 className="text-xs font-semibold text-main">{selectedMember.full_name}</h3>
              <p className="text-2xs tabular-nums text-muted mt-0.5">
                {selectedMember.job_title ? `${selectedMember.job_title} · ` : ''}{formatAccessRole(selectedMember.role)}
              </p>
              <p className="text-2xs tabular-nums text-muted mt-0.5">{selectedMember.email}</p>
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => navigate('/chat')}
                className="flex items-center justify-center gap-1.5 py-1.5 bg-hover hover:bg-hover border border-divider text-main text-2xs font-semibold rounded transition-colors"
              >
                <MessageSquare size={12} className="text-accent" />
                <span>Message</span>
              </button>
              <button
                onClick={() => navigate('/meetings/new')}
                className="flex items-center justify-center gap-1.5 py-1.5 bg-hover hover:bg-hover border border-divider text-main text-2xs font-semibold rounded transition-colors"
              >
                <Video size={12} className="text-accent" />
                <span>Schedule</span>
              </button>
            </div>

            {/* Operational Workload Overview */}
            <div className="space-y-2">
              <div className="text-2xs font-medium text-muted flex items-center gap-1.5">
                <Briefcase size={11} className="text-accent" />
                <span>Operational Workload</span>
              </div>

              <div className="p-3 rounded bg-app border border-divider divide-y divide-ink/[0.04] text-2xs">
                <div className="py-1.5 flex justify-between text-muted">
                  <span>Assigned tasks</span>
                  <span className="tabular-nums text-main">{selectedMember.activeTasksCount}</span>
                </div>
                <div className="py-1.5 flex justify-between text-muted">
                  <span>Leadership Rank</span>
                  <span className="tabular-nums text-main">{selectedMember.isLeadership ? 'Lead' : 'Specialist'}</span>
                </div>
                <div className="py-1.5 flex justify-between text-muted">
                  <span>Security Protocol</span>
                  <span className="tabular-nums text-success">E2EE Ratchet Sync</span>
                </div>
              </div>
            </div>

            {/* Active Deliverables Queue */}
            {memberWorkContext.tasks.length > 0 && (
              <div className="space-y-2">
                <div className="text-2xs font-medium text-muted">
                  Active Deliverables
                </div>

                <div className="space-y-1.5">
                  {memberWorkContext.tasks.map(t => (
                    <div key={t.id} className="p-2 rounded bg-app border border-divider text-2xs">
                      <div className="text-main font-medium truncate">{t.title}</div>
                      <div className="text-2xs tabular-nums text-muted flex justify-between mt-0.5">
                        <span>{t.projects?.title || 'Core Project'}</span>
                        <span className="uppercase text-accent">{t.priority}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Full Profile Link */}
            <div className="pt-2 border-t border-divider">
              <Link
                to={`/employees/${selectedMember.id}`}
                className="w-full flex items-center justify-center gap-1.5 py-2 bg-ink/[0.03] hover:bg-ink/[0.06] border border-divider text-main text-xs font-semibold rounded transition-colors"
              >
                <span>View Full Profile</span>
                <ExternalLink size={12} />
              </Link>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
