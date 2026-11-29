import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { Camera, Trash2, Mail, ShieldCheck, ShieldAlert, Building2, Briefcase, Sun, Moon, Monitor, Bell, ArrowRight, Check, X } from 'lucide-react';
import { toast } from '../components/ui/Toast';
import { supabase, SUPABASE_URL, SUPABASE_ANON_KEY } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { useWorkspace } from '../hooks/useWorkspace';
import { useSettings, type ThemeMode } from '../contexts/SettingsContext';
import UserAvatar from '../components/UserAvatar';
import { fmtDate } from '../lib/dates';

/** Matches the avatars bucket: 5 MB, JPEG/PNG/WebP/GIF, one folder per user (storage RLS). */
const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const BIO_MAX = 280;

const ROLE_LABEL: Record<string, string> = {
  owner: 'Owner', administrator: 'Administrator', manager: 'Manager', team_lead: 'Team lead',
  team_member: 'Team member', employee: 'Employee', guest: 'Guest', client: 'Client', freelancer: 'Freelancer',
};

/** Upload with real progress: Storage's REST endpoint, authorised as the signed-in user. */
function uploadAvatar(path: string, file: File, token: string, onProgress: (pct: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${SUPABASE_URL}/storage/v1/object/avatars/${path}`);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.setRequestHeader('apikey', SUPABASE_ANON_KEY);
    xhr.setRequestHeader('x-upsert', 'false');
    xhr.setRequestHeader('Content-Type', file.type);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve();
      let msg = 'Upload failed.';
      try {
        msg = JSON.parse(xhr.responseText).message || msg;
      } catch {
        /* keep default */
      }
      reject(new Error(msg));
    };
    xhr.onerror = () => reject(new Error('Network error — check your connection and try again.'));
    xhr.send(file);
  });
}

export default function Profile() {
  const { user, role, fullName: authName, refreshUserDetails } = useAuth();
  const { orgName, assignedDepartment } = useWorkspace() as { orgName?: string | null; assignedDepartment?: { name?: string } | null };
  const { userSettings, updateUserPreferences, theme, setTheme } = useSettings();
  const reduce = useReducedMotion();
  const fileRef = useRef<HTMLInputElement>(null);

  // job_title is a column of its own; read it rather than trusting the preferences copy.
  const [dbJobTitle, setDbJobTitle] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    if (!user?.id) return;
    supabase.from('users').select('job_title').eq('id', user.id).maybeSingle().then(({ data }) => setDbJobTitle((data?.job_title as string | null) ?? null));
  }, [user?.id]);

  // Saved values (what the rest of the app shows) and the form's working copy.
  const saved = useMemo(
    () => ({
      fullName: userSettings.fullName || authName || '',
      jobTitle: dbJobTitle || userSettings.jobTitle || '',
      bio: ((userSettings as unknown as { bio?: string }).bio || '') as string,
      avatarUrl: userSettings.avatarUrl || '',
    }),
    [userSettings, authName, dbJobTitle]
  );
  const [form, setForm] = useState(saved);
  const [pending, setPending] = useState<{ file: File; preview: string } | null>(null);
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<{ fullName?: string; avatar?: string; bio?: string }>({});

  useEffect(() => {
    if (!saving) setForm(saved);
  }, [saved]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => {
    if (pending) URL.revokeObjectURL(pending.preview);
  }, [pending]);

  const dirty =
    !!pending || removeAvatar || form.fullName !== saved.fullName || form.jobTitle !== saved.jobTitle || form.bio !== saved.bio;

  const pick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!TYPES.includes(file.type)) return setErrors((x) => ({ ...x, avatar: 'Use a JPG, PNG, WebP or GIF image.' }));
    if (file.size > MAX_BYTES) return setErrors((x) => ({ ...x, avatar: `That image is ${(file.size / 1048576).toFixed(1)} MB. The limit is 5 MB.` }));
    setErrors((x) => ({ ...x, avatar: undefined }));
    if (pending) URL.revokeObjectURL(pending.preview);
    setPending({ file, preview: URL.createObjectURL(file) });
    setRemoveAvatar(false);
  };

  const cancel = () => {
    if (pending) URL.revokeObjectURL(pending.preview);
    setPending(null);
    setRemoveAvatar(false);
    setForm(saved);
    setErrors({});
  };

  const save = async () => {
    if (!user?.id) return;
    const name = form.fullName.trim();
    const errs: typeof errors = {};
    if (name.length < 2) errs.fullName = 'Enter your name (at least 2 characters).';
    if (form.bio.length > BIO_MAX) errs.bio = `Keep it under ${BIO_MAX} characters.`;
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    try {
      let avatarUrl = removeAvatar ? '' : saved.avatarUrl;
      if (pending) {
        const { data } = await supabase.auth.getSession();
        const token = data.session?.access_token;
        if (!token) throw new Error('Your session has ended. Sign in again to upload.');
        const ext = pending.file.type.split('/')[1].replace('jpeg', 'jpg');
        const path = `${user.id}/avatar-${Date.now()}.${ext}`;
        setProgress(0);
        await uploadAvatar(path, pending.file, token, setProgress);
        avatarUrl = supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl;
      }

      // Name, picture and bio go through the same save as the settings screen (users row + preferences).
      const ok = await updateUserPreferences({ fullName: name, avatarUrl, jobTitle: form.jobTitle.trim(), bio: form.bio.trim() } as never, true);
      if (!ok) throw new Error('The profile could not be saved.');
      // job_title is its own column, as on the setup and settings screens. Only written when changed.
      if (form.jobTitle.trim() !== saved.jobTitle.trim()) {
        const { error: jtErr } = await supabase.from('users').update({ job_title: form.jobTitle.trim() || null }).eq('id', user.id);
        if (jtErr) throw jtErr;
        setDbJobTitle(form.jobTitle.trim() || null);
      }
      await refreshUserDetails();
      if (pending) URL.revokeObjectURL(pending.preview);
      setPending(null);
      setRemoveAvatar(false);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Something went wrong.';
      setErrors((x) => ({ ...x, avatar: pending ? msg : x.avatar }));
      toast.error(`Couldn’t save your profile. ${msg}`);
    } finally {
      setSaving(false);
      setProgress(null);
    }
  };

  const shownAvatar = pending ? pending.preview : removeAvatar ? '' : saved.avatarUrl;
  const verified = !!(user as { email_confirmed_at?: string | null } | null)?.email_confirmed_at;
  const joined = (user as { created_at?: string } | null)?.created_at;
  const roleLabel = ROLE_LABEL[role || ''] || (role ? role.replace(/_/g, ' ') : 'Member');
  const THEMES: { v: ThemeMode; label: string; icon: typeof Sun }[] = [
    { v: 'light', label: 'Light', icon: Sun },
    { v: 'dark', label: 'Dark', icon: Moon },
    { v: 'system', label: 'Match device', icon: Monitor },
  ];

  return (
    <div className="flex-1 pb-28">
      {/* Identity band */}
      <section className="card overflow-hidden">
        <div className="h-24 sm:h-28 bg-surface-2 border-b border-line relative" aria-hidden>
          <div className="absolute inset-0 auth-grid opacity-70" />
        </div>
        <div className="px-5 sm:px-8 pb-6 -mt-12 sm:-mt-14 flex flex-col sm:flex-row sm:items-end gap-4 sm:gap-6">
          <div className="relative w-fit">
            <motion.div
              key={shownAvatar || 'initial'}
              initial={reduce ? false : { scale: 0.92, opacity: 0.6 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 22 }}
              className="rounded-full ring-4 ring-surface shadow-md"
            >
              <UserAvatar url={shownAvatar || null} name={form.fullName || user?.email || '?'} size={112} />
              {pending && <img src={pending.preview} alt="" className="absolute inset-0 w-28 h-28 rounded-full object-cover" />}
            </motion.div>
            {progress !== null && (
              <svg viewBox="0 0 120 120" className="absolute -inset-1 w-[120px] h-[120px] -rotate-90 pointer-events-none" aria-hidden>
                <circle cx="60" cy="60" r="57" fill="none" strokeWidth="4" className="stroke-accent transition-[stroke-dashoffset] duration-200" strokeDasharray={358} strokeDashoffset={358 * (1 - progress / 100)} strokeLinecap="round" />
              </svg>
            )}
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={saving}
              className="absolute bottom-0 right-0 w-9 h-9 rounded-full bg-accent text-accent-fg flex items-center justify-center shadow-md ring-2 ring-surface hover:bg-accent-hover transition-colors"
              aria-label={shownAvatar ? 'Change profile picture' : 'Upload a profile picture'}
            >
              <Camera size={16} aria-hidden />
            </button>
            <input ref={fileRef} type="file" accept={TYPES.join(',')} className="sr-only" onChange={pick} tabIndex={-1} aria-label="Choose a profile picture" />
          </div>

          <div className="min-w-0 flex-1">
            <h1 className="font-display text-3xl/[1.1] sm:text-4xl/[1.1] tracking-[-0.02em] text-main truncate">{form.fullName || 'Your profile'}</h1>
            <p className="mt-1 text-sm text-muted flex flex-wrap gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1.5"><Briefcase size={14} aria-hidden />{form.jobTitle || roleLabel}</span>
              {orgName && <span className="inline-flex items-center gap-1.5"><Building2 size={14} aria-hidden />{orgName}</span>}
            </p>
          </div>

          <div className="flex flex-wrap gap-2 sm:pb-1">
            {(shownAvatar || pending) && (
              <button
                type="button"
                onClick={() => {
                  if (pending) {
                    URL.revokeObjectURL(pending.preview);
                    setPending(null);
                  } else setRemoveAvatar(true);
                }}
                disabled={saving}
                className="btn btn-ghost btn-sm text-muted"
              >
                <Trash2 size={14} aria-hidden /> {pending ? 'Discard new picture' : 'Remove picture'}
              </button>
            )}
          </div>
        </div>
        <div className="px-5 sm:px-8 pb-5 -mt-2 text-xs" aria-live="polite">
          {errors.avatar ? (
            <p className="text-danger">{errors.avatar}</p>
          ) : progress !== null ? (
            <p className="text-muted tabular-nums">Uploading… {progress}%</p>
          ) : pending ? (
            <p className="text-muted">Preview. Save to use this picture everywhere in Auvryn.</p>
          ) : removeAvatar ? (
            <p className="text-muted">Your initial will be shown instead. Save to confirm.</p>
          ) : (
            <p className="text-faint">JPG, PNG, WebP or GIF, up to 5 MB.</p>
          )}
        </div>
      </section>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px] items-start">
        {/* Editable details */}
        <section aria-labelledby="about-h" className="card">
          <div className="card-header">
            <h2 id="about-h" className="card-title">About you</h2>
            <span className="text-xs text-muted">Shown to people in your workspace</span>
          </div>
          <div className="p-5 sm:p-6 grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="pf-name" className="field-label">Name</label>
              <input id="pf-name" className="input" value={form.fullName} maxLength={80} autoComplete="name"
                onChange={(e) => setForm({ ...form, fullName: e.target.value })} aria-invalid={!!errors.fullName} aria-describedby={errors.fullName ? 'pf-name-err' : undefined} />
              {errors.fullName && <p id="pf-name-err" className="mt-1.5 text-xs text-danger">{errors.fullName}</p>}
            </div>
            <div>
              <label htmlFor="pf-title" className="field-label">Job title</label>
              <input id="pf-title" className="input" value={form.jobTitle} maxLength={80} autoComplete="organization-title" placeholder="e.g. Project manager"
                onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <div className="flex items-baseline justify-between">
                <label htmlFor="pf-bio" className="field-label">Bio</label>
                <span className={`text-2xs tabular-nums ${form.bio.length > BIO_MAX ? 'text-danger' : 'text-faint'}`}>{form.bio.length}/{BIO_MAX}</span>
              </div>
              <textarea id="pf-bio" className="input min-h-[104px] py-2.5 resize-y" value={form.bio} placeholder="A line or two about what you work on."
                onChange={(e) => setForm({ ...form, bio: e.target.value })} aria-invalid={!!errors.bio} />
              {errors.bio && <p className="mt-1.5 text-xs text-danger">{errors.bio}</p>}
            </div>
          </div>
        </section>

        {/* Account facts and preferences */}
        <div className="space-y-6">
          <section aria-labelledby="acct-h" className="card">
            <div className="card-header"><h2 id="acct-h" className="card-title">Account</h2></div>
            <dl className="divide-y divide-line text-sm">
              <div className="px-5 py-3 flex items-center gap-3">
                <Mail size={15} className="text-faint shrink-0" aria-hidden />
                <dt className="sr-only">Email</dt>
                <dd className="min-w-0 flex-1 truncate text-main">{user?.email}</dd>
                <dd>
                  {verified ? (
                    <span className="inline-flex items-center gap-1 text-2xs font-medium text-success"><ShieldCheck size={13} aria-hidden /> Verified</span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-2xs font-medium text-warning"><ShieldAlert size={13} aria-hidden /> Not verified</span>
                  )}
                </dd>
              </div>
              <div className="px-5 py-3 flex justify-between gap-3"><dt className="text-muted">Role</dt><dd className="text-main">{roleLabel}</dd></div>
              {orgName && <div className="px-5 py-3 flex justify-between gap-3"><dt className="text-muted">Organisation</dt><dd className="text-main text-right truncate">{orgName}</dd></div>}
              {assignedDepartment?.name && <div className="px-5 py-3 flex justify-between gap-3"><dt className="text-muted">Department</dt><dd className="text-main">{assignedDepartment.name}</dd></div>}
              {joined && <div className="px-5 py-3 flex justify-between gap-3"><dt className="text-muted">Member since</dt><dd className="text-main">{fmtDate(joined)}</dd></div>}
            </dl>
            <p className="px-5 pb-4 text-xs text-muted">Your role is set by your organisation’s admins.</p>
          </section>

          <section aria-labelledby="pref-h" className="card">
            <div className="card-header"><h2 id="pref-h" className="card-title">Preferences</h2></div>
            <div className="p-5 space-y-5">
              <fieldset>
                <legend className="field-label">Theme</legend>
                <div className="grid grid-cols-3 gap-2" role="radiogroup">
                  {THEMES.map(({ v, label, icon: Icon }) => (
                    <button key={v} type="button" role="radio" aria-checked={theme === v} onClick={() => setTheme(v)}
                      className={`flex flex-col items-center gap-1.5 rounded-lg border px-2 py-3 text-xs transition-colors ${
 theme === v ? 'border-accent bg-accent/[0.07] text-main font-medium' : 'border-line text-muted hover:border-line-strong hover:text-main'
                      }`}>
                      <Icon size={16} aria-hidden />
                      {label}
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-2xs text-muted">Saved to your account, so it follows you to other devices.</p>
              </fieldset>
              <Link to="/settings/notifications" className="flex items-center gap-3 rounded-lg border border-line px-3 py-2.5 hover:bg-surface-2 transition-colors group">
                <Bell size={15} className="text-accent" aria-hidden />
                <span className="flex-1 text-sm text-main">Notifications and quiet hours</span>
                <ArrowRight size={14} className="text-faint group-hover:translate-x-0.5 transition-transform" aria-hidden />
              </Link>
            </div>
          </section>
        </div>
      </div>

      {/* Save bar: only when something changed */}
      {dirty && (
        <motion.div
          initial={reduce ? false : { y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[min(34rem,calc(100%-2rem))] rounded-xl border border-line bg-surface shadow-lg px-4 py-3 flex items-center gap-3"
          role="region"
          aria-label="Unsaved changes"
        >
          <span className="flex-1 text-sm text-main">You have unsaved changes.</span>
          <button type="button" onClick={cancel} disabled={saving} className="btn btn-ghost btn-sm"><X size={14} aria-hidden /> Cancel</button>
          <button type="button" onClick={save} disabled={saving} className="btn btn-primary btn-sm">
            <Check size={14} aria-hidden /> {saving ? (progress !== null ? `Uploading ${progress}%` : 'Saving…') : 'Save'}
          </button>
        </motion.div>
      )}
    </div>
  );
}
