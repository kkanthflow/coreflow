import { Request, Response } from 'express';
import { CausalityService } from './causality.service';
import { assertCanView, assertStaff, projectRole, projectIdOfChangeRequest, projectIdOfInvite, ForbiddenError } from './project-access';

/** 403 for access failures; other errors keep their existing handling. */
function denied(res: Response, error: unknown): boolean {
  if (error instanceof ForbiddenError) {
    res.status(403).json({ error: error.message });
    return true;
  }
  return false;
}

export class CausalityController {
  static async getWhyDelivery(req: any, res: Response) {
    try {
      const projectId = req.query.projectId as string;
      if (!projectId) return res.status(400).json({ error: 'projectId is required' });

      await assertCanView(req.user.id, projectId);

      const data = await CausalityService.explainDelivery(projectId, req.user.id);
      res.json(data);
    } catch (error: any) {
      if (denied(res, error)) return;
      res.status(500).json({ error: error.message || 'Failed to trace delivery causality' });
    }
  }

  static async getWhyCost(req: any, res: Response) {
    try {
      const projectId = req.query.projectId as string;
      if (!projectId) return res.status(400).json({ error: 'projectId is required' });

      await assertCanView(req.user.id, projectId);

      const data = await CausalityService.explainCost(projectId, req.user.id);
      res.json(data);
    } catch (error: any) {
      if (denied(res, error)) return;
      res.status(500).json({ error: error.message || 'Failed to trace cost causality' });
    }
  }

  static async getWhyProgress(req: any, res: Response) {
    try {
      const projectId = req.query.projectId as string;
      if (!projectId) return res.status(400).json({ error: 'projectId is required' });

      await assertCanView(req.user.id, projectId);

      const data = await CausalityService.explainProgress(projectId, req.user.id);
      res.json(data);
    } catch (error: any) {
      if (denied(res, error)) return;
      res.status(500).json({ error: error.message || 'Failed to trace progress causality' });
    }
  }

  static async getWhyScope(req: any, res: Response) {
    try {
      const projectId = req.query.projectId as string;
      if (!projectId) return res.status(400).json({ error: 'projectId is required' });

      await assertCanView(req.user.id, projectId);

      const data = await CausalityService.explainScope(projectId, req.user.id);
      res.json(data);
    } catch (error: any) {
      if (denied(res, error)) return;
      res.status(500).json({ error: error.message || 'Failed to trace scope causality' });
    }
  }

  static async getProjectDNA(req: any, res: Response) {
    try {
      const projectId = req.query.projectId as string;
      if (!projectId) return res.status(400).json({ error: 'projectId is required' });

      await assertCanView(req.user.id, projectId);

      const data = await CausalityService.getProjectDNA(projectId, req.user.id);
      res.json(data);
    } catch (error: any) {
      if (denied(res, error)) return;
      res.status(500).json({ error: error.message || 'Failed to fetch Project DNA graph' });
    }
  }

  static async getProjectProof(req: any, res: Response) {
    try {
      const projectId = req.query.projectId as string;
      if (!projectId) return res.status(400).json({ error: 'projectId is required' });

      await assertCanView(req.user.id, projectId);

      const data = await CausalityService.getProjectProof(projectId, req.user.id);
      res.json(data);
    } catch (error: any) {
      if (denied(res, error)) return;
      res.status(500).json({ error: error.message || 'Failed to fetch Proof data' });
    }
  }

  static async getCommitmentHistory(req: any, res: Response) {
    try {
      const projectId = req.query.projectId as string;
      if (!projectId) return res.status(400).json({ error: 'projectId is required' });

      await assertCanView(req.user.id, projectId);

      const data = await CausalityService.getCommitmentHistory(projectId, req.user.id);
      res.json(data);
    } catch (error: any) {
      if (denied(res, error)) return;
      res.status(500).json({ error: error.message || 'Failed to fetch commitment history' });
    }
  }

  static async createChangeRequest(req: any, res: Response) {
    try {
      const payload = req.body;
      const role = await projectRole(req.user.id, payload?.projectId);
      if (!(role.kind === 'staff' || (role.kind === 'client' && role.canRequestChanges))) throw new ForbiddenError();
      const data = await CausalityService.createChangeRequest(payload, req.user.id);
      res.json(data);
    } catch (error: any) {
      if (denied(res, error)) return;
      res.status(500).json({ error: error.message || 'Failed to create change request' });
    }
  }

  static async decideChangeRequest(req: any, res: Response) {
    try {
      const { id } = req.params;
      const { decision, notes } = req.body;
      if (!['accepted', 'rejected', 'withdrawn'].includes(decision)) {
        return res.status(400).json({ error: 'Invalid decision' });
      }

      // Clients with approval rights accept or reject; the project's team can decide or withdraw.
      const role = await projectRole(req.user.id, (await projectIdOfChangeRequest(id)) || '');
      const allowed = role.kind === 'staff' || (role.kind === 'client' && role.canApprove && decision !== 'withdrawn');
      if (!allowed) throw new ForbiddenError();
      const data = await CausalityService.decideChangeRequest(id, decision, notes, req.user.id);
      res.json(data);
    } catch (error: any) {
      if (denied(res, error)) return;
      res.status(500).json({ error: error.message || 'Failed to decide change request' });
    }
  }

  static async getReceiptByCode(req: Request, res: Response) {
    try {
      const { code } = req.params;
      const data = await CausalityService.getReceiptByCode(code);
      if (!data) return res.status(404).json({ error: 'Project receipt not found' });
      res.json(data);
    } catch (error: any) {
      if (denied(res, error)) return;
      res.status(500).json({ error: error.message || 'Failed to fetch receipt' });
    }
  }

