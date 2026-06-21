"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import Cookies from "js-cookie";
import type { User } from "@/types";
import { authAPI } from "@/services/api";

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (data: Record<string, unknown>) => Promise<void>;
  logout: () => Promise<void>;
  fetchUser: () => Promise<void>;
  updateUser: (data: Partial<User>) => void;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      login: async (email, password) => {
        set({ isLoading: true, error: null });
        try {
          const res = await authAPI.login({ email, password });
          // BUG FIX: backend returns { data: { accessToken, refreshToken, user } }
          const { accessToken, refreshToken, user } = res.data.data;
          Cookies.set("accessToken", accessToken, { expires: 1 });
          Cookies.set("refreshToken", refreshToken, { expires: 7 });
          set({ user, isAuthenticated: true, isLoading: false, error: null });
        } catch (err: unknown) {
          const message =
            (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
            "Login failed. Please check your email and password.";
          set({ error: message, isLoading: false });
          throw err;
        }
      },

      register: async (data) => {
        set({ isLoading: true, error: null });
        try {
          const res = await authAPI.register(data);
          // BUG FIX: backend now returns tokens on register too
          const { accessToken, refreshToken, user } = res.data.data;
          Cookies.set("accessToken", accessToken, { expires: 1 });
          Cookies.set("refreshToken", refreshToken, { expires: 7 });
          set({ user, isAuthenticated: true, isLoading: false, error: null });
        } catch (err: unknown) {
          const message =
            (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
            "Registration failed. Please try again.";
          set({ error: message, isLoading: false });
          throw err;
        }
      },

      logout: async () => {
        try {
          await authAPI.logout();
        } catch {
          // Ignore logout API errors
        } finally {
          Cookies.remove("accessToken");
          Cookies.remove("refreshToken");
          set({ user: null, isAuthenticated: false, error: null });
        }
      },

      fetchUser: async () => {
        const token = Cookies.get("accessToken");
        if (!token) {
          set({ user: null, isAuthenticated: false });
          return;
        }
        try {
          const res = await authAPI.me();
          set({ user: res.data.data, isAuthenticated: true });
        } catch {
          Cookies.remove("accessToken");
          Cookies.remove("refreshToken");
          set({ user: null, isAuthenticated: false });
        }
      },

      updateUser: (data) => {
        const current = get().user;
        if (current) {
          set({ user: { ...current, ...data } });
        }
      },

      clearError: () => set({ error: null }),
    }),
    {
      name: "auth-storage",
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
