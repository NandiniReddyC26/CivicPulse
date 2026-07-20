/**
 * OfficerProfile — /officer/profile
 * Edit profile picture, name, phone, email, office location, and password.
 */
import { useState } from 'react';
import { motion } from 'framer-motion';
import { User, Mail, Phone, MapPin, Briefcase, IdCard, Loader2, Camera, Check, KeyRound, AlertCircle } from 'lucide-react';
import { useOfficerAuth } from '../../lib/OfficerAuthContext';
import { supabase } from '../../lib/supabase';
import { DEPARTMENTS, type Department } from '../../lib/types';
import { PageHeader } from '../../components/officer/ui';

export function OfficerProfile() {
  const { officer, updateOfficerProfile, user } = useOfficerAuth();
  const [form, setForm] = useState({
    full_name: officer?.full_name ?? '',
    phone: officer?.phone ?? '',
    email: officer?.email ?? '',
    office_location: officer?.office_location ?? '',
    department: (officer?.department ?? 'Others') as Department,
    designation: officer?.designation ?? '',
    avatar_url: officer?.avatar_url ?? '',
  });
  const [pw, setPw] = useState({ new: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr(''); setMsg('');
    try {
      await updateOfficerProfile({
        full_name: form.full_name, phone: form.phone, email: form.email,
        office_location: form.office_location, department: form.department,
        designation: form.designation, avatar_url: form.avatar_url || null,
      });
      setMsg('Profile updated.');
    } catch (e2) { setErr((e2 as Error).message); }
    finally { setBusy(false); }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setErr(''); setMsg('');
    if (pw.new.length < 6) { setErr('Password must be at least 6 characters.'); return; }
    if (pw.new !== pw.confirm) { setErr('Passwords do not match.'); return; }
    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: pw.new });
      if (error) throw new Error(error.message);
      setMsg('Password updated.');
      setPw({ new: '', confirm: '' });
    } catch (e2) { setErr((e2 as Error).message); }
    finally { setBusy(false); }
  }

  async function onAvatar(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setBusy(true);
    try {
      // Upload to Supabase Storage 'avatars' bucket; fall back to data URL if bucket missing.
      const path = `officers/${user.id}/${Date.now()}-${file.name}`;
      const { error: upErr } = await supabase.storage.from('avatars').upload(path, file, { upsert: true });
      if (upErr) {
        // Fallback: read as data URL so the demo still works without storage bucket setup.
        const reader = new FileReader();
        reader.onload = async () => {
          await updateOfficerProfile({ avatar_url: reader.result as string });
          setForm((f) => ({ ...f, avatar_url: reader.result as string }));
          setBusy(false);
        };
        reader.readAsDataURL(file);
        return;
      }
      const { data } = supabase.storage.from('avatars').getPublicUrl(path);
      await updateOfficerProfile({ avatar_url: data.publicUrl });
      setForm((f) => ({ ...f, avatar_url: data.publicUrl }));
    } catch (e2) { setErr((e2 as Error).message); }
    finally { setBusy(false); }
  }

  const initials = (form.full_name || 'O').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();

  return (
    <div>
      <PageHeader title="My Profile" subtitle="Manage your officer account details and password." />
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Summary card */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card p-6 text-center">
          <div className="relative w-24 h-24 mx-auto">
            {form.avatar_url
              ? <img src={form.avatar_url} alt="" className="w-24 h-24 rounded-full object-cover" />
              : <div className="w-24 h-24 rounded-full bg-brand-600 text-white text-2xl font-bold flex items-center justify-center">{initials}</div>}
            <label className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center cursor-pointer shadow">
              <Camera className="w-4 h-4 text-slate-600 dark:text-slate-300" />
              <input type="file" accept="image/*" className="hidden" onChange={onAvatar} />
            </label>
          </div>
          <p className="font-display font-bold text-slate-900 dark:text-white mt-3">{form.full_name}</p>
          <p className="text-sm text-slate-400">{form.designation}</p>
          <div className="mt-3 inline-flex items-center gap-1.5 badge bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300">
            <IdCard className="w-3.5 h-3.5" /> {officer?.officer_id}
          </div>
        </motion.div>

        {/* Edit form */}
        <form onSubmit={saveProfile} className="card p-6 lg:col-span-2 space-y-4">
          <h2 className="font-display font-bold text-slate-900 dark:text-white">Account Details</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field icon={<User className="w-4 h-4" />} label="Full Name">
              <input className="input pl-11" value={form.full_name} onChange={set('full_name')} />
            </Field>
            <Field icon={<Mail className="w-4 h-4" />} label="Email">
              <input type="email" className="input pl-11" value={form.email} onChange={set('email')} />
            </Field>
            <Field icon={<Phone className="w-4 h-4" />} label="Phone">
              <input className="input pl-11" value={form.phone} onChange={set('phone')} />
            </Field>
            <Field icon={<MapPin className="w-4 h-4" />} label="Office Location">
              <input className="input pl-11" value={form.office_location} onChange={set('office_location')} />
            </Field>
            <Field label="Department">
              <select className="input" value={form.department} onChange={set('department')}>
                {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </Field>
            <Field icon={<Briefcase className="w-4 h-4" />} label="Designation">
              <input className="input pl-11" value={form.designation} onChange={set('designation')} />
            </Field>
          </div>
          <MsgLine msg={msg} err={err} />
          <button disabled={busy} className="btn-primary">
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} Save Changes
          </button>
        </form>

        {/* Password */}
        <form onSubmit={changePassword} className="card p-6 lg:col-span-3 space-y-4">
          <h2 className="font-display font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-brand-500" /> Change Password
          </h2>
          <div className="grid sm:grid-cols-2 gap-4 max-w-xl">
            <Field label="New Password"><input type="password" className="input" value={pw.new} onChange={(e) => setPw((p) => ({ ...p, new: e.target.value }))} placeholder="Min 6 characters" /></Field>
            <Field label="Confirm Password"><input type="password" className="input" value={pw.confirm} onChange={(e) => setPw((p) => ({ ...p, confirm: e.target.value }))} placeholder="Re-enter" /></Field>
          </div>
          <button disabled={busy} className="btn-primary">
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />} Update Password
          </button>
        </form>
      </div>
    </div>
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
function MsgLine({ msg, err }: { msg: string; err: string }) {
  if (msg) return <p className="text-sm text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5"><Check className="w-4 h-4" /> {msg}</p>;
  if (err) return <p className="text-sm text-rose-600 dark:text-rose-400 flex items-center gap-1.5"><AlertCircle className="w-4 h-4" /> {err}</p>;
  return null;
}
