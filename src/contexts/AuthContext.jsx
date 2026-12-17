import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { AuthContext } from './useAuth';
import {
  isAdminEmail,
  resolveClientFilamentMultiplier,
  resolveIsAdmin,
} from '../utils/adminConfig';

const ensureUserProfile = async (user) => {
  if (!supabase || !user?.id) return null;

  const { data: existing, error: selectError } = await supabase
    .from('fenixcalc_profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (selectError) {
    console.error('Erro ao buscar perfil fenixcalc:', selectError);
    return null;
  }

  if (existing) {
    return existing;
  }

  const email = (user.email || '').trim().toLowerCase();
  const fullName =
    user.user_metadata?.full_name || user.user_metadata?.name || '';
  const isAdmin = isAdminEmail(email);

  const { data: created, error: insertError } = await supabase
    .from('fenixcalc_profiles')
    .insert({
      id: user.id,
      email,
      full_name: fullName,
      is_admin: isAdmin,
      client_filament_multiplier: isAdmin ? 2 : 1,
    })
    .select('*')
    .single();

  if (insertError) {
    console.error('Erro ao criar perfil fenixcalc:', insertError);
    return null;
  }

  return created;
};

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [isRecoveryMode, setIsRecoveryMode] = useState(false);

  const loadSessionAndProfile = useCallback(async (nextSession) => {
    setSession(nextSession);
    if (!nextSession?.user) {
      setProfile(null);
      setLoading(false);
      return;
    }

    const loadedProfile = await ensureUserProfile(nextSession.user);
    setProfile(loadedProfile);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!supabase) return undefined;

    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      loadSessionAndProfile(data?.session || null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, nextSession) => {
        if (!active) return;
        if (event === 'PASSWORD_RECOVERY') {
          setIsRecoveryMode(true);
        }
        loadSessionAndProfile(nextSession || null);
      }
    );

    return () => {
      active = false;
      listener?.subscription?.unsubscribe();
    };
  }, [loadSessionAndProfile]);

  const signIn = useCallback(async ({ email, password }) => {
    if (!supabase) {
      return { error: new Error('Supabase não configurado.') };
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    return { data, error };
  }, []);

  const signUp = useCallback(async ({ email, password, fullName }) => {
    if (!supabase) {
      return { error: new Error('Supabase não configurado.') };
    }
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { full_name: (fullName || '').trim() },
      },
    });
    return { data, error };
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setIsRecoveryMode(false);
  }, []);

  const resetPassword = useCallback(async ({ email }) => {
    if (!supabase) {
      return { error: new Error('Supabase não configurado.') };
    }
    const redirectTo =
      typeof window !== 'undefined' ? window.location.origin : undefined;
    const { data, error } = await supabase.auth.resetPasswordForEmail(
      email.trim(),
      redirectTo ? { redirectTo } : undefined
    );
    return { data, error };
  }, []);

  const updatePassword = useCallback(async ({ password }) => {
    if (!supabase) {
      return { error: new Error('Supabase não configurado.') };
    }
    const { data, error } = await supabase.auth.updateUser({ password });
    if (!error) {
      setIsRecoveryMode(false);
    }
    return { data, error };
  }, []);

  const updateProfile = useCallback(
    async (updates) => {
      if (!supabase || !session?.user?.id) {
        return { error: new Error('Usuário não autenticado.') };
      }
      const { data, error } = await supabase
        .from('fenixcalc_profiles')
        .update(updates)
        .eq('id', session.user.id)
        .select('*')
        .single();

      if (!error && data) {
        setProfile(data);
      }
      return { data, error };
    },
    [session]
  );

  const user = session?.user || null;
  const isAdmin = useMemo(() => resolveIsAdmin(profile, user), [profile, user]);
  const clientFilamentMultiplier = useMemo(
    () => resolveClientFilamentMultiplier(profile, user),
    [profile, user]
  );

  const value = useMemo(
    () => ({
      session,
      user,
      profile,
      loading,
      isAdmin,
      isRecoveryMode,
      clientFilamentMultiplier,
      isSupabaseConfigured,
      signIn,
      signUp,
      signOut,
      resetPassword,
      updatePassword,
      updateProfile,
    }),
    [
      session,
      user,
      profile,
      loading,
      isAdmin,
      isRecoveryMode,
      clientFilamentMultiplier,
      signIn,
      signUp,
      signOut,
      resetPassword,
      updatePassword,
      updateProfile,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
