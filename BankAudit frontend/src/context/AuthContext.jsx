'use client';
// ============================================================
// src/context/AuthContext.js
// ============================================================
import { createContext, useContext, useState, useEffect } from 'react';
import Cookies from 'js-cookie';
import api from '@/lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = Cookies.get('access_token');
    if (token) fetchMe();
    else setLoading(false);
  }, []);

  const fetchMe = async () => {
    try {
      const res = await api.get('/auth/me/');
      setUser(res.data);
    } catch {
      Cookies.remove('access_token');
      Cookies.remove('refresh_token');
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    const res = await api.post('/auth/login/', { email, password });
    Cookies.set('access_token', res.data.access, { expires: 1 });
    Cookies.set('refresh_token', res.data.refresh, { expires: 7 });
    setUser(res.data.user);
    return res.data.user;
  };


  const logout = async () => {
    // APRÈS ✅ — fonctionne même si le token est expiré
    const refresh = Cookies.get('refresh_token');
    if (refresh) {
      try {
        await api.post('/auth/logout/', { refresh });
      } catch {
        // Token déjà expiré ou invalide → on ignore l'erreur
        // On nettoie quand même les cookies ci-dessous
      }
    }
    Cookies.remove('access_token');
    Cookies.remove('refresh_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, fetchMe }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);