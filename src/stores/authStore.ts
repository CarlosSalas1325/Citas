import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, GoogleBusinessPrompt } from '@/types';
import apiClient from '@/api/client';

/**
 * Signing in with Google either lands a session or comes back asking which business to use
 * (the person has no account yet, or has one in several businesses).
 */
export type GoogleLoginResult =
  | { status: 'authenticated'; user: User }
  | { status: 'needs-business'; prompt: GoogleBusinessPrompt };

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  devOtpCode: string | null;
  businessName: string | null;

  login: (phone: string, password: string) => Promise<void>;
  register: (name: string, phone: string, password: string, businessId: string) => Promise<void>;
  loginWithGoogle: (credential: string, businessId?: string) => Promise<GoogleLoginResult>;
  completeProfile: (phone: string) => Promise<void>;
  verifyOtp: (phone: string, code: string) => Promise<void>;
  resendOtp: (phone: string) => Promise<void>;
  logout: () => void;
  /** Adopts a session minted elsewhere (business signup), same shape as a login. */
  setSession: (user: User, accessToken: string, refreshToken: string) => void;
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

      loginWithGoogle: async (credential: string, businessId?: string) => {
        const { data } = await apiClient.post('/auth/google', {
          credential,
          ...(businessId ? { businessId } : {}),
        });

        // The server answers with the business choices instead of a session when it cannot
        // tell which business this Google identity belongs to.
        if (data.needsBusiness) {
          return { status: 'needs-business' as const, prompt: data as GoogleBusinessPrompt };
        }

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

        return { status: 'authenticated' as const, user: data.user as User };
      },

      completeProfile: async (phone: string) => {
        const { data } = await apiClient.patch('/auth/complete-profile', { phone });
        set({ user: data.user });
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

      setSession: (user: User, accessToken: string, refreshToken: string) => {
        set({ user, accessToken, refreshToken, isAuthenticated: true });
        void apiClient
          .get('/businesses/me')
          .then((biz) => set({ businessName: biz.data.name ?? null }))
          .catch(() => { /* name is cosmetic; the session is already valid */ });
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
