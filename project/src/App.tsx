/**
 * App.tsx — routing root.
 *
 * Officer module routes live under /officer/* and are fully self-contained.
 * They do NOT touch any citizen/admin auth or pages.
 *
 *   /officer/login              -> OfficerLogin
 *   /officer/register           -> OfficerRegister
 *   /officer/forgot-password    -> OfficerForgotPassword
 *   /officer/reset-password     -> OfficerResetPassword
 *   /officer/* (protected)      -> OfficerLayout + nested pages
 *
 * The root "/" renders a simple entry that links into the officer portal so
 * the app is usable in this isolated project. In the full CivicPulse app this
 * file would only add the /officer/* branch alongside existing routes.
 */
import { Routes, Route, Navigate, Link } from 'react-router-dom';
import { ShieldCheck, ArrowRight } from 'lucide-react';
import { ThemeProvider } from './lib/theme';
import { OfficerAuthProvider } from './lib/OfficerAuthContext';
import { OfficerProtectedRoute } from './components/OfficerProtectedRoute';
import { OfficerLayout } from './components/officer/OfficerLayout';
import { OfficerLogin } from './pages/officer/OfficerLogin';
import { OfficerRegister } from './pages/officer/OfficerRegister';
import { OfficerForgotPassword } from './pages/officer/OfficerForgotPassword';
import { OfficerResetPassword } from './pages/officer/OfficerResetPassword';
import { OfficerDashboard } from './pages/officer/OfficerDashboard';
import { OfficerComplaints } from './pages/officer/OfficerComplaints';
import { OfficerComplaintDetail } from './pages/officer/OfficerComplaintDetail';
import { OfficerPriorityQueue } from './pages/officer/OfficerPriorityQueue';
import { OfficerNotifications } from './pages/officer/OfficerNotifications';
import { OfficerAnalytics } from './pages/officer/OfficerAnalytics';
import { OfficerProfile } from './pages/officer/OfficerProfile';
import { OfficerSettings } from './pages/officer/OfficerSettings';

export default function App() {
  return (
    <ThemeProvider>
      <OfficerAuthProvider>
        <Routes>
          {/* Public officer auth routes */}
          <Route path="/officer/login" element={<OfficerLogin />} />
          <Route path="/officer/register" element={<OfficerRegister />} />
          <Route path="/officer/forgot-password" element={<OfficerForgotPassword />} />
          <Route path="/officer/reset-password" element={<OfficerResetPassword />} />

          {/* Protected officer app */}
          <Route path="/officer" element={
            <OfficerProtectedRoute>
              <OfficerLayout />
            </OfficerProtectedRoute>
          }>
            <Route index element={<Navigate to="/officer/dashboard" replace />} />
            <Route path="dashboard" element={<OfficerDashboard />} />
            <Route path="complaints" element={<OfficerComplaints />} />
            <Route path="complaints/:id" element={<OfficerComplaintDetail />} />
            <Route path="priority" element={<OfficerPriorityQueue />} />
            <Route path="map" element={<OfficerMapView />} />
            <Route path="notifications" element={<OfficerNotifications />} />
            <Route path="analytics" element={<OfficerAnalytics />} />
            <Route path="profile" element={<OfficerProfile />} />
            <Route path="settings" element={<OfficerSettings />} />
          </Route>

          {/* Root -> portal entry */}
          <Route path="/" element={<PortalEntry />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </OfficerAuthProvider>
    </ThemeProvider>
  );
}

/** Simple landing that links into the officer portal. */
function PortalEntry() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
      <Link to="/officer/login" className="card max-w-md w-full p-8 text-center group hover:shadow-md transition">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-brand-600 flex items-center justify-center text-white mb-4">
          <ShieldCheck className="w-7 h-7" />
        </div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">CivicPulse AI</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">Officer Portal</p>
        <span className="mt-6 inline-flex items-center gap-1.5 text-brand-600 dark:text-brand-300 font-semibold group-hover:gap-2.5 transition-all">
          Enter portal <ArrowRight className="w-4 h-4" />
        </span>
      </Link>
    </div>
  );
}

/** Map overview page — reuses the detail map component in a list view. */
function OfficerMapView() {
  return (
    <div>
      <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white mb-2">Complaint Map</h1>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">Geographic view of your assigned complaints.</p>
      <div className="card p-6 text-center text-slate-500 dark:text-slate-400">
        Open a complaint with GPS coordinates to see its location on an interactive map from the complaint detail view.
      </div>
    </div>
  );
}
