import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import AuthLayout, { FormError, PasswordToggle } from '../components/auth/AuthLayout';
import { usePageMeta } from '../lib/usePageMeta';

const MIN = 6; // same minimum as sign-up

/**
 * Landing page for the emailed reset link. Supabase turns the link into a recovery session
 * (PASSWORD_RECOVERY); only then can the password be changed with updateUser.
 */
export default function ResetPassword() {
  usePageMeta({ title: 'Choose a new password · Auvryn', path: '/reset-password', index: false });
  const navigate = useNavigate();
  const [state, setState] = useState<'checking' | 'ready' | 'invalid' | 'done'>('checking');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let settled = false;
    const linkError =
      new URLSearchParams(window.location.hash.slice(1)).get('error_description') ||
      new URLSearchParams(window.location.search).get('error_description');
    if (linkError) {
      setState('invalid');
      return;
    }
    const ready = () => {
      settled = true;
      setState((s) => (s === 'done' ? s : 'ready'));
    };
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' || session) ready();
    });
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) ready();
    });
    // No session after a few seconds: the link was used, expired or opened elsewhere.
    const t = window.setTimeout(() => {
      if (!settled) setState('invalid');
    }, 4000);
    return () => {
      sub.subscription.unsubscribe();
      window.clearTimeout(t);
    };
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < MIN) return setError(`Use at least ${MIN} characters.`);
    if (password !== confirm) return setError('The two passwords don’t match.');
    setBusy(true);
    const { error: err } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (err) {
      setError(/same|different/i.test(err.message) ? 'Choose a password you haven’t used for this account.' : err.message);
      return;
    }
    setState('done');
    window.setTimeout(() => navigate('/dashboard', { replace: true }), 1600);
  };

  const strength = password.length === 0 ? 0 : password.length < MIN ? 1 : password.length < 10 || !/[^a-zA-Z]/.test(password) ? 2 : 3;

  return (
    <AuthLayout
      title={state === 'done' ? 'Password changed' : state === 'invalid' ? 'That link has expired' : 'Choose a new password'}
      foxSays={state === 'done' ? 'All set. Taking you to your workspace.' : 'Pick something you don’t use anywhere else.'}
      footer={<Link to="/login" className="text-accent font-medium hover:underline underline-offset-2">Back to sign in</Link>}
    >
      {state === 'checking' && (
        <p className="text-sm text-muted flex items-center gap-2" role="status">
          <span className="w-4 h-4 rounded-full border-2 border-accent border-t-transparent animate-spin" aria-hidden />
          Checking your link…
        </p>
      )}
      {state === 'invalid' && (
        <div className="space-y-4">
          <p className="text-sm text-muted">Reset links work once and expire after a while. Ask for a new one and open it on this device.</p>
          <Link to="/forgot-password" className="btn btn-primary btn-lg w-full">Send a new link</Link>
        </div>
      )}
      {state === 'done' && (
        <p role="status" className="flex items-center gap-2 text-sm text-success">
          <CheckCircle2 size={18} aria-hidden /> Your new password is saved.
        </p>
      )}
      {state === 'ready' && (
        <form onSubmit={submit} noValidate className="space-y-4">
          {error && <FormError message={error} />}
          <div>
            <label htmlFor="new-password" className="field-label">New password</label>
            <div className="relative">
              <input
                id="new-password"
                type={show ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input pr-16"
                autoComplete="new-password"
                autoFocus
                required
                minLength={MIN}
                aria-describedby="pw-strength"
              />
              <PasswordToggle shown={show} onToggle={() => setShow((s) => !s)} />
            </div>
            <div id="pw-strength" className="mt-2 flex items-center gap-2" aria-live="polite">
              <span className="flex gap-1 flex-1" aria-hidden>
                {[1, 2, 3].map((i) => (
                  <span
                    key={i}
                    className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
 strength >= i ? (strength === 1 ? 'bg-danger' : strength === 2 ? 'bg-warning' : 'bg-success') : 'bg-line'
                    }`}
                  />
                ))}
              </span>
              <span className="text-2xs text-muted w-24 text-right">
                {strength === 0 ? `${MIN}+ characters` : strength === 1 ? 'Too short' : strength === 2 ? 'Okay' : 'Strong'}
              </span>
            </div>
          </div>
          <div>
            <label htmlFor="confirm-password" className="field-label">Confirm new password</label>
            <input
              id="confirm-password"
              type={show ? 'text' : 'password'}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="input"
              autoComplete="new-password"
              required
            />
          </div>
          <button type="submit" disabled={busy} className="btn btn-primary btn-lg w-full !mt-6">
            {busy ? 'Saving…' : 'Save new password'}
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
