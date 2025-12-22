import axios, { AxiosInstance } from 'axios'

// Mock axios
jest.mock('axios', () => {
  const mockAxios: Record<string, unknown> = {
    create: jest.fn((): Record<string, unknown> => mockAxios),
    interceptors: {
      request: { use: jest.fn() },
      response: { use: jest.fn() },
    },
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    patch: jest.fn(),
    delete: jest.fn(),
  }
  return mockAxios
})

const mockedAxios = axios as jest.Mocked<typeof axios>

describe('API Functions', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('authApi', () => {
    it('should call login endpoint with correct data', async () => {
      // Import after mock setup
      const { authApi } = await import('../lib/api')
      
      mockedAxios.post.mockResolvedValueOnce({
        data: {
          success: true,
          data: {
            user: { id: '1', email: 'admin@test.com' },
            accessToken: 'token',
          },
        },
      })

      const result = await authApi.login('admin@test.com', 'password123')

      expect(mockedAxios.post).toHaveBeenCalledWith('/admin/login', {
        email: 'admin@test.com',
        password: 'password123',
      })
      expect(result.success).toBe(true)
    })

    it('should call me endpoint', async () => {
      const { authApi } = await import('../lib/api')
      
      mockedAxios.get.mockResolvedValueOnce({
        data: {
          success: true,
          data: { id: '1', email: 'admin@test.com', role: 'ADMIN' },
        },
      })

      const result = await authApi.me()

      expect(mockedAxios.get).toHaveBeenCalledWith('/admin/me')
      expect(result.success).toBe(true)
    })
  })

  describe('reportsApi', () => {
    it('should fetch all reports', async () => {
      const { reportsApi } = await import('../lib/api')
      
      mockedAxios.get.mockResolvedValueOnce({
        data: {
          success: true,
          data: [{ id: '1', reason: 'spam' }],
        },
      })

      const result = await reportsApi.getAll()

      expect(mockedAxios.get).toHaveBeenCalledWith('/reports', { params: undefined })
      expect(result.success).toBe(true)
    })

    it('should fetch reports with filters', async () => {
      const { reportsApi } = await import('../lib/api')
      
      mockedAxios.get.mockResolvedValueOnce({
        data: { success: true, data: [] },
      })

      await reportsApi.getAll({ status: 'PENDING', page: 1, limit: 10 })

      expect(mockedAxios.get).toHaveBeenCalledWith('/reports', {
        params: { status: 'PENDING', page: 1, limit: 10 },
      })
    })

    it('should update report status', async () => {
      const { reportsApi } = await import('../lib/api')
      
      mockedAxios.patch.mockResolvedValueOnce({
        data: { success: true },
      })

      await reportsApi.updateStatus('report-1', 'RESOLVED', 'Action taken')

      expect(mockedAxios.patch).toHaveBeenCalledWith('/reports/report-1', {
        status: 'RESOLVED',
        adminNotes: 'Action taken',
      })
    })
  })

  describe('usersApi', () => {
    it('should fetch all users', async () => {
      const { usersApi } = await import('../lib/api')
      
      mockedAxios.get.mockResolvedValueOnce({
        data: {
          success: true,
          data: [{ id: '1', fullName: 'Test User' }],
        },
      })

      const result = await usersApi.getAll()

      expect(mockedAxios.get).toHaveBeenCalledWith('/admin/users', { params: undefined })
      expect(result.success).toBe(true)
    })

    it('should search users', async () => {
      const { usersApi } = await import('../lib/api')
      
      mockedAxios.get.mockResolvedValueOnce({
        data: { success: true, data: [] },
      })

      await usersApi.search('john')

      expect(mockedAxios.get).toHaveBeenCalledWith('/admin/users/search', {
        params: { q: 'john' },
      })
    })

    it('should update user role', async () => {
      const { usersApi } = await import('../lib/api')
      
      mockedAxios.patch.mockResolvedValueOnce({
        data: { success: true },
      })

      await usersApi.updateRole('user-1', 'MODERATOR')

      expect(mockedAxios.patch).toHaveBeenCalledWith('/admin/admins/user-1/role', {
        role: 'MODERATOR',
      })
    })
  })

  describe('adminApi', () => {
    it('should fetch all admins', async () => {
      const { adminApi } = await import('../lib/api')
      
      mockedAxios.get.mockResolvedValueOnce({
        data: {
          success: true,
          data: [{ id: '1', fullName: 'Admin User', role: 'ADMIN' }],
        },
      })

      const result = await adminApi.getAll()

      expect(mockedAxios.get).toHaveBeenCalledWith('/admin/admins')
      expect(result.success).toBe(true)
    })

    it('should create new admin', async () => {
      const { adminApi } = await import('../lib/api')
      
      mockedAxios.post.mockResolvedValueOnce({
        data: { success: true },
      })

      const newAdmin = {
        email: 'newadmin@test.com',
        fullName: 'New Admin',
        role: 'MODERATOR',
        password: 'password123',
      }

      await adminApi.create(newAdmin)

      expect(mockedAxios.post).toHaveBeenCalledWith('/admin/admins', newAdmin)
    })

    it('should delete admin', async () => {
      const { adminApi } = await import('../lib/api')
      
      mockedAxios.delete.mockResolvedValueOnce({
        data: { success: true },
      })

      await adminApi.delete('admin-1')

      expect(mockedAxios.delete).toHaveBeenCalledWith('/admin/admins/admin-1')
    })
  })

  describe('listingsApi', () => {
    it('should fetch all listings', async () => {
      const { listingsApi } = await import('../lib/api')
      
      mockedAxios.get.mockResolvedValueOnce({
        data: {
          success: true,
          data: [{ id: '1', title: 'Test Listing' }],
        },
      })

      const result = await listingsApi.getAll()

      expect(mockedAxios.get).toHaveBeenCalledWith('/admin/listings', { params: undefined })
      expect(result.success).toBe(true)
    })

    it('should update listing status', async () => {
      const { listingsApi } = await import('../lib/api')
      
      mockedAxios.patch.mockResolvedValueOnce({
        data: { success: true },
      })

      await listingsApi.updateStatus('listing-1', 'HIDDEN')

      expect(mockedAxios.patch).toHaveBeenCalledWith('/admin/listings/listing-1', {
        status: 'HIDDEN',
      })
    })

    it('should delete listing', async () => {
      const { listingsApi } = await import('../lib/api')
      
      mockedAxios.delete.mockResolvedValueOnce({
        data: { success: true },
      })

      await listingsApi.delete('listing-1')

      expect(mockedAxios.delete).toHaveBeenCalledWith('/admin/listings/listing-1')
    })
  })

  describe('statsApi', () => {
    it('should fetch dashboard stats', async () => {
      const { statsApi } = await import('../lib/api')
      
      mockedAxios.get.mockResolvedValueOnce({
        data: {
          success: true,
          data: {
            users: { total: 100 },
            listings: { total: 50 },
          },
        },
      })

      const result = await statsApi.getDashboard()

      expect(mockedAxios.get).toHaveBeenCalledWith('/admin/stats/dashboard')
      expect(result.success).toBe(true)
    })

    it('should fetch analytics with period', async () => {
      const { statsApi } = await import('../lib/api')
      
      mockedAxios.get.mockResolvedValueOnce({
        data: { success: true, data: {} },
      })

      await statsApi.getAnalytics(30)

      expect(mockedAxios.get).toHaveBeenCalledWith('/admin/stats/analytics', {
        params: { period: 30 },
      })
    })
  })

  describe('settingsApi', () => {
    it('should update settings', async () => {
      const { settingsApi } = await import('../lib/api')
      
      mockedAxios.put.mockResolvedValueOnce({
        data: { success: true },
      })

      await settingsApi.update({ fullName: 'Updated Name' })

      expect(mockedAxios.put).toHaveBeenCalledWith('/admin/settings', {
        fullName: 'Updated Name',
      })
    })

    it('should change password', async () => {
      const { settingsApi } = await import('../lib/api')
      
      mockedAxios.put.mockResolvedValueOnce({
        data: { success: true },
      })

      await settingsApi.changePassword('oldpass', 'newpass')

      expect(mockedAxios.put).toHaveBeenCalledWith('/admin/settings/password', {
        currentPassword: 'oldpass',
        newPassword: 'newpass',
      })
    })
  })
})
