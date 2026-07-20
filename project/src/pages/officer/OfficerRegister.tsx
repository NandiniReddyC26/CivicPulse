/**
 * OfficerRegister — /officer/register
 * Full officer onboarding form with duplicate validation and password match.
 */
import { useState } from 'react';
import { Link, useNavigate, Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  User, IdCard, Mail, Phone, Briefcase, MapPin,
  Lock, Loader2, UserPlus, AlertCircle, Eye, EyeOff, Check,
} from 'lucide-react';
import { OfficerAuthLayout } from '../../components/officer/OfficerAuthLayout';
import { useOfficerAuth } from '../../lib/OfficerAuthContext';
import { DEPARTMENTS, type Department } from '../../lib/types';

const pwRule = (ok: boolean, label: string) => (
  <li className={`flex items-center gap-1.5 text-xs ${ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`}>
    <Check className={`w-3 h-3 ${ok ? '' : 'opacity-30'}`} /> {label}
  </li>
);

export function OfficerRegister() {
  const { signUp, officer, loading } = useOfficerAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    full_name: '', officer_id: '', email: '', phone: '',
    department: '' as Department | '', designation: '', office_location: '',
    password: '', confirm: '',
  });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!loading && officer) return <Navigate to="/officer/dashboard" replace />;

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const pwOk = form.password.length >= 6;
  const match = form.confirm.length > 0 && form.password === form.confirm;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (form.department === '') { setError('Please select a department.'); return; }
    if (!pwOk) { setError('Password must be at least 6 characters.'); return; }
    if (form.password !== form.confirm) { setError('Passwords do not match.'); return; }
    setBusy(true);
    try {
      await signUp({
        full_name: form.full_name.trim(),
        officer_id: form.officer_id.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim(),
        department: form.department as Department,
        designation: form.designation.trim(),
        office_location: form.office_location.trim(),
      });
      navigate('/officer/dashboard');
    } catch (err) {
      setError((err as Error).message);
    } finally { setBusy(false); }
  }

  return (
    <OfficerAuthLayout>
      <div className="mb-6">
        <h2 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">Officer Registration</h2>
        <p className="text-slate-500 dark:text-slate-400 mt-1.5 text-sm">Create your officer account to join the grievance portal.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Field icon={<User className="w-4 h-4" />} label="Full Name">
          <input className="input pl-11" required value={form.full_name} onChange={set('full_name')} placeholder="Rajesh Kumar" />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field icon={<IdCard className="w-4 h-4" />} label="Officer ID">
            <input className="input pl-11" required value={form.officer_id} onChange={set('officer_id')} placeholder="RDS-1024" />
          </Field>
          <Field icon={<Phone className="w-4 h-4" />} label="Phone">
            <input className="input pl-11" required value={form.phone} onChange={set('phone')} placeholder="98765 43210" />
          </Field>
        </div>

        <Field icon={<Mail className="w-4 h-4" />} label="Email">
          <input type="email" className="input pl-11" required value={form.email} onChange={set('email')} placeholder="rajesh@gov.in" />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Department">
            <select className="input" required value={form.department} onChange={set('department')}>
              <option value="" disabled>Select…</option>
              {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </Field>
          <Field icon={<Briefcase className="w-4 h-4" />} label="Designation">
            <input className="input pl-11" required value={form.designation} onChange={set('designation')} placeholder="Inspector" />
          </Field>
        </div>

        <Field icon={<MapPin className="w-4 h-4" />} label="Office Location">
          <input className="input pl-11" required value={form.office_location} onChange={set('office_location')} placeholder="Sector 14, City HQ" />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field icon={<Lock className="w-4 h-4" />} label="Password">
            <input type={show ? 'text' : 'password'} className="input pl-11 pr-10" required value={form.password} onChange={set('password')} placeholder="Min 6 chars" />
            <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
              {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </Field>
          <Field icon={<Lock className="w-4 h-4" />} label="Confirm Password">
            <input type={show ? 'text' : 'password'} className="input pl-11" required value={form.confirm} onChange={set('confirm')} placeholder="Re-enter" />
          </Field>
        </div>

        <ul className="grid grid-cols-2 gap-x-4 gap-y-1 -mt-1">
          {pwRule(pwOk, 'At least 6 characters')}
          {pwRule(match, 'Passwords match')}
        </ul>

        {error && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
            className="rounded-xl bg-rose-50 dark:bg-rose-900/30 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm p-3 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" /> {error}
          </motion.div>
        )}

        <button type="submit" disabled={busy} className="btn-primary w-full !py-3">
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
          {busy ? 'Creating account…' : 'Register as Officer'}
        </button>
      </form>

      <p className="text-center text-sm text-slate-500 dark:text-slate-400 mt-5">
        Already registered?{' '}
        <Link to="/officer/login" className="text-brand-600 hover:text-brand-700 dark:text-brand-300 font-semibold">Sign in</Link>
      </p>
    </OfficerAuthLayout>
  );
}

function Field({ icon, label, children }: { icon?: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="label">{label}</label>
      <div className="relative">
        {icon && <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">{icon}</span>}
        {children}
      </div>
    </div>
  );
}
