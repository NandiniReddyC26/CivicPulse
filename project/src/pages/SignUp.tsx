/**
 * SignUp.tsx — Account creation page with name, email, password + confirm.
 */
import { useState } from 'react';
import { Link, useNavigate, Navigate } from 'react-router-dom';
import { Mail, Lock, User, Loader2, UserPlus, AlertCircle, CheckCircle2 } from 'lucide-react';
import { AuthLayout } from '../components/AuthLayout';
import { useAuth } from '../lib/AuthContext';

export function SignUp() {
  const { signUp, user } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const passwordsMatch = password.length > 0 && password === confirm;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    if (password !== confirm) { setError('Passwords do not match.'); return; }
    setBusy(true);
    try {
      await signUp(email, password, name);
      setSuccess(true);
      // After sign-up, redirect to login after a short delay so they can sign in.
      setTimeout(() => navigate('/login'), 2500);
    } catch (err) {
      setError((err as Error).message);
    } finally { setBusy(false); }
  }

  if (success) {
    return (
      <AuthLayout>
        <div className="text-center py-8">
          <div className="w-16 h-16 rounded-full bg-accent-500/20 border border-accent-500/40 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-8 h-8 text-accent-400" />
          </div>
          <h2 className="font-display text-2xl font-extrabold text-white">Account created!</h2>
          <p className="text-slate-400 mt-2 text-sm">Redirecting you to sign in…</p>
          <Loader2 className="w-5 h-5 animate-spin text-brand-400 mx-auto mt-4" />
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <div className="mb-8">
        <h2 className="font-display text-3xl font-extrabold text-white">Create your account</h2>
        <p className="text-slate-400 mt-2 text-sm">Join CivicPulse AI to file and track civic complaints.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="label">Full Name</label>
          <div className="relative">
            <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input type="text" required className="input pl-11" placeholder="Your name"
              value={name} onChange={(e) => setName(e.target.value)} autoFocus />
          </div>
        </div>

        <div>
          <label className="label">Email Address</label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input type="email" required className="input pl-11" placeholder="you@example.com"
              value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
        </div>

        <div>
          <label className="label">Password</label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input type="password" required className="input pl-11" placeholder="At least 6 characters"
              value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
        </div>

        <div>
          <label className="label">Confirm Password</label>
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
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
          {busy ? 'Creating account…' : 'Create Account'}
        </button>
      </form>

      <p className="text-center text-sm text-slate-400 mt-6">
        Already have an account?{' '}
        <Link to="/login" className="text-brand-300 hover:text-brand-200 font-semibold">Sign in</Link>
      </p>
    </AuthLayout>
  );
}
