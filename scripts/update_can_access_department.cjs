process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
const { Client } = require('pg');

async function updateCanAccessDepartment() {
  const c = new Client({
    connectionString: 'postgres://postgres.rltygdzldplkmwuqfadm:Krishna0okanth%23%40@aws-1-ap-northeast-1.pooler.supabase.com:5432/postgres?sslmode=require',
  });
  await c.connect();

  console.log('Updating can_access_department function to ensure owners and administrators always have access...');
  await c.query(`
    CREATE OR REPLACE FUNCTION public.can_access_department(p_user_id uuid, p_dept_id uuid)
    RETURNS boolean
    LANGUAGE plpgsql
    STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $function$
    DECLARE
      v_org_id uuid;
      v_dept_head uuid;
    BEGIN
      IF p_user_id IS NULL OR p_dept_id IS NULL THEN
        RETURN false;
      END IF;

      SELECT org_id, head_user_id INTO v_org_id, v_dept_head
      FROM public.departments
      WHERE id = p_dept_id;

      IF NOT FOUND THEN
        RETURN false;
      END IF;

      -- 1. All active Organization Owners have full access to all departments
      IF public.is_org_owner(p_user_id, v_org_id) THEN
        RETURN true;
      END IF;

      -- 2. Organization Administrators/Admins have full access
      IF EXISTS (
        SELECT 1 FROM public.user_organizations
        WHERE org_id = v_org_id 
          AND user_id = p_user_id 
          AND role IN ('owner', 'administrator', 'admin')
      ) THEN
        RETURN true;
      END IF;

      -- 3. Department Head has access
      IF v_dept_head = p_user_id THEN
        RETURN true;
      END IF;

      -- 4. Leadership members with 'full_organization' or 'all_departments' visibility
      IF EXISTS (
        SELECT 1 FROM public.leadership_members
        WHERE org_id = v_org_id 
          AND user_id = p_user_id 
          AND is_active = true 
          AND visibility_level IN ('full_organization', 'all_departments')
      ) THEN
        RETURN true;
      END IF;

      -- 5. Explicit department membership in department_members
      IF EXISTS (
        SELECT 1 FROM public.department_members
        WHERE department_id = p_dept_id AND user_id = p_user_id
      ) THEN
        RETURN true;
      END IF;

      -- 6. Primary department assignment in user_organizations
      IF EXISTS (
        SELECT 1 FROM public.user_organizations
        WHERE org_id = v_org_id AND user_id = p_user_id AND department_id = p_dept_id
      ) THEN
        RETURN true;
      END IF;

      RETURN false;
    END;
    $function$;
  `);

  console.log('Function public.can_access_department successfully upgraded!');

  // Verify test query
  const testRes = await c.query(`
    SELECT d.id, d.name, uo.user_id, uo.role, public.can_access_department(uo.user_id, d.id) as has_access
    FROM public.departments d
    JOIN public.user_organizations uo ON uo.org_id = d.org_id
    LIMIT 3;
  `);
  console.log('Verification rows:', testRes.rows);

  await c.end();
}

updateCanAccessDepartment().catch(err => {
  console.error('Error updating function:', err);
  process.exit(1);
});
