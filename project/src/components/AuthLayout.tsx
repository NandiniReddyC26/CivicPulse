/**
 * AuthLayout.tsx — Shared split-screen layout for all auth pages.
 * Left: brand showcase with gradient + feature highlights.
 * Right: the auth form content.
 * Fully responsive: stacks vertically on mobile.
 */
import { Link } from 'react-router-dom';
import { Activity, Sparkles, ShieldCheck, Bot, Brain } from 'lucide-react';
import type { ReactNode } from 'react';

const FEATURES = [
  { icon: Brain, title: 'AI Complaint Understanding', desc: 'Auto-detects category, sentiment & severity' },
  { icon: Sparkles, title: 'Duplicate Detection', desc: 'Stops repeat complaints with cosine similarity' },
  { icon: ShieldCheck, title: 'Priority Prediction', desc: 'Ranks what matters most — 8 weighted signals' },
  { icon: Bot, title: 'Smart Routing', desc: 'Sends each complaint to the right department' },
];

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex">
      {/* Brand panel */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 relative overflow-hidden bg-slatey-900">
        <div className="absolute -top-20 -right-20 w-96 h-96 rounded-full bg-brand-500/10 blur-3xl" />
        <div className="absolute -bottom-20 -left-20 w-96 h-96 rounded-full bg-accent-500/10 blur-3xl" />

        <div className="relative">
          <Link to="/" className="flex items-center gap-3 w-fit">
            <div className="relative w-11 h-11 rounded-xl bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center shadow-glow">
              <Activity className="w-6 h-6 text-white" />
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-accent-400 ring-2 ring-slatey-900 animate-pulse-soft" />
            </div>
            <div className="leading-tight">
              <div className="font-display font-extrabold text-white text-xl tracking-tight">CivicPulse<span className="text-brand-400"> AI</span></div>
              <div className="text-[11px] text-slate-400">One Complaint. Smart Resolution.</div>
            </div>
          </Link>
        </div>

        <div className="relative">
          <h1 className="font-display text-4xl font-extrabold text-white leading-tight">
            Smarter complaints.<br />Faster resolutions.
          </h1>
          <p className="text-slate-300 mt-4 max-w-md">
            The AI-powered civic grievance platform that understands, prioritises, and routes complaints to reduce resolution time.
          </p>

          <div className="grid grid-cols-2 gap-4 mt-8 max-w-lg">
            {FEATURES.map((f) => (
              <div key={f.title} className="rounded-xl border border-white/5 bg-white/[0.03] p-4 hover:border-brand-500/30 transition">
                <f.icon className="w-5 h-5 text-brand-300 mb-2" />
                <div className="font-semibold text-white text-sm">{f.title}</div>
                <div className="text-xs text-slate-400 mt-0.5 leading-relaxed">{f.desc}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative text-xs text-slate-500">
          &copy; {new Date().getFullYear()} CivicPulse AI. Built for smarter cities.
        </div>
      </div>

      {/* Form panel */}
      <div className="flex-1 flex flex-col">
        {/* Mobile brand bar */}
        <div className="lg:hidden p-6 border-b border-white/5">
          <Link to="/" className="flex items-center gap-2.5 w-fit">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center">
              <Activity className="w-5 h-5 text-white" />
            </div>
            <div className="font-display font-extrabold text-white">CivicPulse<span className="text-brand-400"> AI</span></div>
          </Link>
        </div>

        <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
          <div className="w-full max-w-md animate-slide-up">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