  static async getResponsibilityState(req: any, res: Response) {
    try {
      const projectId = req.query.projectId as string;
      if (!projectId) return res.status(400).json({ error: 'projectId is required' });

      await assertCanView(req.user.id, projectId);

      const data = await CausalityService.getResponsibilityState(projectId, req.user.id);
      res.json(data);
    } catch (error: any) {
      if (denied(res, error)) return;
      res.status(500).json({ error: error.message || 'Failed to fetch responsibility status' });
    }
  }

  static async sealProject(req: any, res: Response) {
    try {
      const { projectId, sealNotes } = req.body;
      if (!projectId) return res.status(400).json({ error: 'projectId is required' });

      await assertStaff(req.user.id, projectId);

      const data = await CausalityService.sealProject(projectId, sealNotes, req.user.id);
      res.json(data);
    } catch (error: any) {
      if (denied(res, error)) return;
      res.status(500).json({ error: error.message || 'Failed to seal project' });
    }
  }

  static async getPlaybackState(req: any, res: Response) {
    try {
      const projectId = req.query.projectId as string;
      const targetDate = req.query.targetDate as string;
      if (!projectId || !targetDate) {
        return res.status(400).json({ error: 'projectId and targetDate are required' });
      }

      await assertCanView(req.user.id, projectId);

      const data = await CausalityService.getPlaybackState(projectId, targetDate, req.user.id);
      res.json(data);
    } catch (error: any) {
      if (denied(res, error)) return;
      res.status(500).json({ error: error.message || 'Failed to fetch historical playback state' });
    }
  }

  static async compareStates(req: any, res: Response) {
    try {
      const projectId = req.query.projectId as string;
      const dateA = req.query.dateA as string;
      const dateB = req.query.dateB as string;
      if (!projectId || !dateA || !dateB) {
        return res.status(400).json({ error: 'projectId, dateA, and dateB are required' });
      }

      await assertCanView(req.user.id, projectId);

      const data = await CausalityService.compareStates(projectId, dateA, dateB, req.user.id);
      res.json(data);
    } catch (error: any) {
      if (denied(res, error)) return;
      res.status(500).json({ error: error.message || 'Failed to compare historical project states' });
    }
  }

  static async provisionClientUser(req: any, res: Response) {
    try {
      await assertStaff(req.user.id, req.body?.projectId);
      const data = await CausalityService.provisionClientUser(req.body, req.user.id);
      res.json(data);
    } catch (error: any) {
      if (denied(res, error)) return;
      res.status(500).json({ error: error.message || 'Failed to create client user account' });
    }
  }

  static async createProjectInvite(req: any, res: Response) {
    try {
      await assertStaff(req.user.id, req.body?.projectId);
      const data = await CausalityService.createProjectInvite(req.body, req.user.id);
      res.json(data);
    } catch (error: any) {
      if (denied(res, error)) return;
      res.status(400).json({ error: error.message || 'Failed to create project invitation' });
    }
  }

  static async listProjectInvites(req: any, res: Response) {
    try {
      const { projectId } = req.query;
      if (!projectId) return res.status(400).json({ error: 'projectId is required' });
      await assertStaff(req.user.id, projectId as string);
      const data = await CausalityService.listProjectInvites(projectId as string);
      res.json(data);
    } catch (error: any) {
      if (denied(res, error)) return;
      res.status(500).json({ error: error.message || 'Failed to fetch project invites' });
    }
  }

  static async getInviteDetails(req: any, res: Response) {
    try {
      const token = req.query.token as string;
      const data = await CausalityService.getInviteDetails(token);
      res.json(data);
    } catch (error: any) {
      if (denied(res, error)) return;
      res.status(400).json({ error: error.message || 'Failed to fetch invitation details' });
    }
  }

  static async acceptProjectInvite(req: any, res: Response) {
    try {
      const { token } = req.body;
      const data = await CausalityService.acceptProjectInvite(token, req.user.id, req.user.email);
      res.json(data);
    } catch (error: any) {
      if (denied(res, error)) return;
      res.status(400).json({ error: error.message || 'Failed to accept invitation' });
    }
  }

  static async resendProjectInvite(req: any, res: Response) {
    try {
      const { inviteId } = req.body;
      await assertStaff(req.user.id, (await projectIdOfInvite(inviteId)) || '');
      const data = await CausalityService.resendProjectInvite(inviteId, req.user.id);
      res.json(data);
    } catch (error: any) {
      if (denied(res, error)) return;
      res.status(400).json({ error: error.message || 'Failed to resend invitation' });
    }
  }

  static async revokeProjectInvite(req: any, res: Response) {
    try {
      const { inviteId } = req.body;
      await assertStaff(req.user.id, (await projectIdOfInvite(inviteId)) || '');
      const data = await CausalityService.revokeProjectInvite(inviteId, req.user.id);
      res.json(data);
    } catch (error: any) {
      if (denied(res, error)) return;
      res.status(400).json({ error: error.message || 'Failed to revoke invitation' });
    }
  }

  static async createProject(req: any, res: Response) {
    try {
      const data = await CausalityService.createProject(req.body, req.user.id);
      res.json(data);
    } catch (error: any) {
      if (denied(res, error)) return;
      res.status(500).json({ error: error.message || 'Failed to initialize project' });
    }
  }
}

