/**
 * Footer.tsx — Professional footer with copyright + quick links.
 * Shown at the bottom of every page inside the Layout.
 */
import { Link } from 'react-router-dom';
import { Activity, Heart } from 'lucide-react';

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-10 border-t border-white/5 bg-slatey-900/40 backdrop-blur-xl">
      <div className="max-w-[1400px] mx-auto px-6 py-8">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="sm:col-span-2 lg:col-span-1">
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center">
                <Activity className="w-4 h-4 text-white" />
              </div>
              <span className="font-display font-extrabold text-white">CivicPulse<span className="text-brand-400"> AI</span></span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed max-w-xs">
              AI-powered civic grievance platform. One complaint, smart resolution — reducing resolution time with machine learning.
            </p>
          </div>

          {/* Quick links */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">Platform</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/submit" className="text-slate-400 hover:text-brand-300 transition">Report Complaint</Link></li>
              <li><Link to="/complaints" className="text-slate-400 hover:text-brand-300 transition">All Complaints</Link></li>
              <li><Link to="/priority" className="text-slate-400 hover:text-brand-300 transition">Priority Queue</Link></li>
              <li><Link to="/nearby" className="text-slate-400 hover:text-brand-300 transition">Nearby</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">Insights</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/map" className="text-slate-400 hover:text-brand-300 transition">Complaint Map</Link></li>
              <li><Link to="/analytics" className="text-slate-400 hover:text-brand-300 transition">Analytics</Link></li>
              <li><Link to="/" className="text-slate-400 hover:text-brand-300 transition">Overview</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">AI Engine</h4>
            <ul className="space-y-2 text-sm text-slate-400">
              <li>Duplicate Detection</li>
              <li>Priority Prediction</li>
              <li>Sentiment Analysis</li>
              <li>Smart Department Routing</li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-5 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            &copy; {year} CivicPulse AI. All rights reserved.
          </div>
          <div className="flex items-center gap-1.5">
            Built with <Heart className="w-3 h-3 text-rose-400" /> for smarter cities
          </div>
        </div>
      </div>
    </footer>
  );
}
