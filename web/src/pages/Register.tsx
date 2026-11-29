import { useState, useEffect } from 'react';
import { useNavigate, Link, Navigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { saveInviteToken, getStoredInviteToken } from '../lib/inviteTokenStorage';
import AuthLayout, { GoogleButton, OrDivider, FormError, PasswordToggle } from '../components/auth/AuthLayout';
import { getAuthRedirectUrl } from '../lib/authRedirect';
import { usePageMeta } from '../lib/usePageMeta';

function FieldError({ id, message }: { id: string; message?: string | null }) {
  if (!message) return null;
  return <p id={id} className="mt-1.5 text-xs text-danger">{message}</p>;
}

export default function Register() {
  usePageMeta({ title: 'Create your account · Auvryn', description: 'Create a free Auvryn account as a freelancer or for your organisation.', path: '/register' });
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const token = searchParams.get('token') || searchParams.get('invite');
    if (token) saveInviteToken(token);
  }, []);

  // Account identity
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreed, setAgreed] = useState(false);

  // States
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string | null>>({});

  const validateForm = (): boolean => {
    const newErrors: Record<string, string | null> = {};
    let isValid = true;

    if (!fullName.trim()) {
      newErrors.fullName = 'Full name is required';
      isValid = false;
    }

    if (!email.trim()) {
      newErrors.email = 'Email is required';
      isValid = false;
    } else if (!email.includes('@')) {
      newErrors.email = 'Please enter a valid email address';
      isValid = false;
    }

    if (!password) {
      newErrors.password = 'Password is required';
      isValid = false;
    } else if (password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
      isValid = false;
    }

    if (password !== confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
      isValid = false;
    }

    if (!agreed) {
      newErrors.agreed = 'You must agree to the Terms and Privacy Policy to proceed.';
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    setError(null);

    try {
      // 1. Sign up user: creates authentication identity only.
      // Account type, organization, and profile are explicitly selected at /register/setup.
      // Do NOT set role to 'freelancer' or 'owner' or preassign account type.
      const pendingInviteToken = getStoredInviteToken();
      const emailRedirectTo = pendingInviteToken
        ? getAuthRedirectUrl(`/invite/client?token=${encodeURIComponent(pendingInviteToken)}`)
        : getAuthRedirectUrl('/register/setup');

      const { data: authData, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo,
          data: {
            full_name: fullName.trim(),
          }
        }
      });

      let userId = authData?.user?.id;

      if (signUpError) {
        if (signUpError.message.includes('User already registered')) {
          const signInResult = await supabase.auth.signInWithPassword({ email: email.trim(), password });
          if (signInResult.error) {
            throw new Error('This email is already registered. Please sign in instead.');
          }
          userId = signInResult.data.user?.id;
        } else {
          throw signUpError;
        }
      }

      if (!userId) throw new Error('Failed to obtain user session after registration.');

      // Check if user is signing up via a client invitation
      const pendingToken = getStoredInviteToken();
      if (pendingToken) {
        navigate(`/invite/client?token=${encodeURIComponent(pendingToken)}`, { replace: true });
        return;
      }

      // Route directly to /register/setup for explicit user selection of operating architecture.
      // Do NOT pass any preselected account type.
      navigate('/register/setup', {
        replace: true,
        state: { 
          fullName: fullName.trim(), 
          email: email.trim(),
        },
      });
    } catch (err: any) {
      console.error('Registration failed:', err);
      let msg = err.message || 'Registration failed. Please check inputs.';
      if (msg.includes('duplicate key value violates unique constraint') || msg.includes('users_email_key')) {
        msg = 'This email is already registered. Please sign in instead.';
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    try {
      setLoading(true);
      setError(null);
      const pendingToken = getStoredInviteToken();
      const redirectTo = pendingToken
        ? getAuthRedirectUrl(`/invite/client?token=${encodeURIComponent(pendingToken)}`)
        : getAuthRedirectUrl('/');

      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
        },
      });

      if (error) {
        console.error('Google login failed:', error.message);
        throw error;
      }
    } catch (err: any) {
      setError(err.message || 'Google sign-up failed.');
      setLoading(false);
    }
  };

  // Already signed in: redirect (after all hooks have run)
  if (user) {
    const pendingToken = getStoredInviteToken();
    return <Navigate to={pendingToken ? `/invite/client?token=${encodeURIComponent(pendingToken)}` : '/'} replace />;
  }

  const inputCls = (key: string) => `input ${errors[key] ? '!border-danger' : ''}`;

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start with your details. You’ll set up your organisation or freelance workspace next."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-accent hover:underline underline-offset-2">Sign in</Link>
        </>
      }
    >
      {error && <FormError message={error} />}

      <GoogleButton onClick={handleGoogleSignUp} disabled={loading} label="Sign up with Google" />
      <OrDivider />

      <form onSubmit={handleRegister} className="space-y-4" noValidate>
        <div>
          <label htmlFor="reg-name" className="field-label">Full name</label>
          <input
            id="reg-name"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className={inputCls('fullName')}
            autoComplete="name"
            aria-invalid={!!errors.fullName}
            aria-describedby={errors.fullName ? 'reg-name-err' : undefined}
          />
          <FieldError id="reg-name-err" message={errors.fullName} />
        </div>

        <div>
          <label htmlFor="reg-email" className="field-label">Work email</label>
          <input
            id="reg-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputCls('email')}
            placeholder="you@company.com"
            autoComplete="email"
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? 'reg-email-err' : undefined}
          />
          <FieldError id="reg-email-err" message={errors.email} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="reg-password" className="field-label">Password</label>
            <div className="relative">
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`${inputCls('password')} pr-16`}
                autoComplete="new-password"
                aria-invalid={!!errors.password}
                aria-describedby="reg-password-hint"
              />
              <PasswordToggle shown={showPassword} onToggle={() => setShowPassword((v) => !v)} />
            </div>
            {errors.password
              ? <FieldError id="reg-password-hint" message={errors.password} />
              : <p id="reg-password-hint" className="field-hint">At least 6 characters.</p>}
          </div>
          <div>
            <label htmlFor="reg-confirm" className="field-label">Confirm password</label>
            <div className="relative">
              <input
                id="reg-confirm"
                type={showConfirmPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={`${inputCls('confirmPassword')} pr-16`}
                autoComplete="new-password"
                aria-invalid={!!errors.confirmPassword}
                aria-describedby={errors.confirmPassword ? 'reg-confirm-err' : undefined}
              />
              <PasswordToggle shown={showConfirmPassword} onToggle={() => setShowConfirmPassword((v) => !v)} />
            </div>
            <FieldError id="reg-confirm-err" message={errors.confirmPassword} />
          </div>
        </div>

        <div>
          <label className="flex items-start gap-2.5 text-sm text-muted cursor-pointer">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-line-strong accent-[rgb(var(--c-accent))]"
              aria-invalid={!!errors.agreed}
              aria-describedby={errors.agreed ? 'reg-agree-err' : undefined}
            />
            <span>
              I agree to the{' '}
              <Link to="/terms" target="_blank" className="text-main underline underline-offset-2">Terms of Service</Link>
              {' '}and{' '}
              <Link to="/privacy-policy" target="_blank" className="text-main underline underline-offset-2">Privacy Policy</Link>.
            </span>
          </label>
          <FieldError id="reg-agree-err" message={errors.agreed} />
        </div>

        <button type="submit" disabled={loading} className="btn btn-primary btn-lg w-full !mt-6">
          {loading ? (
            <>
              <span className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" aria-hidden />
              Creating account…
            </>
          ) : (
            'Create account'
          )}
        </button>
      </form>
    </AuthLayout>
  );
}
