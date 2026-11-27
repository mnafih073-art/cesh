import React, { createContext, useEffect, useState } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import {
  createUserProfileAndDefaults,
  deleteAllUserData,
  getUserProfile,
  updateUserProfile,
} from '../lib/db';
import { CurrencyCode, DateFormatOption, ThemeMode, UserProfile } from '../types';
import { useTheme } from './ThemeContext';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isConfigured: boolean;
  register: (fullName: string, email: string, password: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  completePasswordReset: (newPassword: string) => Promise<void>;
  updateProfileSettings: (updates: {
    fullName?: string;
    currency?: CurrencyCode;
    theme?: ThemeMode;
    dateFormat?: DateFormatOption;
  }) => Promise<void>;
  deleteAccount: (currentPassword: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const { setTheme } = useTheme();

  const loadOrCreateProfile = async (supaUser: User) => {
    let userProfile = await getUserProfile(supaUser.id);
    if (!userProfile) {
      const fullName =
        (supaUser.user_metadata?.full_name as string | undefined) || 'CESH User';
      userProfile = await createUserProfileAndDefaults({
        uid: supaUser.id,
        fullName,
        email: supaUser.email || '',
      });
    }
    setProfile(userProfile);
    if (userProfile.theme) {
      setTheme(userProfile.theme);
    }
  };

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      const supaUser = session?.user ?? null;
      setUser(supaUser);
      if (supaUser) {
        try {
          await loadOrCreateProfile(supaUser);
        } catch {
          setProfile(null);
        }
      }
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      const supaUser = session?.user ?? null;
      setUser(supaUser);
      if (supaUser) {
        try {
          await loadOrCreateProfile(supaUser);
        } catch {
          setProfile(null);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const register = async (fullName: string, email: string, password: string) => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
        },
      },
    });
    if (error) throw error;

    if (data.user && data.session) {
      const created = await createUserProfileAndDefaults({
        uid: data.user.id,
        fullName: fullName.trim(),
        email: email.trim(),
      });
      setProfile(created);
    } else if (data.user && !data.session) {
      throw new Error(
        'Account created! Please check your email to confirm your address before signing in.'
      );
    }
  };

  const login = async (email: string, password: string) => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw error;
    if (data.user) {
      await loadOrCreateProfile(data.user);
    }
  };

  const logout = async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setUser(null);
    setProfile(null);
  };

  const requestPasswordReset = async (email: string) => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw error;
  };

  const completePasswordReset = async (newPassword: string) => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw error;
  };

  const updateProfileSettings = async (updates: {
    fullName?: string;
    currency?: CurrencyCode;
    theme?: ThemeMode;
    dateFormat?: DateFormatOption;
  }) => {
    if (!user) throw new Error('Not authenticated.');
    await updateUserProfile(user.id, updates);
    if (updates.fullName && supabase) {
      await supabase.auth.updateUser({
        data: { full_name: updates.fullName.trim() },
      });
    }
    if (updates.theme) {
      setTheme(updates.theme);
    }
    setProfile((prev) => (prev ? { ...prev, ...updates } : prev));
  };

  const deleteAccount = async (currentPassword: string) => {
    if (!supabase || !user || !user.email) throw new Error('Not authenticated.');
    // Re-authenticate before deletion
    const { error: authErr } = await supabase.auth.signInWithPassword({
      email: user.email,
      password: currentPassword,
    });
    if (authErr) throw authErr;

    await deleteAllUserData(user.id);
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
  };

  const refreshProfile = async () => {
    if (!user) return;
    await loadOrCreateProfile(user);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isConfigured: isSupabaseConfigured,
        register,
        login,
        logout,
        requestPasswordReset,
        completePasswordReset,
        updateProfileSettings,
        deleteAccount,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
