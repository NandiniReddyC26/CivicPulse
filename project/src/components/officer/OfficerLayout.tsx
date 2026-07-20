/**
 * OfficerLayout — sidebar + topbar shell for all protected officer pages.
 * Responsive: sidebar collapses to an overlay on mobile (hamburger in topbar).
 */
import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, ListTodo, Flame, Map, Bell, BarChart3,
  User, Settings, LogOut, Menu, X, Search, ShieldCheck, Sun, Moon,
} from 'lucide-react';
import { useOfficerAuth } from '../../lib/OfficerAuthContext';
import { useThemeContext } from '../../lib/theme';

const NAV = [
  { to: '/officer/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/officer/complaints', label: 'Assigned Complaints', icon: ListTodo },
  { to: '/officer/priority', label: 'AI Priority Queue', icon: Flame },
  { to: '/officer/map', label: 'Map', icon: Map },
  { to: '/officer/notifications', label: 'Notifications', icon: Bell },
  { to: '/officer/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/officer/profile', label: 'Profile', icon: User },
  { to: '/officer/settings', label: 'Settings', icon: Settings },
];

export function OfficerLayout() {
  const { officer, signOut } = useOfficerAuth();
  const { theme, toggle } = useThemeContext();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  async function handleLogout() {
    await signOut();
    navigate('/officer/login');
  }

  const initials = (officer?.full_name || 'O')
    .split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex">
      {/* Sidebar (desktop) */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <SidebarContent onLogout={handleLogout} />
      </aside>

      {/* Sidebar (mobile overlay) */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/40 z-40 lg:hidden" onClick={() => setOpen(false)} />
            <motion.aside initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }}
              transition={{ type: 'tween', duration: 0.2 }}
              className="fixed left-0 top-0 bottom-0 w-64 z-50 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 lg:hidden">
              <button onClick={() => setOpen(false)} className="absolute right-3 top-3 text-slate-400">
                <X className="w-5 h-5" />
              </button>
              <SidebarContent onLogout={handleLogout} onNavigate={() => setOpen(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-30 bg-white/80 dark:bg-slate-900/80 backdrop-blur border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3 px-4 sm:px-6 h-16">
            <button onClick={() => setOpen(true)} className="lg:hidden text-slate-500"><Menu className="w-5 h-5" /></button>
            <div className="lg:hidden flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-brand-600" />
              <span className="font-display font-bold text-slate-900 dark:text-white text-sm">CivicPulse</span>
            </div>

            <div className="hidden sm:flex flex-col leading-tight">
              <span className="font-semibold text-slate-900 dark:text-white text-sm">{officer?.full_name}</span>
              <span className="text-xs text-slate-400">{officer?.department} · {officer?.designation}</span>
            </div>

            <div className="flex-1 max-w-md mx-auto hidden md:block">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input className="input pl-10 !py-2" placeholder="Search complaints, IDs…" />
              </div>
            </div>

            <button onClick={toggle} className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" title="Toggle theme">
              {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            <button className="relative p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
              <Bell className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500" />
            </button>

            {/* Profile menu */}
            <div className="relative">
              <button onClick={() => setMenuOpen((m) => !m)}
                className="w-9 h-9 rounded-full bg-brand-600 text-white text-sm font-semibold flex items-center justify-center">
                {officer?.avatar_url
                  ? <img src={officer.avatar_url} alt="" className="w-9 h-9 rounded-full object-cover" />
                  : initials}
              </button>
              <AnimatePresence>
                {menuOpen && (
                  <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
                    className="absolute right-0 mt-2 w-48 card p-1.5">
                    <MenuItem icon={<User className="w-4 h-4" />} label="Profile" onClick={() => { navigate('/officer/profile'); setMenuOpen(false); }} />
                    <MenuItem icon={<Settings className="w-4 h-4" />} label="Settings" onClick={() => { navigate('/officer/settings'); setMenuOpen(false); }} />
                    <button onClick={handleLogout} className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/30">
                      <LogOut className="w-4 h-4" /> Logout
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function SidebarContent({ onLogout, onNavigate }: { onLogout: () => void; onNavigate?: () => void }) {
  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2.5 px-5 h-16 border-b border-slate-200 dark:border-slate-800">
        <div className="w-9 h-9 rounded-lg bg-brand-600 flex items-center justify-center text-white">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div className="leading-tight">
          <p className="font-display font-extrabold text-slate-900 dark:text-white text-sm">CivicPulse AI</p>
          <p className="text-[11px] text-slate-400">Officer Portal</p>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                isActive
                  ? 'bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`
            }>
            <Icon className="w-5 h-5" /> {label}
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-slate-200 dark:border-slate-800">
        <button onClick={onLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/30 transition">
          <LogOut className="w-5 h-5" /> Logout
        </button>
      </div>
    </div>
  );
}

function MenuItem({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
      {icon} {label}
    </button>
  );
}
