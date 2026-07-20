/**
 * OfficerResetPassword — /officer/reset-password
 * Lands here after the user clicks the email reset link (Supabase recovery token).
 */
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Lock, Loader2, Check, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { OfficerAuthLayout } from '../../components/officer/OfficerAuthLayout';
import { supabase } from '../../lib/supabase';

export function OfficerResetPassword() {
  const navigate = useNavigate();
  const [pw, setPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    if (pw.length < 6) { setErr('Password must be at least 6 characters.'); return; }
    if (pw !== confirm) { setErr('Passwords do not match.'); return; }
    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: pw });
      if (error) throw new Error(error.message);
      navigate('/officer/login');
    } catch (e2) { setErr((e2 as Error).message); }
    finally { setBusy(false); }
  }

  return (
    <OfficerAuthLayout>
      <h2 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">Set New Password</h2>
      <p className="text-slate-500 dark:text-slate-400 mt-1.5 text-sm">Choose a new password for your officer account.</p>

      <form onSubmit={handleSubmit} className="space-y-5 mt-6">
        <div>
          <label className="label">New Password</label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input type={show ? 'text' : 'password'} className="input pl-11 pr-11" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus />
            <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
              {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>
        <div>
          <label className="label">Confirm Password</label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input type={show ? 'text' : 'password'} className="input pl-11" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </div>
        </div>
        {err && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="rounded-xl bg-rose-50 dark:bg-rose-900/30 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm p-3 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 mt-0.5" /> {err}
          </motion.div>
        )}
        <button disabled={busy} className="btn-primary w-full !py-3">
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
          {busy ? 'Saving…' : 'Update Password'}
        </button>
      </form>
      <p className="text-center text-sm text-slate-500 mt-5">
        <Link to="/officer/login" className="text-brand-600 dark:text-brand-300 font-semibold">Back to sign in</Link>
      </p>
    </OfficerAuthLayout>
  );
}
