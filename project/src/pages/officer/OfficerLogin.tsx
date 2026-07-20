/**
 * OfficerLogin — /officer/login
 * Sign in with Officer ID or Email + Password. Government-style UI.
 */
import { useState } from 'react';
import { Link, useNavigate, Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { IdCard, Lock, Loader2, LogIn, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { OfficerAuthLayout } from '../../components/officer/OfficerAuthLayout';
import { useOfficerAuth } from '../../lib/OfficerAuthContext';

export function OfficerLogin() {
  const { signIn, officer, loading } = useOfficerAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!loading && officer) return <Navigate to="/officer/dashboard" replace />;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!identifier.trim() || !password) { setError('Enter your Officer ID or Email and password.'); return; }
    setError(''); setBusy(true);
    try {
      await signIn(identifier, password);
      navigate('/officer/dashboard');
    } catch (err) {
      setError((err as Error).message);
    } finally { setBusy(false); }
  }

  return (
    <OfficerAuthLayout>
      <div className="mb-7">
        <h2 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">Officer Sign In</h2>
        <p className="text-slate-500 dark:text-slate-400 mt-1.5 text-sm">Access the grievance management portal.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="label">Officer ID or Email</label>
          <div className="relative">
            <IdCard className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input className="input pl-11" placeholder="RDS-1024 or you@gov.in"
              value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoFocus />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="label !mb-0">Password</label>
            <Link to="/officer/forgot-password" className="text-xs text-brand-600 hover:text-brand-700 dark:text-brand-300">Forgot password?</Link>
          </div>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input type={show ? 'text' : 'password'} className="input pl-11 pr-11" placeholder="Enter password"
              value={password} onChange={(e) => setPassword(e.target.value)} />
            <button type="button" onClick={() => setShow((s) => !s)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
              {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {error && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
            className="rounded-xl bg-rose-50 dark:bg-rose-900/30 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm p-3 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" /> {error}
          </motion.div>
        )}

        <button type="submit" disabled={busy} className="btn-primary w-full !py-3">
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
          {busy ? 'Signing in…' : 'Sign In'}
        </button>
      </form>

      <p className="text-center text-sm text-slate-500 dark:text-slate-400 mt-6">
        New officer?{' '}
        <Link to="/officer/register" className="text-brand-600 hover:text-brand-700 dark:text-brand-300 font-semibold">
          Request registration
        </Link>
      </p>
    </OfficerAuthLayout>
  );
}
