import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PublicHeader, PublicFooter } from '../components/landing/PublicChrome';
import { BRAND } from '../brand';
import { Check, ArrowRight, AlertCircle, CheckCircle2, Lock, Building2, User } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useWorkspace } from '../hooks/useWorkspace';
import { supabase } from '../lib/supabase';
import { openRazorpaySubscriptionCheckout } from '../lib/razorpay';
import ContactTeamModal from '../components/ContactTeamModal';
import type {
  PlanCategory,
  PlanDetail
} from '../lib/plans';
import {
  FREELANCER_PLANS,
  ORGANIZATION_PLANS
} from '../lib/plans';
import { usePageMeta } from '../lib/usePageMeta';

export type { PlanCategory, PlanDetail };
export { FREELANCER_PLANS, ORGANIZATION_PLANS };

export default function Pricing() {
  usePageMeta({ title: 'Plans and pricing in Indian rupees · Auvryn', description: 'Freelancer and organisation plans priced in Indian rupees. Both start free.', path: '/pricing' });
  const navigate = useNavigate();
  const { session, user, accountType, loading: authLoading } = useAuth();
  const { orgId, orgName, membershipRole, canManageBilling, loading: workspaceLoading, refreshWorkspace } = useWorkspace();

  // Active Plan View: resolved strictly by authenticated account type
  const isOrganizationAccount = accountType === 'organization' || !!orgId;
  const isFreelancerAccount = accountType === 'freelancer';

  // For unauthenticated or setup-pending users, allow tab toggle. For logged-in users with established account types, lock to their account type.
  const [publicCategoryTab, setPublicCategoryTab] = useState<PlanCategory>('freelancer');
  const activeCategory: PlanCategory = session?.user?.id && (isOrganizationAccount || isFreelancerAccount)
    ? (isOrganizationAccount ? 'organization' : 'freelancer')
    : publicCategoryTab;

  const [loadingTier, setLoadingTier] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Authoritative subscription state
  const [subscriptionLoading, setSubscriptionLoading] = useState<boolean>(true);
  const [subscriptionError, setSubscriptionError] = useState<string | null>(null);
  const [activePlanTier, setActivePlanTier] = useState<string | null>(null);
  const [activePlanStatus, setActivePlanStatus] = useState<string>('loading');

  // Modal State
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);

  const apiUrl = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    ? '/api'
    : (import.meta.env.VITE_API_URL || 'http://localhost:3000/api');

  // Fetch current subscription and usage from server
  const fetchCurrentAndUsage = async () => {
    if (!session?.user?.id) {
      setSubscriptionLoading(false);
      return;
    }

    setSubscriptionLoading(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) {
        setSubscriptionLoading(false);
        return;
      }

      const targetOrgId = isOrganizationAccount ? orgId : null;

      const subRes = await fetch(`${apiUrl}/subscriptions/current${targetOrgId ? `?orgId=${targetOrgId}` : ''}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          ...(targetOrgId ? { 'x-organization-id': targetOrgId } : {}),
        },
      });

      if (subRes.ok) {
        const data = await subRes.json();
        setActivePlanTier(data.tier || (isOrganizationAccount ? 'business_free' : 'freelancer_free'));
        setActivePlanStatus(data.status || 'free');
        setSubscriptionError(null);
      } else {
        setSubscriptionError('Couldn’t load your current plan.');
      }
    } catch (e: any) {
      console.warn('Failed to load active subscription or usage:', e);
      setSubscriptionError(e?.message || 'Network error fetching subscription.');
    } finally {
      setSubscriptionLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;

    // Unauthenticated visitors do not have an active subscription
    if (!authLoading && !session?.user?.id) {
      setSubscriptionLoading(false);
      setActivePlanTier(null);
      setActivePlanStatus('unsubscribed');
      return;
    }

    // Wait until both auth and workspace contexts finish initializing
    if (authLoading || workspaceLoading) {
      return;
    }

    const loadSubscription = async () => {
      setSubscriptionLoading(true);
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData.session?.access_token;
        if (!token) {
          if (isMounted) setSubscriptionLoading(false);
          return;
        }

        const targetOrgId = isOrganizationAccount ? orgId : null;

        const subRes = await fetch(`${apiUrl}/subscriptions/current${targetOrgId ? `?orgId=${targetOrgId}` : ''}`, {
          headers: {
            Authorization: `Bearer ${token}`,
            ...(targetOrgId ? { 'x-organization-id': targetOrgId } : {}),
          },
        });

        if (!isMounted) return;

        if (subRes.ok) {
          const data = await subRes.json();
          setActivePlanTier(data.tier || (isOrganizationAccount ? 'business_free' : 'freelancer_free'));
          setActivePlanStatus(data.status || 'free');
          setSubscriptionError(null);
        } else {
          setSubscriptionError('Unable to load subscription details.');
        }
      } catch (e: any) {
        if (isMounted) {
          console.warn('Failed to load active subscription:', e);
          setSubscriptionError(e?.message || 'Network error fetching subscription.');
        }
      } finally {
        if (isMounted) {
          setSubscriptionLoading(false);
        }
      }
    };

    loadSubscription();

    return () => {
      isMounted = false;
    };
  }, [authLoading, workspaceLoading, session?.user?.id, orgId, accountType, isOrganizationAccount]);

  // Handle Checkout / Upgrade
  const handleSubscribe = async (tier: string) => {
    setError(null);
    setSuccessMessage(null);

    // If user is not authenticated, redirect to sign up
    if (!session?.user?.id) {
      navigate(`/register`);
      return;
    }

    // RBAC Member Check: If in organization workspace and lacks billing permission, reject
    if (isOrganizationAccount && !canManageBilling) {
      setError('Contact your organization owner or billing administrator to manage your subscription.');
      return;
    }

    setLoadingTier(tier);

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) {
        throw new Error('Authentication required. Please sign in again.');
      }

      const isOrgPlan = tier.startsWith('business');
      const targetOrgId = isOrgPlan ? orgId : null;

      if (isOrgPlan && !targetOrgId) {
        throw new Error('An active Organization workspace is required to select a Business plan.');
      }

      // 1. Create or activate subscription on backend
      const createRes = await fetch(`${apiUrl}/subscriptions/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          tier,
          interval: 'monthly',
          orgId: targetOrgId,
        }),
      });

      const createData = await createRes.json();
      if (!createRes.ok) {
        throw new Error(createData.error || 'Failed to initiate checkout.');
      }

      // Handle Free Plan Direct Activation (₹0)
      if (createData.isFreePlan) {
        setSuccessMessage(`${createData.planName} activated successfully.`);
        setActivePlanTier(tier);
        setActivePlanStatus('free');
        await fetchCurrentAndUsage();
        setLoadingTier(null);
        return;
      }

      // If user already active on this exact plan
      if (createData.alreadySubscribed) {
        setSuccessMessage(`You are already subscribed to ${createData.planName}.`);
        setLoadingTier(null);
        return;
      }

      // 2. Open official Razorpay Checkout modal for Paid Plans
      await openRazorpaySubscriptionCheckout({
        key: createData.keyId,
        subscriptionId: createData.subscriptionId,
        name: 'Auvryn Platform',
        description: `${createData.planName} Monthly Subscription`,
        userEmail: session.user.email,
        userName: user?.user_metadata?.full_name || 'Auvryn Customer',
        onSuccess: async (verifyPayload) => {
          try {
            const verifyRes = await fetch(`${apiUrl}/subscriptions/verify`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({
                razorpay_payment_id: verifyPayload.razorpay_payment_id,
                razorpay_subscription_id: verifyPayload.razorpay_subscription_id,
                razorpay_signature: verifyPayload.razorpay_signature,
              }),
            });

            const verifyData = await verifyRes.json();
            if (!verifyRes.ok) {
              throw new Error(verifyData.error || 'Payment signature verification failed.');
            }

            setSuccessMessage(`Payment successful! You are now subscribed to ${createData.planName}.`);
            setActivePlanTier(tier);
            setActivePlanStatus('active');
            await fetchCurrentAndUsage();
            await refreshWorkspace();
          } catch (verErr: any) {
            setError(verErr.message || 'Payment verified signature mismatch. Please contact support.');
          } finally {
            setLoadingTier(null);
          }
        },
        onDismiss: () => {
          setLoadingTier(null);
        },
        onError: (err) => {
          setError(err?.description || 'Checkout session was interrupted.');
          setLoadingTier(null);
        },
      });

    } catch (err: any) {
      console.error('Subscription error:', err);
      setError(err.message || 'Failed to initiate subscription.');
      setLoadingTier(null);
    }
  };

  // Applicable plans list strictly segregated
  const displayedPlans = activeCategory === 'organization' ? ORGANIZATION_PLANS : FREELANCER_PLANS;

  const signedIn = Boolean(session?.user?.id);
  const currentPlanName =
    [...ORGANIZATION_PLANS, ...FREELANCER_PLANS].find((p) => p.tier === activePlanTier)?.name ??
    (activePlanTier ? activePlanTier.replace(/_/g, ' ') : 'Unknown');

  const renderAction = (plan: PlanDetail) => {
    const isCurrent = activePlanTier === plan.tier;
    if (!signedIn) {
      return (
        <Link to="/register" className={`btn w-full ${plan.isPopular ? 'btn-primary' : 'btn-secondary'}`}>
          {plan.priceMonthly === 0 ? 'Start for free' : 'Create an account'}
        </Link>
      );
    }
    if (subscriptionLoading) {
      return <div className="btn btn-secondary w-full pointer-events-none text-muted">Checking your plan…</div>;
    }
    if (isCurrent) {
      return (
        <div className="btn w-full pointer-events-none bg-success/10 text-success border border-success/20">
          <CheckCircle2 size={14} aria-hidden /> Your current plan
        </div>
      );
    }
    if (isOrganizationAccount && !canManageBilling) {
      return (
        <button type="button" disabled className="btn btn-secondary w-full" title="Only the organisation owner or a billing admin can change plans">
          <Lock size={13} aria-hidden /> Owner or billing admin only
        </button>
      );
    }
    return (
      <button
        type="button"
        onClick={() => handleSubscribe(plan.tier)}
        disabled={loadingTier !== null}
        className={`btn w-full ${plan.priceMonthly > 0 && plan.isPopular ? 'btn-primary' : 'btn-secondary'}`}
      >
        {loadingTier === plan.tier ? (
          <>
            <span className="w-3.5 h-3.5 rounded-full border-2 border-line-strong border-t-current animate-spin" aria-hidden />
            Processing…
          </>
        ) : plan.priceMonthly === 0 ? 'Switch to free plan' : `Upgrade to ${plan.name}`}
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-bg text-main flex flex-col">
      <PublicHeader />

      <main className="flex-1 max-w-[1600px] w-full mx-auto px-5 sm:px-8 lg:px-12 2xl:px-16 pt-14 pb-20">
        <div className="max-w-2xl">
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-[-0.02em]">Plans and pricing</h1>
          <p className="mt-3 text-muted">
            {activeCategory === 'organization'
              ? 'For teams with departments, leadership roles and shared workspaces. Prices are per organisation, billed monthly in rupees.'
              : 'For independent professionals working with their own clients. Prices are per user, billed monthly in rupees.'}
          </p>
        </div>

        {/* Plan family: visitors can switch; signed-in users see their own account type */}
        {!signedIn ? (
          <div role="tablist" aria-label="Plan type" className="mt-8 inline-flex p-1 rounded-lg bg-surface-2 border border-line">
            {(['organization', 'freelancer'] as PlanCategory[]).map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={publicCategoryTab === cat}
                onClick={() => setPublicCategoryTab(cat)}
                className={`h-11 sm:h-8 px-4 rounded-md text-sm font-medium transition-colors ${
                  publicCategoryTab === cat ? 'bg-surface text-main shadow-xs' : 'text-muted hover:text-main'
                }`}
              >
                {cat === 'organization' ? 'Organisations' : 'Freelancers'}
              </button>
            ))}
          </div>
        ) : (
          <dl className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-sm border-y border-line py-4">
            <div>
              <dt className="text-xs text-muted">Account</dt>
              <dd className="font-medium flex items-center gap-1.5">
                {isOrganizationAccount ? <Building2 size={14} aria-hidden /> : <User size={14} aria-hidden />}
                {isOrganizationAccount ? (orgName || 'Organisation workspace') : 'Freelancer workspace'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Current plan</dt>
              <dd className="font-medium capitalize">
                {subscriptionLoading ? (
                  <span className="text-muted">Checking…</span>
                ) : (
                  <>
                    {currentPlanName}
                    {activePlanStatus && activePlanStatus !== 'loading' && (
                      <span className="text-muted font-normal"> · {activePlanStatus}</span>
                    )}
                  </>
                )}
              </dd>
            </div>
            {isOrganizationAccount && (
              <div>
                <dt className="text-xs text-muted">Your role</dt>
                <dd className="font-medium capitalize">{membershipRole || 'member'}</dd>
              </div>
            )}
          </dl>
        )}

        <div className="mt-6 space-y-3 max-w-3xl" aria-live="polite">
          {error && (
            <div role="alert" className="flex items-start gap-3 rounded-lg border border-danger/25 bg-danger/[0.06] px-4 py-3 text-sm text-danger">
              <AlertCircle size={16} className="shrink-0 mt-0.5" aria-hidden /> {error}
            </div>
          )}
          {subscriptionError && !error && (
            <div className="flex items-start gap-3 rounded-lg border border-warning/30 bg-warning/[0.08] px-4 py-3 text-sm text-warning">
              <AlertCircle size={16} className="shrink-0 mt-0.5" aria-hidden />
              We couldn’t load your current plan. You can still change plans; refresh to try again.
            </div>
          )}
          {successMessage && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-success/25 bg-success/[0.07] px-4 py-3 text-sm text-success">
              <span className="flex items-center gap-2"><CheckCircle2 size={16} aria-hidden /> {successMessage}</span>
              <button type="button" onClick={() => navigate('/dashboard')} className="btn btn-secondary btn-sm self-start">
                Go to overview <ArrowRight size={13} aria-hidden />
              </button>
            </div>
          )}
          {isOrganizationAccount && !canManageBilling && signedIn && (
            <div className="flex items-start gap-3 rounded-lg border border-line bg-surface-2 px-4 py-3 text-sm text-muted">
              <Lock size={16} className="shrink-0 mt-0.5" aria-hidden />
              Only your organisation owner or a billing admin can change the plan. Ask them if you need more capacity.
            </div>
          )}
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-5">
          {displayedPlans.map((plan) => (
            <section
              key={plan.tier}
              aria-labelledby={`plan-${plan.tier}`}
              className={`relative flex flex-col rounded-xl border bg-surface p-6 ${plan.isPopular ? 'border-accent ring-1 ring-accent/30' : 'border-line'}`}
            >
              <div className="flex items-center justify-between gap-2">
                <h2 id={`plan-${plan.tier}`} className="text-base font-semibold">{plan.name}</h2>
                {plan.isPopular && (
                  <span className="text-2xs font-medium px-1.5 py-0.5 rounded bg-accent/10 text-accent">Most popular</span>
                )}
              </div>
              <p className="mt-1 text-sm text-muted min-h-[40px]">{plan.tagline}</p>

              <p className="mt-5 flex items-baseline gap-1">
                <span className="text-3xl font-semibold tracking-tight tabular-nums">₹{plan.priceMonthly.toLocaleString('en-IN')}</span>
                <span className="text-sm text-muted">/ month</span>
              </p>
              <p className="text-xs text-muted mt-0.5">
                {plan.priceMonthly === 0 ? 'Free, no payment details needed' : 'Billed monthly through Razorpay'}
              </p>

              <div className="mt-5">{renderAction(plan)}</div>

              <dl className="mt-6 text-sm divide-y divide-line border-y border-line">
                {([
                  ['Members', plan.limits.seats],
                  ['Projects', plan.limits.projects],
                  ['Workflows', plan.limits.workflows],
                  ['History', plan.limits.history],
                ] as const).map(([k, v]) => (
                  <div key={k} className="flex items-center justify-between gap-3 py-2">
                    <dt className="text-muted">{k}</dt>
                    <dd className="text-right font-medium">{v.replace(/^Maximum /i, 'Up to ')}</dd>
                  </div>
                ))}
              </dl>

              <ul className="mt-5 space-y-2 text-sm text-muted">
                {plan.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2">
                    <Check size={15} className="text-success shrink-0 mt-0.5" aria-hidden />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="mt-12 flex flex-col md:flex-row md:items-center justify-between gap-5 rounded-xl border border-line bg-surface-2/60 p-6">
          <div className="max-w-2xl">
            <h2 className="text-base font-semibold">Need custom limits or a private deployment?</h2>
            <p className="mt-1 text-sm text-muted">
              {BRAND.company} can scope company-specific workflows, integrations and deployment options, and quote for them.
            </p>
          </div>
          <button type="button" onClick={() => setIsContactModalOpen(true)} className="btn btn-secondary shrink-0">
            Contact our team
          </button>
        </div>
      </main>

      <PublicFooter />

      <ContactTeamModal isOpen={isContactModalOpen} onClose={() => setIsContactModalOpen(false)} />
    </div>
  );
}
