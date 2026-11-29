import { supabaseAdmin } from '../_core/supabase';

/**
 * Who may do what on a project. The causality service runs with the service role, so database
 * RLS does not protect it: every handler must check the caller here first.
 *
 *  staff  — the project's owner, or a member of its organisation (not a client or guest)
 *  client — a portal user granted access through project_client_access
 */
export type ProjectRole =
  | { kind: 'staff' }
  | { kind: 'client'; canView: boolean; canApprove: boolean; canRequestChanges: boolean }
  | { kind: 'none' };

const NOT_STAFF = ['client', 'guest'];

export class ForbiddenError extends Error {
  status = 403;
  constructor(message = 'You don’t have access to this project.') {
    super(message);
  }
}

export async function projectRole(userId: string, projectId: string): Promise<ProjectRole> {
  if (!userId || !projectId) return { kind: 'none' };
  const { data: project } = await supabaseAdmin.from('projects').select('id, owner_id, org_id').eq('id', projectId).maybeSingle();
  if (!project) return { kind: 'none' };
  if (project.owner_id === userId) return { kind: 'staff' };

  if (project.org_id) {
    const { data: member } = await supabaseAdmin
      .from('user_organizations')
      .select('role')
      .eq('org_id', project.org_id)
      .eq('user_id', userId)
      .maybeSingle();
    if (member && !NOT_STAFF.includes(String(member.role))) return { kind: 'staff' };
  }

  const { data: grant } = await supabaseAdmin
    .from('project_client_access')
    .select('can_view, can_approve, can_request_changes')
    .eq('project_id', projectId)
    .eq('user_id', userId)
    .maybeSingle();
  if (grant) {
    return { kind: 'client', canView: !!grant.can_view, canApprove: !!grant.can_approve, canRequestChanges: !!grant.can_request_changes };
  }
  return { kind: 'none' };
}

/** Staff, or a client allowed to view. */
export async function assertCanView(userId: string, projectId: string) {
  const r = await projectRole(userId, projectId);
  if (r.kind === 'staff' || (r.kind === 'client' && r.canView)) return r;
  throw new ForbiddenError();
}

/** The project's own team only (owner or organisation staff). */
export async function assertStaff(userId: string, projectId: string) {
  const r = await projectRole(userId, projectId);
  if (r.kind === 'staff') return r;
  throw new ForbiddenError('Only the project’s team can do this.');
}

export async function projectIdOfChangeRequest(id: string): Promise<string | null> {
  const { data } = await supabaseAdmin.from('project_change_requests').select('project_id').eq('id', id).maybeSingle();
  return (data?.project_id as string) || null;
}

export async function projectIdOfInvite(id: string): Promise<string | null> {
  const { data } = await supabaseAdmin.from('project_invites').select('project_id').eq('id', id).maybeSingle();
  return (data?.project_id as string) || null;
}
