import { useState, useEffect, useCallback } from 'react';
import { loginUser as loginAPI, registerUser as registerAPI, getMe as getMeAPI, ApiError } from '@/services/api';
import { User } from '@/types';

export const useAuth = () => {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const logout = useCallback(() => {
    try {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('user_data');
      setUser(null);
    } catch (err) {
      console.error('Logout Failed', err);
    }
  }, []);

  const refreshMe = useCallback(async () => {
    const token = localStorage.getItem('auth_token');
    if (!token) return;

    try {
      const userData = await getMeAPI(token);
      if (userData) {
        const fullUser = { ...userData, token };
        setUser(fullUser);
        localStorage.setItem('user_data', JSON.stringify(fullUser));
      }
    } catch (e) {
      console.error('Refresh failed', e);
      // Only clear session on explicit auth rejection; keep cached user on transient network errors
      if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
        logout();
      } else {
        const cached = localStorage.getItem('user_data');
        if (cached) {
          try {
            setUser(JSON.parse(cached));
          } catch {
            // ignore corrupted cache
          }
        }
      }
    }
  }, [logout]);

  useEffect(() => {
    const checkLoginStatus = async () => {
      try {
        const storedToken = localStorage.getItem('auth_token');
        if (storedToken) {
          await refreshMe();
        }
      } catch (e) {
        console.error('Auto login failed', e);
      } finally {
        setAuthLoading(false);
      }
    };

    checkLoginStatus();
  }, [refreshMe]);

  const login = useCallback(async (email: string, pass: string) => {
    setError(null);
    setAuthSubmitting(true);

    try {
      const response = await loginAPI(email, pass);

      if (response && response.token) {
        localStorage.setItem('auth_token', response.token);
        const fullUser: User = { ...response.user, token: response.token };
        setUser(fullUser);
        localStorage.setItem('user_data', JSON.stringify(fullUser));
        await refreshMe();
      } else {
        setError('লগইন রেসপন্স সঠিক নয়।');
      }
    } catch (err: any) {
      console.error('Login Error:', err);
      setError(err.message || 'লগইন ব্যর্থ হয়েছে। ইমেইল বা পাসওয়ার্ড চেক করুন।');
    } finally {
      setAuthSubmitting(false);
    }
  }, [refreshMe]);

  const register = useCallback(async (name: string, email: string, pass: string) => {
    setError(null);
    setAuthSubmitting(true);

    try {
      const response = await registerAPI(name, email, pass);

      if (response && response.token) {
        localStorage.setItem('auth_token', response.token);
        const fullUser: User = { ...response.user, token: response.token };
        setUser(fullUser);
        localStorage.setItem('user_data', JSON.stringify(fullUser));
        await refreshMe();
      }
    } catch (err: any) {
      setError(err.message || 'রেজিস্ট্রেশন ব্যর্থ হয়েছে।');
    } finally {
      setAuthSubmitting(false);
    }
  }, [refreshMe]);

  return {
    user,
    authLoading,
    authSubmitting,
    error,
    login,
    register,
    logout,
    refreshMe
  };
};
