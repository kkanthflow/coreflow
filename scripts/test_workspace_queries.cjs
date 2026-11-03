process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
const { createClient } = require('@supabase/supabase-js');
const { Client } = require('pg');

const SUPABASE_URL = 'https://rltygdzldplkmwuqfadm.supabase.co';
// Read anon key and service key from .env or web/.env
const fs = require('fs');
let anonKey = '';
let serviceKey = '';

function parseEnv(path) {
  if (!fs.existsSync(path)) return;
  const content = fs.readFileSync(path, 'utf8');
  for (const line of content.split('\n')) {
    if (line.startsWith('VITE_SUPABASE_ANON_KEY=')) {
      anonKey = line.split('=')[1].trim();
    }
    if (line.startsWith('SUPABASE_ANON_KEY=')) {
      anonKey = line.split('=')[1].trim();
    }
    if (line.startsWith('SUPABASE_SERVICE_ROLE_KEY=')) {
      serviceKey = line.split('=')[1].trim();
    }
  }
}
parseEnv('.env');
parseEnv('web/.env');


console.log('Anon key exists:', !!anonKey);
console.log('Service key exists:', !!serviceKey);

const ws = require('ws');
const supabaseAnon = createClient(SUPABASE_URL, anonKey, { realtime: { transport: ws }, auth: { persistSession: false } });
const supabaseAdmin = createClient(SUPABASE_URL, serviceKey, { realtime: { transport: ws }, auth: { persistSession: false } });


async function test() {
  const pgClient = new Client({
    connectionString: 'postgres://postgres.rltygdzldplkmwuqfadm:Krishna0okanth%23%40@aws-1-ap-northeast-1.pooler.supabase.com:5432/postgres?sslmode=require',
  });
  await pgClient.connect();

  // Find a department and user
  const deptRes = await pgClient.query(`
    SELECT d.id, d.org_id, d.name, uo.user_id, uo.role
    FROM public.departments d
    JOIN public.user_organizations uo ON uo.org_id = d.org_id
    LIMIT 1;
  `);

  if (deptRes.rows.length === 0) {
    console.error('No department found!');
    await pgClient.end();
    return;
  }

  const { id: deptId, org_id: orgId, user_id: userId, role } = deptRes.rows[0];
  console.log(`Testing with deptId: ${deptId}, orgId: ${orgId}, userId: ${userId}, role: ${role}`);

  // Test 1: Fetch Department Details
  console.log('\n--- 1. departments select ---');
  const q1 = await supabaseAdmin
    .from('departments')
    .select(`
      *,
      head_user:head_user_id(id, full_name, email, avatar_url),
      parent_department:parent_department_id(id, name)
    `)
    .eq('id', deptId)
    .eq('org_id', orgId)
    .single();
  console.log('q1 error:', q1.error ? q1.error : 'SUCCESS');

  // Test 2: can_access_department RPC
  console.log('\n--- 2. can_access_department RPC ---');
  const q2 = await supabaseAdmin.rpc('can_access_department', {
    p_user_id: userId,
    p_dept_id: deptId,
  });
  console.log('q2 error:', q2.error ? q2.error : 'SUCCESS', 'result:', q2.data);

  // Test 3: department_capabilities
  console.log('\n--- 3. department_capabilities select ---');
  const q3 = await supabaseAdmin
    .from('department_capabilities')
    .select('capability_key')
    .eq('department_id', deptId)
    .eq('is_active', true);
  console.log('q3 error:', q3.error ? q3.error : 'SUCCESS', 'count:', q3.data?.length);

  // Test 4: department_members
  console.log('\n--- 4. department_members select ---');
  const q4 = await supabaseAdmin
    .from('department_members')
    .select(`
      *,
      user:user_id(id, full_name, email, role, job_title, avatar_url)
    `)
    .eq('department_id', deptId);
  console.log('q4 error:', q4.error ? q4.error : 'SUCCESS');

  // Test 5: tasks select
  console.log('\n--- 5. tasks select ---');
  const q5 = await supabaseAdmin
    .from('tasks')
    .select(`
      id, title, description, status, priority, due_date, assignee_id, created_at,
      assignee:assignee_id(id, full_name)
    `)
    .eq('department_id', deptId);
  console.log('q5 error:', q5.error ? q5.error : 'SUCCESS');

  // Test 6: projects select
  console.log('\n--- 6. projects select ---');
  const q6 = await supabaseAdmin
    .from('projects')
    .select('id, title, description, status, priority, project_type, workflow_stage, due_date, cover_color')
    .eq('department_id', deptId);
  console.log('q6 error:', q6.error ? q6.error : 'SUCCESS');

  // Test 7: department_collaboration_requests
  console.log('\n--- 7. department_collaboration_requests select ---');
  const q7 = await supabaseAdmin
    .from('department_collaboration_requests')
    .select(`
      *,
      requester:requester_id(id, full_name, email),
      requesting_department:requesting_department_id(id, name),
      target_department:target_department_id(id, name)
    `)
    .or(`requesting_department_id.eq.${deptId},target_department_id.eq.${deptId}`);
  console.log('q7 error:', q7.error ? q7.error : 'SUCCESS');

  // Test 8: other org departments
  console.log('\n--- 8. other departments select ---');
  const q8 = await supabaseAdmin
    .from('departments')
    .select('id, name')
    .eq('org_id', orgId)
    .eq('is_deleted', false)
    .neq('id', deptId);
  console.log('q8 error:', q8.error ? q8.error : 'SUCCESS');

  // Test 9: user_organizations
  console.log('\n--- 9. user_organizations select ---');
  const q9 = await supabaseAdmin
    .from('user_organizations')
    .select('users:user_id(id, full_name, email)')
    .eq('org_id', orgId);
  console.log('q9 error:', q9.error ? q9.error : 'SUCCESS');

  // Test 10: department_records for EngineeringWorkspace
  console.log('\n--- 10. department_records with assigned_user:users!assigned_to ---');
  const q10 = await supabaseAdmin
    .from('department_records')
    .select(`
      *,
      assigned_user:users!assigned_to(id, full_name, email)
    `)
    .eq('department_id', deptId);
  console.log('q10 error:', q10.error ? q10.error : 'SUCCESS');

  // Now test with Anon client (as authenticated/unauthenticated user would experience with RLS)
  console.log('\n================ RLS ANON / PERMISSIONS TEST ================');
  const a1 = await supabaseAnon
    .from('departments')
    .select(`*, head_user:head_user_id(id, full_name, email, avatar_url)`)
    .eq('id', deptId)
    .single();
  console.log('Anon departments select error:', a1.error ? a1.error : 'SUCCESS');

  const a4 = await supabaseAnon
    .from('department_members')
    .select(`*, user:user_id(id, full_name, email, role, job_title, avatar_url)`)
    .eq('department_id', deptId);
  console.log('Anon department_members error:', a4.error ? a4.error : 'SUCCESS');

  const a10 = await supabaseAnon
    .from('department_records')
    .select(`*, assigned_user:users!assigned_to(id, full_name, email)`)
    .eq('department_id', deptId);
  console.log('Anon department_records error:', a10.error ? a10.error : 'SUCCESS');

  await pgClient.end();
}

test().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
