import { create } from 'zustand';
import { getAccessToken } from '../api/client';
import * as authAPI from '../api/auth';
import socketService from '../services/socketService';

interface User {
  id: string;
  email: string;
  fullName: string;
  verified: boolean;
  profileImageUrl?: string | null;
  bio?: string | null;
  university?: string | null;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  
  // Actions
  setUser: (user: User | null) => void;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  
  setUser: (user) => set({ user, isAuthenticated: !!user }),
  
  login: async (email, password) => {
    const response = await authAPI.login({ email, password });
    set({ user: response.user, isAuthenticated: true });
    
    // Reconnect socket with new auth token
    await socketService.reconnect();
  },
  
  logout: async () => {
    await authAPI.logout();
    socketService.disconnect();
    set({ user: null, isAuthenticated: false });
  },
  
  checkAuth: async () => {
    try {
      const token = await getAccessToken();
      if (token) {
        const user = await authAPI.getCurrentUser();
        set({ user, isAuthenticated: true, isLoading: false });
        
        // Reconnect socket with existing token
        await socketService.reconnect();
      } else {
        set({ user: null, isAuthenticated: false, isLoading: false });
      }
    } catch (error) {
      set({ user: null, isAuthenticated: false, isLoading: false });
    }
  },
}));
