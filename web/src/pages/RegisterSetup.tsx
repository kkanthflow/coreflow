import { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { 
  User, 
  Building2, 
  Users2, 
  ArrowRight, 
  Check, 
  Loader2, 
  AlertCircle, 
  Search, 
  Clock, 
  RotateCw, 
  X, 
  LogOut, 
  CheckCircle2,
  ShieldCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../lib/supabase';
import AuvrynLogo from '../components/AuvrynLogo';
import { JobTitleSelect } from '../components/ui/JobTitleSelect';
import { fmtDate } from '../lib/dates';
import FoxStage from '../components/fox/FoxStage';

type SetupMode = 'freelancer' | 'create_org' | 'join_org' | null;

interface DiscoverableOrg {
  id: string;
  name: string;
  industry?: string | null;
  size_category?: string | null;
  logo_url?: string | null;
  member_count?: number;
  created_at?: string;
}

interface PendingJoinRequest {
  has_pending_request: boolean;
  request_id?: string;
  org_id?: string;
  org_name?: string;
  industry?: string | null;
  size_category?: string | null;
  status?: string;
  created_at?: string;
  job_title?: string | null;
}

export default function RegisterSetup() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, fullName: authFullName, accountType, accountSetupCompleted, refreshUserDetails, signOut } = useAuth();

  // If already completed onboarding, redirect to dashboard
  useEffect(() => {
    if (accountSetupCompleted && accountType) {
      navigate('/dashboard', { replace: true });
    }
  }, [accountSetupCompleted, accountType, navigate]);

  // If not authenticated or stale session cleared, redirect to landing page
  useEffect(() => {
    if (!user) {
      navigate('/', { replace: true });
    }
  }, [user, navigate]);

  // Check if current user has an active pending join request
  const [pendingRequest, setPendingRequest] = useState<PendingJoinRequest | null>(null);
  const [checkingPendingStatus, setCheckingPendingStatus] = useState<boolean>(true);
  const [refreshingStatus, setRefreshingStatus] = useState<boolean>(false);
  const [cancellingRequest, setCancellingRequest] = useState<boolean>(false);

  const checkJoinRequestStatus = async () => {
    if (!user?.id) return;
    try {
      const { data, error } = await supabase.rpc('get_user_join_request_status');
      if (!error && data?.has_pending_request) {
        setPendingRequest(data);
      } else {
        setPendingRequest(null);
      }
    } catch (err) {
      console.warn('[RegisterSetup] Error checking pending join request status:', err);
    } finally {
      setCheckingPendingStatus(false);
    }
  };

  useEffect(() => {
    checkJoinRequestStatus();
  }, [user?.id]);

  // Initial setup mode (UNSELECTED by default)
  const [selectedMode, setSelectedMode] = useState<SetupMode>(() => {
    const searchParams = new URLSearchParams(window.location.search);
    if (searchParams.get('join') === 'true' || searchParams.get('mode') === 'join_org') {
      return 'join_org';
    }
    return null;
  });

  const verifiedEmail = user?.email || (location.state as any)?.email || '';
  const initialName = (location.state as any)?.fullName 
    || user?.user_metadata?.full_name 
    || user?.user_metadata?.name 
    || authFullName 
    || (verifiedEmail ? verifiedEmail.split('@')[0] : '');

  // Form states
  const [fullName, setFullName] = useState(initialName);
  const [jobTitle, setJobTitle] = useState('');
  const [skills, setSkills] = useState('');
  const [portfolio, setPortfolio] = useState('');
  const [orgName, setOrgName] = useState((location.state as any)?.organization || '');
  const [currency, setCurrency] = useState('INR');

  // Searchable Organization states (Self-Service Joining)
  const [orgSearchQuery, setOrgSearchQuery] = useState('');
  const [orgSearchResults, setOrgSearchResults] = useState<DiscoverableOrg[]>([]);
  const [isSearchingOrgs, setIsSearchingOrgs] = useState(false);
  const [hasSearchedOrgs, setHasSearchedOrgs] = useState(false);
  const [selectedOrgToJoin, setSelectedOrgToJoin] = useState<DiscoverableOrg | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Sync auth full name or Google metadata when available
  useEffect(() => {
    if (!fullName) {
      const resolved = (location.state as any)?.fullName 
        || user?.user_metadata?.full_name 
        || user?.user_metadata?.name 
        || authFullName;
      if (resolved) setFullName(resolved);
    }
  }, [authFullName, user, location.state]);

  // Debounced organization search
  useEffect(() => {
    const query = orgSearchQuery.trim();
    if (query.length < 1) {
      setOrgSearchResults([]);
      setIsSearchingOrgs(false);
      setHasSearchedOrgs(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearchingOrgs(true);
      setHasSearchedOrgs(true);
      try {
        const { data, error } = await supabase.rpc('search_discoverable_organizations', {
          p_query: query,
        });
        if (!error && data) {
          setOrgSearchResults(data);
        } else {
          setOrgSearchResults([]);
        }
      } catch (err) {
        console.warn('Search organization failed:', err);
        setOrgSearchResults([]);
      } finally {
        setIsSearchingOrgs(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [orgSearchQuery]);

  // Handle explicit Freelancer setup
  const handleFreelancerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;
    setLoading(true);
    setError(null);

    const skillArray = skills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      const { data: rpcData, error: rpcErr } = await supabase.rpc('complete_freelancer_setup', {
        p_full_name: fullName.trim() || 'Freelancer',
        p_skills: skillArray,
        p_portfolio: portfolio.trim() || '',
      });

      if (!rpcErr && rpcData?.success) {
        await refreshUserDetails();
        navigate('/dashboard', { replace: true });
        return;
      }

      console.warn('[RegisterSetup] Freelancer RPC fallback:', rpcErr?.message);

      // Direct fallback
      const { error: userErr } = await supabase
        .from('users')
        .upsert({
          id: user.id,
          email: user.email,
          full_name: fullName.trim() || 'Freelancer',
          account_type: 'freelancer',
          role: 'freelancer',
          default_workspace_id: 'independent',
          account_setup_completed: true,
          current_plan_tier: 'freelancer_free',
          subscription_status: 'free',
        });

      if (userErr) throw userErr;

      await refreshUserDetails();
      sessionStorage.setItem('auvryn_just_signed_up', 'true');
      navigate('/dashboard', { replace: true, state: { fromSignUp: true } });
    } catch (err: any) {
      console.error('Freelancer setup failed:', err);
      setError(err.message || 'Failed to complete Freelancer registration.');
      setLoading(false);
    }
  };

  // Handle explicit Create an organisation setup
  const handleCreateOrgSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;
    if (!orgName.trim()) {
      setError('Organization name is required.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const { data: rpcData, error: rpcErr } = await supabase.rpc('create_organization_with_owner', {
        p_name: orgName.trim(),
        p_currency: currency || 'INR',
      });

      if (!rpcErr && rpcData) {
        await refreshUserDetails();
        sessionStorage.setItem('auvryn_just_signed_up', 'true');
        navigate('/dashboard', { replace: true, state: { fromSignUp: true } });
        return;
      }

      console.warn('[RegisterSetup] Create org RPC fallback:', rpcErr?.message);

      // Fallback
      const { error: userErr } = await supabase
        .from('users')
        .upsert({
          id: user.id,
          email: user.email,
          full_name: fullName.trim() || 'Organization Owner',
          account_type: 'organization',
          role: 'owner',
          account_setup_completed: false,
          current_plan_tier: 'business_free',
          subscription_status: 'free',
        });

      if (userErr) throw userErr;

      const { data: newOrg, error: orgErr } = await supabase
        .from('organizations')
        .insert({
          name: orgName.trim(),
          owner_id: user.id,
          default_currency: currency,
          current_plan_tier: 'business_free',
          subscription_status: 'free',
        })
        .select()
        .single();

      if (orgErr || !newOrg) throw (orgErr || new Error('Failed to create organization record'));

      await supabase
        .from('user_organizations')
        .insert({
          user_id: user.id,
          org_id: newOrg.id,
          role: 'owner',
        });

      await supabase
        .from('users')
        .update({
          default_workspace_id: newOrg.id,
          account_setup_completed: true,
        })
        .eq('id', user.id);

      await refreshUserDetails();
      sessionStorage.setItem('auvryn_just_signed_up', 'true');
      navigate('/dashboard', { replace: true, state: { fromSignUp: true } });
    } catch (err: any) {
      console.error('Organization creation failed:', err);
      setError(err.message || 'Failed to complete organization setup.');
      setLoading(false);
    }
  };

  // Handle Self-Service Join an organisation Submit
  const handleJoinOrgSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;
    if (!selectedOrgToJoin) {
      setError('Please search for and select your organization.');
      return;
    }
    if (!fullName.trim()) {
      setError('Your full name is required to submit a join request.');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccessMessage(null);

    try {
      // Update full name in public.users if changed
      await supabase
        .from('users')
        .update({ full_name: fullName.trim() })
        .eq('id', user.id);

      // Call atomic submit_join_request RPC
      const { data, error: rpcErr } = await supabase.rpc('submit_join_request', {
        p_org_id: selectedOrgToJoin.id,
        p_job_title: jobTitle.trim() || null,
        p_department_id: null,
      });

      if (rpcErr) throw rpcErr;

      if (!data?.success) {
        throw new Error(data?.message || 'Failed to submit join request.');
      }

      // Successfully submitted or already pending
      setPendingRequest({
        has_pending_request: true,
        request_id: data.request_id,
        org_id: selectedOrgToJoin.id,
        org_name: data.org_name || selectedOrgToJoin.name,
        industry: selectedOrgToJoin.industry,
        size_category: selectedOrgToJoin.size_category,
        status: data.status || 'pending',
        created_at: new Date().toISOString(),
        job_title: jobTitle.trim() || null,
      });

      setSelectedOrgToJoin(null);
      setOrgSearchQuery('');
      setSuccessMessage('Join request submitted successfully. Awaiting management review.');
    } catch (err: any) {
      console.error('Join request submission failed:', err);
      setError(err.message || 'Failed to submit join request. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Refresh approval status
  const handleRefreshStatus = async () => {
    setRefreshingStatus(true);
    setError(null);
    try {
      // 1. Refresh user details in useAuth
      await refreshUserDetails();

      // 2. Query public.users to see if approved
      const { data: userRecord } = await supabase
        .from('users')
        .select('account_setup_completed, default_workspace_id, role')
        .eq('id', user?.id)
        .maybeSingle();

      if (userRecord?.account_setup_completed && userRecord?.default_workspace_id) {
        // Approved! Redirect to dashboard
        navigate('/dashboard', { replace: true });
        return;
      }

      // 3. Otherwise re-check join request status
      const { data, error: rpcErr } = await supabase.rpc('get_user_join_request_status');
      if (!rpcErr && data) {
        if (data.has_pending_request) {
          setPendingRequest(data);
        } else {
          // No pending request left (e.g. was rejected or cancelled)
          setPendingRequest(null);
        }
      }
    } catch (err: any) {
      console.warn('Status refresh failed:', err);
    } finally {
      setRefreshingStatus(false);
    }
  };

  // Cancel own pending join request
  const handleCancelRequest = async () => {
    if (!pendingRequest?.request_id) return;
    const confirmCancel = window.confirm(
      'Are you sure you want to cancel your join request? You can then search for another organization or choose a different workspace.'
    );
    if (!confirmCancel) return;

    setCancellingRequest(true);
    setError(null);
    try {
      const { data, error: rpcErr } = await supabase.rpc('cancel_join_request', {
        p_request_id: pendingRequest.request_id,
      });

      if (rpcErr) throw rpcErr;

      if (data?.success) {
        setPendingRequest(null);
        setSelectedOrgToJoin(null);
        setOrgSearchQuery('');
        setSuccessMessage('Join request cancelled. You may search for another organization.');
      } else {
        throw new Error(data?.message || 'Failed to cancel join request.');
      }
    } catch (err: any) {
      console.error('Cancel join request failed:', err);
      setError(err.message || 'Failed to cancel join request.');
    } finally {
      setCancellingRequest(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg text-main flex flex-col justify-between selection:bg-accent/30 font-sans relative overflow-x-hidden">

      {/* Header */}
      <header className="relative z-10 w-full max-w-[1500px] mx-auto px-5 sm:px-8 lg:px-10 h-16 flex items-center justify-between border-b border-line">
        <div className="flex items-center gap-3">
          <AuvrynLogo size={22} />
          <span className="font-semibold text-base tracking-tight text-main">Auvryn</span>
          <span className="text-xs px-2 py-0.5 rounded bg-surface-2 border border-line text-muted">
            Account setup
          </span>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-sm text-muted hidden sm:block">
            {pendingRequest?.has_pending_request ? 'Waiting for approval' : `Step ${selectedMode ? 3 : 2} of 4`}
          </div>
          <button
            onClick={() => signOut()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ink/[0.04] hover:bg-ink/[0.08] border border-ink/[0.08] text-xs text-muted hover:text-main transition-colors cursor-pointer"
            title="Sign out of current account"
          >
            <LogOut size={13} />
            <span>Sign out</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="relative z-10 flex-1 w-full max-w-[1500px] mx-auto px-5 sm:px-8 lg:px-10 py-8 lg:py-12 grid lg:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[360px_minmax(0,1fr)] gap-8 xl:gap-14 items-start">
      <SetupGuide mode={selectedMode} pending={!!pendingRequest?.has_pending_request} firstName={(fullName || '').trim().split(/\s+/)[0]} />
      <main className="flex flex-col items-start w-full min-w-0">

        {/* Loading state for pending status check */}
        {checkingPendingStatus ? (
          <div className="py-24 w-full flex flex-col items-center justify-center text-center space-y-3">
            <Loader2 size={32} className="animate-spin text-accent" />
            <p className="text-xs tabular-nums text-muted">Verifying account & organization status...</p>
          </div>
        ) : pendingRequest?.has_pending_request ? (
          /* ═══════════════════════════════════════════════════════════════
             PENDING APPROVAL SCREEN
             ═══════════════════════════════════════════════════════════════ */
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-2xl bg-surface border border-line rounded-2xl p-6 sm:p-8 shadow-sm space-y-6 relative overflow-hidden"
          >

            {/* Status Pill */}
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-warning/10 border border-warning/30 text-warning text-xs tabular-nums font-semibold">
                <span className="w-2 h-2 rounded-full bg-warning motion-safe:animate-pulse" />
                <span>Pending management approval</span>
              </div>
              <span className="text-2xs tabular-nums text-muted">
                {pendingRequest.created_at ? fmtDate(pendingRequest.created_at) : 'Recent'}
              </span>
            </div>

            {/* Title & Description */}
            <div className="space-y-2">
              <h2 className="text-2xl font-semibold text-main tracking-tight flex items-center gap-2.5">
                <Clock className="text-muted shrink-0" size={24} />
                <span>Your join request is with the team</span>
              </h2>
              <p className="text-muted text-xs sm:text-sm leading-relaxed">
                Your request to join <strong className="text-main font-semibold">{pendingRequest.org_name}</strong> has been securely routed to the company's authorized administrators and department managers.
              </p>
            </div>

            {/* Organization & Application Summary Card */}
            <div className="p-4 rounded-xl bg-surface-2 border border-ink/[0.08] space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-ink/[0.05] border border-ink/[0.1] flex items-center justify-center text-accent shrink-0">
                  <Building2 size={20} />
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-sm font-semibold text-main truncate">{pendingRequest.org_name}</h4>
                  <div className="flex items-center gap-2 text-2xs text-muted mt-0.5">
                    {pendingRequest.industry && <span>{pendingRequest.industry}</span>}
                    {pendingRequest.industry && pendingRequest.size_category && <span>•</span>}
                    {pendingRequest.size_category && <span>{pendingRequest.size_category} team</span>}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-ink/[0.06] grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-muted text-2xs block">Applicant</span>
                  <span className="text-main font-medium">{fullName || verifiedEmail}</span>
                </div>
                <div>
                  <span className="text-muted text-2xs block">Requested Role</span>
                  <span className="text-main font-medium">{pendingRequest.job_title || 'Team Member'}</span>
                </div>
              </div>
            </div>

            {/* Security Notice */}
            <div className="p-3.5 rounded-xl bg-surface-2 border border-line flex items-start gap-3 text-xs text-muted leading-relaxed">
              <ShieldCheck size={18} className="text-accent shrink-0 mt-0.5" />
              <div>
                <strong className="text-main block font-semibold mb-0.5">Nothing is shared until you’re approved</strong>
                Organization files, client projects, and internal channels remain restricted until an authorized manager approves your profile and assigns your official role.
              </div>
            </div>

            {/* Error or Alert Message if any */}
            {error && (
              <div className="p-3 rounded-lg bg-danger/10 border border-danger/30 flex items-center gap-2.5 text-xs text-danger">
                <AlertCircle size={15} className="shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Actions */}
            <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
              <button
                onClick={handleRefreshStatus}
                disabled={refreshingStatus}
                className="btn btn-primary btn-lg w-full sm:flex-1 flex"
              >
                <RotateCw size={14} className={refreshingStatus ? 'animate-spin' : ''} />
                <span>{refreshingStatus ? 'Checking Status...' : 'Check Approval Status'}</span>
              </button>

              <button
                onClick={handleCancelRequest}
                disabled={cancellingRequest}
                className="w-full sm:w-auto py-3 px-4 rounded-xl bg-ink/[0.04] hover:bg-danger/10 border border-ink/[0.1] hover:border-danger/30 text-muted hover:text-danger disabled:opacity-50 font-medium text-xs transition-all cursor-pointer"
              >
                {cancellingRequest ? 'Cancelling...' : 'Cancel Request'}
              </button>
            </div>
          </motion.div>
        ) : (
          /* ═══════════════════════════════════════════════════════════════
             NORMAL OPERATING ARCHITECTURE SELECTION
             ═══════════════════════════════════════════════════════════════ */
          <>
            <div className="space-y-3 mb-8">
              <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-main">
                How will you use Auvryn?
              </h1>
              <p className="text-muted text-sm sm:text-base max-w-lg">
                Choose the kind of workspace you need. You can invite people and change your plan later.
              </p>
            </div>

            {error && (
              <div className="w-full max-w-2xl mb-6 p-4 rounded-xl bg-danger/10 border border-danger/30 flex items-center gap-3 text-danger text-xs sm:text-sm">
                <AlertCircle size={18} className="shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {successMessage && (
              <div className="w-full max-w-2xl mb-6 p-4 rounded-xl bg-success/10 border border-success/30 flex items-center gap-3 text-success text-xs sm:text-sm">
                <CheckCircle2 size={18} className="shrink-0" />
                <span>{successMessage}</span>
              </div>
            )}

            {/* Verified Authentication Identity Pill */}
            {verifiedEmail && (
              <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-full border border-line text-xs text-muted mb-6">
                <span className="w-1.5 h-1.5 rounded-full bg-success" aria-hidden />
                <span>Signed in as <strong className="text-main font-medium">{verifiedEmail}</strong></span>
                {fullName && (
                  <>
                    <span className="text-muted">·</span>
                    <span className="text-muted">{fullName}</span>
                  </>
                )}
              </div>
            )}

            {/* ── 3 Explicit Choices (Initial state: UNSELECTED) ── */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 w-full mb-8">
              {/* Option A: Work as a freelancer */}
              <button
                type="button"
                aria-pressed={selectedMode === 'freelancer'}
                onClick={() => { setSelectedMode('freelancer'); setError(null); }}
                className={`text-left w-full cursor-pointer rounded-2xl p-6 border transition-all duration-200 relative flex flex-col justify-between ${
 selectedMode === 'freelancer'
                    ? 'bg-accent/[0.08] border-accent ring-1 ring-accent'
                    : 'bg-ink/[0.02] border-ink/[0.08] hover:border-ink/[0.2] hover:bg-ink/[0.04]'
                }`}
              >
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-xl bg-accent/10 border border-accent/25 flex items-center justify-center text-accent">
                    <User size={24} />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-main">Work as a freelancer</h3>
                    <p className="text-xs text-muted mt-1.5 leading-relaxed">
                      A single-user workspace for consultants and independent professionals.
                    </p>
                  </div>
                  <ul className="text-xs text-muted space-y-2 pt-2 border-t border-ink/[0.06]">
                    <li className="flex items-center gap-2">
                      <Check size={14} className="text-success shrink-0" />
                      <span>Just you, no team seats</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check size={14} className="text-success shrink-0" />
                      <span>Client & Project Tracking</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check size={14} className="text-success shrink-0" />
                      <span>Freelancer Pricing (Free / Starter / Pro)</span>
                    </li>
                  </ul>
                </div>
                <div className="mt-6 pt-4 border-t border-ink/[0.06] flex items-center justify-between text-xs font-semibold">
                  <span className={selectedMode === 'freelancer' ? 'text-accent' : 'text-muted'}>
                    {selectedMode === 'freelancer' ? 'Selected' : 'Choose'}
                  </span>
                  <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${
 selectedMode === 'freelancer' ? 'border-accent bg-accent text-accent-fg' : 'border-line-strong'
                  }`}>
                    {selectedMode === 'freelancer' && <Check size={12} />}
                  </div>
                </div>
              </button>

              {/* Option B: Create an organisation */}
              <button
                type="button"
                aria-pressed={selectedMode === 'create_org'}
                onClick={() => { setSelectedMode('create_org'); setError(null); }}
                className={`text-left w-full cursor-pointer rounded-2xl p-6 border transition-all duration-200 relative flex flex-col justify-between ${
 selectedMode === 'create_org'
                    ? 'bg-accent/[0.08] border-accent ring-1 ring-accent'
                    : 'bg-ink/[0.02] border-ink/[0.08] hover:border-ink/[0.2] hover:bg-ink/[0.04]'
                }`}
              >
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-xl bg-accent/10 border border-accent/25 flex items-center justify-center text-accent">
                    <Building2 size={24} />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-main">Create an organisation</h3>
                    <p className="text-xs text-muted mt-1.5 leading-relaxed">
                      A shared workspace with departments for teams, agencies and businesses.
                    </p>
                  </div>
                  <ul className="text-xs text-muted space-y-2 pt-2 border-t border-ink/[0.06]">
                    <li className="flex items-center gap-2">
                      <Check size={14} className="text-accent shrink-0" />
                      <span>Invite your team and set up departments</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check size={14} className="text-accent shrink-0" />
                      <span>Roles and permissions for your team</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check size={14} className="text-accent shrink-0" />
                      <span>One subscription for the whole organisation</span>
                    </li>
                  </ul>
                </div>
                <div className="mt-6 pt-4 border-t border-ink/[0.06] flex items-center justify-between text-xs font-semibold">
                  <span className={selectedMode === 'create_org' ? 'text-accent' : 'text-muted'}>
                    {selectedMode === 'create_org' ? 'Selected' : 'Choose'}
                  </span>
                  <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${
 selectedMode === 'create_org' ? 'border-accent bg-accent text-accent-fg' : 'border-line-strong'
                  }`}>
                    {selectedMode === 'create_org' && <Check size={12} />}
                  </div>
                </div>
              </button>

              {/* Option C: Join an organisation */}
              <button
                type="button"
                aria-pressed={selectedMode === 'join_org'}
                onClick={() => { setSelectedMode('join_org'); setError(null); }}
                className={`text-left w-full cursor-pointer rounded-2xl p-6 border transition-all duration-200 relative flex flex-col justify-between ${
 selectedMode === 'join_org'
                    ? 'bg-accent/[0.08] border-accent ring-1 ring-accent'
                    : 'bg-ink/[0.02] border-ink/[0.08] hover:border-ink/[0.2] hover:bg-ink/[0.04]'
                }`}
              >
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-xl bg-accent/10 border border-accent/25 flex items-center justify-center text-accent">
                    <Users2 size={24} />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-main">Join an organisation</h3>
                    <p className="text-xs text-muted mt-1.5 leading-relaxed">
                      Find your company by name and request to join. Management approves your access.
                    </p>
                  </div>
                  <ul className="text-xs text-muted space-y-2 pt-2 border-t border-ink/[0.06]">
                    <li className="flex items-center gap-2">
                      <Check size={14} className="text-accent shrink-0" />
                      <span>Search for your company by name</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check size={14} className="text-accent shrink-0" />
                      <span>No invite code needed</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check size={14} className="text-accent shrink-0" />
                      <span>Role & Department Assigned by Manager</span>
                    </li>
                  </ul>
                </div>
                <div className="mt-6 pt-4 border-t border-ink/[0.06] flex items-center justify-between text-xs font-semibold">
                  <span className={selectedMode === 'join_org' ? 'text-accent' : 'text-muted'}>
                    {selectedMode === 'join_org' ? 'Selected' : 'Choose'}
                  </span>
                  <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${
 selectedMode === 'join_org' ? 'border-accent bg-accent text-accent-fg' : 'border-line-strong'
                  }`}>
                    {selectedMode === 'join_org' && <Check size={12} />}
                  </div>
                </div>
              </button>
            </div>

            {/* ── Active Step Form (Rendered only after selection) ── */}
            <AnimatePresence mode="wait">
              {selectedMode === 'freelancer' && (
                <motion.form
                  key="freelancer_form"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  onSubmit={handleFreelancerSubmit}
                  className="w-full max-w-2xl bg-surface border border-line rounded-2xl p-6 sm:p-8 shadow-sm space-y-5"
                >
                  <div className="border-b border-ink/[0.08] pb-4">
                    <h3 className="text-xl font-semibold text-main flex items-center gap-2">
                      <User size={20} className="text-muted" />
                      Complete Freelancer Profile
                    </h3>
                    <p className="text-xs text-muted mt-1">
                      You'll be provisioned a dedicated individual workspace with Free Freelancer tier limits.
                    </p>
                  </div>

                  <div>
                    <label htmlFor="registersetup-your-full-name" className="block text-2xs text-muted mb-1.5">
                      Your Full Name <span className="text-accent">*</span>
                    </label>
                    <input id="registersetup-your-full-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. John Doe"
                      className="w-full bg-ink/[0.04] border border-ink/[0.1] focus:border-accent rounded-xl px-4 py-2.5 text-sm text-main placeholder-faint focus:outline-none transition-colors"
                    />
                  </div>

                  <div>
                    <label htmlFor="registersetup-professional-title-specializatio" className="block text-2xs text-muted mb-1.5">
                      Professional Title / Specialization
                    </label>
                    <input id="registersetup-professional-title-specializatio"
                      type="text"
                      value={jobTitle}
                      onChange={(e) => setJobTitle(e.target.value)}
                      placeholder="e.g. Full-Stack Engineer, UI Designer"
                      className="w-full bg-ink/[0.04] border border-ink/[0.1] focus:border-accent rounded-xl px-4 py-2.5 text-sm text-main placeholder-faint focus:outline-none transition-colors"
                    />
                  </div>

                  <div>
                    <label htmlFor="registersetup-primary-skills-comma-separated" className="block text-2xs text-muted mb-1.5">
                      Primary Skills (Comma-separated)
                    </label>
                    <input id="registersetup-primary-skills-comma-separated"
                      type="text"
                      value={skills}
                      onChange={(e) => setSkills(e.target.value)}
                      placeholder="e.g. React, Node.js, TypeScript, PostgreSQL"
                      className="w-full bg-ink/[0.04] border border-ink/[0.1] focus:border-accent rounded-xl px-4 py-2.5 text-sm text-main placeholder-faint focus:outline-none transition-colors"
                    />
                  </div>

                  <div>
                    <label htmlFor="registersetup-portfolio-or-website-optional" className="block text-2xs text-muted mb-1.5">
                      Portfolio or Website (Optional)
                    </label>
                    <input id="registersetup-portfolio-or-website-optional"
                      type="url"
                      value={portfolio}
                      onChange={(e) => setPortfolio(e.target.value)}
                      placeholder="https://yourportfolio.com"
                      className="w-full bg-ink/[0.04] border border-ink/[0.1] focus:border-accent rounded-xl px-4 py-2.5 text-sm text-main placeholder-faint focus:outline-none transition-colors"
                    />
                  </div>

                  <div className="pt-3">
                    <button
                      type="submit"
                      disabled={loading || !fullName.trim()}
                      className="btn btn-primary btn-lg w-full flex"
                    >
                      {loading ? <Loader2 size={16} className="animate-spin" /> : <>Complete Freelancer Setup <ArrowRight size={16} /></>}
                    </button>
                  </div>
                </motion.form>
              )}

              {selectedMode === 'create_org' && (
                <motion.form
                  key="create_org_form"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  onSubmit={handleCreateOrgSubmit}
                  className="w-full max-w-2xl bg-surface border border-line rounded-2xl p-6 sm:p-8 shadow-sm space-y-5"
                >
                  <div className="border-b border-ink/[0.08] pb-4">
                    <h3 className="text-xl font-semibold text-main flex items-center gap-2">
                      <Building2 size={20} className="text-muted" />
                      Create Business Organization
                    </h3>
                    <p className="text-xs text-muted mt-1">
                      You will be assigned as the Organization Owner with full administrative and billing governance.
                    </p>
                  </div>

                  <div>
                    <label htmlFor="registersetup-organization-company-name" className="block text-2xs text-muted mb-1.5">
                      Organization / Company Name <span className="text-accent">*</span>
                    </label>
                    <input id="registersetup-organization-company-name"
                      type="text"
                      required
                      value={orgName}
                      onChange={(e) => setOrgName(e.target.value)}
                      placeholder="e.g. Acme Corp or Stellar Labs"
                      className="w-full bg-ink/[0.04] border border-ink/[0.1] focus:border-accent rounded-xl px-4 py-2.5 text-sm text-main placeholder-faint focus:outline-none transition-colors"
                    />
                  </div>

                  <div>
                    <label htmlFor="registersetup-your-full-name-2" className="block text-2xs text-muted mb-1.5">
                      Your Full Name <span className="text-accent">*</span>
                    </label>
                    <input id="registersetup-your-full-name-2"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Alex Morgan"
                      className="w-full bg-ink/[0.04] border border-ink/[0.1] focus:border-accent rounded-xl px-4 py-2.5 text-sm text-main placeholder-faint focus:outline-none transition-colors"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-2xs text-muted mb-1.5">
                        Your Executive Title
                      </label>
                      <JobTitleSelect
                        value={jobTitle || 'Founder'}
                        onChange={(val) => setJobTitle(val)}
                        placeholder="Select your executive title..."
                      />
                    </div>

                    <div>
                      <label htmlFor="registersetup-operating-currency" className="block text-2xs text-muted mb-1.5">
                        Operating Currency
                      </label>
                      <select id="registersetup-operating-currency"
                        value={currency}
                        onChange={(e) => setCurrency(e.target.value)}
                        className="w-full bg-surface border border-ink/[0.1] focus:border-accent rounded-xl px-4 py-2.5 text-sm text-main focus:outline-none transition-colors"
                      >
                        <option value="INR">INR (₹) - Indian Rupee</option>
                        <option value="USD">USD ($) - US Dollar</option>
                      </select>
                    </div>
                  </div>

                  <div className="pt-3">
                    <button
                      type="submit"
                      disabled={loading || !orgName.trim() || !fullName.trim()}
                      className="btn btn-primary btn-lg w-full flex"
                    >
                      {loading ? <Loader2 size={16} className="animate-spin" /> : <>Create an organisation & Proceed <ArrowRight size={16} /></>}
                    </button>
                  </div>
                </motion.form>
              )}

              {/* ═══════════════════════════════════════════════════════════════
                  OPTION C: SELF-SERVICE JOIN WORKFLOW (Search by Org Name)
                  ═══════════════════════════════════════════════════════════════ */}
              {selectedMode === 'join_org' && (
                <motion.form
                  key="join_org_form"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  onSubmit={handleJoinOrgSubmit}
                  className="w-full max-w-2xl bg-surface border border-line rounded-2xl p-6 sm:p-8 shadow-sm space-y-5"
                >
                  <div className="border-b border-ink/[0.08] pb-4">
                    <h3 className="text-xl font-semibold text-main flex items-center gap-2">
                      <Users2 size={20} className="text-muted" />
                      Join Your Organization
                    </h3>
                    <p className="text-xs text-muted mt-1">
                      Search for your company by name to request access. Your company's management will review and assign your role.
                    </p>
                  </div>

                  {/* 1. Searchable Organization Field */}
                  <div className="space-y-2">
                    <label className="block text-2xs text-muted">
                      Organization Name <span className="text-accent">*</span>
                    </label>

                    {selectedOrgToJoin ? (
                      /* Selected Organization Preview Pill */
                      <div className="p-3.5 rounded-xl bg-accent/[0.06] border border-accent/30 flex items-center justify-between">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-accent/15 text-accent flex items-center justify-center shrink-0">
                            <Building2 size={16} />
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-main truncate flex items-center gap-2">
                              <span>{selectedOrgToJoin.name}</span>
                              <span className="text-2xs tabular-nums px-1.5 py-0.5 rounded bg-success/10 text-success border border-success/20">Selected</span>
                            </div>
                            <div className="text-2xs text-muted truncate">
                              {selectedOrgToJoin.industry ? `${selectedOrgToJoin.industry} • ` : ''}
                              {selectedOrgToJoin.member_count !== undefined ? `${selectedOrgToJoin.member_count} team members` : 'Active Workspace'}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => { setSelectedOrgToJoin(null); setOrgSearchQuery(''); }}
                          className="px-2.5 py-1 rounded-md bg-ink/[0.05] hover:bg-ink/[0.1] text-xs tabular-nums text-muted hover:text-main transition-colors cursor-pointer shrink-0 ml-2"
                        >
                          Change
                        </button>
                      </div>
                    ) : (
                      /* Search Input & Live Results */
                      <div className="relative">
                        <div className="relative">
                          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                          <input
                            type="text"
                            value={orgSearchQuery}
                            onChange={(e) => setOrgSearchQuery(e.target.value)}
                            placeholder="Type to search company name (e.g. Acme, Coreflow)..."
                            className="w-full bg-ink/[0.04] border border-ink/[0.1] focus:border-accent rounded-xl pl-10 pr-10 py-2.5 text-sm text-main placeholder-faint focus:outline-none transition-colors"
                          />
                          {isSearchingOrgs ? (
                            <Loader2 size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 animate-spin text-accent" />
                          ) : orgSearchQuery ? (
                            <button
                              type="button"
                              onClick={() => { setOrgSearchQuery(''); setOrgSearchResults([]); }}
                              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted hover:text-main"
                            >
                              <X size={14} />
                            </button>
                          ) : null}
                        </div>

                        {/* Search Results Dropdown / List */}
                        {orgSearchQuery.trim().length > 0 && (
                          <div className="mt-2 max-h-52 overflow-y-auto rounded-xl bg-bg border border-ink/[0.1] shadow-xl divide-y divide-ink/[0.05]">
                            {orgSearchResults.length > 0 ? (
                              orgSearchResults.map((org) => (
                                <div
                                  key={org.id}
                                  onClick={() => {
                                    setSelectedOrgToJoin(org);
                                    setOrgSearchQuery('');
                                    setOrgSearchResults([]);
                                    setError(null);
                                  }}
                                  className="p-3 hover:bg-ink/[0.05] cursor-pointer flex items-center justify-between transition-colors group"
                                >
                                  <div className="flex items-center gap-3 min-w-0">
                                    <div className="w-8 h-8 rounded-lg bg-ink/[0.04] border border-ink/[0.08] flex items-center justify-center text-muted group-hover:text-accent group-hover:border-accent/40 transition-colors shrink-0">
                                      <Building2 size={15} />
                                    </div>
                                    <div className="min-w-0">
                                      <div className="text-xs font-semibold text-main group-hover:text-accent transition-colors truncate">
                                        {org.name}
                                      </div>
                                      <div className="text-2xs text-muted flex items-center gap-2 truncate">
                                        {org.industry && <span>{org.industry}</span>}
                                        {org.industry && <span>•</span>}
                                        <span>{org.member_count !== undefined ? `${org.member_count} members` : 'Organization'}</span>
                                      </div>
                                    </div>
                                  </div>
                                  <span className="text-2xs tabular-nums text-accent opacity-0 group-hover:opacity-100 transition-opacity shrink-0 flex items-center gap-1">
                                    Select <ArrowRight size={11} />
                                  </span>
                                </div>
                              ))
                            ) : !isSearchingOrgs && hasSearchedOrgs ? (
                              <div className="p-4 text-center space-y-1">
                                <p className="text-xs text-muted font-medium">
                                  No organizations found matching "{orgSearchQuery}".
                                </p>
                                <p className="text-2xs text-muted">
                                  Please check the spelling or ask your company administrator to ensure their organization is set to discoverable.
                                </p>
                              </div>
                            ) : null}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* 2. Applicant Full Name */}
                  <div>
                    <label htmlFor="registersetup-your-full-name-3" className="block text-2xs text-muted mb-1.5">
                      Your Full Name <span className="text-accent">*</span>
                    </label>
                    <input id="registersetup-your-full-name-3"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Jane Smith"
                      className="w-full bg-ink/[0.04] border border-ink/[0.1] focus:border-accent rounded-xl px-4 py-2.5 text-sm text-main placeholder-faint focus:outline-none transition-colors"
                    />
                  </div>

                  {/* 3. Applicant Job Title */}
                  <div>
                    <label className="block text-2xs text-muted mb-1.5">
                      Your Professional Job Title
                    </label>
                    <JobTitleSelect
                      value={jobTitle || 'Software Engineer'}
                      onChange={(val) => setJobTitle(val)}
                      placeholder="Select your professional job title..."
                    />
                    <span className="text-2xs text-muted mt-1 block">
                      Helps authorized management identify your position and assign workspace permissions.
                    </span>
                  </div>

                  {/* Submit Button */}
                  <div className="pt-3">
                    <button
                      type="submit"
                      disabled={loading || !selectedOrgToJoin || !fullName.trim()}
                      className="btn btn-primary btn-lg w-full"
                    >
                      {loading ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <>Submit Join Request <ArrowRight size={16} /></>
                      )}
                    </button>
                    <p className="text-2xs text-muted text-center mt-2">
                      Access will be granted immediately upon approval by your organization's management.
                    </p>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>
          </>
        )}
      </main>
      </div>

      {/* Footer */}
      <footer className="relative z-10 w-full max-w-[1500px] mx-auto px-5 sm:px-8 lg:px-10 py-6 border-t border-line flex flex-col sm:flex-row items-center justify-between text-xs text-muted gap-4">
        <div>
          © {new Date().getFullYear()} Auvryn. Developed by Skavelon Technologies. All rights reserved.
        </div>
        <div className="flex items-center gap-6">
          <Link to="/terms" target="_blank" className="hover:text-muted transition-colors">Terms of Service</Link>
          <Link to="/privacy" target="_blank" className="hover:text-muted transition-colors">Privacy Policy</Link>
        </div>
      </footer>
    </div>
  );
}


/** The fox walks people through setup. Steps match what this page and the overview actually do. */
function SetupGuide({ mode, pending, firstName }: { mode: SetupMode; pending: boolean; firstName: string }) {
  const current = pending ? 2 : mode ? 2 : 1;
  const steps = [
    { title: 'Create your account', body: 'Done — your email is verified.' },
    { title: 'Choose your workspace', body: 'Freelancer, a new organisation, or join your team’s.' },
    {
      title: mode === 'join_org' || pending ? 'Ask to join' : 'Add your details',
      body: mode === 'join_org' || pending ? 'An admin of that organisation approves you.' : 'Your name and role — or your organisation’s name.',
    },
    { title: 'Meet your workspace', body: 'I’ll show you around the overview. You can skip it.' },
  ];
  const say = pending
    ? 'Your request is waiting with their admins. I’ll be here when you’re in.'
    : mode === 'freelancer'
      ? 'Solo it is. Just your name and what you do.'
      : mode === 'create_org'
        ? 'You’ll be the owner — you can invite your team afterwards.'
        : mode === 'join_org'
          ? 'Find your organisation by name and send a request.'
          : `${firstName ? `Welcome, ${firstName}! ` : 'Welcome! '}Pick how you’ll use Auvryn — it takes a minute.`;
  return (
    <aside className="lg:sticky lg:top-8 flex lg:flex-col items-center lg:items-stretch gap-5" aria-label="Setup progress">
      <FoxStage key={say} className="shrink-0 w-24 sm:w-28 lg:w-auto lg:self-center" imgClassName="w-24 sm:w-28 lg:w-52 xl:w-60" bubbleClassName="hidden lg:block left-[40%] -top-6 w-48" say={say} priority />
      <div className="min-w-0 flex-1">
        <p className="lg:hidden mb-3 text-sm text-main" aria-live="polite">{say}</p>
        <ol className="space-y-0">
          {steps.map((st, i) => {
            const done = i < current;
            const now = i === current;
            return (
              <li key={st.title} className="relative flex gap-3 pb-4 last:pb-0">
                {i < steps.length - 1 && <span aria-hidden className={`absolute left-[11px] top-6 bottom-0 w-px ${done ? 'bg-accent' : 'bg-line'}`} />}
                <span
                  aria-hidden
                  className={`relative z-[1] w-6 h-6 rounded-full flex items-center justify-center text-2xs font-semibold shrink-0 transition-colors duration-300 ${
 done ? 'bg-accent text-accent-fg' : now ? 'bg-surface border-2 border-accent text-accent' : 'bg-surface border border-line-strong text-muted'
                  }`}
                >
                  {done ? <Check size={12} /> : i + 1}
                </span>
                <span className={`min-w-0 ${i > 1 && !now ? 'hidden sm:block' : ''}`}>
                  <span className={`block text-sm ${now ? 'font-semibold text-main' : done ? 'text-main' : 'text-muted'}`}>
                    {st.title}
                    <span className="sr-only">{done ? ' (done)' : now ? ' (current step)' : ''}</span>
                  </span>
                  <span className="hidden lg:block text-xs text-muted mt-0.5">{st.body}</span>
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </aside>
  );
}
