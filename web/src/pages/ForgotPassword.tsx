import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MailCheck } from 'lucide-react';
import { supabase } from '../lib/supabase';
import AuthLayout, { FormError } from '../components/auth/AuthLayout';
import { getAuthRedirectUrl } from '../lib/authRedirect';
import { usePageMeta } from '../lib/usePageMeta';

/** Asks Supabase to email a password-reset link. The reply never says whether an account exists. */
export default function ForgotPassword() {
  usePageMeta({ title: 'Reset your password · Auvryn', path: '/forgot-password', index: false });
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Enter the email address you sign in with.');
      return;
    }
    setBusy(true);
    const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: getAuthRedirectUrl('/reset-password'),
    });
    setBusy(false);
    // Rate limits are worth telling people about; anything else gets the same neutral reply.
    if (err && /rate|too many|seconds/i.test(err.message)) {
      setError('Too many requests. Wait a minute, then try again.');
      return;
    }
    setSent(true);
  };

  return (
    <AuthLayout
      title={sent ? 'Check your email' : 'Reset your password'}
      subtitle={sent ? undefined : 'We’ll email you a link to choose a new one.'}
      foxSays={sent ? 'The link works once. Open it on this device.' : 'It happens. Let’s get you back in.'}
      footer={
        <>
          Remembered it? <Link to="/login" className="text-accent font-medium hover:underline underline-offset-2">Sign in</Link>
        </>
      }
    >
      {sent ? (
        <div role="status" className="rounded-xl border border-line bg-surface p-5 auth-form-enter">
          <MailCheck size={22} className="text-accent" aria-hidden />
          <p className="mt-3 text-sm text-main">
            If an account uses <strong className="font-semibold break-all">{email.trim()}</strong>, a reset link is on its way.
          </p>
          <p className="mt-2 text-sm text-muted">It can take a minute. Check spam if you don’t see it.</p>
          <p className="mt-2 text-sm text-muted">
            Signed up with Google? Your account has no password to reset, so no email is sent. Use Continue with
            Google on the sign-in page, then add a password in Settings → Security.
          </p>
          <button type="button" onClick={() => setSent(false)} className="btn btn-secondary btn-sm mt-4">
            Use a different email
          </button>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          {error && <FormError message={error} />}
          <div>
            <label htmlFor="forgot-email" className="field-label">Email</label>
            <input
              id="forgot-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input"
              autoComplete="email"
              autoFocus
              required
              aria-invalid={!!error}
            />
          </div>
          <button type="submit" disabled={busy} className="btn btn-primary btn-lg w-full !mt-6">
            {busy ? (
              <>
                <span className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" aria-hidden />
                Sending…
              </>
            ) : (
              'Email me a reset link'
            )}
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
