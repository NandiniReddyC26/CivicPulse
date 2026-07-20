/**
 * ForgotPassword.tsx — Requests a password-reset email from Supabase.
 * The email contains a link back to /reset-password with a recovery token.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Loader2, MailCheck, AlertCircle, ArrowLeft } from 'lucide-react';
import { AuthLayout } from '../components/AuthLayout';
import { useAuth } from '../lib/AuthContext';

export function ForgotPassword() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await resetPassword(email);
      setSent(true);
    } catch (err) {
      setError((err as Error).message);
    } finally { setBusy(false); }
  }

  if (sent) {
    return (
      <AuthLayout>
        <div className="text-center py-8">
          <div className="w-16 h-16 rounded-full bg-brand-500/20 border border-brand-500/40 flex items-center justify-center mx-auto mb-4">
            <MailCheck className="w-8 h-8 text-brand-300" />
          </div>
          <h2 className="font-display text-2xl font-extrabold text-white">Check your email</h2>
          <p className="text-slate-400 mt-3 text-sm leading-relaxed">
            We've sent a password-reset link to<br />
            <span className="text-white font-semibold">{email}</span>
          </p>
          <p className="text-slate-500 mt-3 text-xs">
            The link expires in 1 hour. If you don't see the email, check your spam folder.
          </p>
          <Link to="/login" className="btn-ghost mt-6">
            <ArrowLeft className="w-4 h-4" /> Back to sign in
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <div className="mb-8">
        <h2 className="font-display text-3xl font-extrabold text-white">Forgot password?</h2>
        <p className="text-slate-400 mt-2 text-sm">
          Enter your email and we'll send you a link to reset your password.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="label">Email Address</label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input type="email" required className="input pl-11" placeholder="you@example.com"
              value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
          </div>
        </div>

        {error && (
          <div className="rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-200 text-sm p-3 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" /> {error}
          </div>
        )}

        <button type="submit" disabled={busy} className="btn-primary w-full !py-3">
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
          {busy ? 'Sending…' : 'Send Reset Link'}
        </button>
      </form>

      <p className="text-center text-sm text-slate-400 mt-6">
        Remembered your password?{' '}
        <Link to="/login" className="text-brand-300 hover:text-brand-200 font-semibold">Sign in</Link>
      </p>
    </AuthLayout>
  );
}
