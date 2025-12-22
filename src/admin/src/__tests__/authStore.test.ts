import { useAuthStore, AdminUser } from '../store/authStore'
import { act } from '@testing-library/react'
import { authApi } from '@/lib/api'

// Mock the auth API
jest.mock('@/lib/api', () => ({
  authApi: {
    login: jest.fn(),
    me: jest.fn(),
  },
}))

const mockedAuthApi = authApi as jest.Mocked<typeof authApi>

// Mock localStorage
const mockLocalStorage: Record<string, string> = {}
beforeEach(() => {
  jest.clearAllMocks()
  Object.keys(mockLocalStorage).forEach(key => delete mockLocalStorage[key])
  
  Storage.prototype.getItem = jest.fn((key: string) => mockLocalStorage[key] || null)
  Storage.prototype.setItem = jest.fn((key: string, value: string) => {
    mockLocalStorage[key] = value
  })
  Storage.prototype.removeItem = jest.fn((key: string) => {
    delete mockLocalStorage[key]
  })
})

describe('AuthStore', () => {
  beforeEach(() => {
    // Reset store state
    useAuthStore.setState({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,
    })
  })

  describe('login', () => {
    it('sets user, token and authentication state on successful login', async () => {
      const user: AdminUser = {
        id: '1',
        email: 'admin@test.com',
        fullName: 'Admin User',
        role: 'ADMIN',
      }
      const token = 'test-token'

      mockedAuthApi.login.mockResolvedValue({
        success: true,
        data: { user, accessToken: token },
      })

      let result: boolean = false
      await act(async () => {
        result = await useAuthStore.getState().login('admin@test.com', 'password')
      })

      const state = useAuthStore.getState()
      expect(result).toBe(true)
      expect(state.user).toEqual(user)
      expect(state.token).toBe(token)
      expect(state.isAuthenticated).toBe(true)
      expect(state.isLoading).toBe(false)
      expect(state.error).toBeNull()
    })

    it('stores token in localStorage on successful login', async () => {
      const user: AdminUser = {
        id: '1',
        email: 'admin@test.com',
        fullName: 'Admin User',
        role: 'ADMIN',
      }
      const token = 'test-token'

      mockedAuthApi.login.mockResolvedValue({
        success: true,
        data: { user, accessToken: token },
      })

      await act(async () => {
        await useAuthStore.getState().login('admin@test.com', 'password')
      })

      expect(localStorage.setItem).toHaveBeenCalledWith('adminToken', token)
      expect(localStorage.setItem).toHaveBeenCalledWith('adminUser', JSON.stringify(user))
    })

    it('rejects non-admin/moderator roles', async () => {
      const user = {
        id: '1',
        email: 'student@test.com',
        fullName: 'Student User',
        role: 'STUDENT',
      }

      mockedAuthApi.login.mockResolvedValue({
        success: true,
        data: { user, accessToken: 'token' },
      })

      let result: boolean = false
      await act(async () => {
        result = await useAuthStore.getState().login('student@test.com', 'password')
      })

      const state = useAuthStore.getState()
      expect(result).toBe(false)
      expect(state.isAuthenticated).toBe(false)
      expect(state.error).toBe('Access denied. Admin or moderator role required.')
    })

    it('handles login failure', async () => {
      mockedAuthApi.login.mockResolvedValue({
        success: false,
        message: 'Invalid credentials',
      })

      let result: boolean = false
      await act(async () => {
        result = await useAuthStore.getState().login('admin@test.com', 'wrong')
      })

      const state = useAuthStore.getState()
      expect(result).toBe(false)
      expect(state.isAuthenticated).toBe(false)
      expect(state.error).toBe('Invalid credentials')
    })

    it('handles login error', async () => {
      mockedAuthApi.login.mockRejectedValue({
        response: { data: { message: 'Server error' } },
      })

      let result: boolean = false
      await act(async () => {
        result = await useAuthStore.getState().login('admin@test.com', 'password')
      })

      const state = useAuthStore.getState()
      expect(result).toBe(false)
      expect(state.error).toBe('Server error')
    })
  })

  describe('logout', () => {
    it('clears user, token and authentication state', async () => {
      const user: AdminUser = {
        id: '1',
        email: 'admin@test.com',
        fullName: 'Admin User',
        role: 'ADMIN',
      }

      // Set initial authenticated state
      useAuthStore.setState({
        user,
        token: 'test-token',
        isAuthenticated: true,
        isLoading: false,
        error: null,
      })

      act(() => {
        useAuthStore.getState().logout()
      })

      const state = useAuthStore.getState()
      expect(state.user).toBeNull()
      expect(state.token).toBeNull()
      expect(state.isAuthenticated).toBe(false)
    })

    it('removes token from localStorage', () => {
      act(() => {
        useAuthStore.getState().logout()
      })

      expect(localStorage.removeItem).toHaveBeenCalledWith('adminToken')
      expect(localStorage.removeItem).toHaveBeenCalledWith('adminUser')
    })
  })

  describe('checkAuth', () => {
    it('restores auth state from localStorage', async () => {
      const user: AdminUser = {
        id: '1',
        email: 'admin@test.com',
        fullName: 'Admin User',
        role: 'ADMIN',
      }

      mockLocalStorage['adminToken'] = 'test-token'
      mockLocalStorage['adminUser'] = JSON.stringify(user)

      mockedAuthApi.me.mockResolvedValue({
        success: true,
        data: user,
      })

      await act(async () => {
        await useAuthStore.getState().checkAuth()
      })

      const state = useAuthStore.getState()
      expect(state.isAuthenticated).toBe(true)
      expect(state.user).toEqual(user)
    })

    it('clears auth state when no token in localStorage', async () => {
      await act(async () => {
        await useAuthStore.getState().checkAuth()
      })

      const state = useAuthStore.getState()
      expect(state.isAuthenticated).toBe(false)
      expect(state.user).toBeNull()
    })

    it('clears auth state when token is invalid', async () => {
      const user: AdminUser = {
        id: '1',
        email: 'admin@test.com',
        fullName: 'Admin User',
        role: 'ADMIN',
      }

      mockLocalStorage['adminToken'] = 'invalid-token'
      mockLocalStorage['adminUser'] = JSON.stringify(user)

      mockedAuthApi.me.mockRejectedValue(new Error('Invalid token'))

      await act(async () => {
        await useAuthStore.getState().checkAuth()
      })

      const state = useAuthStore.getState()
      expect(state.isAuthenticated).toBe(false)
      expect(state.user).toBeNull()
      expect(localStorage.removeItem).toHaveBeenCalledWith('adminToken')
      expect(localStorage.removeItem).toHaveBeenCalledWith('adminUser')
    })
  })

  describe('clearError', () => {
    it('clears the error state', () => {
      useAuthStore.setState({ error: 'Some error' })

      act(() => {
        useAuthStore.getState().clearError()
      })

      expect(useAuthStore.getState().error).toBeNull()
    })
  })

  describe('role checks', () => {
    it('allows ADMIN role access', async () => {
      const user: AdminUser = {
        id: '1',
        email: 'admin@test.com',
        fullName: 'Admin User',
        role: 'ADMIN',
      }

      mockedAuthApi.login.mockResolvedValue({
        success: true,
        data: { user, accessToken: 'token' },
      })

      let result: boolean = false
      await act(async () => {
        result = await useAuthStore.getState().login('admin@test.com', 'password')
      })

      expect(result).toBe(true)
      expect(useAuthStore.getState().user?.role).toBe('ADMIN')
    })

    it('allows MODERATOR role access', async () => {
      const user: AdminUser = {
        id: '1',
        email: 'mod@test.com',
        fullName: 'Moderator User',
        role: 'MODERATOR',
      }

      mockedAuthApi.login.mockResolvedValue({
        success: true,
        data: { user, accessToken: 'token' },
      })

      let result: boolean = false
      await act(async () => {
        result = await useAuthStore.getState().login('mod@test.com', 'password')
      })

      expect(result).toBe(true)
      expect(useAuthStore.getState().user?.role).toBe('MODERATOR')
    })
  })
})
