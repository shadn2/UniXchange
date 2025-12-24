import apiClient from './client';

export interface UpdateProfileData {
  fullName?: string;
  bio?: string;
  personality?: string;
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  bio?: string;
  personality?: string;
  profileImageUrl?: string;
  reputationScore: string;
  verified: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface UserStats {
  listingsCount: number;
  ratingsCount: number;
  averageRating: number | null;
  soldCount: number;
  unreadMessagesCount: number;
}

/**
 * Get user profile by ID
 */
export const getUserProfile = async (userId: string) => {
  const response = await apiClient.get(`/users/${userId}`);
  return {
    user: response.data.user as UserProfile,
    stats: response.data.stats as UserStats,
  };
};

/**
 * Get my profile
 */
export const getMyProfile = async () => {
  const response = await apiClient.get('/users/me');
  return {
    user: response.data.user as UserProfile,
    stats: response.data.stats as UserStats,
  };
};

/**
 * Update my profile
 */
export const updateMyProfile = async (data: UpdateProfileData) => {
  const response = await apiClient.put('/users/me', data);
  return response.data.user as UserProfile;
};
