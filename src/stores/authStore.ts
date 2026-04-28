import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '@/types';
import apiClient from '@/api/client';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  devOtpCode: string | null;
  businessName: string | null;

  login: (phone: string, password: string) => Promise<void>;
  register: (name: string, phone: string, password: string, businessId: string) => Promise<void>;
  verifyOtp: (phone: string, code: string) => Promise<void>;
  resendOtp: (phone: string) => Promise<void>;
  logout: () => void;
  setTokens: (accessToken: string, refreshToken: string) => void;
  fetchBusinessName: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      devOtpCode: null,
      businessName: null,

      login: async (phone: string, password: string) => {
        const { data } = await apiClient.post('/auth/login', { phone, password });
        set({
          user: data.user,
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
          isAuthenticated: true,
        });
        try {
          const biz = await apiClient.get('/businesses/me');
          set({ businessName: biz.data.name ?? null });
        } catch { /* ignore */ }
      },

      register: async (name: string, phone: string, password: string, businessId: string) => {
        const { data } = await apiClient.post('/auth/register', {
          name,
          phone,
          password,
          businessId,
        });
        set({
          user: data.user,
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
          isAuthenticated: true,
          devOtpCode: data.otpCode ?? null,
        });
        try {
          const biz = await apiClient.get('/businesses/me');
          set({ businessName: biz.data.name ?? null });
        } catch { /* ignore */ }
      },

      verifyOtp: async (phone: string, code: string) => {
        await apiClient.post('/auth/verify-otp', { phone, code });
        set((state) => ({
          user: state.user ? { ...state.user, isVerified: true } : null,
          devOtpCode: null,
        }));
      },

      resendOtp: async (phone: string) => {
        const { data } = await apiClient.post('/auth/resend-otp', { phone });
        set({ devOtpCode: data.otpCode ?? null });
      },

      logout: () => {
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
          devOtpCode: null,
          businessName: null,
        });
      },

      fetchBusinessName: async () => {
        try {
          const biz = await apiClient.get('/businesses/me');
          set({ businessName: biz.data.name ?? null });
        } catch { /* ignore */ }
      },

      setTokens: (accessToken: string, refreshToken: string) => {
        set({ accessToken, refreshToken });
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
        businessName: state.businessName,
      }),
    },
  ),
);
