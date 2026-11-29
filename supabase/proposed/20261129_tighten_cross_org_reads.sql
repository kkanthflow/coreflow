-- PROPOSED — NOT A MIGRATION. Review, test on a branch database, then move into migrations/.
--
-- Found during the 2026-11-29 bug audit. In the replayed migration history these two policies
-- end up allowing any signed-in user to read every row, across all organisations:
--
--   users          "select users"                   USING (true)   (20260616145000)
--   activity_feed  "users can view activity feed"   USING (true)   (20260616160000)
--
-- `users` exposes every account's email, name, avatar, role and preferences JSON (theme,
-- notification settings, bio) to anyone with an account.
--
-- Before applying, check these features still work, signed in as different roles:
--   * Chat: starting a direct message (people search), channel member lists
--   * Employees / Leadership: member lists and profiles
--   * Client portal: a client seeing the names of the team on their project
--   * Meetings: host/participant names, including invited guests from other orgs
--   * Join-organisation flow (RegisterSetup) and project invites
-- If one breaks, add a narrow rule for it rather than going back to USING (true).

BEGIN;

-- users: yourself, people who share an organisation with you, and people on a project you can
-- see (covers client portals and project collaborators).
DROP POLICY IF EXISTS "select users" ON public.users;
CREATE POLICY "select users"
  ON public.users FOR SELECT TO authenticated
  USING (
    id = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1
      FROM public.user_organizations mine
      JOIN public.user_organizations theirs ON theirs.org_id = mine.org_id
      WHERE mine.user_id = (SELECT auth.uid()) AND theirs.user_id = users.id
    )
    OR EXISTS (
      SELECT 1
      FROM public.project_client_access pca
      JOIN public.projects p ON p.id = pca.project_id
      WHERE (pca.user_id = (SELECT auth.uid()) AND (p.owner_id = users.id))
         OR (pca.user_id = users.id AND p.owner_id = (SELECT auth.uid()))
    )
  );

-- activity_feed: not read anywhere in the current app. Limit it to entries about yourself.
DROP POLICY IF EXISTS "users can view activity feed" ON public.activity_feed;
CREATE POLICY "users can view own activity"
  ON public.activity_feed FOR SELECT TO authenticated
  USING (related_user_id = (SELECT auth.uid()));

COMMIT;
