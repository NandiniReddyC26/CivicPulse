/**
 * OfficerAuthContext.tsx — separate auth context for the Officer role.
 *
 * Why a separate context? The existing Citizen/Admin auth lives elsewhere.
 * Officers share the same `auth.users` table (single Supabase Auth system)
 * but we additionally require a matching row in `officers` with role='officer'.
 *
 * Flow:
 *  - signIn: email+password via Supabase Auth, then confirm an officers row exists.
 *  - signUp: create the auth user, then insert an officers row linked by id.
 *  - On mount: restore the session and load the matching officer profile.
 *  - Session persists across refresh (Supabase persists in localStorage).
 */
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from './supabase';
import type { Officer, Department } from './types';

interface OfficerAuthValue {
  officer: Officer | null;
  user: User | null;
  session: Session | null;
  loading: boolean;
  signIn: (identifier: string, password: string) => Promise<void>;
  signUp: (input: SignUpInput) => Promise<void>;
  signOut: () => Promise<void>;
  refreshOfficer: () => Promise<void>;
  updateOfficerProfile: (patch: Partial<Officer>) => Promise<void>;
}

interface SignUpInput {
  full_name: string;
  officer_id: string;
  email: string;
  password: string;
  phone: string;
  department: Department;
  designation: string;
  office_location: string;
}

const OfficerAuthContext = createContext<OfficerAuthValue | undefined>(undefined);

export function OfficerAuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [officer, setOfficer] = useState<Officer | null>(null);
  const [loading, setLoading] = useState(true);

  // Load the officer profile row that matches the current auth user.
  async function loadOfficer(uid: string): Promise<Officer | null> {
    const { data, error } = await supabase
      .from('officers')
      .select('*')
      .eq('id', uid)
      .maybeSingle();
    if (error) throw error;
    return (data as Officer) ?? null;
  }

  useEffect(() => {
    // Restore existing session on mount (survives refresh).
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      if (data.session?.user) {
        try {
          const o = await loadOfficer(data.session.user.id);
          setOfficer(o);
        } catch { setOfficer(null); }
      }
      setLoading(false);
    });

    // Listen for auth state changes. Wrap async work in an IIFE to avoid
    // the Supabase onAuthStateChange deadlock documented in the SDK.
    const { data: sub } = supabase.auth.onAuthStateChange((_event, newSession) => {
      (async () => {
        setSession(newSession);
        if (newSession?.user) {
          try {
            const o = await loadOfficer(newSession.user.id);
            setOfficer(o);
          } catch { setOfficer(null); }
        } else {
          setOfficer(null);
        }
        setLoading(false);
      })();
    });

    return () => { sub.subscription.unsubscribe(); };
  }, []);

  const signIn = async (identifier: string, password: string) => {
    // Allow login by email OR officer_id. If it's not an email, look up the
    // email tied to that officer_id first, then sign in with email+password.
    let email = identifier.trim();
    if (!email.includes('@')) {
      const { data, error } = await supabase
        .from('officers')
        .select('email')
        .eq('officer_id', identifier.trim())
        .maybeSingle();
      if (error) throw new Error('Could not verify Officer ID.');
      if (!data) throw new Error('No officer found with that Officer ID.');
      email = data.email as string;
    }
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(friendlyError(error.message));
    if (data.user) {
      const o = await loadOfficer(data.user.id);
      if (!o) throw new Error('This account is not registered as an officer.');
      setOfficer(o);
    }
  };

  const signUp = async (input: SignUpInput) => {
    // 1. Check for duplicate Officer ID / Email BEFORE creating an auth user.
    const { data: dup, error: dupErr } = await supabase
      .from('officers')
      .select('officer_id, email')
      .or(`officer_id.eq.${input.officer_id},email.eq.${input.email}`)
      .maybeSingle();
    if (dupErr) throw new Error('Could not verify uniqueness. Try again.');
    if (dup) {
      if (dup.officer_id === input.officer_id) throw new Error('This Officer ID is already registered.');
      throw new Error('An account with this email already exists.');
    }

    // 2. Create the auth user (email confirmation is OFF by default).
    const { data: authData, error: authErr } = await supabase.auth.signUp({
      email: input.email,
      password: input.password,
      options: { data: { full_name: input.full_name, role: 'officer' } },
    });
    if (authErr) throw new Error(friendlyError(authErr.message));
    const uid = authData.user?.id;
    if (!uid) throw new Error('Sign-up failed. Please try again.');

    // 3. Insert the officers profile row linked to the new auth user.
    const { error: insertErr } = await supabase.from('officers').insert({
      id: uid,
      officer_id: input.officer_id,
      email: input.email,
      full_name: input.full_name,
      phone: input.phone,
      department: input.department,
      designation: input.designation,
      office_location: input.office_location,
      role: 'officer',
    });
    if (insertErr) throw new Error('Account created but profile save failed: ' + insertErr.message);

    // 4. Auto-sign-in so the user lands on the dashboard.
    const { error: signInErr } = await supabase.auth.signInWithPassword({
      email: input.email, password: input.password,
    });
    if (signInErr) throw new Error('Registration done. Please log in.');
    const o = await loadOfficer(uid);
    setOfficer(o);
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setOfficer(null);
    setSession(null);
  };

  const refreshOfficer = async () => {
    if (!session?.user) return;
    const o = await loadOfficer(session.user.id);
    setOfficer(o);
  };

  const updateOfficerProfile = async (patch: Partial<Officer>) => {
    if (!session?.user) throw new Error('Not signed in.');
    const { error } = await supabase
      .from('officers')
      .update(patch)
      .eq('id', session.user.id);
    if (error) throw new Error('Profile update failed: ' + error.message);
    await refreshOfficer();
  };

  return (
    <OfficerAuthContext.Provider
      value={{
        officer, user: session?.user ?? null, session, loading,
        signIn, signUp, signOut, refreshOfficer, updateOfficerProfile,
      }}
    >
      {children}
    </OfficerAuthContext.Provider>
  );
}

export function useOfficerAuth() {
  const ctx = useContext(OfficerAuthContext);
  if (!ctx) throw new Error('useOfficerAuth must be used within OfficerAuthProvider');
  return ctx;
}

function friendlyError(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes('invalid login')) return 'Incorrect email/Officer ID or password.';
  if (m.includes('already registered')) return 'An account with this email already exists.';
  if (m.includes('rate limit')) return 'Too many attempts. Please wait and try again.';
  if (m.includes('weak')) return 'Password is too weak. Use at least 6 characters.';
  return msg;
}
