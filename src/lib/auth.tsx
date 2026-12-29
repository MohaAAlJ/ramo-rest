import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { getProfile } from './api';
import { supabase, usernameToEmail } from './supabase';
import type { Profile } from './types';

interface AuthState {
  /** null = signed out. UI convenience only: the database enforces every permission. */
  profile: Profile | null;
  loading: boolean;
  signIn: (username: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}
const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [userId, setUserId] = useState<string | null | undefined>(undefined);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (userId === undefined) return;
    if (userId === null) { setProfile(null); setLoading(false); return; }
    let active = true;
    setLoading(true);
    getProfile(userId)
      .then((value) => { if (active) setProfile(value); })
      .catch(() => { if (active) setProfile(null); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [userId]);

  const signIn = async (username: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email: usernameToEmail(username), password });
    if (error) throw error;
    setProfile(await getProfile(data.user.id));
  };
  const signOut = async () => { await supabase.auth.signOut({ scope: 'local' }); };

  return <AuthContext value={{ profile, loading, signIn, signOut }}>{children}</AuthContext>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
