/**
 * OfficerProtectedRoute — gates /officer/* app routes behind officer auth.
 * - While the session is being restored, show a centered spinner.
 * - If no session, redirect to /officer/login.
 * - If signed in but NOT an officer (e.g. a citizen account), show Access Denied.
 */
import { Navigate } from 'react-router-dom';
import { Loader2, ShieldAlert } from 'lucide-react';
import { useOfficerAuth } from '../lib/OfficerAuthContext';

export function OfficerProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, officer, loading } = useOfficerAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
      </div>
    );
  }

  if (!user) return <Navigate to="/officer/login" replace />;

  // Signed in but no officer profile row -> not an officer.
  if (!officer) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
        <div className="card max-w-md w-full p-8 text-center">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-100 dark:bg-rose-900/40 flex items-center justify-center mb-4">
            <ShieldAlert className="w-7 h-7 text-rose-600 dark:text-rose-400" />
          </div>
          <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">Access Denied</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
            This area is restricted to government officers. Your account does not have the officer role.
          </p>
          <a href="/officer/login" className="btn-primary mt-6">Back to Officer Login</a>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
