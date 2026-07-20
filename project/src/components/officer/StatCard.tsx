/**
 * StatCard — a single dashboard metric tile with an icon + tone color.
 */
import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

const TONES: Record<string, string> = {
  brand: 'bg-brand-50 text-brand-600 dark:bg-brand-900/30 dark:text-brand-300',
  amber: 'bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-300',
  indigo: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-300',
  emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-300',
  rose: 'bg-rose-50 text-rose-600 dark:bg-rose-900/30 dark:text-rose-300',
  orange: 'bg-orange-50 text-orange-600 dark:bg-orange-900/30 dark:text-orange-300',
  teal: 'bg-teal-50 text-teal-600 dark:bg-teal-900/30 dark:text-teal-300',
};

export function StatCard({
  icon, label, value, tone = 'brand',
}: { icon: ReactNode; label: string; value: string | number; tone?: keyof typeof TONES }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2 }}
      className="card p-5"
    >
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${TONES[tone]}`}>
        {icon}
      </div>
      <p className="mt-3 text-2xl font-extrabold font-display text-slate-900 dark:text-white">{value}</p>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{label}</p>
    </motion.div>
  );
}
