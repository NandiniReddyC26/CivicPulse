/**
 * ResetPassword.tsx — Set a new password after clicking the email reset link.
 *
 * Supabase redirects here with a recovery token in the URL hash. The auth
 * library automatically exchanges it for a session, so we just call
 * updateUser({ password }) to set the new password.
 */
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, Loader2, KeyRound, AlertCircle, CheckCircle2 } from 'lucide-react';
import { AuthLayout } from '../components/AuthLayout';
import { useAuth } from '../lib/AuthContext';
import { supabase } from '../lib/supabase';

export function ResetPassword() {
  const { updatePassword } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [verifying, setVerifying] = useState(true);

  // Wait for Supabase to exchange the recovery token for a session.
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        setVerifying(false);
      } else {
        // No session = invalid or expired token.
        setError('This password-reset link is invalid or has expired. Please request a new one.');
        setVerifying(false);
      }
    });
  }, []);

  const passwordsMatch = password.length > 0 && password === confirm;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    if (password !== confirm) { setError('Passwords do not match.'); return; }
    setBusy(true);
    try {
      await updatePassword(password);
      setDone(true);
      setTimeout(() => navigate('/'), 3000);
    } catch (err) {
      setError((err as Error).message);
    } finally { setBusy(false); }
  }

  if (verifying) {
    return (
      <AuthLayout>
        <div className="text-center py-8">
          <Loader2 className="w-8 h-8 animate-spin text-brand-400 mx-auto mb-4" />
          <p className="text-slate-400 text-sm">Verifying your reset link…</p>
        </div>
      </AuthLayout>
    );
  }

  if (done) {
    return (
      <AuthLayout>
        <div className="text-center py-8">
          <div className="w-16 h-16 rounded-full bg-accent-500/20 border border-accent-500/40 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-8 h-8 text-accent-400" />
          </div>
          <h2 className="font-display text-2xl font-extrabold text-white">Password updated!</h2>
          <p className="text-slate-400 mt-2 text-sm">Your password has been changed successfully.</p>
          <p className="text-slate-500 mt-1 text-xs">Redirecting you to the dashboard…</p>
          <Loader2 className="w-5 h-5 animate-spin text-brand-400 mx-auto mt-4" />
        </div>
      </AuthLayout>
    );
  }

  if (error && !password) {
    // Invalid token state.
    return (
      <AuthLayout>
        <div className="text-center py-8">
          <div className="w-16 h-16 rounded-full bg-rose-500/20 border border-rose-500/40 flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-8 h-8 text-rose-300" />
          </div>
          <h2 className="font-display text-2xl font-extrabold text-white">Link expired</h2>
          <p className="text-slate-400 mt-2 text-sm">{error}</p>
          <Link to="/forgot-password" className="btn-primary mt-6">
            Request a new link
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <div className="mb-8">
        <h2 className="font-display text-3xl font-extrabold text-white">Set a new password</h2>
        <p className="text-slate-400 mt-2 text-sm">Enter your new password below to finish the reset.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="label">New Password</label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input type="password" required className="input pl-11" placeholder="At least 6 characters"
              value={password} onChange={(e) => setPassword(e.target.value)} autoFocus />
          </div>
        </div>

        <div>
          <label className="label">Confirm New Password</label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input type="password" required className="input pl-11" placeholder="Re-enter your password"
              value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </div>
          {confirm.length > 0 && (
            <div className={`text-xs mt-1.5 flex items-center gap-1 ${passwordsMatch ? 'text-accent-300' : 'text-rose-300'}`}>
              {passwordsMatch ? <><CheckCircle2 className="w-3.5 h-3.5" /> Passwords match</> : 'Passwords do not match'}
            </div>
          )}
        </div>

        {error && (
          <div className="rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-200 text-sm p-3 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" /> {error}
          </div>
        )}

        <button type="submit" disabled={busy} className="btn-primary w-full !py-3">
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
          {busy ? 'Updating…' : 'Update Password'}
        </button>
      </form>
    </AuthLayout>
  );
}
