import { useState, useEffect } from 'react';
import { useNavigate, useLocation, Navigate, Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { saveInviteToken, getStoredInviteToken } from '../lib/inviteTokenStorage';
import AuthLayout, { GoogleButton, OrDivider, FormError, PasswordToggle } from '../components/auth/AuthLayout';
import { getAuthRedirectUrl } from '../lib/authRedirect';
import { usePageMeta } from '../lib/usePageMeta';

export default function Login() {
  usePageMeta({ title: 'Sign in · Auvryn', description: 'Sign in to your Auvryn workspace.', path: '/login' });
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [authSuccess, setAuthSuccess] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const from = location.state?.from?.pathname || '/dashboard';

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const token = searchParams.get('token') || searchParams.get('invite');
    if (token) saveInviteToken(token);
  }, []);

  if (user && !authSuccess) {
    const pendingToken = getStoredInviteToken();
    return <Navigate to={pendingToken ? `/invite/client?token=${encodeURIComponent(pendingToken)}` : from} replace />;
  }

  const handleGoogleSignIn = async () => {
    try {
      setLoading(true);
      setError('');
      const pendingToken = getStoredInviteToken();
      const redirectTo = pendingToken
        ? getAuthRedirectUrl(`/invite/client?token=${encodeURIComponent(pendingToken)}`)
        : getAuthRedirectUrl('/');

      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo },
      });
      if (error) throw error;
    } catch (err: any) {
      setError(err.message || 'Google sign-in failed. Please try again.');
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || authSuccess) return;
    setLoading(true);
    setError('');

    try {
      let { error: authError } = await supabase.auth.signInWithPassword({ email, password });

      // Accounts created by an earlier client stored a SHA-256 of the password
      if (authError && authError.message.includes('Invalid login credentials')) {
        const msgBuffer = new TextEncoder().encode(password);
        const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
        const hashedPassword = Array.from(new Uint8Array(hashBuffer))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('');
        const fallback = await supabase.auth.signInWithPassword({ email, password: hashedPassword });
        authError = fallback.error;
      }

      if (authError) throw authError;

      const { data: userProfile } = await supabase
        .from('users')
        .select('role, account_type, account_setup_completed')
        .eq('email', email)
        .maybeSingle();

      const pendingToken = getStoredInviteToken();
      let targetPath = from === '/' ? '/dashboard' : from;

      if (pendingToken) {
        targetPath = `/invite/client?token=${encodeURIComponent(pendingToken)}`;
      } else if (userProfile?.role === 'client' || userProfile?.account_type === 'client') {
        targetPath = '/projects';
      } else if (!userProfile?.account_setup_completed || !userProfile?.account_type) {
        targetPath = '/register/setup';
      }

      setAuthSuccess(true);
      navigate(targetPath, { replace: true, state: { fromAuthUnlock: true } });
    } catch (err: any) {
      const msg: string = err?.message || '';
      setError(
        msg.includes('Invalid login credentials')
          ? 'That email and password don’t match an account. If you signed up with Google, use Continue with Google — you can add a password later in Settings → Security.'
          : msg || 'Sign-in failed. Please try again.'
      );
      setLoading(false);
    }
  };

  const busy = loading || authSuccess;

  return (
    <AuthLayout
      title="Sign in"
      subtitle="Welcome back. Sign in to your workspace."
      footer={
        <>
          New to Auvryn?{' '}
          <Link to="/register" className="font-medium text-accent hover:underline underline-offset-2">
            Create an account
          </Link>
        </>
      }
    >
      {error && <FormError message={error} />}

      <GoogleButton onClick={handleGoogleSignIn} disabled={busy} label="Continue with Google" />
      <OrDivider />

      <form onSubmit={handleLogin} className="space-y-4" noValidate={false}>
        <div>
          <label htmlFor="login-email" className="field-label">Work email</label>
          <input
            id="login-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input"
            placeholder="you@company.com"
            required
            autoComplete="email"
            autoFocus
          />
        </div>

        <div>
          <div className="flex items-baseline justify-between">
            <label htmlFor="login-password" className="field-label">Password</label>
            <Link to="/forgot-password" className="text-xs font-medium text-accent hover:underline underline-offset-2">Forgot password?</Link>
          </div>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input pr-16"
              required
              minLength={6}
              autoComplete="current-password"
            />
            <PasswordToggle shown={showPassword} onToggle={() => setShowPassword((s) => !s)} />
          </div>
        </div>

        <button type="submit" disabled={busy} className="btn btn-primary btn-lg w-full !mt-6">
          {busy ? (
            <>
              <span className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" aria-hidden />
              Signing in…
            </>
          ) : (
            'Sign in'
          )}
        </button>
      </form>
    </AuthLayout>
  );
}
