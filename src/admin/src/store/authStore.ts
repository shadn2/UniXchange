import { create } from "zustand";
import { persist } from "zustand/middleware";
import { authApi } from "@/lib/api";

export interface AdminUser {
  id: string;
  email: string;
  fullName: string;
  role: "ADMIN" | "MODERATOR";
  profileImageUrl?: string;
  createdAt?: string;
}

interface AuthState {
  user: AdminUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  checkAuth: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      login: async (email: string, password: string) => {
        set({ isLoading: true, error: null });
        try {
          const response = await authApi.login(email, password);
          if (response.success && response.data) {
            const { user, accessToken } = response.data;
            
            // Verify user has admin/moderator role
            if (user.role !== "ADMIN" && user.role !== "MODERATOR") {
              set({
                isLoading: false,
                error: "Access denied. Admin or moderator role required.",
              });
              return false;
            }

            localStorage.setItem("adminToken", accessToken);
            localStorage.setItem("adminUser", JSON.stringify(user));
            
            set({
              user,
              token: accessToken,
              isAuthenticated: true,
              isLoading: false,
              error: null,
            });
            return true;
          }
          set({
            isLoading: false,
            error: response.message || "Login failed",
          });
          return false;
        } catch (error: any) {
          const message = error.response?.data?.message || "Login failed";
          set({
            isLoading: false,
            error: message,
          });
          return false;
        }
      },

      logout: () => {
        localStorage.removeItem("adminToken");
        localStorage.removeItem("adminUser");
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          error: null,
        });
      },

      checkAuth: async () => {
        const token = localStorage.getItem("adminToken");
        const userStr = localStorage.getItem("adminUser");

        if (!token || !userStr) {
          set({ isAuthenticated: false, user: null, token: null });
          return;
        }

        try {
          const user = JSON.parse(userStr);
          set({ user, token, isAuthenticated: true });
          
          // Verify token is still valid
          const response = await authApi.me();
          if (response.success && response.data) {
            set({ user: response.data });
          }
        } catch {
          // Token invalid, clear auth
          localStorage.removeItem("adminToken");
          localStorage.removeItem("adminUser");
          set({ isAuthenticated: false, user: null, token: null });
        }
      },

      clearError: () => set({ error: null }),
    }),
    {
      name: "admin-auth",
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
