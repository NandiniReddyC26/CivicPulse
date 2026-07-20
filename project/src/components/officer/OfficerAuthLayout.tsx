/**
 * OfficerAuthLayout — shared split-screen shell for the officer login/register
 * pages. Left: government-style brand panel. Right: the auth form.
 */
import { motion } from 'framer-motion';
import { ShieldCheck } from 'lucide-react';
import type { ReactNode } from 'react';

export function OfficerAuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-slate-50 dark:bg-slate-950">
      {/* Brand / mission panel */}
      <motion.aside
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5 }}
        className="relative hidden lg:flex flex-col justify-between p-12 overflow-hidden
          bg-gradient-to-br from-brand-900 via-brand-800 to-brand-950 text-white"
      >
        <div className="absolute inset-0 opacity-10" style={{
          backgroundImage: 'radial-gradient(circle at 20% 20%, white 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }} />
        <div className="relative flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-white/10 backdrop-blur flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="font-display font-extrabold text-lg leading-tight">CivicPulse AI</p>
            <p className="text-xs text-brand-200">Officer Portal</p>
          </div>
        </div>

        <div className="relative max-w-md">
          <h1 className="font-display text-4xl font-extrabold leading-tight">
            Serving citizens, faster.
          </h1>
          <p className="mt-4 text-brand-100/90 leading-relaxed">
            Resolve public grievances with AI-assisted priority, live maps,
            and a clear audit trail. Built for government departments.
          </p>
          <div className="mt-8 grid grid-cols-3 gap-4">
            {[
              ['AI Priority', 'Route by urgency'],
              ['SLA Tracking', 'Never miss a deadline'],
              ['Evidence', 'Before & after photos'],
            ].map(([t, s]) => (
              <div key={t} className="rounded-xl bg-white/10 backdrop-blur p-3">
                <p className="text-sm font-semibold">{t}</p>
                <p className="text-[11px] text-brand-200 mt-0.5">{s}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-xs text-brand-200">
          Authorized personnel only · Government of India
        </p>
      </motion.aside>

      {/* Form panel */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.1 }}
          className="w-full max-w-md"
        >
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="w-9 h-9 rounded-lg bg-brand-600 flex items-center justify-center text-white">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <p className="font-display font-extrabold text-slate-900 dark:text-white">CivicPulse AI</p>
          </div>
          {children}
        </motion.div>
      </div>
    </div>
  );
}
