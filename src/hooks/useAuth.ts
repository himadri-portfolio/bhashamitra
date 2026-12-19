import { useState, useEffect, useCallback } from 'react';
// Firebase ইম্পোর্টগুলো সরিয়ে ফেলা হয়েছে
// আপনার API সার্ভিস থেকে ফাংশন ইম্পোর্ট করা হচ্ছে (যা আমরা পরে api.ts এ সেট করব)
import { loginUser as loginAPI, registerUser as registerAPI, getMe as getMeAPI } from '@/services/api';
import { User } from '@/types'; // User টাইপটি types ফোল্ডার থেকে আসবে

export const useAuth = () => {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
      console.error("Refresh failed", e);
      logout();
    }
  }, []);

  // ১. অ্যাপ লোড হওয়ার সময় চেক করা ইউজার আগে থেকেই লগইন আছে কিনা
  useEffect(() => {
    const checkLoginStatus = async () => {
      try {
        const storedToken = localStorage.getItem('auth_token');
        if (storedToken) {
          await refreshMe();
        }
      } catch (e) {
        console.error("Auto login failed", e);
        logout();
      } finally {
        setAuthLoading(false);
      }
    };

    checkLoginStatus();
  }, []);

  // ২. লগইন ফাংশন (ইমেইল এবং পাসওয়ার্ড দিয়ে)
  const login = useCallback(async (email: string, pass: string) => {
    setError(null);
    setAuthLoading(true);

    try {
      const response = await loginAPI(email, pass);

      if (response && response.token) {
        localStorage.setItem('auth_token', response.token);
        // Sync full info including plan
        await refreshMe();
      } else {
        setError("লগইন রেসপন্স সঠিক নয়।");
      }
    } catch (err: any) {
      console.error("Login Error:", err);
      setError(err.message || "লগইন ব্যর্থ হয়েছে। ইমেইল বা পাসওয়ার্ড চেক করুন।");
    } finally {
      setAuthLoading(false);
    }
  }, [refreshMe]);

  // ৩. রেজিস্টার ফাংশন (নতুন ইউজার তৈরির জন্য)
  const register = useCallback(async (name: string, email: string, pass: string) => {
    setError(null);
    setAuthLoading(true);

    try {
      const response = await registerAPI(name, email, pass);

      if (response && response.token) {
        localStorage.setItem('auth_token', response.token);
        await refreshMe();
      }
    } catch (err: any) {
      setError(err.message || "রেজিস্ট্রেশন ব্যর্থ হয়েছে।");
    } finally {
      setAuthLoading(false);
    }
  }, [refreshMe]);

  // ৪. লগআউট ফাংশন
  const logout = useCallback(() => {
    try {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('user_data');
      setUser(null);
    } catch (err) {
      console.error("Logout Failed", err);
    }
  }, []);

  return {
    user,
    authLoading,
    error,
    login,
    register,
    logout,
    refreshMe
  };
};