/**
 * Layout.tsx — App shell with a fixed sidebar + top navbar.
 * Responsive: sidebar collapses to a mobile drawer.
 * Shows the signed-in user + logout in the sidebar, and the footer at the bottom.
 */
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, FilePlus2, ListChecks, Flame, Map, BarChart3,
  MapPin, Activity, ShieldCheck, Menu, X, LogOut,
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../lib/AuthContext';
import { Footer } from './Footer';

const NAV = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/submit', label: 'Report Complaint', icon: FilePlus2 },
  { to: '/complaints', label: 'All Complaints', icon: ListChecks },
  { to: '/priority', label: 'Priority Queue', icon: Flame },
  { to: '/nearby', label: 'Nearby', icon: MapPin },
  { to: '/map', label: 'Map View', icon: Map },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
];

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center shadow-glow">
        <Activity className="w-5 h-5 text-white" />
        <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-accent-400 ring-2 ring-slatey-950 animate-pulse-soft" />
      </div>
      <div className="leading-tight">
        <div className="font-display font-extrabold text-white tracking-tight">CivicPulse<span className="text-brand-400"> AI</span></div>
        <div className="text-[10px] text-slate-400 font-medium">One Complaint. Smart Resolution.</div>
      </div>
    </div>
  );
}

/** Sidebar user card with avatar + logout. */
function UserCard({ onLogout }: { onLogout: () => void }) {
  const { user } = useAuth();
  if (!user) return null;
  const name = (user.user_metadata?.full_name as string) || user.email?.split('@')[0] || 'User';
  const initials = name.split(' ').map((s) => s[0]).slice(0, 2).join('').toUpperCase();
  return (
    <div className="px-3 py-3 rounded-xl bg-white/[0.03] border border-white/5 flex items-center gap-3">
      <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center text-white text-sm font-bold shrink-0">
        {initials}
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-sm text-white font-medium truncate">{name}</div>
        <div className="text-[10px] text-slate-500 truncate">{user.email}</div>
      </div>
      <button onClick={onLogout} className="text-slate-400 hover:text-rose-300 transition p-1.5 rounded-lg hover:bg-white/5" title="Sign out">
        <LogOut className="w-4 h-4" />
      </button>
    </div>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  const navigate = useNavigate();
  const { signOut } = useAuth();

  async function handleLogout() {
    await signOut();
    navigate('/login');
  }

  const SidebarLinks = (
    <nav className="flex flex-col gap-1 px-3">
      {NAV.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={() => setOpen(false)}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
              isActive
                ? 'bg-brand-500/15 text-white border border-brand-500/30 shadow-glow'
                : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
            }`
          }
        >
          <item.icon className="w-[18px] h-[18px]" />
          {item.label}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 border-r border-white/5 bg-slatey-900/60 backdrop-blur-xl">
        <div className="px-5 py-5 border-b border-white/5">
          <Brand />
        </div>
        <div className="py-4 flex-1 overflow-y-auto">{SidebarLinks}</div>
        <div className="p-3 border-t border-white/5 space-y-2">
          <UserCard onLogout={handleLogout} />
          <div className="text-[11px] text-slate-500 flex items-center gap-2 px-1">
            <ShieldCheck className="w-3.5 h-3.5 text-accent-400" />
            AI-powered civic grievance platform
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="lg:hidden fixed top-0 inset-x-0 z-40 flex items-center justify-between px-4 py-3 bg-slatey-900/80 backdrop-blur-xl border-b border-white/5">
        <Brand />
        <button onClick={() => setOpen(true)} className="btn-ghost !p-2" aria-label="Open menu">
          <Menu className="w-5 h-5" />
        </button>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-0 bottom-0 w-72 bg-slatey-900 border-l border-white/10 p-4 animate-slide-up flex flex-col">
            <div className="flex justify-end mb-2">
              <button onClick={() => setOpen(false)} className="btn-ghost !p-2" aria-label="Close menu">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1">{SidebarLinks}</div>
            <UserCard onLogout={handleLogout} />
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="hidden lg:flex items-center justify-between px-8 py-4 border-b border-white/5 bg-slatey-900/40 backdrop-blur-xl">
          <div>
            <h1 className="font-display text-lg font-extrabold text-white">
              {NAV.find((n) => n.to === loc.pathname)?.label ?? 'CivicPulse AI'}
            </h1>
            <p className="text-xs text-slate-400">Real-time AI analysis of civic complaints</p>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-400">
            <span className="chip bg-accent-500/15 text-accent-300 border border-accent-500/30">
              <span className="w-1.5 h-1.5 rounded-full bg-accent-400 animate-pulse-soft" />
              ML engine online
            </span>
          </div>
        </header>

        <main className="flex-1 px-4 lg:px-8 py-4 lg:py-6 pt-20 lg:pt-6 max-w-[1400px] w-full mx-auto">
          {children}
        </main>
        <Footer />
      </div>
    </div>
  );
}
