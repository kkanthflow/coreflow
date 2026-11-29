export type OpportunityStage =
  | 'Lead'
  | 'Qualified'
  | 'Proposal'
  | 'Negotiation'
  | 'Won'
  | 'Lost';

export const OPPORTUNITY_STAGES: readonly OpportunityStage[] = [
  'Lead',
  'Qualified',
  'Proposal',
  'Negotiation',
  'Won',
  'Lost',
] as const;

export interface Opportunity {
  id: string;
  name: string;
  client: string;
  amount: number;
  stage: OpportunityStage;
  owner: string;
  expectedCloseDate?: string;
  createdAt: string;
}

export interface CreateOpportunityInput {
  name: string;
  client: string;
  amount: number;
  stage: OpportunityStage;
  owner?: string;
  expectedCloseDate?: string;
}

export type TestSuiteStatus = 'passed' | 'failed' | 'running' | 'pending';

export interface TestSuite {
  id: string;
  name: string;
  total: number;
  passed: number;
  failed: number;
  lastRun: string;
  status: TestSuiteStatus;
  environment?: string;
}

export interface ChecklistItem {
  id: string;
  label: string;
  completed: boolean;
}

export interface Checklist {
  id: string;
  title: string;
  description?: string;
  items: ChecklistItem[];
  updatedAt: string;
}

export interface CreateChecklistInput {
  title: string;
  description?: string;
  items: string[];
}

export type ReleaseStage = 'Build' | 'Test' | 'Staging' | 'Production';

export const RELEASE_STAGES: readonly ReleaseStage[] = [
  'Build',
  'Test',
  'Staging',
  'Production',
] as const;

export type ReleaseEnvironment = 'Build' | 'Test' | 'Staging' | 'Production';

export type ReleaseStatus = 'Success' | 'In progress' | 'Failed';

export interface Release {
  id: string;
  versionTag: string;
  environment: ReleaseEnvironment;
  status: ReleaseStatus;
  date: string;
  owner: string;
  currentStage: ReleaseStage;
  notes?: string;
}

export interface CreateReleaseInput {
  versionTag: string;
  environment: ReleaseEnvironment;
  status: ReleaseStatus;
  owner: string;
  currentStage: ReleaseStage;
  notes?: string;
}

export type EmployeeStatus =
  | 'Active'
  | 'Remote'
  | 'On Leave'
  | 'Onboarding'
  | 'Inactive';

export interface Employee {
  id: string;
  name: string;
  role: string;
  department: string;
  email: string;
  phone: string;
  status: EmployeeStatus;
  joiningDate: string;
  avatarUrl?: string | null;
}

export interface CreateEmployeeInput {
  name: string;
  role: string;
  department: string;
  email: string;
  phone: string;
  status: EmployeeStatus;
  joiningDate: string;
}

export type CandidateStage =
  | 'applied'
  | 'screening'
  | 'interview'
  | 'offered'
  | 'hired'
  | 'rejected';

export interface Candidate {
  id: string;
  name: string;
  role: string;
  experience: string;
  stage: CandidateStage;
  createdAt: string;
}

export interface CreateCandidateInput {
  name: string;
  role: string;
  experience: string;
  stage: CandidateStage;
}

export type LeaveStatus = 'pending' | 'approved' | 'rejected';

export interface LeaveRequest {
  id: string;
  employeeId?: string | null;
  title: string;
  description?: string | null;
  type: string;
  days: number;
  startDate: string;
  status: LeaveStatus;
}

export interface CreateLeaveRequestInput {
  employeeId?: string | null;
  employeeName: string;
  type: string;
  days: number;
  startDate: string;
}

export interface WorkspaceUserSummary {
  id: string;
  full_name?: string | null;
  email?: string | null;
  role?: string | null;
  job_title?: string | null;
  avatar_url?: string | null;
  phone?: string | null;
  department?: string | null;
  created_at?: string | null;
  is_online?: boolean | null;
}

export interface WorkspaceDepartment {
  id: string;
  org_id: string;
  name: string;
  description: string | null;
  color: string | null;
  status: string;
  head_user_id: string | null;
  head_user?: WorkspaceUserSummary | null;
  parent_department?: { id: string; name: string } | null;
}

export interface WorkspaceMember {
  id: string;
  department_id: string;
  user_id: string;
  department_role: string;
  can_manage?: boolean;
  is_primary?: boolean;
  joined_at?: string;
  user?: WorkspaceUserSummary | null;
}

export interface DepartmentRecordRow {
  id: string;
  org_id: string;
  department_id: string;
  module_key: string;
  title: string;
  description: string | null;
  status: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  assigned_to: string | null;
  due_date: string | null;
  metadata: Record<string, unknown> | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  assigned_user?: WorkspaceUserSummary | null;
}

export interface ProjectSummary {
  id: string;
  title?: string;
  name?: string;
  description?: string | null;
  status: string;
  project_type?: string | null;
  workflow_stage?: string | null;
  created_at: string;
}

export interface TaskSummary {
  id: string;
  title: string;
  status: string;
  priority: string;
  due_date: string | null;
}

