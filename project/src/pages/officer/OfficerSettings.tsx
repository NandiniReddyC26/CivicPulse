/**
 * OfficerSettings — /officer/settings
 * Lightweight preferences: theme toggle and session info.
 */
import { Moon, Sun, LogOut, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useOfficerAuth } from '../../lib/OfficerAuthContext';
import { useThemeContext } from '../../lib/theme';
import { PageHeader } from '../../components/officer/ui';

export function OfficerSettings() {
  const { officer, signOut } = useOfficerAuth();
  const { theme, toggle } = useThemeContext();
  const navigate = useNavigate();

  return (
    <div>
      <PageHeader title="Settings" subtitle="Preferences and session controls." />
      <div className="grid sm:grid-cols-2 gap-6 max-w-3xl">
        <div className="card p-5">
          <h2 className="font-display font-bold text-slate-900 dark:text-white mb-1">Appearance</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">Switch between light and dark mode.</p>
          <button onClick={toggle} className="btn-ghost w-full">
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            {theme === 'dark' ? 'Switch to Light' : 'Switch to Dark'}
          </button>
        </div>

        <div className="card p-5">
          <h2 className="font-display font-bold text-slate-900 dark:text-white mb-1">Session</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
            Signed in as <span className="font-semibold">{officer?.full_name}</span> · {officer?.officer_id}
          </p>
          <button onClick={async () => { await signOut(); navigate('/officer/login'); }} className="btn-danger w-full">
            <LogOut className="w-4 h-4" /> Log out
          </button>
        </div>

        <div className="card p-5 sm:col-span-2 flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-900/30 text-brand-600 dark:text-brand-300 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </span>
          <div>
            <p className="font-semibold text-slate-900 dark:text-white">Officer role active</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Your session is secured by Supabase Auth and scoped by Row Level Security to complaints assigned to you or your department.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
