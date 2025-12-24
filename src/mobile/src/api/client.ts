import axios from 'axios';
import { Platform, Alert } from 'react-native';
import * as SecureStore from 'expo-secure-store';

// Base API URL - Android emulator uses 10.0.2.2 to access host machine's localhost
const getApiBaseUrl = () => {
  if (Platform.OS === 'android') {
    // Check if running on physical device or emulator
    // Physical device: use your computer's IP address
    // Emulator: use 10.0.2.2
    
    // TODO: Replace with your computer's IP address for physical device testing
    // Run 'ipconfig' in PowerShell and find your IPv4 Address
    const COMPUTER_IP = '192.168.0.145'; // <-- REPLACE THIS with your actual IP
    
    // Auto-detect: If you're running on emulator, it will use 10.0.2.2
    // For physical device, it will use your computer's IP
    return __DEV__ && Platform.constants?.Serial?.startsWith('emulator')
      ? 'http://10.0.2.2:3000/api/v1'
      : `http://${COMPUTER_IP}:3000/api/v1`;
  }
  // For iOS simulator and web
  return 'http://localhost:3000/api/v1';
};

const API_BASE_URL = getApiBaseUrl();

// Create axios instance
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Token storage keys
const ACCESS_TOKEN_KEY = 'access_token';
const REFRESH_TOKEN_KEY = 'refresh_token';

// In-memory storage for web (fallback)
let webTokens: { accessToken: string | null; refreshToken: string | null } = {
  accessToken: null,
  refreshToken: null,
};

/**
 * Check if we can use SecureStore (only works on native)
 */
const canUseSecureStore = Platform.OS !== 'web';

/**
 * Store tokens securely (uses SecureStore on native, localStorage on web)
 */
export const storeTokens = async (accessToken: string, refreshToken: string) => {
  if (canUseSecureStore) {
    await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, accessToken);
    await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken);
  } else {
    // Web fallback - use localStorage
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    webTokens = { accessToken, refreshToken };
  }
};

/**
 * Get access token
 */
export const getAccessToken = async (): Promise<string | null> => {
  if (canUseSecureStore) {
    return await SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
  } else {
    // Web fallback
    return localStorage.getItem(ACCESS_TOKEN_KEY) || webTokens.accessToken;
  }
};

/**
 * Get refresh token
 */
export const getRefreshToken = async (): Promise<string | null> => {
  if (canUseSecureStore) {
    return await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
  } else {
    // Web fallback
    return localStorage.getItem(REFRESH_TOKEN_KEY) || webTokens.refreshToken;
  }
};

/**
 * Clear all tokens (logout)
 */
export const clearTokens = async () => {
  if (canUseSecureStore) {
    await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
    await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
  } else {
    // Web fallback
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    webTokens = { accessToken: null, refreshToken: null };
  }
};

// Request interceptor to add auth token
apiClient.interceptors.request.use(
  async (config) => {
    const token = await getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle token refresh
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // If 401 and we haven't retried yet, try to refresh token
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = await getRefreshToken();
        if (!refreshToken) {
          // No refresh token, user needs to login
          console.log('No refresh token available - clearing auth');
          await clearTokens();
          
          // Show alert and reload app
          Alert.alert(
            'Session Expired',
            'Your session has expired. Please login again.',
            [
              {
                text: 'OK',
                onPress: () => {
                  // Clear auth and force app to show login screen
                  if (typeof window !== 'undefined' && window.location) {
                    window.location.reload();
                  }
                }
              }
            ]
          );
          throw new Error('Session expired. Please login again.');
        }

        // Try to refresh the access token
        console.log('Attempting to refresh access token...');
        const response = await axios.post(`${API_BASE_URL}/auth/refresh`, {
          refreshToken,
        });

        const { accessToken } = response.data;
        // Store the new access token using our helper function
        await storeTokens(accessToken, refreshToken);
        console.log('Access token refreshed successfully');

        // Retry the original request with new token
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        // Refresh failed, clear tokens and show alert
        console.error('Token refresh failed:', refreshError);
        await clearTokens();
        
        Alert.alert(
          'Session Expired',
          'Your session has expired. Please login again.',
          [
            {
              text: 'OK',
              onPress: () => {
                // Force app to show login screen
                if (typeof window !== 'undefined' && window.location) {
                  window.location.reload();
                }
              }
            }
          ]
        );
        throw new Error('Session expired. Please login again.');
      }
    }

    return Promise.reject(error);
  }
);

export default apiClient;
