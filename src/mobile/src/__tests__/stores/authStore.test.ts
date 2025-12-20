import { renderHook, act } from '@testing-library/react-native';
import { useAuthStore } from '../../store/authStore';
import * as authAPI from '../../api/auth';
import { getAccessToken } from '../../api/client';

// Mock the API modules
jest.mock('../../api/auth');
jest.mock('../../api/client');

const mockAuthAPI = authAPI as jest.Mocked<typeof authAPI>;
const mockGetAccessToken = getAccessToken as jest.MockedFunction<typeof getAccessToken>;

describe('authStore', () => {
  beforeEach(() => {
    // Reset the store state before each test
    const { result } = renderHook(() => useAuthStore());
    act(() => {
      result.current.setUser(null);
    });
    jest.clearAllMocks();
  });

  describe('Initial State', () => {
    it('should have correct initial state', () => {
      const { result } = renderHook(() => useAuthStore());
      
      expect(result.current.user).toBeNull();
      expect(result.current.isAuthenticated).toBe(false);
      expect(result.current.isLoading).toBe(true);
    });
  });

  describe('setUser', () => {
    it('should set user and mark as authenticated', () => {
      const { result } = renderHook(() => useAuthStore());
      const mockUser = {
        id: '1',
        email: 'test@dcu.ie',
        fullName: 'Test User',
        verified: true,
      };

      act(() => {
        result.current.setUser(mockUser);
      });

      expect(result.current.user).toEqual(mockUser);
      expect(result.current.isAuthenticated).toBe(true);
    });

    it('should clear user and mark as unauthenticated when passing null', () => {
      const { result } = renderHook(() => useAuthStore());
      
      act(() => {
        result.current.setUser(null);
      });

      expect(result.current.user).toBeNull();
      expect(result.current.isAuthenticated).toBe(false);
    });
  });

  describe('login', () => {
    it('should login successfully and set user', async () => {
      const mockUser = {
        id: '1',
        email: 'test@dcu.ie',
        fullName: 'Test User',
        verified: true,
      };

      mockAuthAPI.login.mockResolvedValue({
        user: mockUser,
        accessToken: 'mock-access-token',
        refreshToken: 'mock-refresh-token',
      });

      const { result } = renderHook(() => useAuthStore());

      await act(async () => {
        await result.current.login('test@dcu.ie', 'password123');
      });

      expect(mockAuthAPI.login).toHaveBeenCalledWith({
        email: 'test@dcu.ie',
        password: 'password123',
      });
      expect(result.current.user).toEqual(mockUser);
      expect(result.current.isAuthenticated).toBe(true);
    });

    it('should throw error when login fails', async () => {
      mockAuthAPI.login.mockRejectedValue(new Error('Invalid credentials'));

      const { result } = renderHook(() => useAuthStore());

      await expect(
        act(async () => {
          await result.current.login('test@dcu.ie', 'wrongpassword');
        })
      ).rejects.toThrow('Invalid credentials');
    });
  });

  describe('logout', () => {
    it('should logout successfully and clear user', async () => {
      mockAuthAPI.logout.mockResolvedValue(undefined);

      const { result } = renderHook(() => useAuthStore());

      // Set user first
      act(() => {
        result.current.setUser({
          id: '1',
          email: 'test@dcu.ie',
          fullName: 'Test User',
          verified: true,
        });
      });

      // Then logout
      await act(async () => {
        await result.current.logout();
      });

      expect(mockAuthAPI.logout).toHaveBeenCalled();
      expect(result.current.user).toBeNull();
      expect(result.current.isAuthenticated).toBe(false);
    });
  });

  describe('checkAuth', () => {
    it('should set user when token exists and user fetch succeeds', async () => {
      const mockUser = {
        id: '1',
        email: 'test@dcu.ie',
        fullName: 'Test User',
        verified: true,
      };

      mockGetAccessToken.mockResolvedValue('mock-token');
      mockAuthAPI.getCurrentUser.mockResolvedValue(mockUser);

      const { result } = renderHook(() => useAuthStore());

      await act(async () => {
        await result.current.checkAuth();
      });

      expect(mockGetAccessToken).toHaveBeenCalled();
      expect(mockAuthAPI.getCurrentUser).toHaveBeenCalled();
      expect(result.current.user).toEqual(mockUser);
      expect(result.current.isAuthenticated).toBe(true);
      expect(result.current.isLoading).toBe(false);
    });

    it('should clear user when no token exists', async () => {
      mockGetAccessToken.mockResolvedValue(null);

      const { result } = renderHook(() => useAuthStore());

      await act(async () => {
        await result.current.checkAuth();
      });

      expect(mockGetAccessToken).toHaveBeenCalled();
      expect(mockAuthAPI.getCurrentUser).not.toHaveBeenCalled();
      expect(result.current.user).toBeNull();
      expect(result.current.isAuthenticated).toBe(false);
      expect(result.current.isLoading).toBe(false);
    });

    it('should clear user when user fetch fails', async () => {
      mockGetAccessToken.mockResolvedValue('mock-token');
      mockAuthAPI.getCurrentUser.mockRejectedValue(new Error('Unauthorized'));

      const { result } = renderHook(() => useAuthStore());

      await act(async () => {
        await result.current.checkAuth();
      });

      expect(result.current.user).toBeNull();
      expect(result.current.isAuthenticated).toBe(false);
      expect(result.current.isLoading).toBe(false);
    });
  });
});
