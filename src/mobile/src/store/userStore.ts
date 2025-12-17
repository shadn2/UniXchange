import { create } from 'zustand';
import * as userAPI from '../api/user';
import type { UserProfile, UserStats } from '../api/user';

interface UserState {
  profile: UserProfile | null;
  stats: UserStats | null;
  isLoading: boolean;
  
  // Actions
  fetchProfile: () => Promise<void>;
  updateProfile: (data: userAPI.UpdateProfileData) => Promise<void>;
  clearProfile: () => void;
}

export const useUserStore = create<UserState>((set) => ({
  profile: null,
  stats: null,
  isLoading: false,
  
  fetchProfile: async () => {
    set({ isLoading: true });
    try {
      const { user, stats } = await userAPI.getMyProfile();
      set({ profile: user, stats, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },
  
  updateProfile: async (data) => {
    set({ isLoading: true });
    try {
      const updatedUser = await userAPI.updateMyProfile(data);
      set({ profile: updatedUser, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },
  
  clearProfile: () => set({ profile: null, stats: null }),
}));
