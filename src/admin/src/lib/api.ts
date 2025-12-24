import axios from "axios";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api/v1";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("adminToken");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 || error.response?.status === 403) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("adminToken");
        localStorage.removeItem("adminUser");
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authApi = {
  login: async (email: string, password: string) => {
    const response = await api.post("/admin/login", { email, password });
    return response.data;
  },
  me: async () => {
    const response = await api.get("/admin/me");
    return response.data;
  },
  logout: async () => {
    // Clear tokens locally (backend logout is handled via refresh token invalidation)
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminUser");
    return { success: true };
  },
};

// Reports API (uses existing report routes with moderator access)
export const reportsApi = {
  getAll: async (params?: {
    status?: string;
    minRiskScore?: number;
    page?: number;
    limit?: number;
  }) => {
    const response = await api.get("/reports", { params });
    return response.data;
  },
  getById: async (id: string) => {
    const response = await api.get(`/reports/${id}`);
    return response.data;
  },
  updateStatus: async (id: string, status: string, adminNotes?: string) => {
    const response = await api.patch(`/reports/${id}`, { status, adminNotes });
    return response.data;
  },
  getStats: async () => {
    const response = await api.get("/reports/stats");
    return response.data;
  },
};

// Moderation API
export const moderationApi = {
  getActions: async (params?: { moderatorId?: string; action?: string; page?: number; limit?: number }) => {
    const response = await api.get("/admin/moderation/actions", { params });
    return response.data;
  },
  executeAction: async (data: {
    reportId: string;
    action: string;
    reason: string;
    notes?: string;
    duration?: number;
  }) => {
    const response = await api.post("/moderation/action", data);
    return response.data;
  },
  getUserHistory: async (userId: string) => {
    const response = await api.get(`/moderation/users/${userId}/history`);
    return response.data;
  },
  getStats: async () => {
    const response = await api.get("/moderation/stats");
    return response.data;
  },
};

// Users API
export const usersApi = {
  getAll: async (params?: {
    search?: string;
    role?: string;
    page?: number;
    limit?: number;
  }) => {
    const response = await api.get("/admin/users", { params });
    return response.data;
  },
  search: async (query: string) => {
    const response = await api.get("/admin/users/search", { params: { q: query } });
    return response.data;
  },
  getById: async (id: string) => {
    const response = await api.get(`/admin/users/${id}`);
    return response.data;
  },
  updateRole: async (id: string, role: string) => {
    const response = await api.patch(`/admin/admins/${id}/role`, { role });
    return response.data;
  },
  getModerationHistory: async (id: string) => {
    const response = await api.get(`/moderation/users/${id}/history`);
    return response.data;
  },
};

// Admin Management API
export const adminApi = {
  getAll: async () => {
    const response = await api.get("/admin/admins");
    return response.data;
  },
  create: async (data: { email: string; fullName: string; role: string; password: string }) => {
    const response = await api.post("/admin/admins", data);
    return response.data;
  },
  updateRole: async (id: string, role: string) => {
    const response = await api.patch(`/admin/admins/${id}/role`, { role });
    return response.data;
  },
  delete: async (id: string) => {
    const response = await api.delete(`/admin/admins/${id}`);
    return response.data;
  },
};

// Listings API (for moderation)
export const listingsApi = {
  getAll: async (params?: { search?: string; status?: string; page?: number; limit?: number }) => {
    const response = await api.get("/admin/listings", { params });
    return response.data;
  },
  updateStatus: async (id: string, status: string) => {
    const response = await api.patch(`/admin/listings/${id}`, { status });
    return response.data;
  },
  delete: async (id: string) => {
    const response = await api.delete(`/admin/listings/${id}`);
    return response.data;
  },
};

// Stats API
export const statsApi = {
  getDashboard: async () => {
    const response = await api.get("/admin/stats/dashboard");
    return response.data;
  },
  getAnalytics: async (period?: number) => {
    const response = await api.get("/admin/stats/analytics", { params: { period } });
    return response.data;
  },
};

// Settings API
export const settingsApi = {
  update: async (data: { fullName?: string; email?: string }) => {
    const response = await api.put("/admin/settings", data);
    return response.data;
  },
  changePassword: async (currentPassword: string, newPassword: string) => {
    const response = await api.put("/admin/settings/password", { currentPassword, newPassword });
    return response.data;
  },
};

// Meeting Locations API
export const meetingLocationsApi = {
  getAll: async () => {
    const response = await api.get("/meeting-locations/all");
    return response.data;
  },
  getActive: async () => {
    const response = await api.get("/meeting-locations");
    return response.data;
  },
  getById: async (id: string) => {
    const response = await api.get(`/meeting-locations/${id}`);
    return response.data;
  },
  create: async (data: { name: string; description?: string; address?: string; isActive?: boolean; sortOrder?: number }) => {
    const response = await api.post("/meeting-locations", data);
    return response.data;
  },
  update: async (id: string, data: { name?: string; description?: string | null; address?: string | null; isActive?: boolean; sortOrder?: number }) => {
    const response = await api.put(`/meeting-locations/${id}`, data);
    return response.data;
  },
  delete: async (id: string) => {
    const response = await api.delete(`/meeting-locations/${id}`);
    return response.data;
  },
  reorder: async (locations: { id: string; sortOrder: number }[]) => {
    const response = await api.patch("/meeting-locations/reorder", { locations });
    return response.data;
  },
};

export default api;
