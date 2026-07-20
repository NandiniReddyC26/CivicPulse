/**
 * OfficerForgotPassword — /officer/forgot-password
 * Sends a Supabase password-reset email to the officer's account.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Loader2, ArrowLeft, Check, AlertCircle } from 'lucide-react';
import { OfficerAuthLayout } from '../../components/officer/OfficerAuthLayout';
import { supabase } from '../../lib/supabase';

export function OfficerForgotPassword() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(''); setBusy(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/officer/reset-password`,
      });
      if (error) throw new Error(error.message);
      setDone(true);
    } catch (e2) { setErr((e2 as Error).message); }
    finally { setBusy(false); }
  }

  return (
    <OfficerAuthLayout>
      <Link to="/officer/login" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-brand-600 mb-6">
        <ArrowLeft className="w-4 h-4" /> Back to sign in
      </Link>
      <h2 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">Reset Password</h2>
      <p className="text-slate-500 dark:text-slate-400 mt-1.5 text-sm">We'll email you a secure reset link.</p>

      {done ? (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
          className="mt-6 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800 p-4 text-sm text-emerald-700 dark:text-emerald-300 flex items-start gap-2">
          <Check className="w-4 h-4 mt-0.5" /> Reset link sent to <b className="mx-1">{email}</b>. Check your inbox.
        </motion.div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5 mt-6">
          <div>
            <label className="label">Email</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input type="email" required className="input pl-11" placeholder="you@gov.in"
                value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
            </div>
          </div>
          {err && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-900/30 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm p-3 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 mt-0.5" /> {err}
            </div>
          )}
          <button disabled={busy} className="btn-primary w-full !py-3">
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
            {busy ? 'Sending…' : 'Send Reset Link'}
          </button>
        </form>
      )}
    </OfficerAuthLayout>
  );
}
