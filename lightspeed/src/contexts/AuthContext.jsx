import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Check active sessions and sets the user
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchRole(session.user.id);
      } else {
        setLoading(false);
      }
    });

    // 2. Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchRole(session.user.id);
      } else {
        setRole(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchRole = async (userId) => {
    try {
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('id', userId)
        .single();
        
      if (data) {
        setRole(data.role);
      }
    } catch (e) {
      console.error("Error fetching role:", e);
    } finally {
      setLoading(false);
    }
  };

  const demoLogin = (selectedRole = 'ciso') => {
    const demoUser = {
      id: `demo-${selectedRole}-user`,
      email: `${selectedRole}@lightspeed.sentaient.com`,
      user_metadata: { role: selectedRole }
    };
    setUser(demoUser);
    setRole(selectedRole);
    setLoading(false);
  };

  const logout = async () => {
    setUser(null);
    setRole(null);
    try {
      await supabase.auth.signOut();
    } catch (e) {
      // offline safe
    }
  };

  return (
    <AuthContext.Provider value={{ user, role, loading, logout, demoLogin }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
