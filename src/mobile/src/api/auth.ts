import apiClient, { storeTokens, clearTokens, getRefreshToken } from './client';

export interface RegisterData {
  email: string;
  password: string;
  name: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface VerifyOTPData {
  email: string;
  otp: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    fullName: string;
    verified: boolean;
  };
}

/**
 * Get allowed email domains
 */
export const getAllowedDomains = async () => {
  const response = await apiClient.get('/auth/allowed-domains');
  return response;
};

/**
 * Register a new user
 */
export const register = async (data: RegisterData) => {
  const response = await apiClient.post('/auth/register', data);
  return response.data;
};

/**
 * Verify email with OTP
 */
export const verifyEmail = async (data: VerifyOTPData): Promise<AuthResponse> => {
  const response = await apiClient.post('/auth/verify-email', data);
  const { accessToken, refreshToken } = response.data;
  
  // Store tokens
  await storeTokens(accessToken, refreshToken);
  
  return response.data;
};

/**
 * Resend OTP
 */
export const resendOTP = async (data: { email: string }) => {
  const response = await apiClient.post('/auth/resend-otp', data);
  return response.data;
};

/**
 * Login
 */
export const login = async (data: LoginData): Promise<AuthResponse> => {
  const response = await apiClient.post('/auth/login', data);
  const { accessToken, refreshToken } = response.data;
  
  // Store tokens
  await storeTokens(accessToken, refreshToken);
  
  return response.data;
};

/**
 * Logout
 */
export const logout = async () => {
  try {
    const refreshToken = await getRefreshToken();
    await apiClient.post('/auth/logout', { refreshToken });
  } finally {
    // Clear tokens regardless of API response
    await clearTokens();
  }
};

/**
 * Get current user
 */
export const getCurrentUser = async () => {
  const response = await apiClient.get('/auth/me');
  return response.data.user;
};
